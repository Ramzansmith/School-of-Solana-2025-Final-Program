'use client'

import { useState, useEffect, useCallback } from 'react'
import { useProgram } from '@/lib/program'
import { useWallet } from '@solana/wallet-adapter-react'
import { getUserCampaigns, formatSol, formatPercentage, Campaign } from '@/lib/gofundme-utils'
import { SystemProgram, PublicKey } from '@solana/web3.js'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, Edit, DollarSign, CheckCircle, AlertCircle } from 'lucide-react'

export function MyCampaigns() {
  const { publicKey } = useWallet()
  const program = useProgram()
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false)
  const [withdrawDialogOpen, setWithdrawDialogOpen] = useState(false)
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null)
  const [updateData, setUpdateData] = useState({ name: '', description: '' })
  const [actionLoading, setActionLoading] = useState(false)

  const loadUserCampaigns = useCallback(async () => {
    if (!program || !publicKey) return
    
    setLoading(true)
    setError(null)
    try {
      const userCampaigns = await getUserCampaigns(program, publicKey)
      setCampaigns(userCampaigns)
    } catch (err) {
      setError('Failed to load your campaigns')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [program, publicKey])

  useEffect(() => {
    if (publicKey && program) {
      loadUserCampaigns()
    } else {
      setLoading(false)
    }
  }, [program, publicKey, loadUserCampaigns])

  const handleUpdate = (campaign: Campaign) => {
    setSelectedCampaign(campaign)
    setUpdateData({
      name: campaign.account.name,
      description: campaign.account.description,
    })
    setUpdateDialogOpen(true)
  }

  const handleWithdraw = (campaign: Campaign) => {
    setSelectedCampaign(campaign)
    setWithdrawDialogOpen(true)
  }

  const handleUpdateSubmit = async () => {
    if (!program || !selectedCampaign) return

    setActionLoading(true)
    try {
      // Use the program's built-in transaction sending
      await program.methods
        .updateCampaign(updateData.name, updateData.description)
        .accounts({
          campaign: selectedCampaign.publicKey,
          creator: program.provider.publicKey!,
        })
        .rpc()

      alert('Campaign updated successfully!')
      setUpdateDialogOpen(false)
      loadUserCampaigns()
    } catch (err: unknown) {
      console.error('Error updating campaign:', err)
      
      // Check for specific error messages
      const errorMessage = err instanceof Error ? err.message : String(err)
      if (errorMessage.includes('Name is too long')) {
        alert('Campaign name is too long. Maximum 50 characters allowed.')
      } else if (errorMessage.includes('Description is too long')) {
        alert('Campaign description is too long. Maximum 400 characters allowed.')
      } else {
        alert('Failed to update campaign. Please try again.')
      }
    } finally {
      setActionLoading(false)
    }
  }

  const handleWithdrawSubmit = async () => {
    if (!program || !selectedCampaign) return

    setActionLoading(true)
    try {
      // Use the program's built-in transaction sending
      await program.methods
        .withdraw()
        .accounts({
          campaign: selectedCampaign.publicKey,
          creator: program.provider.publicKey!,
          systemProgram: SystemProgram.programId,
        })
        .rpc()

      alert('Funds withdrawn successfully!')
      setWithdrawDialogOpen(false)
      loadUserCampaigns()
    } catch (err: unknown) {
      console.error('Error withdrawing funds:', err)
      
      // Check for specific error messages
      const errorMessage = err instanceof Error ? err.message : String(err)
      if (errorMessage.includes('Campaign not completed')) {
        alert('Campaign is not completed yet. You can only withdraw funds when the target is reached.')
      } else if (errorMessage.includes('No funds to withdraw')) {
        alert('No funds available to withdraw.')
      } else if (errorMessage.includes('Insufficient funds')) {
        alert('Insufficient funds in the campaign vault.')
      } else {
        alert('Failed to withdraw funds. Please try again.')
      }
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading your campaigns...</span>
      </div>
    )
  }

  if (!publicKey) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">Please connect your wallet to view your campaigns</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold">My Campaigns</h2>
        <p className="text-muted-foreground">Manage your crowdfunding campaigns</p>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {campaigns.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center">
            <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">You haven&apos;t created any campaigns yet. Create your first campaign to get started!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {campaigns.map((campaign) => {
            const progress = (campaign.account.raisedAmount / campaign.account.targetAmount) * 100
            const isCompleted = campaign.account.isCompleted
            const canWithdraw = isCompleted && campaign.account.raisedAmount > 0

            return (
              <Card key={campaign.publicKey.toString()} className="h-full flex flex-col">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-lg line-clamp-2">{campaign.account.name}</CardTitle>
                    {isCompleted && (
                      <Badge variant="secondary" className="ml-2">Completed</Badge>
                    )}
                  </div>
                  <CardDescription className="line-clamp-3">
                    {campaign.account.description}
                  </CardDescription>
                </CardHeader>
                
                <CardContent className="flex-1 flex flex-col">
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm mb-2">
                        <span>Progress</span>
                        <span>{formatPercentage(campaign.account.raisedAmount, campaign.account.targetAmount)}%</span>
                      </div>
                      <Progress value={progress} className="h-2" />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Raised</p>
                        <p className="font-semibold">{formatSol(campaign.account.raisedAmount)} SOL</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Target</p>
                        <p className="font-semibold">{formatSol(campaign.account.targetAmount)} SOL</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-auto pt-4 space-y-2">
                    <Button 
                      onClick={() => handleUpdate(campaign)}
                      variant="outline"
                      className="w-full"
                    >
                      <Edit className="mr-2 h-4 w-4" />
                      Update
                    </Button>
                    
                    {canWithdraw && (
                      <Button 
                        onClick={() => handleWithdraw(campaign)}
                        className="w-full"
                      >
                        <DollarSign className="mr-2 h-4 w-4" />
                        Withdraw Funds
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Update Dialog */}
      <Dialog open={updateDialogOpen} onOpenChange={setUpdateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Campaign</DialogTitle>
            <DialogDescription>
              Update your campaign details
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="update-name">Campaign Name</Label>
              <Input
                id="update-name"
                value={updateData.name}
                onChange={(e) => setUpdateData(prev => ({ ...prev, name: e.target.value }))}
                maxLength={50}
              />
              <p className="text-sm text-muted-foreground">
                {updateData.name.length}/50 characters
              </p>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="update-description">Description</Label>
              <textarea
                id="update-description"
                value={updateData.description}
                onChange={(e) => setUpdateData(prev => ({ ...prev, description: e.target.value }))}
                maxLength={400}
                rows={4}
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              />
              <p className="text-sm text-muted-foreground">
                {updateData.description.length}/400 characters
              </p>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setUpdateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateSubmit} disabled={actionLoading}>
              {actionLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Update Campaign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Withdraw Dialog */}
      <Dialog open={withdrawDialogOpen} onOpenChange={setWithdrawDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Withdraw Funds</DialogTitle>
            <DialogDescription>
              Withdraw the raised funds from your completed campaign
            </DialogDescription>
          </DialogHeader>
          
          {selectedCampaign && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Campaign</p>
                  <p className="font-semibold">{selectedCampaign.account.name}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Amount to Withdraw</p>
                  <p className="font-semibold">{formatSol(selectedCampaign.account.raisedAmount)} SOL</p>
                </div>
              </div>
              
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  This will withdraw all raised funds to your wallet. This action cannot be undone.
                </AlertDescription>
              </Alert>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setWithdrawDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleWithdrawSubmit} disabled={actionLoading}>
              {actionLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Withdraw Funds
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
