import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Alert,
  CircularProgress,
} from '@mui/material';
import { PublicKey } from '@solana/web3.js';
import { useProgram } from '../context/ProgramContext';
import { useWallet } from '@solana/wallet-adapter-react';
import { solToLamports, hasUserCreatedCampaign } from '../utils/program';

const CreateCampaign: React.FC = () => {
  const { program } = useProgram();
  const { publicKey } = useWallet();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    targetAmount: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [hasExistingCampaign, setHasExistingCampaign] = useState(false);
  const [checkingExisting, setCheckingExisting] = useState(true);

  const checkExistingCampaign = React.useCallback(async () => {
    if (!program || !publicKey) {
      setCheckingExisting(false);
      return;
    }

    try {
      const hasCampaign = await hasUserCreatedCampaign(program, publicKey);
      setHasExistingCampaign(hasCampaign);
    } catch (err) {
      console.error('Error checking existing campaign:', err);
    } finally {
      setCheckingExisting(false);
    }
  }, [program, publicKey]);

  React.useEffect(() => {
    checkExistingCampaign();
  }, [checkExistingCampaign]);

  const handleInputChange = (field: string) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [field]: event.target.value,
    }));
  };

  const validateForm = (): string | null => {
    if (!formData.name.trim()) {
      return 'Campaign name is required';
    }
    if (formData.name.length > 50) {
      return 'Campaign name must be 50 characters or less';
    }
    if (!formData.description.trim()) {
      return 'Campaign description is required';
    }
    if (formData.description.length > 400) {
      return 'Campaign description must be 400 characters or less';
    }
    if (!formData.targetAmount.trim()) {
      return 'Target amount is required';
    }
    const amount = parseFloat(formData.targetAmount);
    if (isNaN(amount) || amount <= 0) {
      return 'Target amount must be a positive number';
    }
    return null;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    
    if (!program || !publicKey) {
      setError('Please connect your wallet');
      return;
    }

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const targetAmountLamports = solToLamports(parseFloat(formData.targetAmount));
      
      const [goFundMePDA] = getGoFundMePDA(publicKey, program.programId);
      const [vaultPDA] = getVaultPDA(publicKey, program.programId);

      const tx = await program.methods
        .createGoFundMe(
          formData.name.trim(),
          formData.description.trim(),
          targetAmountLamports
        )
        .accounts({
          goFundMe: goFundMePDA,
          vault: vaultPDA,
          creator: publicKey,
        })
        .rpc();

      console.log('Campaign creation transaction:', tx);
      
      setSuccess('Campaign created successfully!');
      setFormData({ name: '', description: '', targetAmount: '' });
      setHasExistingCampaign(true);
    } catch (err: any) {
      console.error('Error creating campaign:', err);
      setError(err.message || 'Failed to create campaign');
    } finally {
      setLoading(false);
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

  if (checkingExisting) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
        <CircularProgress />
      </Box>
    );
  }

  if (hasExistingCampaign) {
    return (
      <Box>
        <Alert severity="info" sx={{ mb: 3 }}>
          You have already created a campaign. Each wallet can only create one campaign.
        </Alert>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Campaign Creation Rules
            </Typography>
            <Typography variant="body2" color="text.secondary">
              • Each wallet address can only create one campaign<br/>
              • Campaign names are limited to 50 characters<br/>
              • Descriptions are limited to 400 characters<br/>
              • Target amounts must be greater than 0 SOL<br/>
              • Campaigns automatically complete when the target is reached
            </Typography>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Create New Campaign
      </Typography>
      
      <Card>
        <CardContent>
          <form onSubmit={handleSubmit}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <TextField
                fullWidth
                label="Campaign Name"
                value={formData.name}
                onChange={handleInputChange('name')}
                placeholder="Enter your campaign name (max 50 characters)"
                inputProps={{ maxLength: 50 }}
                helperText={`${formData.name.length}/50 characters`}
                required
              />
              
              <TextField
                fullWidth
                multiline
                rows={4}
                label="Campaign Description"
                value={formData.description}
                onChange={handleInputChange('description')}
                placeholder="Describe your campaign and why you need funding (max 400 characters)"
                inputProps={{ maxLength: 400 }}
                helperText={`${formData.description.length}/400 characters`}
                required
              />
              
              <TextField
                fullWidth
                label="Target Amount (SOL)"
                type="number"
                value={formData.targetAmount}
                onChange={handleInputChange('targetAmount')}
                placeholder="0.0"
                inputProps={{ min: 0, step: 0.001 }}
                helperText="Enter the amount you want to raise in SOL"
                required
              />
              
              <Box>
                {error && (
                  <Alert severity="error" sx={{ mb: 2 }}>
                    {error}
                  </Alert>
                )}
                
                {success && (
                  <Alert severity="success" sx={{ mb: 2 }}>
                    {success}
                  </Alert>
                )}
                
                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  disabled={loading || !publicKey}
                  startIcon={loading ? <CircularProgress size={20} /> : null}
                >
                  {loading ? 'Creating Campaign...' : 'Create Campaign'}
                </Button>
                
                {!publicKey && (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    Please connect your wallet to create a campaign
                  </Typography>
                )}
              </Box>
            </Box>
          </form>
        </CardContent>
      </Card>
      
      <Card sx={{ mt: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Campaign Guidelines
          </Typography>
          <Typography variant="body2" color="text.secondary">
            • Be clear and honest about your funding needs<br/>
            • Provide detailed descriptions to help donors understand your cause<br/>
            • Set realistic target amounts<br/>
            • Remember that campaigns automatically complete when the target is reached<br/>
            • You can update your campaign details anytime before completion
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
};

export default CreateCampaign;
