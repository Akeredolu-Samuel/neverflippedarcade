'use client';

import { useEffect, useState } from 'react';
import { Trophy, Loader2 } from 'lucide-react';
import type { LeaderboardEntry } from '@/lib/types';
import { BADGE_META, formatTokenId, shortenAddress } from '@/lib/config';
import { BadgeIcon } from '@/components/BadgeIcon';

type Period = 'all' | 'weekly' | 'daily';

export default function LeaderboardPage() {
  const [period, setPeriod] = useState<Period>('all');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/leaderboard?period=${period}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        setEntries(data?.entries || []);
        setConfigured(data?.configured !== false);
      })
      .catch(() => setEntries([]))
      .finally(() => setLoading(false));
  }, [period]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.25em] text-sky-400 uppercase">
            Global Rankings
          </p>
          <h1 className="mt-1 flex items-center gap-2.5 text-3xl font-semibold text-white">
            <Trophy className="h-6 w-6 text-sky-400" />
            Leaderboard
          </h1>
        </div>

        <div className="inline-flex rounded-lg border border-white/10 bg-[#080d1a] p-1">
          {([
            { id: 'all', label: 'All-Time' },
            { id: 'weekly', label: 'Weekly' },
            { id: 'daily', label: 'Daily' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPeriod(tab.id)}
              className={`rounded-md px-4 py-1.5 text-xs font-medium transition ${
                period === tab.id
                  ? 'bg-sky-400 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#080d1a]">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
            Loading verified rankings...
          </div>
        ) : entries.length === 0 ? (
          <div className="px-6 py-20 text-center">
            <p className="text-sm font-medium text-slate-200">
              {configured
                ? 'No verified scores recorded for this period yet.'
                : 'Supabase is not configured yet.'}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              {configured
                ? 'Complete a run in NEVERFALL to claim the top spot.'
                : 'Add your Supabase URL and service role key in .env.local to persist global leaderboards.'}
            </p>
          </div>
        ) : (
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-[11px] font-semibold tracking-[0.18em] text-slate-500 uppercase">
                <th className="px-5 py-3.5">Rank</th>
                <th className="px-5 py-3.5">Holder</th>
                <th className="px-5 py-3.5">NFT</th>
                <th className="px-5 py-3.5">Badge</th>
                <th className="px-5 py-3.5 text-right">High Score</th>
                <th className="px-5 py-3.5 text-right">Games</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {entries.map((row) => {
                const meta = BADGE_META[row.badge];
                return (
                  <tr
                    key={`${row.walletAddress}-${row.rank}`}
                    className="transition hover:bg-white/[0.02]"
                  >
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-400">
                      #{row.rank}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span
                          className="h-7 w-7 rounded-full border border-white/15"
                          style={{ backgroundColor: row.avatarColor }}
                        />
                        <div>
                          <p className="font-medium text-white">{row.username}</p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {shortenAddress(row.walletAddress)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-300">
                      {formatTokenId(row.tokenId)}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[10px] font-semibold tracking-wider ${meta.border} ${meta.bg} ${meta.text}`}
                      >
                        <BadgeIcon tier={row.badge} size={12} />
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-semibold text-sky-300">
                      {row.highScore.toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-slate-400">
                      {row.gamesPlayed}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
