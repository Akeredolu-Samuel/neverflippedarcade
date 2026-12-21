import {
  createPublicClient,
  http,
  parseAbi,
  isAddress,
  type Chain,
} from 'viem';
import { mainnet, base, arbitrum, polygon, optimism, sepolia } from 'viem/chains';
import { robinhoodChain, robinhoodTestnet } from './chains';
import {
  CONFIGURED_CHAIN_ID,
  NFT_CONTRACT_ADDRESS,
  getBadgeProgress,
} from './config';
import type { OwnedNFT, VerificationResult } from './types';

const ERC721_ABI = parseAbi([
  'function balanceOf(address owner) view returns (uint256)',
  'function tokenOfOwnerByIndex(address owner, uint256 index) view returns (uint256)',
  'function ownerOf(uint256 tokenId) view returns (address)',
  'event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)',
]);

const CHAIN_MAP: Record<number, Chain> = {
  4663: robinhoodChain,
  46630: robinhoodTestnet,
  1: mainnet,
  8453: base,
  42161: arbitrum,
  137: polygon,
  10: optimism,
  11155111: sepolia,
};

function getPublicClient() {
  const chain = CHAIN_MAP[CONFIGURED_CHAIN_ID] ?? mainnet;
  const rpcUrl = process.env.RPC_URL || undefined;
  return createPublicClient({
    chain,
    transport: http(rpcUrl),
  });
}

async function getHoldingStartForToken(
  client: ReturnType<typeof getPublicClient>,
  owner: `0x${string}`,
  tokenId: bigint
): Promise<Date | null> {
  try {
    const latestBlock = await client.getBlockNumber();
    // Search incoming Transfer logs to this owner for this tokenId.
    // On public RPCs without an archive key, cap lookback window gracefully.
    const isPublicRobinhood = !process.env.RPC_URL || process.env.RPC_URL.includes('rpc.mainnet.chain.robinhood.com');
    const lookback = isPublicRobinhood && latestBlock > BigInt(50_000) ? latestBlock - BigInt(50_000) : BigInt(0);
    const logs = await client.getLogs({
      address: NFT_CONTRACT_ADDRESS,
      event: {
        type: 'event',
        name: 'Transfer',
        inputs: [
          { type: 'address', indexed: true, name: 'from' },
          { type: 'address', indexed: true, name: 'to' },
          { type: 'uint256', indexed: true, name: 'tokenId' },
        ],
      },
      args: {
        to: owner,
        tokenId,
      },
      fromBlock: lookback,
      toBlock: 'latest',
    });

    if (logs.length === 0) return null;
    const latestIncoming = logs[logs.length - 1];
    const block = await client.getBlock({ blockNumber: latestIncoming.blockNumber });
    return new Date(Number(block.timestamp) * 1000);
  } catch {
    return null;
  }
}

