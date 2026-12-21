import { BadgeIcon } from '@/components/BadgeIcon';
import {
  CHAIN_NAMES,
  COLLECTION_SUPPLY,
  CONFIGURED_CHAIN_ID,
  NFT_CONTRACT_ADDRESS,
} from '@/lib/config';

const TIERS = [
  {
    tier: 'IRON' as const,
    range: '0–29 Days Held',
    perks: 'Standard runner appearance, deep navy arena, electric blue accents.',
  },
  {
    tier: 'GOLD' as const,
    range: '30–89 Days Held',
    perks: 'Metallic gold runner skin, golden particle trail, gold profile frame.',
  },
  {
    tier: 'DIAMOND' as const,
    range: '90+ Days Held',
    perks: 'Diamond-white crystalline skin, prism arena environment, special particles.',
  },
];

export default function AboutPage() {
  const chainName =
    CHAIN_NAMES[CONFIGURED_CHAIN_ID] || `Chain ${CONFIGURED_CHAIN_ID}`;

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.25em] text-sky-400 uppercase">
          The Philosophy
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Hold longer. Play harder. Never flip.
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-400">
          NEVERFLIPPED is an exclusive browser-based arcade built for holders of
          the {COLLECTION_SUPPLY.toLocaleString()}-piece NeverFlipped NFT
          collection. Your badge tier is derived directly from verified on-chain
          holding duration. While you hold, your level never drops. If an NFT is
          sold or transferred, the next buyer&apos;s holding clock starts back at
          zero.
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        {TIERS.map((t) => (
          <div
            key={t.tier}
            className="rounded-2xl border border-white/10 bg-[#080d1a] p-6"
          >
            <BadgeIcon tier={t.tier} size={28} className="mb-4" />
            <h2 className="text-base font-semibold tracking-wider text-white">
              {t.tier}
            </h2>
            <p className="mt-1 text-xs font-medium text-sky-300">{t.range}</p>
            <p className="mt-3 text-xs leading-relaxed text-slate-400">
              {t.perks}
            </p>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-white/10 bg-[#080d1a] p-6">
        <h2 className="mb-4 text-sm font-semibold tracking-wide text-white">
          Verified Collection Parameters
        </h2>
        <dl className="grid gap-4 text-xs sm:grid-cols-2">
          <div>
            <dt className="text-slate-500">Contract Address</dt>
            <dd className="mt-1 break-all font-mono text-slate-200">
              {NFT_CONTRACT_ADDRESS}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Configured Network</dt>
            <dd className="mt-1 text-slate-200">{chainName}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Token Standard</dt>
            <dd className="mt-1 text-slate-200">ERC-721</dd>
          </div>
          <div>
            <dt className="text-slate-500">Fixed Supply</dt>
            <dd className="mt-1 text-slate-200">
              {COLLECTION_SUPPLY.toLocaleString()} NFTs
            </dd>
          </div>
        </dl>
        <p className="mt-5 border-t border-white/10 pt-4 text-xs text-slate-400">
          All badge tiers are purely cosmetic privileges—every holder competes
          on equal gameplay mechanics in NEVERFALL.
        </p>
      </section>
    </div>
  );
}
