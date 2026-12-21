'use client';

import type { BadgeTier } from '@/lib/types';

interface BadgeIconProps {
  tier: BadgeTier;
  size?: number;
  className?: string;
}

export function BadgeIcon({ tier, size = 20, className = '' }: BadgeIconProps) {
  if (tier === 'DIAMOND') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={className}
        aria-label="Diamond Badge"
      >
        <path
          d="M12 2L21 9.5L12 22L3 9.5L12 2Z"
          fill="rgba(224,242,254,0.18)"
          stroke="#e0f2fe"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M3 9.5H21M12 2L8.5 9.5L12 22L15.5 9.5L12 2Z"
          stroke="#7dd3fc"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (tier === 'GOLD') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={className}
        aria-label="Gold Badge"
      >
        <path
          d="M12 2.5L20 7V17L12 21.5L4 17V7L12 2.5Z"
          fill="rgba(212,175,55,0.16)"
          stroke="#d4af37"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M12 6.5L16.2 9V15L12 17.5L7.8 15V9L12 6.5Z"
          stroke="#f3d272"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-label="Iron Badge"
    >
      <path
        d="M12 3L19 6.5V12.5C19 16.5 16 19.8 12 21C8 19.8 5 16.5 5 12.5V6.5L12 3Z"
        fill="rgba(148,163,184,0.14)"
        stroke="#94a3b8"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M12 7V16.5M8.5 10.5L12 8.5L15.5 10.5"
        stroke="#cbd5e1"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
