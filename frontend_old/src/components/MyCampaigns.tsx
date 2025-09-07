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
import { getUserCampaigns, formatSol, formatPercentage, Campaign } from '../utils/program';

const MyCampaigns: React.FC = () => {
  const { program } = useProgram();
  const { publicKey } = useWallet();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [withdrawDialogOpen, setWithdrawDialogOpen] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [updateData, setUpdateData] = useState({ name: '', description: '' });
  const [actionLoading, setActionLoading] = useState(false);

  const loadUserCampaigns = React.useCallback(async () => {
    if (!program || !publicKey) return;
    
    setLoading(true);
    setError(null);
    try {
      const userCampaigns = await getUserCampaigns(program, publicKey);
      setCampaigns(userCampaigns);
    } catch (err) {
      setError('Failed to load your campaigns');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [program, publicKey]);

  useEffect(() => {
    if (publicKey && program) {
      loadUserCampaigns();
    } else {
      setLoading(false);
    }
  }, [program, publicKey, loadUserCampaigns]);

  const handleUpdate = (campaign: Campaign) => {
    setSelectedCampaign(campaign);
    setUpdateData({
      name: campaign.account.name,
      description: campaign.account.description,
    });
    setUpdateDialogOpen(true);
  };

  const handleUpdateSubmit = async () => {
    if (!program || !publicKey || !selectedCampaign) return;

    setActionLoading(true);
    try {
      const [goFundMePDA] = getGoFundMePDA(selectedCampaign.account.creator, program.programId);

      const tx = await program.methods
        .updateGoFundMe(
          updateData.name.trim(),
          updateData.description.trim()
        )
        .accounts({
          goFundMe: goFundMePDA,
          creator: publicKey,
        })
        .rpc();

      console.log('Update transaction:', tx);
      setUpdateDialogOpen(false);
      setSelectedCampaign(null);
      loadUserCampaigns();
    } catch (err: any) {
      setError(err.message || 'Failed to update campaign');
    } finally {
      setActionLoading(false);
    }
  };

  const handleWithdraw = (campaign: Campaign) => {
    setSelectedCampaign(campaign);
    setWithdrawDialogOpen(true);
  };

  const handleWithdrawSubmit = async () => {
    if (!program || !publicKey || !selectedCampaign) return;

    setActionLoading(true);
    try {
      const [goFundMePDA] = getGoFundMePDA(selectedCampaign.account.creator, program.programId);
      const [vaultPDA] = getVaultPDA(selectedCampaign.account.creator, program.programId);

      const tx = await program.methods
        .withdraw()
        .accounts({
          goFundMe: goFundMePDA,
          vault: vaultPDA,
          creator: publicKey,
        })
        .rpc();

      console.log('Withdraw transaction:', tx);
      setWithdrawDialogOpen(false);
      setSelectedCampaign(null);
      loadUserCampaigns();
    } catch (err: any) {
      setError(err.message || 'Failed to withdraw funds');
    } finally {
      setActionLoading(false);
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

  if (!publicKey) {
    return (
      <Alert severity="info">
        Please connect your wallet to view your campaigns
      </Alert>
    );
  }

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
        My Campaigns
      </Typography>
      
      {campaigns.length === 0 ? (
        <Alert severity="info">
          You haven't created any campaigns yet. Create your first campaign to get started!
        </Alert>
      ) : (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
          {campaigns.map((campaign) => {
            const progress = (campaign.account.raisedAmount / campaign.account.targetAmount) * 100;
            const isCompleted = campaign.account.isCompleted;
            const canWithdraw = isCompleted && campaign.account.raisedAmount > 0;
            
            return (
              <Box key={campaign.publicKey.toString()} sx={{ width: { xs: '100%', md: 'calc(50% - 12px)' } }}>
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
                    <Box display="flex" gap={1}>
                      <Button
                        variant="outlined"
                        size="small"
                        disabled={isCompleted}
                        onClick={() => handleUpdate(campaign)}
                      >
                        Update
                      </Button>
                      <Button
                        variant="contained"
                        size="small"
                        disabled={!canWithdraw}
                        onClick={() => handleWithdraw(campaign)}
                        color="success"
                      >
                        Withdraw
                      </Button>
                    </Box>
                  </Box>
                </Card>
              </Box>
            );
          })}
        </Box>
      )}

      {/* Update Dialog */}
      <Dialog open={updateDialogOpen} onClose={() => setUpdateDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Update Campaign</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Campaign Name"
            fullWidth
            variant="outlined"
            value={updateData.name}
            onChange={(e) => setUpdateData(prev => ({ ...prev, name: e.target.value }))}
            inputProps={{ maxLength: 50 }}
            helperText={`${updateData.name.length}/50 characters`}
            sx={{ mb: 2 }}
          />
          <TextField
            margin="dense"
            label="Campaign Description"
            multiline
            rows={4}
            fullWidth
            variant="outlined"
            value={updateData.description}
            onChange={(e) => setUpdateData(prev => ({ ...prev, description: e.target.value }))}
            inputProps={{ maxLength: 400 }}
            helperText={`${updateData.description.length}/400 characters`}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUpdateDialogOpen(false)}>Cancel</Button>
          <Button 
            onClick={handleUpdateSubmit} 
            variant="contained"
            disabled={actionLoading}
          >
            {actionLoading ? 'Updating...' : 'Update'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Withdraw Dialog */}
      <Dialog open={withdrawDialogOpen} onClose={() => setWithdrawDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Withdraw Funds</DialogTitle>
        <DialogContent>
          <Typography variant="body1" sx={{ mb: 2 }}>
            Are you sure you want to withdraw all funds from "{selectedCampaign?.account.name}"?
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Amount to withdraw: {formatSol(selectedCampaign?.account.raisedAmount || 0)}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setWithdrawDialogOpen(false)}>Cancel</Button>
          <Button 
            onClick={handleWithdrawSubmit} 
            variant="contained"
            color="success"
            disabled={actionLoading}
          >
            {actionLoading ? 'Withdrawing...' : 'Withdraw'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default MyCampaigns;
