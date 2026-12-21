import type { AchievementItem, BadgeTier } from './types';

export const NFT_CONTRACT_ADDRESS = (
  process.env.NEXT_PUBLIC_NFT_CONTRACT || '0x9477487181c2cb91aaf120ad2e332cd75a99a5e4'
) as `0x${string}`;

export const COLLECTION_SUPPLY = Number(process.env.NEXT_PUBLIC_COLLECTION_SUPPLY || 1500);

export const CONFIGURED_CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID || 4663);

export const IS_DEV_MODE_ALLOWED = process.env.NEXT_PUBLIC_DEV_MODE === 'true';

export const GOLD_THRESHOLD_DAYS = 30;
export const DIAMOND_THRESHOLD_DAYS = 90;

export function getBadgeForDays(daysHeld: number): BadgeTier {
  if (daysHeld >= DIAMOND_THRESHOLD_DAYS) return 'DIAMOND';
  if (daysHeld >= GOLD_THRESHOLD_DAYS) return 'GOLD';
  return 'IRON';
}

export function getBadgeProgress(daysHeld: number): {
  badge: BadgeTier;
  nextBadge: BadgeTier | null;
  daysUntilNext: number;
  progressPercent: number;
} {
  const safeDays = Math.max(0, Math.floor(daysHeld));
  if (safeDays >= DIAMOND_THRESHOLD_DAYS) {
    return {
      badge: 'DIAMOND',
      nextBadge: null,
      daysUntilNext: 0,
      progressPercent: 100,
    };
  }
  if (safeDays >= GOLD_THRESHOLD_DAYS) {
    const intoTier = safeDays - GOLD_THRESHOLD_DAYS;
    const span = DIAMOND_THRESHOLD_DAYS - GOLD_THRESHOLD_DAYS;
    return {
      badge: 'GOLD',
      nextBadge: 'DIAMOND',
      daysUntilNext: DIAMOND_THRESHOLD_DAYS - safeDays,
      progressPercent: Math.min(100, Math.round((intoTier / span) * 100)),
    };
  }
  return {
    badge: 'IRON',
    nextBadge: 'GOLD',
    daysUntilNext: GOLD_THRESHOLD_DAYS - safeDays,
    progressPercent: Math.min(100, Math.round((safeDays / GOLD_THRESHOLD_DAYS) * 100)),
  };
}

export function formatTokenId(tokenId: number): string {
  return `#${String(tokenId).padStart(4, '0')}`;
}

export function shortenAddress(address: string, start = 6, end = 4): string {
  if (!address || address.length < start + end) return address;
  return `${address.slice(0, start)}...${address.slice(-end)}`;
}

export const BADGE_META: Record<
  BadgeTier,
  {
    label: string;
    subtitle: string;
    color: string;
    border: string;
    bg: string;
    text: string;
  }
> = {
  IRON: {
    label: 'IRON',
    subtitle: '0–29 DAYS',
    color: '#94a3b8',
    border: 'border-slate-500/40',
    bg: 'bg-slate-500/10',
    text: 'text-slate-200',
  },
  GOLD: {
    label: 'GOLD',
    subtitle: '30–89 DAYS',
    color: '#d4af37',
    border: 'border-amber-400/50',
    bg: 'bg-amber-400/10',
    text: 'text-amber-300',
  },
  DIAMOND: {
    label: 'DIAMOND',
    subtitle: '90+ DAYS',
    color: '#e0f2fe',
    border: 'border-sky-200/60',
    bg: 'bg-sky-200/10',
    text: 'text-sky-100',
  },
};

export const CHAIN_NAMES: Record<number, string> = {
  4663: 'Robinhood Chain',
  46630: 'Robinhood Chain Testnet',
  1: 'Ethereum Mainnet',
  8453: 'Base',
  42161: 'Arbitrum One',
  137: 'Polygon',
  10: 'Optimism',
  11155111: 'Sepolia Testnet',
};

export const ACHIEVEMENT_CATALOG: Omit<AchievementItem, 'currentValue' | 'unlocked' | 'unlockedAt'>[] = [
  {
    id: 'first-run',
    title: 'First Run',
    description: 'Complete your first run in NEVERFALL.',
    category: 'Milestone',
    targetValue: 1,
    badgeTier: 'IRON',
  },
  {
    id: 'still-standing',
    title: 'Still Standing',
    description: 'Survive for 60 seconds in a single run.',
    category: 'Endurance',
    targetValue: 60,
    badgeTier: 'IRON',
  },
  {
    id: 'unbreakable',
    title: 'Unbreakable',
    description: 'Reach 5,000 points in a single run.',
    category: 'Score',
    targetValue: 5000,
    badgeTier: 'GOLD',
  },
  {
    id: 'the-grinder',
    title: 'The Grinder',
    description: 'Play 50 total games in the arcade.',
    category: 'Dedication',
    targetValue: 50,
    badgeTier: 'GOLD',
  },
  {
    id: 'diamond-run',
    title: 'Diamond Run',
    description: 'Reach 10,000 points in a single run.',
    category: 'Score',
    targetValue: 10000,
    badgeTier: 'DIAMOND',
  },
  {
    id: 'daily-champion',
    title: 'Daily Champion',
    description: 'Finish inside the top 3 on the daily leaderboard.',
    category: 'Ranking',
    targetValue: 1,
    badgeTier: 'DIAMOND',
  },
  {
    id: 'collector-50',
    title: 'Momentum',
    description: 'Collect 50 energy shards in a single run.',
    category: 'Skill',
    targetValue: 50,
    badgeTier: 'IRON',
  },
  {
    id: 'distance-1k',
    title: 'Horizon',
    description: 'Travel 1,000 meters in a single run.',
    category: 'Endurance',
    targetValue: 1000,
    badgeTier: 'GOLD',
  },
];
