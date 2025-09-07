import { PublicKey } from '@solana/web3.js';
import { Program } from '@coral-xyz/anchor';
import {
  getGoFundMePDA,
  getVaultPDA,
  lamportsToSol,
  solToLamports,
  formatSol,
  formatPercentage,
  getAllCampaigns,
  getUserCampaigns,
  hasUserCreatedCampaign,
} from '../program';

// Mock the program
const mockProgram = {
  account: {
    goFundMe: {
      all: jest.fn(),
      fetchNullable: jest.fn(),
    },
  },
  programId: new PublicKey('13zYYesHeHABP7yv48i3L5V3aiEnuNU3csDE3YHQe81J'),
} as any;

describe('Program Utilities', () => {
  describe('PDA Functions', () => {
    it('should generate correct GoFundMe PDA', () => {
      const creator = new PublicKey('11111111111111111111111111111112');
      const programId = new PublicKey('13zYYesHeHABP7yv48i3L5V3aiEnuNU3csDE3YHQe81J');
      
      const [pda, bump] = getGoFundMePDA(creator, programId);
      
      expect(pda).toBeInstanceOf(PublicKey);
      expect(typeof bump).toBe('number');
      expect(bump).toBeGreaterThanOrEqual(0);
      expect(bump).toBeLessThanOrEqual(255);
    });

    it('should generate correct Vault PDA', () => {
      const creator = new PublicKey('11111111111111111111111111111112');
      const programId = new PublicKey('13zYYesHeHABP7yv48i3L5V3aiEnuNU3csDE3YHQe81J');
      
      const [pda, bump] = getVaultPDA(creator, programId);
      
      expect(pda).toBeInstanceOf(PublicKey);
      expect(typeof bump).toBe('number');
      expect(bump).toBeGreaterThanOrEqual(0);
      expect(bump).toBeLessThanOrEqual(255);
    });
  });

  describe('SOL Conversion Functions', () => {
    it('should convert lamports to SOL correctly', () => {
      expect(lamportsToSol(1000000000)).toBe(1);
      expect(lamportsToSol(500000000)).toBe(0.5);
      expect(lamportsToSol(0)).toBe(0);
    });

    it('should convert SOL to lamports correctly', () => {
      expect(solToLamports(1)).toBe(1000000000);
      expect(solToLamports(0.5)).toBe(500000000);
      expect(solToLamports(0)).toBe(0);
    });

    it('should format SOL amounts correctly', () => {
      expect(formatSol(1000000000)).toBe('1.0000 SOL');
      expect(formatSol(500000000)).toBe('0.5000 SOL');
      expect(formatSol(0)).toBe('0.0000 SOL');
    });

    it('should format percentages correctly', () => {
      expect(formatPercentage(500000000, 1000000000)).toBe('50.0%');
      expect(formatPercentage(1000000000, 1000000000)).toBe('100.0%');
      expect(formatPercentage(1500000000, 1000000000)).toBe('100.0%'); // Should cap at 100%
      expect(formatPercentage(0, 1000000000)).toBe('0.0%');
    });
  });

  describe('Campaign Fetching Functions', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should fetch all campaigns successfully', async () => {
      const mockCampaigns = [
        {
          publicKey: new PublicKey('11111111111111111111111111111112'),
          account: {
            creator: new PublicKey('11111111111111111111111111111112'),
            name: 'Test Campaign',
            description: 'Test Description',
            targetAmount: 1000000000,
            raisedAmount: 500000000,
            createdAt: 1234567890,
            isCompleted: false,
            bump: 255,
          },
        },
      ];

      mockProgram.account.goFundMe.all.mockResolvedValue(mockCampaigns);

      const result = await getAllCampaigns(mockProgram);

      expect(result).toHaveLength(1);
      expect(result[0].publicKey).toEqual(mockCampaigns[0].publicKey);
      expect(result[0].account.name).toBe('Test Campaign');
      expect(mockProgram.account.goFundMe.all).toHaveBeenCalledTimes(1);
    });

    it('should handle errors when fetching all campaigns', async () => {
      mockProgram.account.goFundMe.all.mockRejectedValue(new Error('Network error'));

      const result = await getAllCampaigns(mockProgram);

      expect(result).toEqual([]);
    });

    it('should fetch user campaigns successfully', async () => {
      const userPublicKey = new PublicKey('11111111111111111111111111111112');
      const mockCampaigns = [
        {
          publicKey: new PublicKey('11111111111111111111111111111112'),
          account: {
            creator: userPublicKey,
            name: 'User Campaign',
            description: 'User Description',
            targetAmount: 2000000000,
            raisedAmount: 1000000000,
            createdAt: 1234567890,
            isCompleted: false,
            bump: 255,
          },
        },
      ];

      mockProgram.account.goFundMe.all.mockResolvedValue(mockCampaigns);

      const result = await getUserCampaigns(mockProgram, userPublicKey);

      expect(result).toHaveLength(1);
      expect(result[0].account.creator).toEqual(userPublicKey);
      expect(mockProgram.account.goFundMe.all).toHaveBeenCalledWith([
        {
          memcmp: {
            offset: 8,
            bytes: userPublicKey.toBase58(),
          },
        },
      ]);
    });

    it('should check if user has created campaign', async () => {
      const userPublicKey = new PublicKey('11111111111111111111111111111112');
      const mockAccount = {
        creator: userPublicKey,
        name: 'Existing Campaign',
        description: 'Existing Description',
        targetAmount: 1000000000,
        raisedAmount: 0,
        createdAt: 1234567890,
        isCompleted: false,
        bump: 255,
      };

      mockProgram.account.goFundMe.fetchNullable.mockResolvedValue(mockAccount);

      const result = await hasUserCreatedCampaign(mockProgram, userPublicKey);

      expect(result).toBe(true);
      expect(mockProgram.account.goFundMe.fetchNullable).toHaveBeenCalledTimes(1);
    });

    it('should return false when user has not created campaign', async () => {
      const userPublicKey = new PublicKey('11111111111111111111111111111112');

      mockProgram.account.goFundMe.fetchNullable.mockResolvedValue(null);

      const result = await hasUserCreatedCampaign(mockProgram, userPublicKey);

      expect(result).toBe(false);
    });
  });
});
