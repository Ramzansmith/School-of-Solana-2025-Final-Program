import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import MyCampaigns from '../MyCampaigns';
import { useProgram } from '../../context/ProgramContext';
import { useWallet } from '@solana/wallet-adapter-react';
import { getUserCampaigns } from '../../utils/program';

// Mock the hooks
jest.mock('../../context/ProgramContext');
jest.mock('@solana/wallet-adapter-react');
jest.mock('../../utils/program');

const mockUseProgram = useProgram as jest.MockedFunction<typeof useProgram>;
const mockUseWallet = useWallet as jest.MockedFunction<typeof useWallet>;
const mockGetUserCampaigns = getUserCampaigns as jest.MockedFunction<typeof getUserCampaigns>;

const theme = createTheme();

const renderWithTheme = (component: React.ReactElement) => {
  return render(
    <ThemeProvider theme={theme}>
      {component}
    </ThemeProvider>
  );
};

describe('MyCampaigns Component', () => {
  const mockProgram = {
    methods: {
      updateGoFundMe: jest.fn().mockReturnValue({
        accounts: jest.fn().mockReturnValue({
          rpc: jest.fn().mockResolvedValue('mock-transaction-signature'),
        }),
      }),
      withdraw: jest.fn().mockReturnValue({
        accounts: jest.fn().mockReturnValue({
          rpc: jest.fn().mockResolvedValue('mock-transaction-signature'),
        }),
      }),
    },
  };

  const mockPublicKey = {
    toString: () => 'mock-public-key',
    toBase58: () => 'mock-public-key',
    toBuffer: () => Buffer.from('mock-public-key'),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockUseProgram.mockReturnValue({
      program: mockProgram as any,
      provider: null,
      programId: 'mock-program-id' as any,
    });

    mockUseWallet.mockReturnValue({
      publicKey: mockPublicKey as any,
      connected: true,
      connect: jest.fn(),
      disconnect: jest.fn(),
      signTransaction: jest.fn(),
      signAllTransactions: jest.fn(),
    });
  });

  it('should show connect wallet message when not connected', () => {
    mockUseWallet.mockReturnValue({
      publicKey: null,
      connected: false,
      connect: jest.fn(),
      disconnect: jest.fn(),
      signTransaction: jest.fn(),
      signAllTransactions: jest.fn(),
    });

    renderWithTheme(<MyCampaigns />);

    expect(screen.getByText('Please connect your wallet to view your campaigns')).toBeInTheDocument();
  });

  it('should render loading state initially', () => {
    mockGetUserCampaigns.mockImplementation(() => new Promise(() => {})); // Never resolves

    renderWithTheme(<MyCampaigns />);

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('should render user campaigns when loaded', async () => {
    const mockCampaigns = [
      {
        publicKey: mockPublicKey,
        account: {
          creator: mockPublicKey,
          name: 'My Campaign',
          description: 'My Description',
          targetAmount: 1000000000,
          raisedAmount: 500000000,
          createdAt: 1234567890,
          isCompleted: false,
          bump: 255,
        },
      },
    ];

    mockGetUserCampaigns.mockResolvedValue(mockCampaigns as any);

    renderWithTheme(<MyCampaigns />);

    await waitFor(() => {
      expect(screen.getByText('My Campaign')).toBeInTheDocument();
      expect(screen.getByText('My Description')).toBeInTheDocument();
      expect(screen.getByText('0.5000 SOL raised')).toBeInTheDocument();
      expect(screen.getByText('of 1.0000 SOL')).toBeInTheDocument();
      expect(screen.getByText('50.0%')).toBeInTheDocument();
    });
  });

  it('should render no campaigns message when empty', async () => {
    mockGetUserCampaigns.mockResolvedValue([]);

    renderWithTheme(<MyCampaigns />);

    await waitFor(() => {
      expect(screen.getByText("You haven't created any campaigns yet. Create your first campaign to get started!")).toBeInTheDocument();
    });
  });

  it('should render error message when fetch fails', async () => {
    mockGetUserCampaigns.mockRejectedValue(new Error('Network error'));

    renderWithTheme(<MyCampaigns />);

    await waitFor(() => {
      expect(screen.getByText('Failed to load your campaigns')).toBeInTheDocument();
    });
  });

  it('should open update dialog when update button is clicked', async () => {
    const mockCampaigns = [
      {
        publicKey: mockPublicKey,
        account: {
          creator: mockPublicKey,
          name: 'My Campaign',
          description: 'My Description',
          targetAmount: 1000000000,
          raisedAmount: 500000000,
          createdAt: 1234567890,
          isCompleted: false,
          bump: 255,
        },
      },
    ];

    mockGetUserCampaigns.mockResolvedValue(mockCampaigns as any);

    renderWithTheme(<MyCampaigns />);

    await waitFor(() => {
      expect(screen.getByText('Update')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Update'));

    await waitFor(() => {
      expect(screen.getByText('Update Campaign')).toBeInTheDocument();
      expect(screen.getByDisplayValue('My Campaign')).toBeInTheDocument();
      expect(screen.getByDisplayValue('My Description')).toBeInTheDocument();
    });
  });

  it('should disable update button for completed campaigns', async () => {
    const mockCampaigns = [
      {
        publicKey: mockPublicKey,
        account: {
          creator: mockPublicKey,
          name: 'Completed Campaign',
          description: 'Completed Description',
          targetAmount: 1000000000,
          raisedAmount: 1000000000,
          createdAt: 1234567890,
          isCompleted: true,
          bump: 255,
        },
      },
    ];

    mockGetUserCampaigns.mockResolvedValue(mockCampaigns as any);

    renderWithTheme(<MyCampaigns />);

    await waitFor(() => {
      const updateButton = screen.getByText('Update');
      expect(updateButton).toBeDisabled();
    });
  });

  it('should enable withdraw button for completed campaigns with funds', async () => {
    const mockCampaigns = [
      {
        publicKey: mockPublicKey,
        account: {
          creator: mockPublicKey,
          name: 'Completed Campaign',
          description: 'Completed Description',
          targetAmount: 1000000000,
          raisedAmount: 1000000000,
          createdAt: 1234567890,
          isCompleted: true,
          bump: 255,
        },
      },
    ];

    mockGetUserCampaigns.mockResolvedValue(mockCampaigns as any);

    renderWithTheme(<MyCampaigns />);

    await waitFor(() => {
      const withdrawButton = screen.getByText('Withdraw');
      expect(withdrawButton).toBeEnabled();
    });
  });

  it('should disable withdraw button for incomplete campaigns', async () => {
    const mockCampaigns = [
      {
        publicKey: mockPublicKey,
        account: {
          creator: mockPublicKey,
          name: 'Incomplete Campaign',
          description: 'Incomplete Description',
          targetAmount: 1000000000,
          raisedAmount: 500000000,
          createdAt: 1234567890,
          isCompleted: false,
          bump: 255,
        },
      },
    ];

    mockGetUserCampaigns.mockResolvedValue(mockCampaigns as any);

    renderWithTheme(<MyCampaigns />);

    await waitFor(() => {
      const withdrawButton = screen.getByText('Withdraw');
      expect(withdrawButton).toBeDisabled();
    });
  });

  it('should open withdraw dialog when withdraw button is clicked', async () => {
    const mockCampaigns = [
      {
        publicKey: mockPublicKey,
        account: {
          creator: mockPublicKey,
          name: 'Completed Campaign',
          description: 'Completed Description',
          targetAmount: 1000000000,
          raisedAmount: 1000000000,
          createdAt: 1234567890,
          isCompleted: true,
          bump: 255,
        },
      },
    ];

    mockGetUserCampaigns.mockResolvedValue(mockCampaigns as any);

    renderWithTheme(<MyCampaigns />);

    await waitFor(() => {
      expect(screen.getByText('Withdraw')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Withdraw'));

    await waitFor(() => {
      expect(screen.getByText('Withdraw Funds')).toBeInTheDocument();
      expect(screen.getByText('Are you sure you want to withdraw all funds from "Completed Campaign"?')).toBeInTheDocument();
      expect(screen.getByText('Amount to withdraw: 1.0000 SOL')).toBeInTheDocument();
    });
  });
});
