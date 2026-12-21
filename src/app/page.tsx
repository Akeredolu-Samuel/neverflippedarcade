'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Trophy, Award, User } from 'lucide-react';
import { useHolder } from '@/components/HolderProvider';
import { AccessGate } from '@/components/AccessGate';
import { NeverfallGame } from '@/components/NeverfallGame';
import { BadgeIcon } from '@/components/BadgeIcon';
import { BADGE_META, formatTokenId } from '@/lib/config';

export default function ArcadeHomePage() {
  const { hasAccess, activeNft, address } = useHolder();
  const [highScore, setHighScore] = useState(0);
  const [gamesPlayed, setGamesPlayed] = useState(0);

  useEffect(() => {
    if (!address || !hasAccess) return;
    let active = true;
    fetch(`/api/profile?address=${encodeURIComponent(address)}`)
      .then((r) => r.json())
      .then((data) => {
        if (!active || !data?.profile) return;
        setHighScore(data.profile.high_score ?? 0);
        setGamesPlayed(data.profile.games_played ?? 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [address, hasAccess]);

  if (!hasAccess || !activeNft || !address) {
    return <AccessGate />;
  }

  const meta = BADGE_META[activeNft.badge];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      {/* Top Holder Membership Strip */}
      <section className="grid gap-4 sm:grid-cols-4">
        <div
          className={`rounded-xl border p-4 sm:col-span-2 ${meta.border} ${meta.bg}`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-semibold tracking-[0.22em] text-slate-400 uppercase">
                Active Holder Pass
              </p>
              <div className="mt-1 flex items-center gap-2.5">
                <BadgeIcon tier={activeNft.badge} size={22} />
                <span className="text-lg font-semibold text-white">
                  {meta.label} · NFT {formatTokenId(activeNft.tokenId)}
                </span>
              </div>
            </div>
            <div className="text-right">
              <p className="font-mono text-2xl font-semibold text-white">
                {activeNft.daysHeld}
              </p>
              <p className="text-[10px] tracking-[0.18em] text-slate-400 uppercase">
                Days Held
              </p>
            </div>
          </div>
          <div className="mt-3">
            <div className="mb-1 flex justify-between text-[11px] text-slate-400">
              <span>{meta.subtitle}</span>
              <span>
                {activeNft.nextBadge
                  ? `${activeNft.daysUntilNext} days until ${activeNft.nextBadge}`
                  : 'Maximum tier achieved'}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${activeNft.progressPercent}%`,
                  backgroundColor: meta.color,
                }}
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#080d1a] p-4">
          <p className="text-[10px] font-semibold tracking-[0.22em] text-slate-500 uppercase">
            Personal Best
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-sky-300">
            {highScore.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500">NEVERFALL high score</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#080d1a] p-4">
          <p className="text-[10px] font-semibold tracking-[0.22em] text-slate-500 uppercase">
            Runs Played
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-white">
            {gamesPlayed}
          </p>
          <p className="mt-1 text-xs text-slate-500">Verified arcade sessions</p>
        </div>
      </section>

      {/* Main Playable Game */}
      <section>
        <NeverfallGame
          walletAddress={address}
          tokenId={activeNft.tokenId}
          badge={activeNft.badge}
          initialHighScore={highScore}
          onScoreSubmitted={(res) => {
            if (typeof res.highScore === 'number') {
              setHighScore((prev) => Math.max(prev, res.highScore!));
            }
            setGamesPlayed((prev) => prev + 1);
          }}
        />
      </section>

      {/* Quick Navigation Cards */}
      <section className="grid gap-4 sm:grid-cols-3">
        <Link
          href="/leaderboard"
          className="group rounded-xl border border-white/10 bg-[#080d1a] p-5 transition hover:border-sky-400/40"
        >
          <Trophy className="mb-3 h-5 w-5 text-sky-400" />
          <h3 className="text-sm font-semibold text-white">Global Leaderboard</h3>
          <p className="mt-1 text-xs text-slate-400">
            Compete across Daily, Weekly, and All-Time holder rankings.
          </p>
        </Link>
        <Link
          href="/achievements"
          className="group rounded-xl border border-white/10 bg-[#080d1a] p-5 transition hover:border-sky-400/40"
        >
          <Award className="mb-3 h-5 w-5 text-amber-300" />
          <h3 className="text-sm font-semibold text-white">Achievements</h3>
          <p className="mt-1 text-xs text-slate-400">
            Track milestones unlocked through skill and daily consistency.
          </p>
        </Link>
        <Link
          href="/profile"
          className="group rounded-xl border border-white/10 bg-[#080d1a] p-5 transition hover:border-sky-400/40"
        >
          <User className="mb-3 h-5 w-5 text-slate-300" />
          <h3 className="text-sm font-semibold text-white">Holder Profile</h3>
          <p className="mt-1 text-xs text-slate-400">
            Customize your username, review run history, and manage NFTs.
          </p>
        </Link>
      </section>
    </motion.div>
  );
}
