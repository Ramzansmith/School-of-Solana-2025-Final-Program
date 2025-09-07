# GoFundMe Solana - Deployment Guide

This guide covers deploying both the Solana program and the React frontend.

## Prerequisites

- Solana CLI tools installed
- Node.js 16+ and npm
- A Solana wallet with devnet SOL
- Vercel account (for frontend deployment)

## 1. Deploy the Solana Program

### Build the Program

```bash
cd gofundme_program
anchor build
```

### Deploy to Devnet

```bash
# Set cluster to devnet
solana config set --url devnet

# Deploy the program
anchor deploy --provider.cluster devnet
```

### Update Program ID

After deployment, update the program ID in:
- `gofundme_program/Anchor.toml`
- `gofundme_program/programs/gofundme_program/src/lib.rs`
- `frontend/src/context/ProgramContext.tsx`

## 2. Deploy the Frontend

### Build the Frontend

```bash
cd frontend
npm run build
```

### Deploy to Vercel

1. Install Vercel CLI:
```bash
npm install -g vercel
```

2. Deploy:
```bash
vercel --prod
```

### Environment Variables

Set these environment variables in Vercel:
- `REACT_APP_SOLANA_NETWORK=devnet`
- `REACT_APP_PROGRAM_ID=<your-program-id>`

## 3. Testing the Deployment

### Test Program Functions

1. Connect wallet to devnet
2. Create a test campaign
3. Make test donations
4. Verify withdrawals work

### Test Frontend

1. Visit your deployed frontend URL
2. Connect wallet
3. Test all functionality:
   - Campaign creation
   - Donations
   - Campaign management

## 4. Production Considerations

### Security

- Use mainnet for production
- Implement proper error handling
- Add rate limiting
- Validate all inputs

### Performance

- Optimize bundle size
- Implement caching
- Use CDN for static assets

### Monitoring

- Set up error tracking (Sentry)
- Monitor transaction success rates
- Track user engagement

## 5. Troubleshooting

### Common Issues

1. **Program deployment fails**: Check SOL balance and network connection
2. **Frontend build fails**: Ensure all dependencies are installed
3. **Wallet connection issues**: Verify wallet is on correct network

### Support

For issues and questions:
- Check the GitHub repository
- Review Solana documentation
- Join Solana Discord community
