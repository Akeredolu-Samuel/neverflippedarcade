import { NextRequest, NextResponse } from 'next/server';
import { verifyWalletOwnership } from '@/lib/nft-verify';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const address = searchParams.get('address')?.trim();

  if (!address) {
    return NextResponse.json(
      { error: 'Missing wallet address query parameter.' },
      { status: 400 }
    );
  }

  const result = await verifyWalletOwnership(address);

  // Persist verified holder snapshot to Supabase if configured
  const supabase = getSupabaseAdmin();
  if (supabase && result.verified && result.nfts.length > 0) {
    const primary = result.nfts[0];
    const walletLower = result.walletAddress.toLowerCase();
    await supabase.from('holder_profiles').upsert(
      {
        wallet_address: walletLower,
        active_token_id: primary.tokenId,
        verified_badge: primary.badge,
        verified_days_held: primary.daysHeld,
        holding_started_at: primary.holdingStartedAt,
        last_verified_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'wallet_address' }
    );
  }

  return NextResponse.json(result);
}
