// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';

// Mock Solana Web3.js
jest.mock('@solana/web3.js', () => ({
  PublicKey: jest.fn().mockImplementation((key) => ({
    toString: () => key || 'mock-public-key',
    toBase58: () => key || 'mock-public-key',
    toBuffer: () => Buffer.from(key || 'mock-public-key'),
  })),
  Connection: jest.fn(),
  clusterApiUrl: jest.fn(() => 'https://api.devnet.solana.com'),
  LAMPORTS_PER_SOL: 1000000000,
}));

// Mock Anchor
jest.mock('@coral-xyz/anchor', () => ({
  Program: jest.fn().mockImplementation(() => ({
    methods: {
      createGoFundMe: jest.fn().mockReturnValue({
        accounts: jest.fn().mockReturnValue({
          rpc: jest.fn().mockResolvedValue('mock-transaction-signature'),
        }),
      }),
      donate: jest.fn().mockReturnValue({
        accounts: jest.fn().mockReturnValue({
          rpc: jest.fn().mockResolvedValue('mock-transaction-signature'),
        }),
      }),
      withdraw: jest.fn().mockReturnValue({
        accounts: jest.fn().mockReturnValue({
          rpc: jest.fn().mockResolvedValue('mock-transaction-signature'),
        }),
      }),
      updateGoFundMe: jest.fn().mockReturnValue({
        accounts: jest.fn().mockReturnValue({
          rpc: jest.fn().mockResolvedValue('mock-transaction-signature'),
        }),
      }),
    },
    account: {
      goFundMe: {
        all: jest.fn().mockResolvedValue([]),
        fetchNullable: jest.fn().mockResolvedValue(null),
      },
    },
    programId: 'mock-program-id',
  })),
  AnchorProvider: jest.fn().mockImplementation(() => ({
    connection: {},
    wallet: {},
  })),
}));

// Mock Solana Wallet Adapter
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

// Mock Material-UI components for testing
jest.mock('@mui/material', () => ({
  ...jest.requireActual('@mui/material'),
  useMediaQuery: jest.fn(() => false),
}));

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(), // deprecated
    removeListener: jest.fn(), // deprecated
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// Mock ResizeObserver
global.ResizeObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));