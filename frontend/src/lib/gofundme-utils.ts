import { Program, BN } from '@coral-xyz/anchor'
import { PublicKey, SystemProgram } from '@solana/web3.js'
import { Campaign, GoFundMe } from './program'

export type { Campaign, GoFundMe }

export const getAllCampaigns = async (program: Program): Promise<Campaign[]> => {
  try {
    console.log('🔍 Fetching all campaigns...')
    
    // Try the getProgramAccounts method first
    try {
      const accounts = await program.provider.connection.getProgramAccounts(program.programId, {
        filters: [
          {
            dataSize: 8 + 32 + 4 + 50 + 4 + 400 + 8 + 8 + 8 + 1 + 1, // discriminator + creator + name_len + name + desc_len + description + target_amount + raised_amount + created_at + is_completed + bump
          }
        ]
      })
      
      console.log(`📊 Found ${accounts.length} campaign accounts`)
      
      const campaigns = accounts.map(({ pubkey, account }) => ({
        publicKey: pubkey,
        account: program.coder.accounts.decode('Campaign', account.data) as GoFundMe,
      }))
      
      console.log('✅ Successfully decoded campaigns:', campaigns.length)
      return campaigns
    } catch (getProgramAccountsError) {
      console.warn('⚠️ getProgramAccounts failed, trying fallback method:', getProgramAccountsError)
      
      // Fallback: try using program.account.all() - but this method doesn't exist, so skip to alternative
      console.log('🔄 Skipping program.account.all() as it doesn\'t exist, going to alternative fallback')
      
      console.log('🔄 Trying alternative fallback with manual account fetching')
      
      // Alternative fallback: manual getProgramAccounts without dataSize filter
      const accounts = await program.provider.connection.getProgramAccounts(program.programId)
      console.log(`📊 Alternative fallback: Found ${accounts.length} total accounts`)
      
      const campaigns: Campaign[] = []
      for (const { pubkey, account } of accounts) {
        try {
          console.log(`🔍 Trying to decode account: ${pubkey.toBase58()}, data size: ${account.data.length}`)
          const expectedSize = 8 + 32 + 4 + 50 + 4 + 400 + 8 + 8 + 8 + 1 + 1
          if (account.data.length !== expectedSize) {
            console.log(`❌ Skipping account ${pubkey.toBase58()}: wrong size (${account.data.length} vs expected ${expectedSize})`)
            continue
          }
          
          // Debug: Check the discriminator
          const discriminator = account.data.slice(0, 8)
          console.log(`🔍 Account discriminator: [${Array.from(discriminator).join(', ')}]`)
          
          // Expected discriminator for Campaign account: [50, 40, 49, 11, 157, 220, 229, 192]
          const expectedDiscriminator = [50, 40, 49, 11, 157, 220, 229, 192]
          const discriminatorMatches = Array.from(discriminator).every((byte, index) => byte === expectedDiscriminator[index])
          
          if (!discriminatorMatches) {
            console.log(`❌ Skipping account ${pubkey.toBase58()}: wrong discriminator (old program account)`)
            continue
          }
          
          const decodedAccount = program.coder.accounts.decode('Campaign', account.data) as GoFundMe
          campaigns.push({
            publicKey: pubkey,
            account: decodedAccount,
          })
          console.log(`✅ Successfully decoded account: ${pubkey.toBase58()}`)
        } catch (decodeError) {
          console.log(`❌ Failed to decode account: ${pubkey.toBase58()}`, decodeError)
        }
      }
      
      console.log(`✅ Alternative fallback: Successfully decoded campaigns: ${campaigns.length}`)
      return campaigns
    }
  } catch (error) {
    console.error('❌ Error fetching campaigns:', error)
    return []
  }
}

