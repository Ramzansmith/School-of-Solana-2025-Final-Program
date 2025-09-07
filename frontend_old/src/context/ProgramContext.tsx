import React, { createContext, useContext, useMemo } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { Program, AnchorProvider } from '@coral-xyz/anchor';
import { PublicKey } from '@solana/web3.js';
import idl from '../gofundme_program.json';

// Program ID from the IDL
const PROGRAM_ID = new PublicKey('13zYYesHeHABP7yv48i3L5V3aiEnuNU3csDE3YHQe81J');

interface ProgramContextType {
  program: Program | null;
  provider: AnchorProvider | null;
  programId: PublicKey;
}

const ProgramContext = createContext<ProgramContextType>({
  program: null,
  provider: null,
  programId: PROGRAM_ID,
});

export const useProgram = () => {
  const context = useContext(ProgramContext);
  if (!context) {
    throw new Error('useProgram must be used within a ProgramProvider');
  }
  return context;
};

interface ProgramProviderProps {
  children: React.ReactNode;
}

export const ProgramProvider: React.FC<ProgramProviderProps> = ({ children }) => {
  const { connection } = useConnection();
  const wallet = useWallet();

  const provider = useMemo(() => {
    if (!wallet.publicKey || !wallet.signTransaction || !wallet.signAllTransactions) {
      return null;
    }
    return new AnchorProvider(
      connection,
      wallet as any,
      AnchorProvider.defaultOptions()
    );
  }, [connection, wallet]);

  const program = useMemo(() => {
    if (!provider) return null;
    return new Program(idl as any, provider);
  }, [provider]);

  const value = useMemo(() => ({
    program,
    provider,
    programId: PROGRAM_ID,
  }), [program, provider]);

  return (
    <ProgramContext.Provider value={value}>
      {children}
    </ProgramContext.Provider>
  );
};
