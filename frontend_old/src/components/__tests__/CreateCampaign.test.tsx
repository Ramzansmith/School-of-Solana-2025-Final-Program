import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CreateCampaign from '../CreateCampaign';
import { useProgram } from '../../context/ProgramContext';
import { useWallet } from '@solana/wallet-adapter-react';
import { hasUserCreatedCampaign } from '../../utils/program';

// Mock the hooks
jest.mock('../../context/ProgramContext');
jest.mock('@solana/wallet-adapter-react');
jest.mock('../../utils/program');

const mockUseProgram = useProgram as jest.MockedFunction<typeof useProgram>;
const mockUseWallet = useWallet as jest.MockedFunction<typeof useWallet>;
const mockHasUserCreatedCampaign = hasUserCreatedCampaign as jest.MockedFunction<typeof hasUserCreatedCampaign>;

const theme = createTheme();

const renderWithTheme = (component: React.ReactElement) => {
  return render(
    <ThemeProvider theme={theme}>
      {component}
    </ThemeProvider>
  );
};

describe('CreateCampaign Component', () => {
  const mockProgram = {
    methods: {
      createGoFundMe: jest.fn().mockReturnValue({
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

  it('should render create campaign form when user has not created campaign', async () => {
    mockHasUserCreatedCampaign.mockResolvedValue(false);

    renderWithTheme(<CreateCampaign />);

    await waitFor(() => {
      expect(screen.getByText('Create New Campaign')).toBeInTheDocument();
      expect(screen.getByLabelText('Campaign Name')).toBeInTheDocument();
      expect(screen.getByLabelText('Campaign Description')).toBeInTheDocument();
      expect(screen.getByLabelText('Target Amount (SOL)')).toBeInTheDocument();
    });
  });

  it('should show existing campaign message when user has already created campaign', async () => {
    mockHasUserCreatedCampaign.mockResolvedValue(true);

    renderWithTheme(<CreateCampaign />);

    await waitFor(() => {
      expect(screen.getByText('You have already created a campaign. Each wallet can only create one campaign.')).toBeInTheDocument();
    });
  });

  it('should validate form inputs', async () => {
    mockHasUserCreatedCampaign.mockResolvedValue(false);

    renderWithTheme(<CreateCampaign />);

    await waitFor(() => {
      expect(screen.getByText('Create Campaign')).toBeInTheDocument();
    });

    // Try to submit empty form
    fireEvent.click(screen.getByText('Create Campaign'));

    await waitFor(() => {
      expect(screen.getByText('Campaign name is required')).toBeInTheDocument();
    });
  });

  it('should validate name length', async () => {
    mockHasUserCreatedCampaign.mockResolvedValue(false);

    renderWithTheme(<CreateCampaign />);

    await waitFor(() => {
      expect(screen.getByLabelText('Campaign Name')).toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText('Campaign Name');
    const descriptionInput = screen.getByLabelText('Campaign Description');
    const amountInput = screen.getByLabelText('Target Amount (SOL)');

    // Enter long name
    fireEvent.change(nameInput, { target: { value: 'a'.repeat(51) } });
    fireEvent.change(descriptionInput, { target: { value: 'Valid description' } });
    fireEvent.change(amountInput, { target: { value: '1' } });

    fireEvent.click(screen.getByText('Create Campaign'));

    await waitFor(() => {
      expect(screen.getByText('Campaign name must be 50 characters or less')).toBeInTheDocument();
    });
  });

  it('should validate description length', async () => {
    mockHasUserCreatedCampaign.mockResolvedValue(false);

    renderWithTheme(<CreateCampaign />);

    await waitFor(() => {
      expect(screen.getByLabelText('Campaign Description')).toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText('Campaign Name');
    const descriptionInput = screen.getByLabelText('Campaign Description');
    const amountInput = screen.getByLabelText('Target Amount (SOL)');

    // Enter long description
    fireEvent.change(nameInput, { target: { value: 'Valid name' } });
    fireEvent.change(descriptionInput, { target: { value: 'a'.repeat(401) } });
    fireEvent.change(amountInput, { target: { value: '1' } });

    fireEvent.click(screen.getByText('Create Campaign'));

    await waitFor(() => {
      expect(screen.getByText('Campaign description must be 400 characters or less')).toBeInTheDocument();
    });
  });

  it('should validate target amount', async () => {
    mockHasUserCreatedCampaign.mockResolvedValue(false);

    renderWithTheme(<CreateCampaign />);

    await waitFor(() => {
      expect(screen.getByLabelText('Target Amount (SOL)')).toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText('Campaign Name');
    const descriptionInput = screen.getByLabelText('Campaign Description');
    const amountInput = screen.getByLabelText('Target Amount (SOL)');

    // Enter invalid amount
    fireEvent.change(nameInput, { target: { value: 'Valid name' } });
    fireEvent.change(descriptionInput, { target: { value: 'Valid description' } });
    fireEvent.change(amountInput, { target: { value: '0' } });

    fireEvent.click(screen.getByText('Create Campaign'));

    await waitFor(() => {
      expect(screen.getByText('Target amount must be a positive number')).toBeInTheDocument();
    });
  });

  it('should show wallet connection message when not connected', async () => {
    mockUseWallet.mockReturnValue({
      publicKey: null,
      connected: false,
      connect: jest.fn(),
      disconnect: jest.fn(),
      signTransaction: jest.fn(),
      signAllTransactions: jest.fn(),
    });

    mockHasUserCreatedCampaign.mockResolvedValue(false);

    renderWithTheme(<CreateCampaign />);

    await waitFor(() => {
      expect(screen.getByText('Please connect your wallet to create a campaign')).toBeInTheDocument();
    });
  });

  it('should show character count for name and description', async () => {
    mockHasUserCreatedCampaign.mockResolvedValue(false);

    renderWithTheme(<CreateCampaign />);

    await waitFor(() => {
      expect(screen.getByLabelText('Campaign Name')).toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText('Campaign Name');
    const descriptionInput = screen.getByLabelText('Campaign Description');

    fireEvent.change(nameInput, { target: { value: 'Test' } });
    fireEvent.change(descriptionInput, { target: { value: 'Test description' } });

    expect(screen.getByText('4/50 characters')).toBeInTheDocument();
    expect(screen.getByText('15/400 characters')).toBeInTheDocument();
  });

  it('should show campaign guidelines', async () => {
    mockHasUserCreatedCampaign.mockResolvedValue(false);

    renderWithTheme(<CreateCampaign />);

    await waitFor(() => {
      expect(screen.getByText('Campaign Guidelines')).toBeInTheDocument();
      expect(screen.getByText(/Be clear and honest about your funding needs/)).toBeInTheDocument();
    });
  });
});
