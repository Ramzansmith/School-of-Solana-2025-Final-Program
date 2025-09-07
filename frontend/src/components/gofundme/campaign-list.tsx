'use client'

import { useState, useEffect, useCallback } from 'react'
import { useProgram } from '@/lib/program'
import { getAllCampaigns, formatSol, formatPercentage, Campaign } from '@/lib/gofundme-utils'
import { SystemProgram, PublicKey } from '@solana/web3.js'
import { BN } from '@coral-xyz/anchor'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Loader2, Heart } from 'lucide-react'

export function CampaignList() {
  const program = useProgram()
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const [donateDialogOpen, setDonateDialogOpen] = useState(false)
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null)
  const [donationAmount, setDonationAmount] = useState('')
  const [donating, setDonating] = useState(false)

  const loadCampaigns = useCallback(async () => {
    if (!program) return
    
    setLoading(true)
    try {
      const allCampaigns = await getAllCampaigns(program)
      setCampaigns(allCampaigns)
    } catch (error) {
      console.error('Error loading campaigns:', error)
    } finally {
      setLoading(false)
    }
  }, [program])

  useEffect(() => {
    loadCampaigns()
  }, [loadCampaigns])

  const handleDonate = (campaign: Campaign) => {
    setSelectedCampaign(campaign)
    setDonateDialogOpen(true)
  }

  const handleDonateSubmit = async () => {
    if (!program || !selectedCampaign || !donationAmount) return

    setDonating(true)
    try {
      const amount = parseFloat(donationAmount)
      if (amount <= 0) {
        alert('Please enter a valid donation amount')
        return
      }

      // Convert SOL to lamports
      const lamports = new BN(Math.floor(amount * 1e9))
      
      // Use the program's built-in transaction sending
      await program.methods
        .donate(lamports)
        .accounts({
          campaign: selectedCampaign.publicKey,
          donor: program.provider.publicKey!,
          systemProgram: SystemProgram.programId,
        })
        .rpc()

      alert('Donation successful!')
      setDonateDialogOpen(false)
      setDonationAmount('')
      loadCampaigns() // Refresh campaigns
    } catch (error: unknown) {
      console.error('Error donating:', error)
      
      // Check for specific error messages
      const errorMessage = error instanceof Error ? error.message : String(error)
      if (errorMessage.includes('Insufficient funds')) {
        alert('Insufficient funds. Please check your wallet balance.')
      } else if (errorMessage.includes('Campaign completed')) {
        alert('This campaign is already completed and no longer accepting donations.')
      } else if (errorMessage.includes('Invalid donation amount')) {
        alert('Invalid donation amount. Please enter a valid amount.')
      } else {
        alert('Failed to donate. Please try again.')
      }
    } finally {
      setDonating(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading campaigns...</span>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold">All Campaigns</h2>
        <p className="text-muted-foreground">Support campaigns that matter to you</p>
      </div>

      {campaigns.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center">
            <Heart className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No campaigns found. Be the first to create one!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {campaigns.map((campaign) => {
            const progress = (campaign.account.raisedAmount / campaign.account.targetAmount) * 100
            const isCompleted = campaign.account.isCompleted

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
                  
                  <div className="mt-auto pt-4">
                    <Button 
                      onClick={() => handleDonate(campaign)}
                      disabled={isCompleted}
                      className="w-full"
                    >
                      {isCompleted ? 'Campaign Completed' : 'Donate'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Donation Dialog */}
      <Dialog open={donateDialogOpen} onOpenChange={setDonateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Donate to {selectedCampaign?.account.name}</DialogTitle>
            <DialogDescription>
              {selectedCampaign?.account.description}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Raised</p>
                <p className="font-semibold">{selectedCampaign && formatSol(selectedCampaign.account.raisedAmount)} SOL</p>
              </div>
              <div>
                <p className="text-muted-foreground">Target</p>
                <p className="font-semibold">{selectedCampaign && formatSol(selectedCampaign.account.targetAmount)} SOL</p>
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="donation-amount">Donation Amount (SOL)</Label>
              <Input
                id="donation-amount"
                type="number"
                step="0.001"
                min="0"
                value={donationAmount}
                onChange={(e) => setDonationAmount(e.target.value)}
                placeholder="0.0"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setDonateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleDonateSubmit} disabled={donating}>
              {donating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Donate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