export async function verifyWalletOwnership(
  rawAddress: string
): Promise<VerificationResult> {
  if (!isAddress(rawAddress)) {
    return {
      verified: false,
      isDevMode: false,
      walletAddress: rawAddress,
      chainId: CONFIGURED_CHAIN_ID,
      contractAddress: NFT_CONTRACT_ADDRESS,
      balance: 0,
      nfts: [],
      error: 'Invalid wallet address.',
    };
  }

  const address = rawAddress as `0x${string}`;
  const client = getPublicClient();

  try {
    const balanceBig = await client.readContract({
      address: NFT_CONTRACT_ADDRESS,
      abi: ERC721_ABI,
      functionName: 'balanceOf',
      args: [address],
    });

    const balance = Number(balanceBig);
    if (balance === 0) {
      return {
        verified: false,
        isDevMode: false,
        walletAddress: address,
        chainId: CONFIGURED_CHAIN_ID,
        contractAddress: NFT_CONTRACT_ADDRESS,
        balance: 0,
        nfts: [],
      };
    }

    const tokenIds: bigint[] = [];
    // First try ERC721Enumerable
    try {
      const cap = Math.min(balance, 20);
      for (let i = 0; i < cap; i++) {
        const tid = await client.readContract({
          address: NFT_CONTRACT_ADDRESS,
          abi: ERC721_ABI,
          functionName: 'tokenOfOwnerByIndex',
          args: [address, BigInt(i)],
        });
        tokenIds.push(tid);
      }
    } catch {
      // Fallback: derive owned tokens from recent Transfer events
      try {
        const latestBlock = await client.getBlockNumber();
        const isPublicRobinhood = !process.env.RPC_URL || process.env.RPC_URL.includes('rpc.mainnet.chain.robinhood.com');
    const lookback = isPublicRobinhood && latestBlock > BigInt(50_000) ? latestBlock - BigInt(50_000) : BigInt(0);
        const incomingLogs = await client.getLogs({
          address: NFT_CONTRACT_ADDRESS,
          event: {
            type: 'event',
            name: 'Transfer',
            inputs: [
              { type: 'address', indexed: true, name: 'from' },
              { type: 'address', indexed: true, name: 'to' },
              { type: 'uint256', indexed: true, name: 'tokenId' },
            ],
          },
          args: { to: address },
          fromBlock: lookback,
          toBlock: 'latest',
        });

        const uniqueIds = Array.from(
          new Set(
            incomingLogs
              .map((l) => l.args.tokenId)
              .filter((id): id is bigint => typeof id === 'bigint')
              .map((id) => id.toString())
          )
        ).map((s) => BigInt(s));

        for (const tid of uniqueIds) {
          try {
            const currentOwner = await client.readContract({
              address: NFT_CONTRACT_ADDRESS,
              abi: ERC721_ABI,
              functionName: 'ownerOf',
              args: [tid],
            });
            if (currentOwner.toLowerCase() === address.toLowerCase()) {
              tokenIds.push(tid);
            }
          } catch {
            // Skip burned/unreadable token
          }
          if (tokenIds.length >= balance) break;
        }
      } catch {
        // Unable to enumerate token IDs without RPC indexer
      }
    }

    const now = Date.now();
    const nfts: OwnedNFT[] = [];

    for (const tid of tokenIds) {
      const startDate = await getHoldingStartForToken(client, address, tid);
      const holdingStartedAt = startDate ? startDate.toISOString() : new Date().toISOString();
      const daysHeld = startDate
        ? Math.max(0, Math.floor((now - startDate.getTime()) / (1000 * 60 * 60 * 24)))
        : 0;
      const progress = getBadgeProgress(daysHeld);
      nfts.push({
        tokenId: Number(tid),
        holdingStartedAt,
        daysHeld,
        badge: progress.badge,
        daysUntilNext: progress.daysUntilNext,
        nextBadge: progress.nextBadge,
        progressPercent: progress.progressPercent,
      });
    }

    // Sort highest holding days first
    nfts.sort((a, b) => b.daysHeld - a.daysHeld);

    // Real holder fallback: if balanceOf > 0 but the contract is non-enumerable
    // and the public RPC restricts Transfer log lookback, still grant access.
    if (nfts.length === 0 && balance > 0) {
      const progress = getBadgeProgress(0);
      nfts.push({
        tokenId: 0,
        holdingStartedAt: new Date().toISOString(),
        daysHeld: 0,
        badge: progress.badge,
        daysUntilNext: progress.daysUntilNext,
        nextBadge: progress.nextBadge,
        progressPercent: progress.progressPercent,
      });
    }

    return {
      verified: true,
      isDevMode: false,
      walletAddress: address,
      chainId: CONFIGURED_CHAIN_ID,
      contractAddress: NFT_CONTRACT_ADDRESS,
      balance,
      nfts,
    };
  } catch (err) {
    return {
      verified: false,
      isDevMode: false,
      walletAddress: address,
      chainId: CONFIGURED_CHAIN_ID,
      contractAddress: NFT_CONTRACT_ADDRESS,
      balance: 0,
      nfts: [],
      error:
        err instanceof Error
          ? err.message
          : 'Failed to verify NFT ownership on-chain.',
    };
  }
}
