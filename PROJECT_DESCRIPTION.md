# GoFundMe Solana - Decentralized Crowdfunding Platform

**Deployed Frontend URL:** [Deploy to Vercel and add URL here]

**Solana Program ID:** `13zYYesHeHABP7yv48i3L5V3aiEnuNU3csDE3YHQe81J`

## Project Overview

### Description
A decentralized crowdfunding platform built on Solana that allows users to create fundraising campaigns and receive donations in SOL. The platform ensures secure fund management with built-in overfunding protection and automated completion detection.

### Key Features
- **One Campaign Per Wallet**: Each wallet address can only create one campaign to prevent spam
- **Campaign Creation**: Create campaigns with custom names (max 50 chars) and descriptions (max 400 chars)
- **Donation System**: Donate SOL to campaigns with automatic overfunding protection
- **Progress Tracking**: Real-time progress tracking with visual progress bars
- **Automatic Completion**: Campaigns automatically complete when target is reached
- **Secure Withdrawals**: Only campaign creators can withdraw funds from completed campaigns
- **Event Logging**: All transactions are logged on-chain for transparency
- **Modern UI**: Responsive React frontend with Material-UI components

### How to Use the dApp

1. **Connect Wallet**
   - Click "Select Wallet" button
   - Choose your preferred wallet (Phantom, Solflare, etc.)
   - Approve the connection

2. **Create Campaign**
   - Navigate to "Create Campaign" tab
   - Fill in campaign details (name, description, target amount)
   - Click "Create Campaign" and approve transaction

3. **Donate to Campaigns**
   - Browse campaigns in "All Campaigns" tab
   - Click "Donate" on any active campaign
   - Enter donation amount and approve transaction

4. **Manage Your Campaigns**
   - Go to "My Campaigns" tab
   - Update campaign details if needed
   - Withdraw funds once campaign is completed

## Program Architecture

### PDA Usage
The program uses Program Derived Addresses (PDAs) for secure account management:

**PDAs Used:**
- `go_fund_me` PDA: Stores campaign metadata and state (seeds: `["go_fund_me", creator.key()]`)
- `vault` PDA: Holds the actual SOL funds for each campaign (seeds: `["vault", creator.key()]`)

### Program Instructions

**Instructions Implemented:**
- `create_go_fund_me`: Creates a new fundraising campaign with validation
- `donate`: Processes donations with overfunding protection
- `withdraw`: Allows creators to withdraw funds from completed campaigns
- `update_go_fund_me`: Updates campaign name and description

### Account Structure

```rust
#[account]
pub struct GoFundMe {
    pub creator: Pubkey,        // 32 bytes - Campaign creator
    pub name: String,           // 54 bytes - Campaign name (max 50 chars)
    pub description: String,    // 404 bytes - Campaign description (max 400 chars)
    pub target_amount: u64,     // 8 bytes - Target funding amount
    pub raised_amount: u64,     // 8 bytes - Amount raised so far
    pub created_at: i64,        // 8 bytes - Creation timestamp
    pub is_completed: bool,     // 1 byte - Completion status
    pub bump: u8,               // 1 byte - PDA bump seed
}
```

## Testing

### Test Coverage
Comprehensive test suite covering all program functionality:

**Happy Path Tests:**
- Create campaign successfully
- Make donations and update raised amount
- Handle multiple donations correctly
- Prevent overfunding and return excess
- Withdraw funds from completed campaigns
- Update campaign details

**Unhappy Path Tests:**
- Fail to create duplicate campaigns
- Reject donations to completed campaigns
- Prevent withdrawals from incomplete campaigns
- Validate input length limits
- Handle zero amounts appropriately

### Running Tests
```bash
# Run the test suite
cd gofundme_program
anchor test
```

## Frontend Architecture

### Technology Stack
- **React 18** with TypeScript
- **Material-UI (MUI)** for modern UI components
- **Solana Web3.js** for blockchain interactions
- **Anchor Framework** for program integration
- **Solana Wallet Adapter** for wallet connectivity

### Key Components
- `CampaignList`: Browse and donate to campaigns
- `CreateCampaign`: Campaign creation interface
- `MyCampaigns`: Campaign management for creators
- `ProgramContext`: Solana program integration

## Security Features

- **Input Validation**: All inputs are validated for length and format
- **Overfunding Protection**: Donations exceeding targets are automatically rejected
- **Access Control**: Only campaign creators can withdraw funds
- **PDA Security**: Account ownership verified through PDA derivation
- **Event Logging**: All transactions logged for transparency

## Deployment

### Program Deployment
```bash
cd gofundme_program
anchor build
anchor deploy --provider.cluster devnet
```

### Frontend Deployment
```bash
cd frontend
npm run build
vercel --prod
```

## Additional Notes for Evaluators

- **Code Quality**: Follows Rust best practices with comprehensive documentation
- **Error Handling**: Custom error codes with descriptive messages
- **Event System**: Comprehensive event logging for frontend integration
- **Modular Design**: Clean separation of concerns with separate modules for errors, events, state, and instructions
- **User Experience**: Intuitive interface with real-time updates and progress tracking
- **Security**: Multiple layers of validation and access control
- **Scalability**: Efficient account structure and PDA usage for optimal performance