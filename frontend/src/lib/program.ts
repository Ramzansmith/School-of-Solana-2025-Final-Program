import { Program, AnchorProvider } from '@coral-xyz/anchor'
import { useConnection, useWallet } from '@solana/wallet-adapter-react'
import { PublicKey } from '@solana/web3.js'
import { useMemo } from 'react'
import idl from '../../gofundme_program.json'

// IDL imported for program initialization

const PROGRAM_ID = new PublicKey('CwH6JjjmZBBAx87hpF9GFpzXMVQVNQ2EQmykDswmE2QD')

export interface GoFundMe {
  name: string
  description: string
  targetAmount: number
  raisedAmount: number
  isCompleted: boolean
  creator: PublicKey
  createdAt: number
}

export interface Campaign {
  publicKey: PublicKey
  account: GoFundMe
}

export function useProgram() {
  const { connection } = useConnection()
  const wallet = useWallet()

  const program = useMemo(() => {
    if (!wallet.publicKey) {
      return null
    }
    
    const provider = new AnchorProvider(
      connection,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      wallet as any,
      { commitment: 'confirmed' }
    )
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const program = new Program(idl as any, provider)
    
    return program
  }, [connection, wallet])

  return program
}

export { PROGRAM_ID }
