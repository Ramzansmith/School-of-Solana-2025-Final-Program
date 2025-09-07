import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CampaignList from '../CampaignList';
import { useProgram } from '../../context/ProgramContext';
import { useWallet } from '@solana/wallet-adapter-react';
import { getAllCampaigns } from '../../utils/program';

// Mock the hooks
jest.mock('../../context/ProgramContext');
jest.mock('@solana/wallet-adapter-react');
jest.mock('../../utils/program');

const mockUseProgram = useProgram as jest.MockedFunction<typeof useProgram>;
const mockUseWallet = useWallet as jest.MockedFunction<typeof useWallet>;
const mockGetAllCampaigns = getAllCampaigns as jest.MockedFunction<typeof getAllCampaigns>;

const theme = createTheme();

const renderWithTheme = (component: React.ReactElement) => {
  return render(
    <ThemeProvider theme={theme}>
      {component}
    </ThemeProvider>
  );
};

describe('CampaignList Component', () => {
  const mockProgram = {
    methods: {
      donate: jest.fn().mockReturnValue({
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

  it('should render loading state initially', () => {
    mockGetAllCampaigns.mockImplementation(() => new Promise(() => {})); // Never resolves

    renderWithTheme(<CampaignList />);

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('should render campaigns when loaded', async () => {
    const mockCampaigns = [
      {
        publicKey: mockPublicKey,
        account: {
          creator: mockPublicKey,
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

    mockGetAllCampaigns.mockResolvedValue(mockCampaigns as any);

    renderWithTheme(<CampaignList />);

    await waitFor(() => {
      expect(screen.getByText('Test Campaign')).toBeInTheDocument();
      expect(screen.getByText('Test Description')).toBeInTheDocument();
      expect(screen.getByText('0.5000 SOL raised')).toBeInTheDocument();
      expect(screen.getByText('of 1.0000 SOL')).toBeInTheDocument();
      expect(screen.getByText('50.0%')).toBeInTheDocument();
    });
  });

  it('should render no campaigns message when empty', async () => {
    mockGetAllCampaigns.mockResolvedValue([]);

    renderWithTheme(<CampaignList />);

    await waitFor(() => {
      expect(screen.getByText('No campaigns found. Be the first to create one!')).toBeInTheDocument();
    });
  });

  it('should render error message when fetch fails', async () => {
    mockGetAllCampaigns.mockRejectedValue(new Error('Network error'));

    renderWithTheme(<CampaignList />);

    await waitFor(() => {
      expect(screen.getByText('Failed to load campaigns')).toBeInTheDocument();
    });
  });

  it('should open donation dialog when donate button is clicked', async () => {
    const mockCampaigns = [
      {
        publicKey: mockPublicKey,
        account: {
          creator: mockPublicKey,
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

    mockGetAllCampaigns.mockResolvedValue(mockCampaigns as any);

    renderWithTheme(<CampaignList />);

    await waitFor(() => {
      expect(screen.getByText('Donate')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Donate'));

    await waitFor(() => {
      expect(screen.getByText('Donate to Test Campaign')).toBeInTheDocument();
      expect(screen.getByText('Test Description')).toBeInTheDocument();
    });
  });

  it('should disable donate button for completed campaigns', async () => {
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

    mockGetAllCampaigns.mockResolvedValue(mockCampaigns as any);

    renderWithTheme(<CampaignList />);

    await waitFor(() => {
      expect(screen.getByText('Campaign Completed')).toBeInTheDocument();
    });
  });

  it('should disable donate button when wallet is not connected', async () => {
    mockUseWallet.mockReturnValue({
      publicKey: null,
      connected: false,
      connect: jest.fn(),
      disconnect: jest.fn(),
      signTransaction: jest.fn(),
      signAllTransactions: jest.fn(),
    });

    const mockCampaigns = [
      {
        publicKey: mockPublicKey,
        account: {
          creator: mockPublicKey,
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

    mockGetAllCampaigns.mockResolvedValue(mockCampaigns as any);

    renderWithTheme(<CampaignList />);

    await waitFor(() => {
      const donateButton = screen.getByText('Donate');
      expect(donateButton).toBeDisabled();
    });
  });
});
