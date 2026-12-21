'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { RainbowKitProvider, darkTheme } from '@rainbow-me/rainbowkit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WagmiProvider, useAccount, useChainId, useSwitchChain } from 'wagmi';
import { wagmiConfig } from '@/lib/wagmi';
import {
  CONFIGURED_CHAIN_ID,
  IS_DEV_MODE_ALLOWED,
  NFT_CONTRACT_ADDRESS,
  getBadgeProgress,
} from '@/lib/config';
import type { BadgeTier, OwnedNFT, VerificationResult } from '@/lib/types';

interface HolderContextValue {
  address: string | undefined;
  isConnected: boolean;
  isPastedMode: boolean;
  chainId: number;
  isWrongNetwork: boolean;
  switchToRequiredChain: () => void;
  verifying: boolean;
  verification: VerificationResult | null;
  activeNft: OwnedNFT | null;
  selectNft: (tokenId: number) => void;
  refreshVerification: () => Promise<void>;
  scanWallet: (walletAddress: string) => void;
  clearPastedWallet: () => void;
  isDevPreview: boolean;
  devBadge: BadgeTier;
  enableDevPreview: (tier: BadgeTier) => void;
  disableDevPreview: () => void;
  hasAccess: boolean;
}

const HolderContext = createContext<HolderContextValue | null>(null);

export function useHolder() {
  const ctx = useContext(HolderContext);
  if (!ctx) throw new Error('useHolder must be used inside HolderProvider');
  return ctx;
}

const DEV_DAYS_BY_TIER: Record<BadgeTier, number> = {
  IRON: 12,
  GOLD: 47,
  DIAMOND: 118,
};

function makeDevNft(tier: BadgeTier): OwnedNFT {
  const daysHeld = DEV_DAYS_BY_TIER[tier];
  const progress = getBadgeProgress(daysHeld);
  return {
    tokenId: tier === 'DIAMOND' ? 42 : tier === 'GOLD' ? 842 : 1204,
    holdingStartedAt: new Date(
      Date.now() - daysHeld * 24 * 60 * 60 * 1000
    ).toISOString(),
    daysHeld,
    badge: progress.badge,
    daysUntilNext: progress.daysUntilNext,
    nextBadge: progress.nextBadge,
    progressPercent: progress.progressPercent,
  };
}

function HolderStateManager({ children }: { children: ReactNode }) {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();

  const [verifying, setVerifying] = useState(false);
  const [verification, setVerification] = useState<VerificationResult | null>(
    null
  );
  const [selectedTokenId, setSelectedTokenId] = useState<number | null>(null);
  const [pastedAddress, setPastedAddress] = useState<string | null>(null);
  const [isDevPreview, setIsDevPreview] = useState(false);
  const [devBadge, setDevBadge] = useState<BadgeTier>('GOLD');

  const effectiveAddress = isDevPreview
    ? '0xDEV00000000000000000000000000000000MODE'
    : pastedAddress || address;
  const isPastedMode = Boolean(pastedAddress && !isDevPreview);
  const effectiveConnected = isConnected || isPastedMode || isDevPreview;

  const isWrongNetwork = Boolean(
    isConnected && !isPastedMode && chainId !== CONFIGURED_CHAIN_ID && !isDevPreview
  );

  const runVerify = useCallback(async (wallet: string) => {
    setVerifying(true);
    try {
      const res = await fetch(
        `/api/verify?address=${encodeURIComponent(wallet)}`,
        { cache: 'no-store' }
      );
      const data = (await res.json()) as VerificationResult;
      setVerification(data);
      if (data.nfts && data.nfts.length > 0) {
        setSelectedTokenId((prev) =>
          prev && data.nfts.some((n) => n.tokenId === prev)
            ? prev
            : data.nfts[0].tokenId
        );
      } else {
        setSelectedTokenId(null);
      }
    } catch {
      setVerification({
        verified: false,
        isDevMode: false,
        walletAddress: wallet,
        chainId: CONFIGURED_CHAIN_ID,
        contractAddress: NFT_CONTRACT_ADDRESS,
        balance: 0,
        nfts: [],
        error: 'Network error while verifying ownership.',
      });
    } finally {
      setVerifying(false);
    }
  }, []);

  useEffect(() => {
    if (pastedAddress) {
      setIsDevPreview(false);
      void runVerify(pastedAddress);
    } else if (isConnected && address) {
      setIsDevPreview(false);
      void runVerify(address);
    } else {
      setVerification(null);
      setSelectedTokenId(null);
    }
  }, [pastedAddress, isConnected, address, chainId, runVerify]);

  const activeNft = useMemo<OwnedNFT | null>(() => {
    if (isDevPreview && IS_DEV_MODE_ALLOWED) {
      return makeDevNft(devBadge);
    }
    if (!verification?.verified || verification.nfts.length === 0) return null;
    if (selectedTokenId !== null) {
      const match = verification.nfts.find((n) => n.tokenId === selectedTokenId);
      if (match) return match;
    }
    return verification.nfts[0];
  }, [isDevPreview, devBadge, verification, selectedTokenId]);

  const hasAccess = Boolean(
    (isDevPreview && IS_DEV_MODE_ALLOWED) ||
      (effectiveConnected && !isWrongNetwork && verification?.verified && activeNft)
  );

  const switchToRequiredChain = useCallback(() => {
    if (switchChain) {
      switchChain({ chainId: CONFIGURED_CHAIN_ID });
    }
  }, [switchChain]);

  const refreshVerification = useCallback(async () => {
    const target = pastedAddress || address;
    if (target) await runVerify(target);
  }, [pastedAddress, address, runVerify]);

  const scanWallet = useCallback((walletAddress: string) => {
    const trimmed = walletAddress.trim();
    if (!trimmed) return;
    setIsDevPreview(false);
    setPastedAddress(trimmed);
  }, []);

  const clearPastedWallet = useCallback(() => {
    setPastedAddress(null);
    setVerification(null);
    setSelectedTokenId(null);
  }, []);

  const enableDevPreview = useCallback((tier: BadgeTier) => {
    if (!IS_DEV_MODE_ALLOWED) return;
    setPastedAddress(null);
    setDevBadge(tier);
    setIsDevPreview(true);
  }, []);

  const disableDevPreview = useCallback(() => {
    setIsDevPreview(false);
  }, []);

  const value: HolderContextValue = {
    address: effectiveAddress,
    isConnected: effectiveConnected,
    isPastedMode,
    chainId,
    isWrongNetwork,
    switchToRequiredChain,
    verifying,
    verification,
    activeNft,
    selectNft: setSelectedTokenId,
    refreshVerification,
    scanWallet,
    clearPastedWallet,
    isDevPreview,
    devBadge,
    enableDevPreview,
    disableDevPreview,
    hasAccess,
  };

  return (
    <HolderContext.Provider value={value}>{children}</HolderContext.Provider>
  );
}

export function HolderProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider
          theme={darkTheme({
            accentColor: '#38bdf8',
            accentColorForeground: '#060a14',
            borderRadius: 'medium',
            fontStack: 'system',
          })}
        >
          <HolderStateManager>{children}</HolderStateManager>
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
