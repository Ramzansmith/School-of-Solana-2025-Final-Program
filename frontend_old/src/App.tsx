import React from 'react';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base';
import { PhantomWalletAdapter, SolflareWalletAdapter } from '@solana/wallet-adapter-wallets';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { clusterApiUrl } from '@solana/web3.js';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { Container, AppBar, Toolbar, Typography, Box } from '@mui/material';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';

// Import components
import CampaignList from './components/CampaignList';
import CreateCampaign from './components/CreateCampaign';
import MyCampaigns from './components/MyCampaigns';
import { ProgramProvider } from './context/ProgramContext';

// Import styles
import '@solana/wallet-adapter-react-ui/styles.css';

// Default styles that can be overridden by your app
require('@solana/wallet-adapter-react-ui/styles.css');

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
});

function App() {
  // The network can be set to 'devnet', 'testnet', or 'mainnet-beta'
  const network = WalletAdapterNetwork.Devnet;

  // You can also provide a custom RPC endpoint
  const endpoint = React.useMemo(() => clusterApiUrl(network), [network]);

  const wallets = React.useMemo(
    () => [
      new PhantomWalletAdapter(),
      new SolflareWalletAdapter(),
    ],
    []
  );

  const [activeTab, setActiveTab] = React.useState(0);


  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <ProgramProvider>
            <ThemeProvider theme={theme}>
              <CssBaseline />
              <Box sx={{ flexGrow: 1 }}>
                <AppBar position="static">
                  <Toolbar>
                    <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
                      GoFundMe Solana
                    </Typography>
                    <WalletMultiButton />
                  </Toolbar>
                </AppBar>
                
                <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
                  <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
                    <Box sx={{ display: 'flex', gap: 2 }}>
                      <Typography
                        variant="h6"
                        onClick={() => setActiveTab(0)}
                        sx={{
                          cursor: 'pointer',
                          color: activeTab === 0 ? 'primary.main' : 'text.secondary',
                          borderBottom: activeTab === 0 ? 2 : 0,
                          borderColor: 'primary.main',
                          pb: 1,
                        }}
                      >
                        All Campaigns
                      </Typography>
                      <Typography
                        variant="h6"
                        onClick={() => setActiveTab(1)}
                        sx={{
                          cursor: 'pointer',
                          color: activeTab === 1 ? 'primary.main' : 'text.secondary',
                          borderBottom: activeTab === 1 ? 2 : 0,
                          borderColor: 'primary.main',
                          pb: 1,
                        }}
                      >
                        Create Campaign
                      </Typography>
                      <Typography
                        variant="h6"
                        onClick={() => setActiveTab(2)}
                        sx={{
                          cursor: 'pointer',
                          color: activeTab === 2 ? 'primary.main' : 'text.secondary',
                          borderBottom: activeTab === 2 ? 2 : 0,
                          borderColor: 'primary.main',
                          pb: 1,
                        }}
                      >
                        My Campaigns
                      </Typography>
                    </Box>
                  </Box>

                  {activeTab === 0 && <CampaignList />}
                  {activeTab === 1 && <CreateCampaign />}
                  {activeTab === 2 && <MyCampaigns />}
                </Container>
              </Box>
            </ThemeProvider>
          </ProgramProvider>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}

export default App;