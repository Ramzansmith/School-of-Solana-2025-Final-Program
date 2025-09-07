'use client'

import { useState, useEffect, useCallback } from 'react'
import { useProgram } from '@/lib/program'
import { useWallet } from '@solana/wallet-adapter-react'
import { hasUserCreatedCampaign } from '@/lib/gofundme-utils'
import { SystemProgram, PublicKey } from '@solana/web3.js'
import { BN } from '@coral-xyz/anchor'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, Plus, CheckCircle } from 'lucide-react'

export function CreateCampaign() {
  const { publicKey } = useWallet()
  const program = useProgram()
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    targetAmount: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [hasExistingCampaign, setHasExistingCampaign] = useState(false)
  const [checkingExisting, setCheckingExisting] = useState(true)

  const checkExistingCampaign = useCallback(async () => {
    if (!program || !publicKey) {
      setCheckingExisting(false)
      return
    }

    try {
      // First try to get the campaign PDA directly
      const [campaignPda] = PublicKey.findProgramAddressSync(
        [Buffer.from('campaign'), publicKey.toBuffer()],
        program.programId
      )

      try {
        // Try to fetch the account - if it exists, user already has a campaign
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (program.account as any).fetch(campaignPda)
        setHasExistingCampaign(true)
        console.log('✅ Campaign already exists for this wallet')
      } catch {
        // Account doesn't exist, so user can create a campaign
        setHasExistingCampaign(false)
        console.log('✅ No existing campaign found, user can create one')
      }
    } catch (error) {
      console.error('Error checking existing campaign:', error)
      // Fallback to the original method
      try {
        const hasCampaign = await hasUserCreatedCampaign(program, publicKey)
        setHasExistingCampaign(hasCampaign)
        console.log('✅ Fallback check result:', hasCampaign)
      } catch (fallbackError) {
        console.error('Fallback check also failed:', fallbackError)
        setHasExistingCampaign(false)
      }
    } finally {
      setCheckingExisting(false)
    }
  }, [program, publicKey])

  useEffect(() => {
    checkExistingCampaign()
  }, [checkExistingCampaign])

  const handleInputChange = (field: string) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [field]: event.target.value,
    }))
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    
    if (!publicKey) {
      setError('Please connect your wallet')
      return
    }
    
    if (!program) {
      setError('Program not available. Please connect your wallet and try again.')
      return
    }
    
    if (!program.methods) {
      setError('Program methods not available. Please refresh and try again.')
      return
    }

    if (hasExistingCampaign) {
      setError('You can only create one campaign per wallet')
      return
    }

    // Validation
    if (!formData.name.trim()) {
      setError('Campaign name is required')
      return
    }
    if (formData.name.length > 50) {
      setError('Campaign name must be 50 characters or less')
      return
    }
    if (!formData.description.trim()) {
      setError('Campaign description is required')
      return
    }
    if (formData.description.length > 400) {
      setError('Campaign description must be 400 characters or less')
      return
    }
    if (!formData.targetAmount || parseFloat(formData.targetAmount) <= 0) {
      setError('Please enter a valid target amount')
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(null)

    try {
      const targetAmount = parseFloat(formData.targetAmount)
      const lamports = new BN(Math.floor(targetAmount * 1e9)) // Convert SOL to lamports as BN

      // Generate campaign PDA
      const [campaignPda] = PublicKey.findProgramAddressSync(
        [Buffer.from('campaign'), publicKey.toBuffer()],
        program.programId
      )

      // Use the program's built-in transaction sending
      await program.methods
        .createCampaign(formData.name, formData.description, lamports)
        .accounts({
          campaign: campaignPda,
          creator: publicKey,
          systemProgram: SystemProgram.programId,
        })
        .rpc()

      setSuccess('Campaign created successfully!')
      setFormData({ name: '', description: '', targetAmount: '' })
      setHasExistingCampaign(true)
    } catch (err: unknown) {
      console.error('Error creating campaign:', err)
      
      // Check for specific error messages
      const errorMessage = err instanceof Error ? err.message : String(err)
      if (errorMessage.includes('already in use') || errorMessage.includes('custom program error: 0x0')) {
        setError('You already have a campaign created with this wallet. Each wallet can only create one campaign. Please check "My Campaigns" to view your existing campaign.')
        setHasExistingCampaign(true)
      } else if (errorMessage.includes('Name is too long')) {
        setError('Campaign name is too long. Maximum 50 characters allowed.')
      } else if (errorMessage.includes('Description is too long')) {
        setError('Campaign description is too long. Maximum 400 characters allowed.')
      } else if (errorMessage.includes('Invalid target amount')) {
        setError('Invalid target amount. Must be greater than 0.')
      } else {
        setError('Failed to create campaign. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  if (checkingExisting) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Checking existing campaigns...</span>
      </div>
    )
  }

  if (hasExistingCampaign) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <CheckCircle className="h-5 w-5 mr-2 text-green-500" />
            Campaign Already Created
          </CardTitle>
          <CardDescription>
            You have already created a campaign. Each wallet can only create one campaign.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            You can view and manage your campaign in the &quot;My Campaigns&quot; tab.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold">Create New Campaign</h2>
        <p className="text-muted-foreground">Start your crowdfunding campaign on Solana</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Plus className="h-5 w-5 mr-2" />
            Campaign Details
          </CardTitle>
          <CardDescription>
            Fill in the details for your crowdfunding campaign
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Campaign Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={handleInputChange('name')}
                placeholder="Enter your campaign name (max 50 characters)"
                maxLength={50}
                required
              />
              <p className="text-sm text-muted-foreground">
                {formData.name.length}/50 characters
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Campaign Description</Label>
              <textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Describe your campaign and why you need funding (max 400 characters)"
                maxLength={400}
                rows={4}
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                required
              />
              <p className="text-sm text-muted-foreground">
                {formData.description.length}/400 characters
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="targetAmount">Target Amount (SOL)</Label>
              <Input
                id="targetAmount"
                type="number"
                step="0.001"
                min="0"
                value={formData.targetAmount}
                onChange={handleInputChange('targetAmount')}
                placeholder="0.0"
                required
              />
              <p className="text-sm text-muted-foreground">
                Enter the amount you want to raise in SOL
              </p>
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {success && (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>{success}</AlertDescription>
              </Alert>
            )}

            <Button type="submit" disabled={loading || !publicKey} className="w-full">
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {!publicKey ? 'Connect Wallet to Create Campaign' : 'Create Campaign'}
            </Button>

            {!publicKey && (
              <p className="text-sm text-muted-foreground text-center">
                Please connect your wallet to create a campaign
              </p>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
