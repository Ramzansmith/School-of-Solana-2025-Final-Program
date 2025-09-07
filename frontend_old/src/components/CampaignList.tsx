import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  LinearProgress,
  Chip,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
} from '@mui/material';
import { PublicKey } from '@solana/web3.js';
import { useProgram } from '../context/ProgramContext';
import { useWallet } from '@solana/wallet-adapter-react';
import { getAllCampaigns, formatSol, formatPercentage, solToLamports, Campaign } from '../utils/program';

const CampaignList: React.FC = () => {
  const { program } = useProgram();
  const { publicKey } = useWallet();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [donateDialogOpen, setDonateDialogOpen] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [donationAmount, setDonationAmount] = useState('');

  useEffect(() => {
    loadCampaigns();
  }, [program, loadCampaigns]);

  const loadCampaigns = React.useCallback(async () => {
    if (!program) return;
    
    setLoading(true);
    setError(null);
    try {
      const allCampaigns = await getAllCampaigns(program);
      setCampaigns(allCampaigns);
    } catch (err) {
      setError('Failed to load campaigns');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [program]);

  const handleDonate = (campaign: Campaign) => {
    setSelectedCampaign(campaign);
    setDonateDialogOpen(true);
    setDonationAmount('');
  };

  const handleDonateSubmit = async () => {
    if (!program || !publicKey || !selectedCampaign || !donationAmount) return;

    try {
      const amount = parseFloat(donationAmount);
      if (isNaN(amount) || amount <= 0) {
        setError('Please enter a valid donation amount');
        return;
      }

      const lamports = solToLamports(amount);
      const [goFundMePDA] = getGoFundMePDA(selectedCampaign.account.creator, program.programId);
      const [vaultPDA] = getVaultPDA(selectedCampaign.account.creator, program.programId);

      const tx = await program.methods
        .donate(lamports)
        .accounts({
          goFundMe: goFundMePDA,
          vault: vaultPDA,
          donor: publicKey,
        })
        .rpc();

      console.log('Donation transaction:', tx);
      setDonateDialogOpen(false);
      setSelectedCampaign(null);
      setDonationAmount('');
      loadCampaigns(); // Refresh campaigns
    } catch (err) {
      setError('Failed to make donation');
      console.error(err);
    }
  };

  const getGoFundMePDA = (creator: any, programId: any) => {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('go_fund_me'), creator.toBuffer()],
      programId
    );
  };

  const getVaultPDA = (creator: any, programId: any) => {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('vault'), creator.toBuffer()],
      programId
    );
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 2 }}>
        {error}
      </Alert>
    );
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        All Campaigns
      </Typography>
      
      {campaigns.length === 0 ? (
        <Typography variant="body1" color="text.secondary">
          No campaigns found. Be the first to create one!
        </Typography>
      ) : (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
          {campaigns.map((campaign) => {
            const progress = (campaign.account.raisedAmount / campaign.account.targetAmount) * 100;
            const isCompleted = campaign.account.isCompleted;
            
            return (
              <Box key={campaign.publicKey.toString()} sx={{ width: { xs: '100%', md: 'calc(50% - 12px)', lg: 'calc(33.333% - 16px)' } }}>
                <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                      <Typography variant="h6" component="h2" noWrap>
                        {campaign.account.name}
                      </Typography>
                      <Chip
                        label={isCompleted ? 'Completed' : 'Active'}
                        color={isCompleted ? 'success' : 'primary'}
                        size="small"
                      />
                    </Box>
                    
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {campaign.account.description}
                    </Typography>
                    
                    <Box mb={2}>
                      <Box display="flex" justifyContent="space-between" mb={1}>
                        <Typography variant="body2">
                          {formatSol(campaign.account.raisedAmount)} raised
                        </Typography>
                        <Typography variant="body2">
                          of {formatSol(campaign.account.targetAmount)}
                        </Typography>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={Math.min(progress, 100)}
                        sx={{ height: 8, borderRadius: 4 }}
                      />
                      <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
                        {formatPercentage(campaign.account.raisedAmount, campaign.account.targetAmount)}
                      </Typography>
                    </Box>
                    
                    <Typography variant="caption" color="text.secondary">
                      Created: {new Date(campaign.account.createdAt * 1000).toLocaleDateString()}
                    </Typography>
                  </CardContent>
                  
                  <Box p={2} pt={0}>
                    <Button
                      variant="contained"
                      fullWidth
                      disabled={isCompleted || !publicKey}
                      onClick={() => handleDonate(campaign)}
                    >
                      {isCompleted ? 'Campaign Completed' : 'Donate'}
                    </Button>
                  </Box>
                </Card>
              </Box>
            );
          })}
        </Box>
      )}

      {/* Donation Dialog */}
      <Dialog open={donateDialogOpen} onClose={() => setDonateDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Donate to {selectedCampaign?.account.name}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {selectedCampaign?.account.description}
          </Typography>
          <Box mb={2}>
            <Typography variant="body2">
              Raised: {formatSol(selectedCampaign?.account.raisedAmount || 0)} / {formatSol(selectedCampaign?.account.targetAmount || 0)}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Remaining: {formatSol((selectedCampaign?.account.targetAmount || 0) - (selectedCampaign?.account.raisedAmount || 0))}
            </Typography>
          </Box>
          <TextField
            autoFocus
            margin="dense"
            label="Donation Amount (SOL)"
            type="number"
            fullWidth
            variant="outlined"
            value={donationAmount}
            onChange={(e) => setDonationAmount(e.target.value)}
            inputProps={{ min: 0, step: 0.001 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDonateDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDonateSubmit} variant="contained">
            Donate
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default CampaignList;
