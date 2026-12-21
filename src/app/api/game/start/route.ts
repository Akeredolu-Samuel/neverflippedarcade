import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getSupabaseAdmin } from '@/lib/supabase';
import type { BadgeTier } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const walletAddress = String(body?.walletAddress || '').toLowerCase();
    const tokenId = Number(body?.tokenId ?? 0);
    const badge = (['IRON', 'GOLD', 'DIAMOND'].includes(body?.badge)
      ? body.badge
      : 'IRON') as BadgeTier;

    if (!walletAddress || !walletAddress.startsWith('0x')) {
      return NextResponse.json(
        { error: 'Valid wallet address required.' },
        { status: 400 }
      );
    }

    const runToken = crypto.randomBytes(24).toString('hex');
    const startedAt = new Date().toISOString();

    const supabase = getSupabaseAdmin();
    if (supabase) {
      await supabase.from('game_sessions').insert({
        run_token: runToken,
        wallet_address: walletAddress,
        token_id: tokenId,
        badge,
        started_at: startedAt,
        used: false,
      });
    }

    return NextResponse.json({ runToken, startedAt });
  } catch {
    return NextResponse.json(
      { error: 'Could not initialize game session.' },
      { status: 500 }
    );
  }
}
