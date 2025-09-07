'use client'

import { useWallet } from '@solana/wallet-adapter-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CampaignList } from './campaign-list'
import { CreateCampaign } from './create-campaign'
import { MyCampaigns } from './my-campaigns'

export function GoFundMeDashboard() {
  const { connected } = useWallet()

  if (!connected) {
    return (
      <div className="max-w-4xl mx-auto py-6 sm:px-6 lg:px-8 text-center">
        <Card>
          <CardHeader>
            <CardTitle>Welcome to GoFundMe on Solana</CardTitle>
            <CardDescription>
              Connect your wallet to start creating and supporting campaigns
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Please connect your wallet to access the GoFundMe platform
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight">GoFundMe on Solana</h1>
        <p className="mt-2 text-lg text-muted-foreground">
          Create and support crowdfunding campaigns on the Solana blockchain
        </p>
      </div>

      <Tabs defaultValue="campaigns" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="campaigns">All Campaigns</TabsTrigger>
          <TabsTrigger value="create">Create Campaign</TabsTrigger>
          <TabsTrigger value="my-campaigns">My Campaigns</TabsTrigger>
        </TabsList>
        
        <TabsContent value="campaigns" className="mt-6">
          <CampaignList />
        </TabsContent>
        
        <TabsContent value="create" className="mt-6">
          <CreateCampaign />
        </TabsContent>
        
        <TabsContent value="my-campaigns" className="mt-6">
          <MyCampaigns />
        </TabsContent>
      </Tabs>
    </div>
  )
}
