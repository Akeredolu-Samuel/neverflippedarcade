'use client';

import { useEffect, useState } from 'react';
import { Award, Lock, CheckCircle2 } from 'lucide-react';
import { useHolder } from '@/components/HolderProvider';
import { ACHIEVEMENT_CATALOG, BADGE_META } from '@/lib/config';
import type { AchievementItem } from '@/lib/types';

export default function AchievementsPage() {
  const { address } = useHolder();
  const [items, setItems] = useState<AchievementItem[]>(
    ACHIEVEMENT_CATALOG.map((a) => ({
      ...a,
      currentValue: 0,
      unlocked: false,
    }))
  );

  useEffect(() => {
    if (!address) return;
    fetch(`/api/profile?address=${encodeURIComponent(address)}`)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.achievements)) {
          setItems(data.achievements);
        }
      })
      .catch(() => {});
  }, [address]);

  const unlockedCount = items.filter((i) => i.unlocked).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.25em] text-sky-400 uppercase">
            Milestones
          </p>
          <h1 className="mt-1 flex items-center gap-2.5 text-3xl font-semibold text-white">
            <Award className="h-6 w-6 text-amber-300" />
            Achievements
          </h1>
        </div>
        <p className="text-xs font-medium text-slate-400">
          {unlockedCount} / {items.length} unlocked
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => {
          const meta = BADGE_META[item.badgeTier];
          return (
            <div
              key={item.id}
              className={`rounded-2xl border p-5 transition ${
                item.unlocked
                  ? `${meta.border} ${meta.bg}`
                  : 'border-white/10 bg-[#080d1a] opacity-80'
              }`}
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[10px] font-semibold tracking-widest text-slate-400 uppercase">
                  {item.category}
                </span>
                {item.unlocked ? (
                  <CheckCircle2 className="h-4 w-4 text-sky-400" />
                ) : (
                  <Lock className="h-4 w-4 text-slate-600" />
                )}
              </div>
              <h3 className="text-sm font-semibold text-white">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                {item.description}
              </p>
              <div className="mt-4">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: item.unlocked ? '100%' : '0%',
                      backgroundColor: item.unlocked ? meta.color : '#334155',
                    }}
                  />
                </div>
                <p className="mt-1.5 text-[10px] text-slate-500">
                  {item.unlocked ? 'Unlocked' : 'Locked'}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
