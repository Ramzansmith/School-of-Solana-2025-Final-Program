const anchor = require("@coral-xyz/anchor");
const { PublicKey, Keypair, LAMPORTS_PER_SOL } = require("@solana/web3.js");

async function testDeployedProgram() {
    try {
        // Connect to devnet
        const connection = new anchor.web3.Connection("https://api.devnet.solana.com");
        
        // Create a test keypair
        const testKeypair = Keypair.generate();
        
        // Airdrop SOL to test keypair
        console.log("Requesting airdrop for test keypair...");
        const signature = await connection.requestAirdrop(testKeypair.publicKey, 2 * LAMPORTS_PER_SOL);
        await connection.confirmTransaction(signature);
        
        // Load the program
        const programId = new PublicKey("13zYYesHeHABP7yv48i3L5V3aiEnuNU3csDE3YHQe81J");
        const provider = new anchor.AnchorProvider(
            connection,
            new anchor.Wallet(testKeypair),
            { commitment: "confirmed" }
        );
        
        // Load the IDL
        const idl = require("./gofundme_program/target/idl/gofundme_program.json");
        const program = new anchor.Program(idl, programId, provider);
        
        console.log("Program loaded successfully!");
        console.log("Program ID:", programId.toString());
        
        // Test creating a campaign
        const [goFundMePDA] = PublicKey.findProgramAddressSync(
            [Buffer.from("go_fund_me"), testKeypair.publicKey.toBuffer()],
            programId
        );
        
        const [vaultPDA] = PublicKey.findProgramAddressSync(
            [Buffer.from("vault"), testKeypair.publicKey.toBuffer()],
            programId
        );
        
        console.log("GoFundMe PDA:", goFundMePDA.toString());
        console.log("Vault PDA:", vaultPDA.toString());
        
        // Test campaign creation
        console.log("Creating test campaign...");
        const tx = await program.methods
            .createGoFundMe(
                "Test Campaign",
                "This is a test campaign for verification",
                new anchor.BN(1 * LAMPORTS_PER_SOL) // 1 SOL target
            )
            .accounts({
                goFundMe: goFundMePDA,
                vault: vaultPDA,
                creator: testKeypair.publicKey,
            })
            .rpc();
        
        console.log("Campaign created successfully!");
        console.log("Transaction signature:", tx);
        
        // Fetch the created campaign
        const campaign = await program.account.goFundMe.fetch(goFundMePDA);
        console.log("Campaign details:", {
            name: campaign.name,
            description: campaign.description,
            targetAmount: campaign.targetAmount.toString(),
            raisedAmount: campaign.raisedAmount.toString(),
            isCompleted: campaign.isCompleted
        });
        
        console.log("✅ Program is working correctly on devnet!");
        
    } catch (error) {
        console.error("❌ Error testing program:", error);
    }
}

testDeployedProgram();
