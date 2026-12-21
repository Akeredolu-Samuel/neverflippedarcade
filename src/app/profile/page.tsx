'use client';

import { useEffect, useState } from 'react';
import { Check, Save } from 'lucide-react';
import { useHolder } from '@/components/HolderProvider';
import { AccessGate } from '@/components/AccessGate';
import { BadgeIcon } from '@/components/BadgeIcon';
import { BADGE_META, formatTokenId, shortenAddress } from '@/lib/config';

const AVATAR_SWATCHES = ['#38bdf8', '#d4af37', '#e0f2fe', '#94a3b8', '#818cf8', '#34d399'];

interface HistoryRow {
  id: string;
  score: number;
  distance: number;
  duration_seconds: number;
  level_reached: number;
  created_at: string;
}

export default function ProfilePage() {
  const { hasAccess, address, activeNft, verification, selectNft } = useHolder();
  const [username, setUsername] = useState('');
  const [avatarColor, setAvatarColor] = useState('#38bdf8');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryRow[]>([]);

  useEffect(() => {
    if (!address || !hasAccess) return;
    fetch(`/api/profile?address=${encodeURIComponent(address)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data?.profile) {
          setUsername(data.profile.username || '');
          setAvatarColor(data.profile.avatar_color || '#38bdf8');
        }
        setHistory(data?.history || []);
      })
      .catch(() => {});
  }, [address, hasAccess]);

  if (!hasAccess || !activeNft || !address) {
    return <AccessGate />;
  }

  const meta = BADGE_META[activeNft.badge];

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ walletAddress: address, username, avatarColor }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Could not save profile.');
        return;
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch {
      setError('Network error while saving.');
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.25em] text-sky-400 uppercase">
          Holder Identity
        </p>
        <h1 className="mt-1 text-3xl font-semibold text-white">Profile</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Active NFT Card */}
        <div className={`rounded-2xl border p-6 ${meta.border} ${meta.bg}`}>
          <div className="mb-4 flex items-center justify-between">
            <BadgeIcon tier={activeNft.badge} size={32} />
            <span className={`text-xs font-semibold tracking-widest ${meta.text}`}>
              {meta.label}
            </span>
          </div>
          <p className="font-mono text-2xl font-semibold text-white">
            NFT {formatTokenId(activeNft.tokenId)}
          </p>
          <p className="mt-1 font-mono text-xs text-slate-400">
            {shortenAddress(address, 8, 6)}
          </p>
          <div className="mt-6 space-y-2 border-t border-white/10 pt-4 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Days held</span>
              <span className="font-semibold text-white">{activeNft.daysHeld}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Holding since</span>
              <span className="text-slate-200">
                {new Date(activeNft.holdingStartedAt).toLocaleDateString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Next tier</span>
              <span className="text-slate-200">
                {activeNft.nextBadge
                  ? `${activeNft.nextBadge} (${activeNft.daysUntilNext}d)`
                  : 'MAX'}
              </span>
            </div>
          </div>

          {verification && verification.nfts.length > 1 && (
            <div className="mt-5 border-t border-white/10 pt-4">
              <p className="mb-2 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Your NeverFlipped NFTs ({verification.nfts.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {verification.nfts.map((n) => (
                  <button
                    key={n.tokenId}
                    type="button"
                    onClick={() => selectNft(n.tokenId)}
                    className={`rounded border px-2.5 py-1 text-xs font-mono transition ${
                      n.tokenId === activeNft.tokenId
                        ? 'border-sky-400 bg-sky-400/20 text-white'
                        : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    {formatTokenId(n.tokenId)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Profile Settings Form */}
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-white/10 bg-[#080d1a] p-6 lg:col-span-2"
        >
          <h2 className="mb-5 text-sm font-semibold tracking-wide text-white">
            Display Settings
          </h2>

          <div className="space-y-5">
            <div>
              <label className="mb-1.5 block text-xs text-slate-400">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. DiamondHands_01"
                maxLength={24}
                className="w-full rounded-lg border border-white/10 bg-[#050914] px-3.5 py-2.5 text-sm text-white placeholder-slate-600 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs text-slate-400">
                Avatar Accent
              </label>
              <div className="flex items-center gap-3">
                {AVATAR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setAvatarColor(hex)}
                    style={{ backgroundColor: hex }}
                    className={`h-8 w-8 rounded-full border-2 transition ${
                      avatarColor === hex
                        ? 'scale-110 border-white'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                    aria-label={`Select color ${hex}`}
                  />
                ))}
              </div>
            </div>

            {error && <p className="text-xs text-rose-400">{error}</p>}

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-sky-400 px-5 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-300"
            >
              {saved ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Saved
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" /> Save Profile
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Recent Runs */}
      <div className="rounded-2xl border border-white/10 bg-[#080d1a] p-6">
        <h2 className="mb-4 text-sm font-semibold text-white">Recent Runs</h2>
        {history.length === 0 ? (
          <p className="text-xs text-slate-500">
            No persisted runs yet. Play NEVERFALL to build your history.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[10px] tracking-widest text-slate-500 uppercase">
                  <th className="py-2.5">Date</th>
                  <th className="py-2.5 text-right">Score</th>
                  <th className="py-2.5 text-right">Distance</th>
                  <th className="py-2.5 text-right">Duration</th>
                  <th className="py-2.5 text-right">Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2.5 text-slate-400">
                      {new Date(h.created_at).toLocaleString()}
                    </td>
                    <td className="py-2.5 text-right font-mono font-semibold text-sky-300">
                      {h.score.toLocaleString()}
                    </td>
                    <td className="py-2.5 text-right font-mono text-slate-300">
                      {h.distance}m
                    </td>
                    <td className="py-2.5 text-right font-mono text-slate-300">
                      {Number(h.duration_seconds).toFixed(1)}s
                    </td>
                    <td className="py-2.5 text-right font-mono text-slate-400">
                      {h.level_reached}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
