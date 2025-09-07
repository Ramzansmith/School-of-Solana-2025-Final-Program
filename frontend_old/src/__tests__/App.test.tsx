import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../App';

// Mock all the external dependencies
jest.mock('@solana/wallet-adapter-react', () => ({
  useConnection: jest.fn(() => ({
    connection: {},
  })),
  useWallet: jest.fn(() => ({
    publicKey: null,
    connected: false,
    connect: jest.fn(),
    disconnect: jest.fn(),
    signTransaction: jest.fn(),
    signAllTransactions: jest.fn(),
  })),
  ConnectionProvider: ({ children }: { children: React.ReactNode }) => children,
  WalletProvider: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('@solana/wallet-adapter-react-ui', () => ({
  WalletModalProvider: ({ children }: { children: React.ReactNode }) => children,
  WalletMultiButton: () => <button>Connect Wallet</button>,
}));

jest.mock('../context/ProgramContext', () => ({
  useProgram: jest.fn(() => ({
    program: null,
    provider: null,
    programId: 'mock-program-id',
  })),
  ProgramProvider: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('../components/CampaignList', () => {
  return function MockCampaignList() {
    return <div>Campaign List Component</div>;
  };
});

jest.mock('../components/CreateCampaign', () => {
  return function MockCreateCampaign() {
    return <div>Create Campaign Component</div>;
  };
});

jest.mock('../components/MyCampaigns', () => {
  return function MockMyCampaigns() {
    return <div>My Campaigns Component</div>;
  };
});

describe('App Component', () => {
  it('should render the main app structure', () => {
    render(<App />);

    expect(screen.getByText('GoFundMe Solana')).toBeInTheDocument();
    expect(screen.getByText('Connect Wallet')).toBeInTheDocument();
    expect(screen.getByText('All Campaigns')).toBeInTheDocument();
    expect(screen.getByText('Create Campaign')).toBeInTheDocument();
    expect(screen.getByText('My Campaigns')).toBeInTheDocument();
  });

  it('should show Campaign List by default', () => {
    render(<App />);

    expect(screen.getByText('Campaign List Component')).toBeInTheDocument();
  });

  it('should switch to Create Campaign tab when clicked', () => {
    render(<App />);

    fireEvent.click(screen.getByText('Create Campaign'));

    expect(screen.getByText('Create Campaign Component')).toBeInTheDocument();
  });

  it('should switch to My Campaigns tab when clicked', () => {
    render(<App />);

    fireEvent.click(screen.getByText('My Campaigns'));

    expect(screen.getByText('My Campaigns Component')).toBeInTheDocument();
  });

  it('should switch back to All Campaigns tab when clicked', () => {
    render(<App />);

    // First switch to another tab
    fireEvent.click(screen.getByText('Create Campaign'));
    expect(screen.getByText('Create Campaign Component')).toBeInTheDocument();

    // Then switch back to All Campaigns
    fireEvent.click(screen.getByText('All Campaigns'));
    expect(screen.getByText('Campaign List Component')).toBeInTheDocument();
  });

  it('should highlight the active tab', () => {
    render(<App />);

    const allCampaignsTab = screen.getByText('All Campaigns');
    const createCampaignTab = screen.getByText('Create Campaign');

    // All Campaigns should be active by default
    expect(allCampaignsTab).toHaveStyle('color: rgb(25, 118, 210)'); // primary.main color

    // Click Create Campaign
    fireEvent.click(createCampaignTab);

    // Create Campaign should now be active
    expect(createCampaignTab).toHaveStyle('color: rgb(25, 118, 210)'); // primary.main color
  });

  it('should have proper navigation structure', () => {
    render(<App />);

    // Check that all navigation items are present
    const navigationItems = ['All Campaigns', 'Create Campaign', 'My Campaigns'];
    
    navigationItems.forEach(item => {
      expect(screen.getByText(item)).toBeInTheDocument();
    });
  });

  it('should render wallet connection button', () => {
    render(<App />);

    expect(screen.getByText('Connect Wallet')).toBeInTheDocument();
  });

  it('should have proper app title', () => {
    render(<App />);

    expect(screen.getByText('GoFundMe Solana')).toBeInTheDocument();
  });
});
