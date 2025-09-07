import { PublicKey } from '@solana/web3.js';
import { Program } from '@coral-xyz/anchor';
import { LAMPORTS_PER_SOL } from '@solana/web3.js';

export interface GoFundMe {
  creator: PublicKey;
  name: string;
  description: string;
  targetAmount: number;
  raisedAmount: number;
  createdAt: number;
  isCompleted: boolean;
  bump: number;
}

export interface Campaign {
  publicKey: PublicKey;
  account: GoFundMe;
}

/**
 * Get the Program Derived Address (PDA) for a GoFundMe campaign
 */
export const getGoFundMePDA = (creator: PublicKey, programId: PublicKey): [PublicKey, number] => {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('go_fund_me'), creator.toBuffer()],
    programId
  );
};

/**
 * Get the Program Derived Address (PDA) for a campaign vault
 */
export const getVaultPDA = (creator: PublicKey, programId: PublicKey): [PublicKey, number] => {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('vault'), creator.toBuffer()],
    programId
  );
};

/**
 * Convert lamports to SOL
 */
export const lamportsToSol = (lamports: number): number => {
  return lamports / LAMPORTS_PER_SOL;
};

/**
 * Convert SOL to lamports
 */
export const solToLamports = (sol: number): number => {
  return Math.floor(sol * LAMPORTS_PER_SOL);
};

/**
 * Format SOL amount for display
 */
export const formatSol = (lamports: number): string => {
  return `${lamportsToSol(lamports).toFixed(4)} SOL`;
};

/**
 * Format percentage for progress display
 */
export const formatPercentage = (raised: number, target: number): string => {
  const percentage = (raised / target) * 100;
  return `${Math.min(percentage, 100).toFixed(1)}%`;
};

/**
 * Get all GoFundMe campaigns
 */
export const getAllCampaigns = async (program: Program): Promise<Campaign[]> => {
  try {
    const campaigns = await (program.account as any).goFundMe.all();
    return campaigns.map((campaign: any) => ({
      publicKey: campaign.publicKey,
      account: campaign.account as GoFundMe,
    }));
  } catch (error) {
    console.error('Error fetching campaigns:', error);
    return [];
  }
};

/**
 * Get campaigns created by a specific user
 */
export const getUserCampaigns = async (program: Program, userPublicKey: PublicKey): Promise<Campaign[]> => {
  try {
    const campaigns = await (program.account as any).goFundMe.all([
      {
        memcmp: {
          offset: 8, // Skip discriminator
          bytes: userPublicKey.toBase58(),
        },
      },
    ]);
    return campaigns.map((campaign: any) => ({
      publicKey: campaign.publicKey,
      account: campaign.account as GoFundMe,
    }));
  } catch (error) {
    console.error('Error fetching user campaigns:', error);
    return [];
  }
};

/**
 * Check if a user has already created a campaign
 */
export const hasUserCreatedCampaign = async (program: Program, userPublicKey: PublicKey): Promise<boolean> => {
  try {
    const [goFundMePDA] = getGoFundMePDA(userPublicKey, program.programId);
    const account = await (program.account as any).goFundMe.fetchNullable(goFundMePDA);
    return account !== null;
  } catch (error) {
    console.error('Error checking if user has campaign:', error);
    return false;
  }
};
