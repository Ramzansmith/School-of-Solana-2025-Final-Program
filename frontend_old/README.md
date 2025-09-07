# GoFundMe Solana Frontend

A modern React frontend for the GoFundMe Solana program, built with TypeScript, Material-UI, and Solana wallet integration.

## Features

- **Wallet Connection**: Connect with Phantom, Solflare, and other Solana wallets
- **Campaign Creation**: Create fundraising campaigns with custom names, descriptions, and target amounts
- **Campaign Discovery**: Browse and discover all active campaigns
- **Donation System**: Donate SOL to campaigns with overfunding protection
- **Campaign Management**: Update campaign details and withdraw funds from completed campaigns
- **Real-time Updates**: Live progress tracking and campaign status updates
- **Responsive Design**: Mobile-friendly interface built with Material-UI

## Technology Stack

- **React 18** with TypeScript
- **Material-UI (MUI)** for modern UI components
- **Solana Web3.js** for blockchain interactions
- **Anchor Framework** for program integration
- **Solana Wallet Adapter** for wallet connectivity

## Getting Started

### Prerequisites

- Node.js 16+ and npm
- Solana CLI tools
- A Solana wallet (Phantom, Solflare, etc.)

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm start
```

3. Open [http://localhost:3000](http://localhost:3000) to view the application

### Building for Production

```bash
npm run build
```

This builds the app for production to the `build` folder.

## Usage

### Connecting Your Wallet

1. Click the "Select Wallet" button in the top-right corner
2. Choose your preferred wallet (Phantom, Solflare, etc.)
3. Approve the connection in your wallet

### Creating a Campaign

1. Navigate to the "Create Campaign" tab
2. Fill in your campaign details:
   - **Name**: Campaign title (max 50 characters)
   - **Description**: Detailed description (max 400 characters)
   - **Target Amount**: Funding goal in SOL
3. Click "Create Campaign" and approve the transaction

### Donating to Campaigns

1. Browse campaigns in the "All Campaigns" tab
2. Click "Donate" on any active campaign
3. Enter your donation amount in SOL
4. Approve the transaction in your wallet

### Managing Your Campaigns

1. Go to the "My Campaigns" tab
2. View your campaign progress and statistics
3. Update campaign details (name/description) if needed
4. Withdraw funds once your campaign is completed

## Program Features

- **One Campaign Per Wallet**: Each wallet can only create one campaign
- **Overfunding Protection**: Donations exceeding the target are automatically rejected
- **Automatic Completion**: Campaigns automatically complete when the target is reached
- **Secure Withdrawals**: Only campaign creators can withdraw funds from completed campaigns
- **Event Logging**: All transactions are logged on-chain for transparency

## Network Configuration

The application is configured to work with Solana Devnet by default. To change networks:

1. Update the `network` variable in `src/App.tsx`
2. Available options: `WalletAdapterNetwork.Devnet`, `WalletAdapterNetwork.Testnet`, `WalletAdapterNetwork.Mainnet`

## Troubleshooting

### Common Issues

1. **Wallet Connection Failed**: Ensure your wallet is unlocked and supports Solana
2. **Transaction Failed**: Check your SOL balance and network connection
3. **Campaign Creation Failed**: Verify you haven't already created a campaign with this wallet

### Development Tips

- Use Solana Devnet for testing (free SOL available via faucet)
- Check browser console for detailed error messages
- Ensure your wallet is connected before performing transactions

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.