import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { GofundmeProgram } from "../target/types/gofundme_program";
import { expect } from "chai";
import { PublicKey, Keypair, LAMPORTS_PER_SOL } from "@solana/web3.js";

describe("gofundme_program", () => {
  // Configure the client to use the local cluster.
  anchor.setProvider(anchor.AnchorProvider.env());

  const program = anchor.workspace.gofundmeProgram as Program<GofundmeProgram>;
  const provider = anchor.getProvider();

  // Test accounts
  let creator: Keypair;
  let donor1: Keypair;
  let donor2: Keypair;
  let donor3: Keypair;
  let goFundMePDA: PublicKey;
  let goFundMeBump: number;

  const campaignName = "Help Save My Cat";
  const campaignDescription = "My cat needs emergency surgery and I need help covering the medical bills. Any donation would be greatly appreciated.";
  const targetAmount = new anchor.BN(5 * LAMPORTS_PER_SOL); // 5 SOL

  before(async () => {
    // Create test keypairs
    creator = Keypair.generate();
    donor1 = Keypair.generate();
    donor2 = Keypair.generate();
    donor3 = Keypair.generate();

    // Airdrop SOL to test accounts
    await provider.connection.requestAirdrop(creator.publicKey, 10 * LAMPORTS_PER_SOL);
    await provider.connection.requestAirdrop(donor1.publicKey, 10 * LAMPORTS_PER_SOL);
    await provider.connection.requestAirdrop(donor2.publicKey, 10 * LAMPORTS_PER_SOL);
    await provider.connection.requestAirdrop(donor3.publicKey, 10 * LAMPORTS_PER_SOL);

    // Wait for airdrops to confirm
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Find PDA for GoFundMe account
    [goFundMePDA, goFundMeBump] = PublicKey.findProgramAddressSync(
      [Buffer.from("go_fund_me"), creator.publicKey.toBuffer()],
      program.programId
    );
  });

  describe("Create GoFundMe Campaign", () => {
    it("Should create a new GoFundMe campaign successfully", async () => {
      const tx = await program.methods
        .createGoFundMe(campaignName, campaignDescription, targetAmount)
        .accounts({
          goFundMe: goFundMePDA,
          creator: creator.publicKey,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([creator])
        .rpc();

      console.log("Create GoFundMe transaction signature:", tx);

      // Fetch the created account
      const goFundMeAccount = await program.account.goFundMe.fetch(goFundMePDA);

      expect(goFundMeAccount.creator.toString()).to.equal(creator.publicKey.toString());
      expect(goFundMeAccount.name).to.equal(campaignName);
      expect(goFundMeAccount.description).to.equal(campaignDescription);
      expect(goFundMeAccount.targetAmount.toString()).to.equal(targetAmount.toString());
      expect(goFundMeAccount.raisedAmount.toString()).to.equal("0");
      expect(goFundMeAccount.isCompleted).to.be.false;
      expect(goFundMeAccount.bump).to.equal(goFundMeBump);
    });

    it("Should fail to create a second GoFundMe for the same creator", async () => {
      try {
        await program.methods
          .createGoFundMe("Another Campaign", "Another description", targetAmount)
          .accounts({
            goFundMe: goFundMePDA,
            creator: creator.publicKey,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([creator])
          .rpc();
        
        expect.fail("Should have failed to create duplicate GoFundMe");
      } catch (error) {
        expect(error.message).to.include("already in use");
      }
    });

    it("Should fail with name too long", async () => {
      const longName = "a".repeat(51); // 51 characters
      const newCreator = Keypair.generate();
      await provider.connection.requestAirdrop(newCreator.publicKey, 10 * LAMPORTS_PER_SOL);
      await new Promise(resolve => setTimeout(resolve, 1000));

      const [newGoFundMePDA] = PublicKey.findProgramAddressSync(
        [Buffer.from("go_fund_me"), newCreator.publicKey.toBuffer()],
        program.programId
      );
      
      try {
        await program.methods
          .createGoFundMe(longName, campaignDescription, targetAmount)
          .accounts({
            goFundMe: newGoFundMePDA,
            creator: newCreator.publicKey,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([newCreator])
          .rpc();
        
        expect.fail("Should have failed with name too long");
      } catch (error) {
        expect(error.message).to.include("NameTooLong");
      }
    });

    it("Should fail with description too long", async () => {
      const longDescription = "a".repeat(401); // 401 characters
      const newCreator = Keypair.generate();
      await provider.connection.requestAirdrop(newCreator.publicKey, 10 * LAMPORTS_PER_SOL);
      await new Promise(resolve => setTimeout(resolve, 1000));

      const [newGoFundMePDA] = PublicKey.findProgramAddressSync(
        [Buffer.from("go_fund_me"), newCreator.publicKey.toBuffer()],
        program.programId
      );
      
      try {
        await program.methods
          .createGoFundMe(campaignName, longDescription, targetAmount)
          .accounts({
            goFundMe: newGoFundMePDA,
            creator: newCreator.publicKey,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([newCreator])
          .rpc();
        
        expect.fail("Should have failed with description too long");
      } catch (error) {
        expect(error.message).to.include("DescriptionTooLong");
      }
    });

    it("Should fail with zero target amount", async () => {
      const newCreator = Keypair.generate();
      await provider.connection.requestAirdrop(newCreator.publicKey, 10 * LAMPORTS_PER_SOL);
      await new Promise(resolve => setTimeout(resolve, 1000));

      const [newGoFundMePDA] = PublicKey.findProgramAddressSync(
        [Buffer.from("go_fund_me"), newCreator.publicKey.toBuffer()],
        program.programId
      );

      try {
        await program.methods
          .createGoFundMe(campaignName, campaignDescription, new anchor.BN(0))
          .accounts({
            goFundMe: newGoFundMePDA,
            creator: newCreator.publicKey,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([newCreator])
          .rpc();
        
        expect.fail("Should have failed with zero target amount");
      } catch (error) {
        expect(error.message).to.include("InvalidTargetAmount");
      }
    });
  });

  describe("Donate to GoFundMe", () => {
    it("Should donate successfully and update raised amount", async () => {
      const donationAmount = new anchor.BN(2 * LAMPORTS_PER_SOL); // 2 SOL

      const tx = await program.methods
        .donate(donationAmount)
        .accounts({
          goFundMe: goFundMePDA,
          donor: donor1.publicKey,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([donor1])
        .rpc();

      console.log("Donation transaction signature:", tx);

      // Fetch the updated account
      const goFundMeAccount = await program.account.goFundMe.fetch(goFundMePDA);

      expect(goFundMeAccount.raisedAmount.toString()).to.equal(donationAmount.toString());
      expect(goFundMeAccount.isCompleted).to.be.false;
    });

    it("Should handle multiple donations correctly", async () => {
      const donationAmount1 = new anchor.BN(1 * LAMPORTS_PER_SOL); // 1 SOL
      const donationAmount2 = new anchor.BN(1.5 * LAMPORTS_PER_SOL); // 1.5 SOL

      // First donation
      await program.methods
        .donate(donationAmount1)
        .accounts({
          goFundMe: goFundMePDA,
          donor: donor2.publicKey,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([donor2])
        .rpc();

      // Second donation
      await program.methods
        .donate(donationAmount2)
        .accounts({
          goFundMe: goFundMePDA,
          donor: donor3.publicKey,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([donor3])
        .rpc();

      // Fetch the updated account
      const goFundMeAccount = await program.account.goFundMe.fetch(goFundMePDA);
      const expectedRaised = new anchor.BN(4.5 * LAMPORTS_PER_SOL); // 2 + 1 + 1.5 = 4.5 SOL

      expect(goFundMeAccount.raisedAmount.toString()).to.equal(expectedRaised.toString());
      expect(goFundMeAccount.isCompleted).to.be.false;
    });

    it("Should prevent overfunding and return excess", async () => {
      const excessDonation = new anchor.BN(2 * LAMPORTS_PER_SOL); // 2 SOL (would exceed target)

      const donorBalanceBefore = await provider.connection.getBalance(donor1.publicKey);

      const tx = await program.methods
        .donate(excessDonation)
        .accounts({
          goFundMe: goFundMePDA,
          donor: donor1.publicKey,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([donor1])
        .rpc();

      console.log("Excess donation transaction signature:", tx);

      // Fetch the updated account
      const goFundMeAccount = await program.account.goFundMe.fetch(goFundMePDA);

      // Should be exactly at target amount and completed
      expect(goFundMeAccount.raisedAmount.toString()).to.equal(targetAmount.toString());
      expect(goFundMeAccount.isCompleted).to.be.true;

      // Check that excess was returned
      const donorBalanceAfter = await provider.connection.getBalance(donor1.publicKey);
      const expectedExcess = 0.5 * LAMPORTS_PER_SOL; // 0.5 SOL should be returned
      const balanceDifference = donorBalanceAfter - donorBalanceBefore;
      
      // Allow for some transaction fees
      expect(balanceDifference).to.be.closeTo(expectedExcess, 0.01 * LAMPORTS_PER_SOL);
    });

    it("Should fail to donate to completed campaign", async () => {
      try {
        await program.methods
          .donate(new anchor.BN(LAMPORTS_PER_SOL))
          .accounts({
            goFundMe: goFundMePDA,
            donor: donor2.publicKey,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([donor2])
          .rpc();
        
        expect.fail("Should have failed to donate to completed campaign");
      } catch (error) {
        expect(error.message).to.include("CampaignCompleted");
      }
    });
  });

  describe("Withdraw Funds", () => {
    it("Should withdraw funds successfully from completed campaign", async () => {
      const creatorBalanceBefore = await provider.connection.getBalance(creator.publicKey);

      const tx = await program.methods
        .withdraw()
        .accounts({
          goFundMe: goFundMePDA,
          creator: creator.publicKey,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([creator])
        .rpc();

      console.log("Withdraw transaction signature:", tx);

      // Fetch the updated account
      const goFundMeAccount = await program.account.goFundMe.fetch(goFundMePDA);

      expect(goFundMeAccount.raisedAmount.toString()).to.equal("0");

      // Check that creator received the funds
      const creatorBalanceAfter = await provider.connection.getBalance(creator.publicKey);
      const balanceDifference = creatorBalanceAfter - creatorBalanceBefore;
      
      // Should receive approximately the target amount (minus transaction fees)
      expect(balanceDifference).to.be.closeTo(targetAmount.toNumber(), 0.01 * LAMPORTS_PER_SOL);
    });

    it("Should fail to withdraw from incomplete campaign", async () => {
      // Create a new incomplete campaign
      const newCreator = Keypair.generate();
      await provider.connection.requestAirdrop(newCreator.publicKey, 10 * LAMPORTS_PER_SOL);
      await new Promise(resolve => setTimeout(resolve, 1000));

      const [newGoFundMePDA] = PublicKey.findProgramAddressSync(
        [Buffer.from("go_fund_me"), newCreator.publicKey.toBuffer()],
        program.programId
      );

      // Create the campaign
      await program.methods
        .createGoFundMe("Incomplete Campaign", "Test description", targetAmount)
        .accounts({
          goFundMe: newGoFundMePDA,
          creator: newCreator.publicKey,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([newCreator])
        .rpc();

      // Try to withdraw from incomplete campaign
      try {
        await program.methods
          .withdraw()
          .accounts({
            goFundMe: newGoFundMePDA,
            creator: newCreator.publicKey,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([newCreator])
          .rpc();
        
        expect.fail("Should have failed to withdraw from incomplete campaign");
      } catch (error) {
        expect(error.message).to.include("CampaignNotCompleted");
      }
    });

    it("Should fail to withdraw when no funds available", async () => {
      // Try to withdraw again from the already withdrawn campaign
      try {
        await program.methods
          .withdraw()
          .accounts({
            goFundMe: goFundMePDA,
            creator: creator.publicKey,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([creator])
          .rpc();
        
        expect.fail("Should have failed to withdraw when no funds available");
      } catch (error) {
        expect(error.message).to.include("NoFundsToWithdraw");
      }
    });
  });

  describe("Update GoFundMe", () => {
    it("Should update campaign details successfully", async () => {
      // Create a new campaign for this test
      const newCreator = Keypair.generate();
      await provider.connection.requestAirdrop(newCreator.publicKey, 10 * LAMPORTS_PER_SOL);
      await new Promise(resolve => setTimeout(resolve, 1000));

      const [newGoFundMePDA] = PublicKey.findProgramAddressSync(
        [Buffer.from("go_fund_me"), newCreator.publicKey.toBuffer()],
        program.programId
      );

      // Create the campaign
      await program.methods
        .createGoFundMe("Original Name", "Original description", targetAmount)
        .accounts({
          goFundMe: newGoFundMePDA,
          creator: newCreator.publicKey,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([newCreator])
        .rpc();

      // Update the campaign
      const newName = "Updated Name";
      const newDescription = "Updated description with more details about the cause.";

      await program.methods
        .updateGoFundMe(newName, newDescription)
        .accounts({
          goFundMe: newGoFundMePDA,
          creator: newCreator.publicKey,
        })
        .signers([newCreator])
        .rpc();

      // Fetch the updated account
      const goFundMeAccount = await program.account.goFundMe.fetch(newGoFundMePDA);

      expect(goFundMeAccount.name).to.equal(newName);
      expect(goFundMeAccount.description).to.equal(newDescription);
    });

    it("Should fail to update completed campaign", async () => {
      // Try to update the original completed campaign
      try {
        await program.methods
          .updateGoFundMe("New Name", "New description")
          .accounts({
            goFundMe: goFundMePDA,
            creator: creator.publicKey,
          })
          .signers([creator])
          .rpc();
        
        expect.fail("Should have failed to update completed campaign");
      } catch (error) {
        expect(error.message).to.include("CampaignCompleted");
      }
    });
  });
});
