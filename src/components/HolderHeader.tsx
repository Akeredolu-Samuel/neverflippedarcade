'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { AlertTriangle, ChevronDown } from 'lucide-react';
import {
  BADGE_META,
  CHAIN_NAMES,
  CONFIGURED_CHAIN_ID,
  formatTokenId,
  shortenAddress,
} from '@/lib/config';
import { BadgeIcon } from './BadgeIcon';
import { useHolder } from './HolderProvider';

const NAV_LINKS = [
  { href: '/', label: 'Arcade' },
  { href: '/leaderboard', label: 'Leaderboard' },
  { href: '/profile', label: 'Profile' },
  { href: '/achievements', label: 'Achievements' },
  { href: '/about', label: 'About' },
];

export function HolderHeader() {
  const pathname = usePathname();
  const {
    activeNft,
    address,
    isPastedMode,
    clearPastedWallet,
    verification,
    selectNft,
    isWrongNetwork,
    switchToRequiredChain,
    isDevPreview,
    disableDevPreview,
  } = useHolder();

  const meta = activeNft ? BADGE_META[activeNft.badge] : null;
  const requiredChainName =
    CHAIN_NAMES[CONFIGURED_CHAIN_ID] || `Chain ${CONFIGURED_CHAIN_ID}`;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#050811]/90 backdrop-blur-xl">
      {/* Persistent Holder Membership Strip */}
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-sm font-semibold tracking-[0.22em] text-white"
          >
            <img
              src="/neverflipped.avif"
              alt="NEVERFLIPPED"
              className="h-7 w-7 rounded-md border border-white/15 object-cover"
            />
            NEVERFLIPPED
          </Link>

          {isDevPreview && (
            <span className="inline-flex items-center gap-1.5 rounded border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-amber-300 uppercase">
              Dev Preview
              <button
                type="button"
                onClick={disableDevPreview}
                className="underline hover:text-white"
              >
                Exit
              </button>
            </span>
          )}
        </div>

        {/* Active NFT Badge & Holding Clock (Always visible on desktop & mobile) */}
        {activeNft && meta && (
          <div className="order-3 flex w-full items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 sm:order-2 sm:w-auto sm:justify-center">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-semibold tracking-wider ${meta.border} ${meta.bg} ${meta.text}`}
              >
                <BadgeIcon tier={activeNft.badge} size={13} />
                {meta.label}
              </span>

              {verification && verification.nfts.length > 1 ? (
                <div className="relative flex items-center">
                  <select
                    aria-label="Select NFT"
                    value={activeNft.tokenId}
                    onChange={(e) => selectNft(Number(e.target.value))}
                    className="appearance-none rounded bg-transparent pr-5 text-xs font-medium text-white focus:outline-none"
                  >
                    {verification.nfts.map((n) => (
                      <option
                        key={n.tokenId}
                        value={n.tokenId}
                        className="bg-[#0b1020] text-white"
                      >
                        NFT {formatTokenId(n.tokenId)} ({n.badge})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-0 h-3 w-3 text-slate-400" />
                </div>
              ) : (
                <span className="text-xs font-medium tracking-wide text-slate-200">
                  NFT {formatTokenId(activeNft.tokenId)}
                </span>
              )}
            </div>

            <div className="hidden h-3.5 w-px bg-white/10 sm:block" />

            <div className="flex items-center gap-3 text-[11px]">
              <span className="font-semibold text-white">
                {activeNft.daysHeld} DAYS HELD
              </span>
              {activeNft.nextBadge ? (
                <div className="hidden items-center gap-2 md:flex">
                  <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${activeNft.progressPercent}%`,
                        backgroundColor: meta.color,
                      }}
                    />
                  </div>
                  <span className="text-slate-400">
                    {activeNft.daysUntilNext}d to {activeNft.nextBadge}
                  </span>
                </div>
              ) : (
                <span className="hidden text-sky-200 md:inline">MAX TIER</span>
              )}
            </div>
          </div>
        )}

        {/* Wallet Controls */}
        <div className="order-2 flex items-center gap-2 sm:order-3">
          {isWrongNetwork && (
            <button
              type="button"
              onClick={switchToRequiredChain}
              className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/50 bg-amber-400/15 px-2.5 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-400/25"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Switch to {requiredChainName}
            </button>
          )}
          {isDevPreview && address ? (
            <span className="rounded-md border border-white/10 bg-white/5 px-3 py-1.5 font-mono text-xs text-slate-300">
              {shortenAddress(address)}
            </span>
          ) : isPastedMode && address ? (
            <div className="flex items-center gap-2">
              <span className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 font-mono text-xs text-slate-200">
                {shortenAddress(address)}
              </span>
              <button
                type="button"
                onClick={clearPastedWallet}
                className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:border-sky-400/40 hover:text-white"
              >
                Change
              </button>
            </div>
          ) : (
            <ConnectButton
              accountStatus={{ smallScreen: 'avatar', largeScreen: 'address' }}
              chainStatus="icon"
              showBalance={false}
            />
          )}
        </div>
      </div>

      {/* Navigation Row */}
      <nav className="border-t border-white/[0.06] bg-[#04070f]/80">
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-1.5 sm:px-6">
          {NAV_LINKS.map((link) => {
            const active =
              link.href === '/'
                ? pathname === '/'
                : pathname?.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium tracking-wide transition ${
                  active
                    ? 'bg-white/10 text-white'
                    : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
