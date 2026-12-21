import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import type { LeaderboardEntry } from '@/lib/types';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const period = searchParams.get('period') || 'all';

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({
      period,
      configured: false,
      entries: [] as LeaderboardEntry[],
    });
  }

  try {
    let query = supabase
      .from('game_scores')
      .select('wallet_address, token_id, badge, score, created_at')
      .order('score', { ascending: false })
      .limit(200);

    const now = Date.now();
    if (period === 'daily') {
      query = query.gte(
        'created_at',
        new Date(now - 24 * 60 * 60 * 1000).toISOString()
      );
    } else if (period === 'weekly') {
      query = query.gte(
        'created_at',
        new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString()
      );
    }

    const { data: scores, error } = await query;
    if (error || !scores) {
      return NextResponse.json({ period, configured: true, entries: [] });
    }

    // Best score per wallet
    const bestByWallet = new Map<
      string,
      { tokenId: number; badge: string; score: number; createdAt: string }
    >();
    for (const row of scores) {
      const w = String(row.wallet_address).toLowerCase();
      const prev = bestByWallet.get(w);
      if (!prev || row.score > prev.score) {
        bestByWallet.set(w, {
          tokenId: row.token_id,
          badge: row.badge,
          score: row.score,
          createdAt: row.created_at,
        });
      }
    }

    const wallets = Array.from(bestByWallet.keys());
    const { data: profiles } = await supabase
      .from('holder_profiles')
      .select('wallet_address, username, avatar_color, games_played')
      .in('wallet_address', wallets);

    const profileMap = new Map(
      (profiles || []).map((p) => [String(p.wallet_address).toLowerCase(), p])
    );

    const entries: LeaderboardEntry[] = Array.from(bestByWallet.entries())
      .sort((a, b) => b[1].score - a[1].score)
      .slice(0, 50)
      .map(([walletAddress, best], idx) => {
        const p = profileMap.get(walletAddress);
        return {
          rank: idx + 1,
          walletAddress,
          username: p?.username || `Holder ${walletAddress.slice(0, 6)}`,
          avatarColor: p?.avatar_color || '#38bdf8',
          tokenId: best.tokenId,
          badge: (best.badge as LeaderboardEntry['badge']) || 'IRON',
          highScore: best.score,
          gamesPlayed: p?.games_played ?? 1,
          lastPlayedAt: best.createdAt,
        };
      });

    return NextResponse.json({ period, configured: true, entries });
  } catch {
    return NextResponse.json({ period, configured: true, entries: [] });
  }
}
