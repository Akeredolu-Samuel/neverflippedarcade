export type BadgeTier = 'IRON' | 'GOLD' | 'DIAMOND';

export interface OwnedNFT {
  tokenId: number;
  holdingStartedAt: string; // ISO date
  daysHeld: number;
  badge: BadgeTier;
  daysUntilNext: number;
  nextBadge: BadgeTier | null;
  progressPercent: number;
}

export interface VerificationResult {
  verified: boolean;
  isDevMode: boolean;
  walletAddress: string;
  chainId: number;
  contractAddress: string;
  balance: number;
  nfts: OwnedNFT[];
  error?: string;
}

export interface HolderProfile {
  walletAddress: string;
  username: string;
  avatarColor: string;
  activeTokenId: number | null;
  verifiedBadge: BadgeTier;
  verifiedDaysHeld: number;
  holdingStartedAt: string | null;
  highScore: number;
  gamesPlayed: number;
  rank?: number;
}

export interface LeaderboardEntry {
  rank: number;
  walletAddress: string;
  username: string;
  avatarColor: string;
  tokenId: number;
  badge: BadgeTier;
  highScore: number;
  gamesPlayed: number;
  lastPlayedAt?: string;
}

export interface GameRunPayload {
  runToken: string;
  score: number;
  distance: number;
  durationSeconds: number;
  pickups: number;
  levelReached: number;
  walletAddress: string;
  tokenId: number;
  badge: BadgeTier;
}

export interface GameRunRecord {
  id: string;
  walletAddress: string;
  tokenId: number;
  badge: BadgeTier;
  score: number;
  distance: number;
  durationSeconds: number;
  pickups: number;
  levelReached: number;
  createdAt: string;
}

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  category: string;
  targetValue: number;
  currentValue: number;
  badgeTier: BadgeTier;
  unlocked: boolean;
  unlockedAt?: string;
}
