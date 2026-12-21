'use client';

import { useState } from 'react';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { Loader2, RefreshCw, AlertTriangle, Search } from 'lucide-react';
import {
  CHAIN_NAMES,
  COLLECTION_SUPPLY,
  CONFIGURED_CHAIN_ID,
  IS_DEV_MODE_ALLOWED,
  NFT_CONTRACT_ADDRESS,
  shortenAddress,
} from '@/lib/config';
import { useHolder } from './HolderProvider';

export function AccessGate() {
  const {
    isConnected,
    isPastedMode,
    address,
    verifying,
    verification,
    isWrongNetwork,
    switchToRequiredChain,
    refreshVerification,
    scanWallet,
    clearPastedWallet,
    enableDevPreview,
  } = useHolder();

  const [walletInput, setWalletInput] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);

  const chainName =
    CHAIN_NAMES[CONFIGURED_CHAIN_ID] || `Chain ${CONFIGURED_CHAIN_ID}`;

  function handleScan(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = walletInput.trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(trimmed)) {
      setInputError('Please enter a valid 0x EVM wallet address (42 characters).');
      return;
    }
    setInputError(null);
    scanWallet(trimmed);
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 py-12 text-center">
      <div className="mb-6 flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-white/[0.04]">
        {verifying ? (
          <Loader2 className="h-6 w-6 animate-spin text-sky-400" />
        ) : isWrongNetwork ? (
          <AlertTriangle className="h-6 w-6 text-amber-300" />
        ) : (
          <img
            src="/neverflipped.avif"
            alt="NEVERFLIPPED"
            className="h-full w-full object-cover"
          />
        )}
      </div>

      <p className="mb-2 text-[11px] font-semibold tracking-[0.26em] text-sky-400 uppercase">
        Holder Exclusive Arcade · {COLLECTION_SUPPLY.toLocaleString()} Supply
      </p>

      {!isConnected ? (
        <>
          <h1 className="mb-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Verify your wallet to enter NEVERFLIPPED
          </h1>
          <p className="mb-7 max-w-lg text-sm leading-relaxed text-slate-400">
            No wallet connection or signature required. Simply paste your wallet
            address below to scan {chainName} for NeverFlipped NFTs and unlock
            the arcade.
          </p>

          <form
            onSubmit={handleScan}
            className="mb-4 flex w-full max-w-md flex-col gap-2.5 sm:flex-row"
          >
            <input
              type="text"
              value={walletInput}
              onChange={(e) => {
                setWalletInput(e.target.value);
                if (inputError) setInputError(null);
              }}
              placeholder="Paste wallet address (0x...)"
              className="flex-1 rounded-lg border border-white/15 bg-[#070d1c] px-4 py-2.5 font-mono text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-400 px-5 py-2.5 text-xs font-semibold tracking-wider text-slate-950 transition hover:bg-sky-300"
            >
              <Search className="h-3.5 w-3.5" />
              SCAN WALLET
            </button>
          </form>
          {inputError && (
            <p className="mb-4 text-xs text-rose-400">{inputError}</p>
          )}

          <div className="my-4 flex w-full max-w-md items-center gap-3 text-[10px] tracking-[0.2em] text-slate-500 uppercase">
            <span className="h-px flex-1 bg-white/10" />
            or connect optionally
            <span className="h-px flex-1 bg-white/10" />
          </div>
          <div className="mb-4">
            <ConnectButton label="CONNECT WALLET" />
          </div>
        </>
      ) : isWrongNetwork ? (
        <>
          <h1 className="mb-4 text-3xl font-semibold tracking-tight text-white">
            Unsupported Network
          </h1>
          <p className="mb-8 max-w-md text-sm text-slate-400">
            Please switch your wallet to <strong className="text-white">{chainName}</strong>{' '}
            to verify ownership of contract{' '}
            <code className="rounded bg-white/5 px-1.5 py-0.5 text-xs text-slate-300">
              {shortenAddress(NFT_CONTRACT_ADDRESS)}
            </code>
            .
          </p>
          <button
            type="button"
            onClick={switchToRequiredChain}
            className="rounded-lg bg-sky-400 px-6 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-300"
          >
            Switch to {chainName}
          </button>
        </>
      ) : verifying ? (
        <>
          <h1 className="mb-3 text-2xl font-semibold text-white">
            Verifying NFT Ownership
          </h1>
          <p className="text-sm text-slate-400">
            Checking on-chain balance and transfer history for{' '}
            {address ? shortenAddress(address) : 'your wallet'}...
          </p>
        </>
      ) : (
        <>
          <h1 className="mb-4 text-3xl font-semibold tracking-tight text-white">
            Restricted Access
          </h1>
          <p className="mb-6 max-w-lg text-sm leading-relaxed text-slate-400">
            Wallet{' '}
            <span className="font-mono text-slate-200">
              {address ? shortenAddress(address) : ''}
            </span>{' '}
            does not hold a verified NeverFlipped NFT on {chainName}. This
            arcade is reserved exclusively for holders of the{' '}
            {COLLECTION_SUPPLY.toLocaleString()}-piece collection.
          </p>
          {verification?.error && (
            <p className="mb-6 max-w-md rounded-lg border border-red-400/20 bg-red-500/10 px-4 py-2 text-xs text-red-200">
              {verification.error}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void refreshVerification()}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/10"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Re-scan Wallet
            </button>
            {isPastedMode ? (
              <button
                type="button"
                onClick={clearPastedWallet}
                className="rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-300"
              >
                Try Another Address
              </button>
            ) : (
              <ConnectButton accountStatus="address" showBalance={false} />
            )}
          </div>
        </>
      )}

      {/* Clearly labelled Development Mode only shown when NEXT_PUBLIC_DEV_MODE=true */}
      {IS_DEV_MODE_ALLOWED && (
        <div className="mt-10 w-full max-w-md rounded-xl border border-amber-400/30 bg-amber-400/5 p-4">
          <p className="mb-2 text-[11px] font-semibold tracking-wider text-amber-300 uppercase">
            Development Mode Enabled
          </p>
          <p className="mb-3 text-xs text-slate-400">
            Preview the arcade with a simulated badge tier before RPC keys are
            configured. Production builds disable this automatically.
          </p>
          <div className="flex items-center justify-center gap-2">
            {(['IRON', 'GOLD', 'DIAMOND'] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => enableDevPreview(tier)}
                className="rounded-md border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white transition hover:border-sky-400/60 hover:bg-sky-400/10"
              >
                Preview {tier}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-10 text-[11px] tracking-wide text-slate-500">
        Contract:{' '}
        <span className="font-mono text-slate-400">{NFT_CONTRACT_ADDRESS}</span>
      </div>
    </div>
  );
}
