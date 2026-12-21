import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { mainnet, base, arbitrum, polygon, optimism, sepolia } from 'wagmi/chains';
import { robinhoodChain, robinhoodTestnet } from './chains';
import { CONFIGURED_CHAIN_ID } from './config';

const ALL_CHAINS = [
  robinhoodChain,
  robinhoodTestnet,
  mainnet,
  base,
  arbitrum,
  polygon,
  optimism,
  sepolia,
] as const;

const primaryChain =
  ALL_CHAINS.find((c) => c.id === CONFIGURED_CHAIN_ID) ?? robinhoodChain;

const orderedChains = [
  primaryChain,
  ...ALL_CHAINS.filter((c) => c.id !== primaryChain.id),
] as const;

export const wagmiConfig = getDefaultConfig({
  appName: 'NEVERFLIPPED Arcade',
  projectId:
    process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ||
    '00000000000000000000000000000000',
  chains: orderedChains,
  ssr: true,
});

export { primaryChain, robinhoodChain, robinhoodTestnet };
