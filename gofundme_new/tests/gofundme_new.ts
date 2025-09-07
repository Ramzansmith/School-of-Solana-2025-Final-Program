import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { GofundmeNew } from "../target/types/gofundme_new";
import { expect } from "chai";
import { PublicKey, SystemProgram, LAMPORTS_PER_SOL } from "@solana/web3.js";

describe("gofundme_new", () => {
  // Configure the client to use the local cluster.
  anchor.setProvider(anchor.AnchorProvider.env());

  const program = anchor.workspace.GofundmeNew as Program<GofundmeNew>;
  const provider = anchor.getProvider();

  // Test accounts
  let creator: anchor.web3.Keypair;
  let donor1: anchor.web3.Keypair;
  let donor2: anchor.web3.Keypair;
  let campaignPda: PublicKey;
  let campaignBump: number;

  before(async () => {
    // Create test keypairs
    creator = anchor.web3.Keypair.generate();
    donor1 = anchor.web3.Keypair.generate();
    donor2 = anchor.web3.Keypair.generate();

    // Airdrop SOL to test accounts
    await provider.connection.requestAirdrop(creator.publicKey, 2 * LAMPORTS_PER_SOL);
    await provider.connection.requestAirdrop(donor1.publicKey, 2 * LAMPORTS_PER_SOL);
    await provider.connection.requestAirdrop(donor2.publicKey, 2 * LAMPORTS_PER_SOL);

    // Wait for airdrops to complete
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Find campaign PDA
    [campaignPda, campaignBump] = PublicKey.findProgramAddressSync(
      [Buffer.from("campaign"), creator.publicKey.toBuffer()],
      program.programId
    );
  });

  describe("Campaign Creation", () => {
    it("Should create a campaign successfully", async () => {
      const name = "Test Campaign";
      const description = "This is a test campaign for GoFundMe";
      const targetAmount = new anchor.BN(1 * LAMPORTS_PER_SOL); // 1 SOL

      const tx = await program.methods
        .createCampaign(name, description, targetAmount)
        .accounts({
          campaign: campaignPda,
          creator: creator.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([creator])
        .rpc();

      console.log("Campaign creation transaction:", tx);

      // Fetch the created campaign
      const campaign = await program.account.campaign.fetch(campaignPda);

      expect(campaign.creator.toString()).to.equal(creator.publicKey.toString());
      expect(campaign.name).to.equal(name);
      expect(campaign.description).to.equal(description);
      expect(campaign.targetAmount.toString()).to.equal(targetAmount.toString());
      expect(campaign.raisedAmount.toString()).to.equal("0");
      expect(campaign.isCompleted).to.be.false;
      expect(campaign.bump).to.equal(campaignBump);
    });

    it("Should fail to create campaign with name too long", async () => {
      const longName = "a".repeat(51); // 51 characters
      const description = "Test description";
      const targetAmount = new anchor.BN(1 * LAMPORTS_PER_SOL);

      try {
        await program.methods
          .createCampaign(longName, description, targetAmount)
          .accounts({
            campaign: campaignPda,
            creator: creator.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([creator])
          .rpc();
        expect.fail("Should have failed with name too long");
      } catch (error) {
        expect(error.message).to.include("NameTooLong");
      }
    });

    it("Should fail to create campaign with description too long", async () => {
      const name = "Test Campaign";
      const longDescription = "a".repeat(401); // 401 characters
      const targetAmount = new anchor.BN(1 * LAMPORTS_PER_SOL);

      try {
        await program.methods
          .createCampaign(name, longDescription, targetAmount)
          .accounts({
            campaign: campaignPda,
            creator: creator.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([creator])
          .rpc();
        expect.fail("Should have failed with description too long");
      } catch (error) {
        expect(error.message).to.include("DescriptionTooLong");
      }
    });

    it("Should fail to create campaign with zero target amount", async () => {
      const name = "Test Campaign";
      const description = "Test description";
      const targetAmount = new anchor.BN(0);

      try {
        await program.methods
          .createCampaign(name, description, targetAmount)
          .accounts({
            campaign: campaignPda,
            creator: creator.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([creator])
          .rpc();
        expect.fail("Should have failed with zero target amount");
      } catch (error) {
        expect(error.message).to.include("InvalidTargetAmount");
      }
    });
  });

  describe("Donations", () => {
    it("Should accept donation successfully", async () => {
      const donationAmount = new anchor.BN(0.5 * LAMPORTS_PER_SOL); // 0.5 SOL

      const tx = await program.methods
        .donate(donationAmount)
        .accounts({
          campaign: campaignPda,
          donor: donor1.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([donor1])
        .rpc();

      console.log("Donation transaction:", tx);

      // Fetch updated campaign
      const campaign = await program.account.campaign.fetch(campaignPda);
      expect(campaign.raisedAmount.toString()).to.equal(donationAmount.toString());
      expect(campaign.isCompleted).to.be.false;
    });

    it("Should complete campaign when target is reached", async () => {
      const donationAmount = new anchor.BN(0.5 * LAMPORTS_PER_SOL); // 0.5 SOL to complete 1 SOL target

      const tx = await program.methods
        .donate(donationAmount)
        .accounts({
          campaign: campaignPda,
          donor: donor2.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([donor2])
        .rpc();

      console.log("Completion donation transaction:", tx);

      // Fetch updated campaign
      const campaign = await program.account.campaign.fetch(campaignPda);
      expect(campaign.raisedAmount.toString()).to.equal(new anchor.BN(1 * LAMPORTS_PER_SOL).toString());
      expect(campaign.isCompleted).to.be.true;
    });

    it("Should prevent overfunding and return excess", async () => {
      const overDonation = new anchor.BN(0.5 * LAMPORTS_PER_SOL); // 0.5 SOL when already at target

      const donorBalanceBefore = await provider.connection.getBalance(donor1.publicKey);

      const tx = await program.methods
        .donate(overDonation)
        .accounts({
          campaign: campaignPda,
          donor: donor1.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([donor1])
        .rpc();

      console.log("Overfunding donation transaction:", tx);

      const donorBalanceAfter = await provider.connection.getBalance(donor1.publicKey);

      // Check that excess was returned (donor should have most of their SOL back)
      const balanceDifference = donorBalanceAfter - donorBalanceBefore;
      expect(balanceDifference).to.be.greaterThan(-overDonation.toNumber() * 0.1); // Allow for transaction fees

      // Campaign should still be at target amount
      const campaign = await program.account.campaign.fetch(campaignPda);
      expect(campaign.raisedAmount.toString()).to.equal(new anchor.BN(1 * LAMPORTS_PER_SOL).toString());
      expect(campaign.isCompleted).to.be.true;
    });

    it("Should fail to donate to completed campaign", async () => {
      const donationAmount = new anchor.BN(0.1 * LAMPORTS_PER_SOL);

      try {
        await program.methods
          .donate(donationAmount)
          .accounts({
            campaign: campaignPda,
            donor: donor1.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([donor1])
          .rpc();
        expect.fail("Should have failed to donate to completed campaign");
      } catch (error) {
        expect(error.message).to.include("CampaignCompleted");
      }
    });
  });

  describe("Withdrawals", () => {
    it("Should withdraw funds successfully from completed campaign", async () => {
      const creatorBalanceBefore = await provider.connection.getBalance(creator.publicKey);

      const tx = await program.methods
        .withdraw()
        .accounts({
          campaign: campaignPda,
          creator: creator.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([creator])
        .rpc();

      console.log("Withdrawal transaction:", tx);

      const creatorBalanceAfter = await provider.connection.getBalance(creator.publicKey);

      // Creator should have received the campaign funds
      expect(creatorBalanceAfter).to.be.greaterThan(creatorBalanceBefore);

      // Campaign account should have minimal balance (rent-exempt)
      const campaignBalance = await provider.connection.getBalance(campaignPda);
      expect(campaignBalance).to.be.lessThan(0.01 * LAMPORTS_PER_SOL); // Less than 0.01 SOL
    });

    it("Should fail to withdraw from incomplete campaign", async () => {
      // Create a new incomplete campaign
      const newCreator = anchor.web3.Keypair.generate();
      await provider.connection.requestAirdrop(newCreator.publicKey, LAMPORTS_PER_SOL);
      await new Promise(resolve => setTimeout(resolve, 1000));

      const [newCampaignPda] = PublicKey.findProgramAddressSync(
        [Buffer.from("campaign"), newCreator.publicKey.toBuffer()],
        program.programId
      );

      // Create campaign
      await program.methods
        .createCampaign("Incomplete Campaign", "Description", new anchor.BN(1 * LAMPORTS_PER_SOL))
        .accounts({
          campaign: newCampaignPda,
          creator: newCreator.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([newCreator])
        .rpc();

      // Try to withdraw from incomplete campaign
      try {
        await program.methods
          .withdraw()
          .accounts({
            campaign: newCampaignPda,
            creator: newCreator.publicKey,
            systemProgram: SystemProgram.programId,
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
            campaign: campaignPda,
            creator: creator.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([creator])
          .rpc();
        expect.fail("Should have failed when no funds available");
      } catch (error) {
        expect(error.message).to.include("NoFundsToWithdraw");
      }
    });
  });

  describe("Campaign Updates", () => {
    it("Should update campaign details successfully", async () => {
      // Create a new campaign for update test
      const newCreator = anchor.web3.Keypair.generate();
      await provider.connection.requestAirdrop(newCreator.publicKey, LAMPORTS_PER_SOL);
      await new Promise(resolve => setTimeout(resolve, 1000));

      const [newCampaignPda] = PublicKey.findProgramAddressSync(
        [Buffer.from("campaign"), newCreator.publicKey.toBuffer()],
        program.programId
      );

      // Create campaign
      await program.methods
        .createCampaign("Original Name", "Original Description", new anchor.BN(1 * LAMPORTS_PER_SOL))
        .accounts({
          campaign: newCampaignPda,
          creator: newCreator.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([newCreator])
        .rpc();

      // Update campaign
      const newName = "Updated Name";
      const newDescription = "Updated Description";

      const tx = await program.methods
        .updateCampaign(newName, newDescription)
        .accounts({
          campaign: newCampaignPda,
          creator: newCreator.publicKey,
        })
        .signers([newCreator])
        .rpc();

      console.log("Campaign update transaction:", tx);

      // Verify update
      const campaign = await program.account.campaign.fetch(newCampaignPda);
      expect(campaign.name).to.equal(newName);
      expect(campaign.description).to.equal(newDescription);
    });

    it("Should fail to update campaign with unauthorized user", async () => {
      // Create a new campaign
      const newCreator = anchor.web3.Keypair.generate();
      const unauthorizedUser = anchor.web3.Keypair.generate();
      
      await provider.connection.requestAirdrop(newCreator.publicKey, LAMPORTS_PER_SOL);
      await provider.connection.requestAirdrop(unauthorizedUser.publicKey, LAMPORTS_PER_SOL);
      await new Promise(resolve => setTimeout(resolve, 1000));

      const [newCampaignPda] = PublicKey.findProgramAddressSync(
        [Buffer.from("campaign"), newCreator.publicKey.toBuffer()],
        program.programId
      );

      // Create campaign
      await program.methods
        .createCampaign("Test Campaign", "Description", new anchor.BN(1 * LAMPORTS_PER_SOL))
        .accounts({
          campaign: newCampaignPda,
          creator: newCreator.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([newCreator])
        .rpc();

      // Try to update with unauthorized user
      try {
        await program.methods
          .updateCampaign("Hacked Name", "Hacked Description")
          .accounts({
            campaign: newCampaignPda,
            creator: unauthorizedUser.publicKey,
          })
          .signers([unauthorizedUser])
          .rpc();
        expect.fail("Should have failed with unauthorized user");
      } catch (error) {
        expect(error.message).to.include("Unauthorized");
      }
    });
  });
});