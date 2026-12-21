import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { ACHIEVEMENT_CATALOG } from '@/lib/config';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const address = searchParams.get('address')?.toLowerCase();
  if (!address) {
    return NextResponse.json({ error: 'Missing address.' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({
      configured: false,
      profile: null,
      history: [],
      achievements: ACHIEVEMENT_CATALOG.map((a) => ({
        ...a,
        currentValue: 0,
        unlocked: false,
      })),
    });
  }

  const [{ data: profile }, { data: history }, { data: unlocked }] =
    await Promise.all([
      supabase
        .from('holder_profiles')
        .select('*')
        .eq('wallet_address', address)
        .maybeSingle(),
      supabase
        .from('game_scores')
        .select('*')
        .eq('wallet_address', address)
        .order('created_at', { ascending: false })
        .limit(20),
      supabase
        .from('holder_achievements')
        .select('achievement_id, unlocked_at')
        .eq('wallet_address', address),
    ]);

  const unlockedMap = new Map(
    (unlocked || []).map((u) => [u.achievement_id, u.unlocked_at])
  );

  const achievements = ACHIEVEMENT_CATALOG.map((a) => ({
    ...a,
    currentValue: unlockedMap.has(a.id) ? a.targetValue : 0,
    unlocked: unlockedMap.has(a.id),
    unlockedAt: unlockedMap.get(a.id),
  }));

  return NextResponse.json({
    configured: true,
    profile,
    history: history || [],
    achievements,
  });
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const walletAddress = String(body?.walletAddress || '').toLowerCase();
    const username = String(body?.username || '').trim().slice(0, 24);
    const avatarColor = String(body?.avatarColor || '#38bdf8').slice(0, 16);

    if (!walletAddress.startsWith('0x')) {
      return NextResponse.json({ error: 'Invalid address.' }, { status: 400 });
    }
    if (username && !/^[a-zA-Z0-9_-]{3,24}$/.test(username)) {
      return NextResponse.json(
        { error: 'Username must be 3–24 letters, numbers, _ or -.' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return NextResponse.json({ saved: false, username, avatarColor });
    }

    const { error } = await supabase.from('holder_profiles').upsert(
      {
        wallet_address: walletAddress,
        username: username || null,
        avatar_color: avatarColor,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'wallet_address' }
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ saved: true, username, avatarColor });
  } catch {
    return NextResponse.json(
      { error: 'Failed to update profile.' },
      { status: 500 }
    );
  }
}