export const getUserCampaigns = async (program: Program, userPublicKey: PublicKey): Promise<Campaign[]> => {
  try {
    console.log('🔍 Fetching user campaigns for:', userPublicKey.toBase58())
    
    // Try the getProgramAccounts method first
    try {
      const accounts = await program.provider.connection.getProgramAccounts(program.programId, {
        filters: [
          {
            dataSize: 8 + 32 + 4 + 50 + 4 + 400 + 8 + 8 + 8 + 1 + 1, // discriminator + creator + name_len + name + desc_len + description + target_amount + raised_amount + created_at + is_completed + bump
          },
          {
            memcmp: {
              offset: 8, // Skip discriminator
              bytes: userPublicKey.toBase58(),
            },
          },
        ]
      })
      
      console.log(`📊 Found ${accounts.length} user campaign accounts`)
      
      const campaigns = accounts.map(({ pubkey, account }) => ({
        publicKey: pubkey,
        account: program.coder.accounts.decode('Campaign', account.data) as GoFundMe,
      }))
      
      console.log('✅ Successfully decoded user campaigns:', campaigns.length)
      return campaigns
    } catch (getProgramAccountsError) {
      console.warn('⚠️ getProgramAccounts failed for user campaigns, trying fallback method:', getProgramAccountsError)
      
      // Fallback: try using program.account.all() and filter - but this method doesn't exist, so skip to alternative
      console.log('🔄 Skipping program.account.all() as it doesn\'t exist, going to alternative fallback for user campaigns')
      
      console.log('🔄 Trying alternative fallback for user campaigns')
      
      // Alternative fallback: manual getProgramAccounts without dataSize filter
      const accounts = await program.provider.connection.getProgramAccounts(program.programId)
      console.log(`📊 Alternative fallback: Found ${accounts.length} total accounts`)
      
      const userCampaigns: Campaign[] = []
      for (const { pubkey, account } of accounts) {
        try {
          console.log(`🔍 Trying to decode user account: ${pubkey.toBase58()}, data size: ${account.data.length}`)
          const expectedSize = 8 + 32 + 4 + 50 + 4 + 400 + 8 + 8 + 8 + 1 + 1
          if (account.data.length !== expectedSize) {
            console.log(`❌ Skipping account ${pubkey.toBase58()}: wrong size (${account.data.length} vs expected ${expectedSize})`)
            continue
          }
          
          // Debug: Check the discriminator
          const discriminator = account.data.slice(0, 8)
          console.log(`🔍 Account discriminator: [${Array.from(discriminator).join(', ')}]`)
          
          // Expected discriminator for Campaign account: [50, 40, 49, 11, 157, 220, 229, 192]
          const expectedDiscriminator = [50, 40, 49, 11, 157, 220, 229, 192]
          const discriminatorMatches = Array.from(discriminator).every((byte, index) => byte === expectedDiscriminator[index])
          
          if (!discriminatorMatches) {
            console.log(`❌ Skipping account ${pubkey.toBase58()}: wrong discriminator (old program account)`)
            continue
          }
          
          const decodedAccount = program.coder.accounts.decode('Campaign', account.data) as GoFundMe
          if (decodedAccount.creator.toString() === userPublicKey.toString()) {
            userCampaigns.push({
              publicKey: pubkey,
              account: decodedAccount,
            })
            console.log(`✅ Successfully decoded user account: ${pubkey.toBase58()}`)
          }
        } catch (decodeError) {
          console.log(`❌ Failed to decode user account: ${pubkey.toBase58()}`, decodeError)
        }
      }
      
      console.log(`✅ Alternative fallback: Successfully decoded user campaigns: ${userCampaigns.length}`)
      return userCampaigns
    }
  } catch (error) {
    console.error('❌ Error fetching user campaigns:', error)
    return []
  }
}

export const createCampaign = async (
  program: Program,
  name: string,
  description: string,
  targetAmount: number
) => {
  const [campaignPda] = PublicKey.findProgramAddressSync(
    [Buffer.from('campaign'), program.provider.publicKey!.toBuffer()],
    program.programId
  )
  const lamports = new BN(Math.floor(targetAmount * 1e9))
  
  return await program.methods
    .createCampaign(name, description, lamports)
    .accounts({
      campaign: campaignPda,
      creator: program.provider.publicKey!,
      systemProgram: SystemProgram.programId,
    })
    .rpc()
}

export const donateToCampaign = async (
  program: Program,
  campaignPublicKey: PublicKey,
  amount: number
) => {
  // Fetch the campaign account to get the creator
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const campaignAccount = await (program.account as any).fetch(campaignPublicKey)
  
  const lamports = new BN(Math.floor(amount * 1e9))
  
  return await program.methods
    .donate(lamports)
    .accounts({
      campaign: campaignPublicKey,
      donor: program.provider.publicKey!,
      systemProgram: SystemProgram.programId,
    })
    .rpc()
}

export const withdrawFromCampaign = async (
  program: Program,
  campaignPublicKey: PublicKey
) => {
  // Fetch the campaign account to get the creator
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const campaignAccount = await (program.account as any).fetch(campaignPublicKey)
  
  return await program.methods
    .withdraw()
    .accounts({
      campaign: campaignPublicKey,
      creator: program.provider.publicKey!,
      systemProgram: SystemProgram.programId,
    })
    .rpc()
}

export const updateCampaign = async (
  program: Program,
  campaignPublicKey: PublicKey,
  name: string,
  description: string
) => {
  return await program.methods
    .updateCampaign(name, description)
    .accounts({
      campaign: campaignPublicKey,
      creator: program.provider.publicKey!,
    })
    .rpc()
}

export const hasUserCreatedCampaign = async (
  program: Program,
  userPublicKey: PublicKey
): Promise<boolean> => {
  try {
    const [campaignPda] = PublicKey.findProgramAddressSync(
      [Buffer.from('campaign'), userPublicKey.toBuffer()],
      program.programId
    )
    
    // Try to fetch the account - if it exists, user has a campaign
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (program.account as any).fetch(campaignPda)
    return true
  } catch {
    // Account doesn't exist, so user hasn't created a campaign
    return false
  }
}

// Utility functions for formatting
export const formatSol = (lamports: number | BN): string => {
  const sol = typeof lamports === 'number' ? lamports / 1e9 : lamports.toNumber() / 1e9
  return sol.toFixed(4)
}

export const formatPercentage = (raised: number | BN, target: number | BN): string => {
  const raisedNum = typeof raised === 'number' ? raised : raised.toNumber()
  const targetNum = typeof target === 'number' ? target : target.toNumber()
  
  if (targetNum === 0) return '0%'
  
  const percentage = (raisedNum / targetNum) * 100
  return `${Math.min(percentage, 100).toFixed(1)}%`
}