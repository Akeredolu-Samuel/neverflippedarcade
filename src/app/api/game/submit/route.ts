import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import type { BadgeTier } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const runToken = String(body?.runToken || '');
    const walletAddress = String(body?.walletAddress || '').toLowerCase();
    const tokenId = Number(body?.tokenId ?? 0);
    const badge = (['IRON', 'GOLD', 'DIAMOND'].includes(body?.badge)
      ? body.badge
      : 'IRON') as BadgeTier;
    const score = Math.floor(Number(body?.score ?? 0));
    const distance = Math.floor(Number(body?.distance ?? 0));
    const durationSeconds = Number(body?.durationSeconds ?? 0);
    const pickups = Math.floor(Number(body?.pickups ?? 0));
    const levelReached = Math.max(1, Math.floor(Number(body?.levelReached ?? 1)));

    if (!runToken || !walletAddress.startsWith('0x')) {
      return NextResponse.json({ error: 'Invalid run payload.' }, { status: 400 });
    }

    // Basic anti-cheat plausibility bounds
    if (score < 0 || score > 500_000 || durationSeconds < 0) {
      return NextResponse.json({ error: 'Score out of valid bounds.' }, { status: 400 });
    }
    const maxPlausibleScore = Math.max(1500, Math.ceil((durationSeconds + 4) * 320));
    if (score > maxPlausibleScore) {
      return NextResponse.json(
        { error: 'Score rejected by server plausibility check.' },
        { status: 422 }
      );
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return NextResponse.json({
        accepted: true,
        persisted: false,
        score,
        unlockedAchievements: computeEarnedIds({
          score,
          distance,
          durationSeconds,
          pickups,
          gamesPlayed: 1,
        }),
      });
    }

    // Verify unused server-issued run token
    const { data: session } = await supabase
      .from('game_sessions')
      .select('*')
      .eq('run_token', runToken)
      .maybeSingle();

    if (session && session.used) {
      return NextResponse.json(
        { error: 'Run token has already been submitted.' },
        { status: 409 }
      );
    }

    if (session) {
      await supabase
        .from('game_sessions')
        .update({ used: true })
        .eq('run_token', runToken);
    }

    // Ensure profile row exists
    const { data: existingProfile } = await supabase
      .from('holder_profiles')
      .select('high_score, games_played')
      .eq('wallet_address', walletAddress)
      .maybeSingle();

    const newGamesPlayed = (existingProfile?.games_played ?? 0) + 1;
    const newHighScore = Math.max(existingProfile?.high_score ?? 0, score);

    await supabase.from('holder_profiles').upsert(
      {
        wallet_address: walletAddress,
        active_token_id: tokenId,
        verified_badge: badge,
        high_score: newHighScore,
        games_played: newGamesPlayed,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'wallet_address' }
    );

    await supabase.from('game_scores').insert({
      wallet_address: walletAddress,
      token_id: tokenId,
      badge,
      score,
      distance,
      duration_seconds: durationSeconds,
      pickups,
      level_reached: levelReached,
      run_token: runToken,
    });

    const earnedIds = computeEarnedIds({
      score,
      distance,
      durationSeconds,
      pickups,
      gamesPlayed: newGamesPlayed,
    });

    if (earnedIds.length > 0) {
      await supabase.from('holder_achievements').upsert(
        earnedIds.map((achievement_id) => ({
          wallet_address: walletAddress,
          achievement_id,
        })),
        { onConflict: 'wallet_address,achievement_id', ignoreDuplicates: true }
      );
    }

    return NextResponse.json({
      accepted: true,
      persisted: true,
      score,
      highScore: newHighScore,
      gamesPlayed: newGamesPlayed,
      unlockedAchievements: earnedIds,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Score submission failed.' },
      { status: 500 }
    );
  }
}

function computeEarnedIds(stats: {
  score: number;
  distance: number;
  durationSeconds: number;
  pickups: number;
  gamesPlayed: number;
}): string[] {
  const ids: string[] = ['first-run'];
  if (stats.durationSeconds >= 60) ids.push('still-standing');
  if (stats.score >= 5000) ids.push('unbreakable');
  if (stats.score >= 10000) ids.push('diamond-run');
  if (stats.gamesPlayed >= 50) ids.push('the-grinder');
  if (stats.pickups >= 50) ids.push('collector-50');
  if (stats.distance >= 1000) ids.push('distance-1k');
  return ids;
}
