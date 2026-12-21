'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, ArrowUp } from 'lucide-react';
import type { BadgeTier } from '@/lib/types';
import { BADGE_META, formatTokenId } from '@/lib/config';
import { BadgeIcon } from './BadgeIcon';

interface NeverfallGameProps {
  walletAddress: string;
  tokenId: number;
  badge: BadgeTier;
  initialHighScore?: number;
  onScoreSubmitted?: (result: {
    score: number;
    highScore?: number;
    unlockedAchievements?: string[];
  }) => void;
}

type GamePhase = 'idle' | 'playing' | 'paused' | 'gameover';

interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  hasObstacle: boolean;
  obstacleX: number;
  obstacleH: number;
}

interface Shard {
  x: number;
  y: number;
  collected: boolean;
  phase: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

const PALETTES: Record<
  BadgeTier,
  {
    bgTop: string;
    bgBottom: string;
    star: string;
    grid: string;
    platformTop: string;
    platformBody: string;
    player: string;
    playerCore: string;
    trail: string;
    shard: string;
    obstacle: string;
  }
> = {
  IRON: {
    bgTop: '#050812',
    bgBottom: '#0b1326',
    star: 'rgba(148, 163, 184, 0.55)',
    grid: 'rgba(56, 189, 248, 0.08)',
    platformTop: '#38bdf8',
    platformBody: '#131d33',
    player: '#e2e8f0',
    playerCore: '#38bdf8',
    trail: 'rgba(56, 189, 248, 0.55)',
    shard: '#38bdf8',
    obstacle: '#f43f5e',
  },
  GOLD: {
    bgTop: '#070811',
    bgBottom: '#16130b',
    star: 'rgba(243, 210, 114, 0.5)',
    grid: 'rgba(212, 175, 55, 0.09)',
    platformTop: '#d4af37',
    platformBody: '#1f1a10',
    player: '#f3d272',
    playerCore: '#fff7d6',
    trail: 'rgba(212, 175, 55, 0.65)',
    shard: '#fde047',
    obstacle: '#fb7185',
  },
  DIAMOND: {
    bgTop: '#030814',
    bgBottom: '#0c1f3a',
    star: 'rgba(224, 242, 254, 0.78)',
    grid: 'rgba(186, 230, 253, 0.12)',
    platformTop: '#e0f2fe',
    platformBody: '#11223d',
    player: '#f8fafc',
    playerCore: '#7dd3fc',
    trail: 'rgba(224, 242, 254, 0.8)',
    shard: '#bae6fd',
    obstacle: '#f43f5e',
  },
};

const CANVAS_W = 960;
const CANVAS_H = 440;

export function NeverfallGame({
  walletAddress,
  tokenId,
  badge,
  initialHighScore = 0,
  onScoreSubmitted,
}: NeverfallGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const runTokenRef = useRef<string | null>(null);
  const nftImgRef = useRef<HTMLImageElement | null>(null);
  const [nftLoaded, setNftLoaded] = useState(false);

  // Load default NeverFlipped character image immediately; override with holder NFT image when available
  useEffect(() => {
    let cancelled = false;
    const defaultImg = new Image();
    defaultImg.onload = () => {
      if (!cancelled && !nftImgRef.current) {
        nftImgRef.current = defaultImg;
      }
    };
    defaultImg.src = '/character.avif';

    setNftLoaded(false);
    if (!tokenId || tokenId <= 0) {
      return () => {
        cancelled = true;
      };
    }

    fetch(`/api/nft-image?tokenId=${tokenId}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled || !data?.imageUrl) return;
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          if (cancelled) return;
          nftImgRef.current = img;
          setNftLoaded(true);
        };
        img.src = data.imageUrl;
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [tokenId]);

  const [phase, setPhase] = useState<GamePhase>('idle');
  const [score, setScore] = useState(0);
  const [distance, setDistance] = useState(0);
  const [highScore, setHighScore] = useState(initialHighScore);
  const [level, setLevel] = useState(1);
  const [pickups, setPickups] = useState(0);
  const [lastUnlocked, setLastUnlocked] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setHighScore((prev) => Math.max(prev, initialHighScore));
  }, [initialHighScore]);

  // Mutable game state for 60fps loop
  const stateRef = useRef({
    phase: 'idle' as GamePhase,
    speed: 310,
    elapsed: 0,
    distance: 0,
    score: 0,
    pickups: 0,
    level: 1,
    playerX: 160,
    playerY: 220,
    playerW: 26,
    playerH: 32,
    vy: 0,
    grounded: false,
    jumpsLeft: 2,
    coyoteTimer: 0,
    jumpBuffer: 0,
    platforms: [] as Platform[],
    shards: [] as Shard[],
    particles: [] as Particle[],
    levelBannerTimer: 0,
    levelBannerText: '',
    stars: Array.from({ length: 48 }, () => ({
      x: Math.random() * CANVAS_W,
      y: Math.random() * (CANVAS_H - 60),
      r: 0.8 + Math.random() * 1.6,
      s: 0.15 + Math.random() * 0.45,
    })),
    gridOffset: 0,
    hudTimer: 0,
  });

  const spawnBurst = useCallback(
    (x: number, y: number, color: string, count = 8) => {
      const s = stateRef.current;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const spd = 60 + Math.random() * 160;
        s.particles.push({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 30,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.25,
          size: 2 + Math.random() * 2.5,
          color,
        });
      }
    },
    []
  );

  const resetWorld = useCallback(() => {
    const s = stateRef.current;
    s.speed = 310;
    s.elapsed = 0;
    s.distance = 0;
    s.score = 0;
    s.pickups = 0;
    s.level = 1;
    s.playerX = 160;
    s.playerY = 230;
    s.vy = 0;
    s.grounded = true;
    s.jumpsLeft = 2;
    s.coyoteTimer = 0.12;
    s.jumpBuffer = 0;
    s.particles = [];
    s.shards = [];
    s.hudTimer = 0;
    s.platforms = [
      {
        x: 40,
        y: 280,
        w: 440,
        h: 22,
        hasObstacle: false,
        obstacleX: 0,
        obstacleH: 0,
      },
      {
        x: 560,
        y: 260,
        w: 320,
        h: 22,
        hasObstacle: false,
        obstacleX: 0,
        obstacleH: 0,
      },
      {
        x: 960,
        y: 290,
        w: 290,
        h: 22,
        hasObstacle: true,
        obstacleX: 1110,
        obstacleH: 26,
      },
    ];
    for (let i = 0; i < 4; i++) {
      s.shards.push({
        x: 610 + i * 52,
        y: 215,
        collected: false,
        phase: i * 0.6,
      });
    }
  }, []);

  const submitScore = useCallback(async () => {
    const s = stateRef.current;
    const finalScore = Math.floor(s.score);
    const finalDistance = Math.floor(s.distance);
    const finalDuration = Number(s.elapsed.toFixed(2));
    const finalPickups = s.pickups;
    const finalLevel = s.level;

    setHighScore((prev) => Math.max(prev, finalScore));
    setSubmitting(true);
    try {
      const res = await fetch('/api/game/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          runToken: runTokenRef.current || `local-${Date.now()}`,
          walletAddress,
          tokenId,
          badge,
          score: finalScore,
          distance: finalDistance,
          durationSeconds: finalDuration,
          pickups: finalPickups,
          levelReached: finalLevel,
        }),
      });
      const data = await res.json();
      if (data?.unlockedAchievements) {
        setLastUnlocked(data.unlockedAchievements);
      }
      if (typeof data?.highScore === 'number') {
        setHighScore((prev) => Math.max(prev, data.highScore));
      }
      onScoreSubmitted?.({
        score: finalScore,
        highScore: data?.highScore,
        unlockedAchievements: data?.unlockedAchievements,
      });
    } catch {
      // Keep UI smooth even if offline
    } finally {
      setSubmitting(false);
    }
  }, [walletAddress, tokenId, badge, onScoreSubmitted]);

  const startGame = useCallback(async () => {
    resetWorld();
    stateRef.current.phase = 'playing';
    setPhase('playing');
    setScore(0);
    setDistance(0);
    setLevel(1);
    setPickups(0);
    setLastUnlocked([]);
    lastTimeRef.current = performance.now();

    try {
      const res = await fetch('/api/game/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ walletAddress, tokenId, badge }),
      });
      const data = await res.json();
      runTokenRef.current = data?.runToken || null;
    } catch {
      runTokenRef.current = null;
    }
  }, [resetWorld, walletAddress, tokenId, badge]);

  const togglePause = useCallback(() => {
    const s = stateRef.current;
    if (s.phase === 'playing') {
      s.phase = 'paused';
      setPhase('paused');
    } else if (s.phase === 'paused') {
      s.phase = 'playing';
      lastTimeRef.current = performance.now();
      setPhase('playing');
    }
  }, []);

  const triggerJump = useCallback(() => {
    const s = stateRef.current;
    if (s.phase === 'idle' || s.phase === 'gameover') {
      void startGame();
      return;
    }
    if (s.phase !== 'playing') return;
    s.jumpBuffer = 0.14;
  }, [startGame]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (
        e.code === 'Space' ||
        e.code === 'ArrowUp' ||
        e.code === 'KeyW'
      ) {
        e.preventDefault();
        triggerJump();
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        togglePause();
      } else if (e.code === 'KeyR' && stateRef.current.phase === 'gameover') {
        void startGame();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerJump, togglePause, startGame]);

  // Main render + physics loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = PALETTES[badge];
    resetWorld();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - (lastTimeRef.current || now)) / 1000));
      lastTimeRef.current = now;
      const s = stateRef.current;

      if (s.phase === 'playing') {
        s.elapsed += dt;
        const newLevel = 1 + Math.floor(s.elapsed / 15);
        if (newLevel > s.level) {
          s.levelBannerText = `LEVEL ${newLevel}`;
          s.levelBannerTimer = 1.6;
          spawnBurst(s.playerX + s.playerW / 2, s.playerY, palette.playerCore, 12);
        }
        s.level = newLevel;
        if (s.levelBannerTimer > 0) s.levelBannerTimer = Math.max(0, s.levelBannerTimer - dt);
        s.speed = Math.min(540, 275 + s.elapsed * 6.5 + (s.level - 1) * 8);
        s.distance += (s.speed * dt) / 14;
        s.score += dt * (20 + s.level * 2) + (s.speed * dt) / 15;
        s.gridOffset = (s.gridOffset + s.speed * dt * 0.4) % 48;

        // Stars parallax
        for (const st of s.stars) {
          st.x -= s.speed * st.s * dt * 0.25;
          if (st.x < 0) st.x = CANVAS_W;
        }

        // Coyote & jump buffer
        if (s.grounded) {
          s.coyoteTimer = 0.12;
          s.jumpsLeft = 2;
        } else {
          s.coyoteTimer = Math.max(0, s.coyoteTimer - dt);
        }
        s.jumpBuffer = Math.max(0, s.jumpBuffer - dt);

        if (s.jumpBuffer > 0 && (s.coyoteTimer > 0 || s.jumpsLeft > 0)) {
          s.vy = s.coyoteTimer > 0 ? -570 : -515;
          s.grounded = false;
          s.coyoteTimer = 0;
          s.jumpsLeft = Math.max(0, s.jumpsLeft - 1);
          s.jumpBuffer = 0;
          spawnBurst(s.playerX + s.playerW / 2, s.playerY + s.playerH, palette.trail, 7);
        }

        // Gravity
        const prevBottom = s.playerY + s.playerH;
        s.vy += 1550 * dt;
        s.playerY += s.vy * dt;
        s.grounded = false;

        // Move platforms
        for (const p of s.platforms) {
          p.x -= s.speed * dt;
          if (p.hasObstacle) p.obstacleX -= s.speed * dt;
        }

        // Spawn new platforms with balanced difficulty per level
        let rightMost = s.platforms.reduce((m, p) => Math.max(m, p.x + p.w), 0);
        while (rightMost < CANVAS_W + 420) {
          const gap =
            72 + Math.random() * Math.min(125, 48 + s.level * 10);
          const minW = Math.max(165, 225 - s.level * 6);
          const w = minW + Math.random() * Math.max(140, 210 - s.level * 6);
          const prevY = s.platforms[s.platforms.length - 1]?.y ?? 270;
          const deltaY = (Math.random() - 0.5) * Math.min(100, 70 + s.level * 6);
          const y = Math.max(175, Math.min(340, prevY + deltaY));
          const obstacleChance = Math.min(0.45, 0.16 + s.level * 0.06);
          const hasObstacle = s.level >= 2 && w > 240 && Math.random() < obstacleChance;
          const obstacleX = rightMost + gap + w * (0.48 + Math.random() * 0.24);
          const obstacleH = s.level >= 4 && Math.random() < 0.3 ? 28 : 22;

          s.platforms.push({
            x: rightMost + gap,
            y,
            w,
            h: 22,
            hasObstacle,
            obstacleX,
            obstacleH,
          });

          // Spawn collectible shards above platform
          if (Math.random() < 0.72) {
            const count = 2 + Math.floor(Math.random() * 3);
            for (let i = 0; i < count; i++) {
              s.shards.push({
                x: rightMost + gap + 45 + i * 44,
                y: y - 48 - (i % 2) * 14,
                collected: false,
                phase: i * 0.7,
              });
            }
          }
          rightMost += gap + w;
        }
        s.platforms = s.platforms.filter((p) => p.x + p.w > -120);

        // Platform & obstacle collisions
        for (const p of s.platforms) {
          const horizOverlap =
            s.playerX + s.playerW - 2 > p.x && s.playerX + 2 < p.x + p.w;
          const currBottom = s.playerY + s.playerH;
          if (
            horizOverlap &&
            s.vy >= 0 &&
            prevBottom <= p.y + 16 &&
            currBottom >= p.y
          ) {
            s.playerY = p.y - s.playerH;
            s.vy = 0;
            s.grounded = true;
          }

          if (p.hasObstacle) {
            const ox = p.obstacleX;
            const oy = p.y - p.obstacleH;
            const hit =
              s.playerX + s.playerW - 8 > ox - 7 &&
              s.playerX + 8 < ox + 7 &&
              s.playerY + s.playerH - 5 > oy;
            if (hit) {
              spawnBurst(s.playerX + s.playerW / 2, s.playerY + s.playerH / 2, palette.obstacle, 18);
              s.phase = 'gameover';
              setPhase('gameover');
              setScore(Math.floor(s.score));
              setDistance(Math.floor(s.distance));
              setLevel(s.level);
              setPickups(s.pickups);
              void submitScore();
              break;
            }
          }
        }

        // Shards
        for (const sh of s.shards) {
          sh.x -= s.speed * dt;
          sh.phase += dt * 4;
          if (!sh.collected) {
            const dx = s.playerX + s.playerW / 2 - sh.x;
            const dy = s.playerY + s.playerH / 2 - sh.y;
            if (dx * dx + dy * dy < 26 * 26) {
              sh.collected = true;
              s.pickups += 1;
              s.score += 75;
              spawnBurst(sh.x, sh.y, palette.shard, 8);
            }
          }
        }
        s.shards = s.shards.filter((sh) => sh.x > -40 && !sh.collected);

        // Player trail particles
        if (Math.random() < (badge === 'DIAMOND' ? 0.85 : badge === 'GOLD' ? 0.65 : 0.4)) {
          s.particles.push({
            x: s.playerX + 2,
            y: s.playerY + s.playerH * (0.4 + Math.random() * 0.4),
            vx: -60 - Math.random() * 40,
            vy: (Math.random() - 0.5) * 20,
            life: 0,
            maxLife: 0.25 + Math.random() * 0.18,
            size: badge === 'DIAMOND' ? 3 : 2,
            color: palette.trail,
          });
        }

        // Fall death
        if (s.playerY > CANVAS_H + 40) {
          s.phase = 'gameover';
          setPhase('gameover');
          setScore(Math.floor(s.score));
          setDistance(Math.floor(s.distance));
          setLevel(s.level);
          setPickups(s.pickups);
          void submitScore();
        }

        // Throttled HUD updates
        s.hudTimer += dt;
        if (s.hudTimer >= 0.08) {
          s.hudTimer = 0;
          setScore(Math.floor(s.score));
          setDistance(Math.floor(s.distance));
          setLevel(s.level);
          setPickups(s.pickups);
        }
      }

      // Particles update
      for (const pt of s.particles) {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life += dt;
      }
      s.particles = s.particles.filter((pt) => pt.life < pt.maxLife);

      // --- DRAW ---
      const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      grad.addColorStop(0, palette.bgTop);
      grad.addColorStop(1, palette.bgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Horizon perspective grid
      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 1;
      for (let x = -s.gridOffset; x < CANVAS_W; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, CANVAS_H - 90);
        ctx.lineTo(x - 14, CANVAS_H);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, CANVAS_H - 90);
      ctx.lineTo(CANVAS_W, CANVAS_H - 90);
      ctx.stroke();

      // Stars
      ctx.fillStyle = palette.star;
      for (const st of s.stars) {
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Platforms
      for (const p of s.platforms) {
        ctx.fillStyle = palette.platformBody;
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = palette.platformTop;
        ctx.fillRect(p.x, p.y, p.w, 3.5);

        if (p.hasObstacle) {
          ctx.fillStyle = palette.obstacle;
          ctx.beginPath();
          ctx.moveTo(p.obstacleX, p.y - p.obstacleH);
          ctx.lineTo(p.obstacleX - 11, p.y);
          ctx.lineTo(p.obstacleX + 11, p.y);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Shards
      for (const sh of s.shards) {
        const yOff = Math.sin(sh.phase) * 4;
        ctx.save();
        ctx.translate(sh.x, sh.y + yOff);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = palette.shard;
        ctx.fillRect(-5, -5, 10, 10);
        ctx.restore();
      }

      // Particles
      for (const pt of s.particles) {
        const alpha = 1 - pt.life / pt.maxLife;
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
      }
      ctx.globalAlpha = 1;

      // Player character (renders actual NFT image when loaded, badge skin fallback)
      ctx.save();
      ctx.translate(s.playerX, s.playerY);
      const nftImg = nftImgRef.current;
      if (nftImg && nftImg.complete && nftImg.naturalWidth > 0) {
        const size = 34;
        const ox = (s.playerW - size) / 2;
        const oy = s.playerH - size;
        ctx.beginPath();
        ctx.roundRect(ox, oy, size, size, 6);
        ctx.save();
        ctx.clip();
        ctx.drawImage(nftImg, ox, oy, size, size);
        ctx.restore();
        ctx.strokeStyle =
          badge === 'DIAMOND'
            ? '#bae6fd'
            : badge === 'GOLD'
            ? '#d4af37'
            : '#38bdf8';
        ctx.lineWidth = badge === 'DIAMOND' ? 2.2 : 1.8;
        ctx.stroke();
      } else {
        ctx.fillStyle = palette.player;
        ctx.fillRect(0, 0, s.playerW, s.playerH);
        ctx.fillStyle = palette.playerCore;
        ctx.fillRect(6, 7, 14, 7);
        if (badge === 'GOLD') {
          ctx.strokeStyle = '#fff7d6';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(0, 0, s.playerW, s.playerH);
        } else if (badge === 'DIAMOND') {
          ctx.strokeStyle = '#bae6fd';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(-1, -1, s.playerW + 2, s.playerH + 2);
        }
      }
      ctx.restore();

      // Level-up banner on canvas
      if (s.levelBannerTimer > 0) {
        const alpha = Math.min(1, s.levelBannerTimer * 1.4);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '700 22px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = palette.platformTop;
        ctx.fillText(s.levelBannerText, CANVAS_W / 2, 74 - (1.6 - s.levelBannerTimer) * 10);
        ctx.restore();
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    lastTimeRef.current = performance.now();
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [badge, resetWorld, spawnBurst, submitScore]);

  const meta = BADGE_META[badge];

  return (
    <div className="w-full overflow-hidden rounded-2xl border border-white/10 bg-[#070c18]">
      {/* Game HUD Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#050914] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-4">
          <div>
            <p className="text-[10px] tracking-[0.2em] text-slate-500 uppercase">
              Score
            </p>
            <p className="font-mono text-lg font-semibold text-white">
              {score.toLocaleString()}
            </p>
          </div>
          <div className="h-7 w-px bg-white/10" />
          <div>
            <p className="text-[10px] tracking-[0.2em] text-slate-500 uppercase">
              Distance
            </p>
            <p className="font-mono text-sm font-medium text-slate-200">
              {distance}m
            </p>
          </div>
          <div className="hidden h-7 w-px bg-white/10 sm:block" />
          <div className="hidden sm:block">
            <p className="text-[10px] tracking-[0.2em] text-slate-500 uppercase">
              Best
            </p>
            <p className="font-mono text-sm font-medium text-sky-300">
              {highScore.toLocaleString()}
            </p>
          </div>
          <div className="hidden h-7 w-px bg-white/10 md:block" />
          <div className="hidden md:block">
            <p className="text-[10px] tracking-[0.2em] text-slate-500 uppercase">
              Level
            </p>
            <p className="font-mono text-sm font-medium text-slate-200">
              {level}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`hidden items-center gap-1.5 rounded border px-2 py-1 text-[10px] font-semibold tracking-wider sm:inline-flex ${meta.border} ${meta.bg} ${meta.text}`}
          >
            <BadgeIcon tier={badge} size={12} />
            {nftLoaded ? `NFT ${formatTokenId(tokenId)}` : `${meta.label} SKIN · ${formatTokenId(tokenId)}`}
          </span>
          {(phase === 'playing' || phase === 'paused') && (
            <button
              type="button"
              onClick={togglePause}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/10"
            >
              {phase === 'paused' ? (
                <>
                  <Play className="h-3.5 w-3.5" /> Resume
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5" /> Pause
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => void startGame()}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {phase === 'idle' ? 'Play' : 'Restart'}
          </button>
        </div>
      </div>

      {/* Canvas Container */}
      <div className="relative select-none">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onPointerDown={(e) => {
            if (phase === 'playing') {
              e.preventDefault();
              triggerJump();
            }
          }}
          className="block h-auto w-full touch-none bg-[#050812]"
        />

        {phase === 'idle' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#040711]/75 p-6 text-center backdrop-blur-[2px]">
            <p className="mb-2 text-[11px] font-semibold tracking-[0.3em] text-sky-400 uppercase">
              NeverFlipped Arena
            </p>
            <h2 className="mb-3 text-4xl font-semibold tracking-[0.12em] text-white sm:text-5xl">
              NEVERFALL
            </h2>
            <p className="mb-6 max-w-md text-xs leading-relaxed text-slate-300 sm:text-sm">
              Auto-run across floating platforms, clear gaps and spikes, and
              collect energy shards. Double-jump with{' '}
              <kbd className="rounded border border-white/20 bg-white/10 px-1.5 py-0.5 text-[11px]">
                Space
              </kbd>{' '}
              /{' '}
              <kbd className="rounded border border-white/20 bg-white/10 px-1.5 py-0.5 text-[11px]">
                ↑
              </kbd>{' '}
              or tap.
            </p>
            <button
              type="button"
              onClick={() => void startGame()}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-400 px-8 py-3 text-sm font-semibold tracking-wider text-slate-950 transition hover:bg-sky-300"
            >
              <Play className="h-4 w-4 fill-current" />
              PLAY NEVERFALL
            </button>
          </div>
        )}

        {phase === 'paused' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#040711]/75 backdrop-blur-sm">
            <h3 className="mb-4 text-2xl font-semibold tracking-widest text-white">
              PAUSED
            </h3>
            <button
              type="button"
              onClick={togglePause}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-400 px-6 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-300"
            >
              <Play className="h-4 w-4 fill-current" />
              Resume Run
            </button>
          </div>
        )}

        {phase === 'gameover' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#040711]/82 p-6 text-center backdrop-blur-sm">
            <p className="mb-1 text-[11px] font-semibold tracking-[0.25em] text-rose-400 uppercase">
              Run Ended
            </p>
            <h3 className="mb-4 font-mono text-4xl font-semibold text-white">
              {score.toLocaleString()}
            </h3>
            <div className="mb-5 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-300">
              <span>Distance: {distance}m</span>
              <span>Shards: {pickups}</span>
              <span>Level: {level}</span>
            </div>
            {lastUnlocked.length > 0 && (
              <p className="mb-4 rounded-md border border-sky-400/30 bg-sky-400/10 px-3 py-1.5 text-xs text-sky-200">
                Achievements unlocked: {lastUnlocked.length}
              </p>
            )}
            <p className="mb-5 text-[11px] text-slate-400">
              {submitting
                ? 'Validating score on server...'
                : 'Score validated for this session.'}
            </p>
            <button
              type="button"
              onClick={() => void startGame()}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-400 px-7 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-300"
            >
              <RotateCcw className="h-4 w-4" />
              PLAY AGAIN
            </button>
          </div>
        )}
      </div>

      {/* Mobile Touch Control Bar */}
      <div className="flex items-center justify-between border-t border-white/10 bg-[#050914] px-4 py-2.5 sm:px-5">
        <p className="text-[11px] text-slate-500">
          Desktop: Space / ↑ / W to jump (double-jump enabled) · P to pause
        </p>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            triggerJump();
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-400/15 px-5 py-2 text-xs font-semibold tracking-wider text-sky-200 active:bg-sky-400/30 sm:hidden"
        >
          <ArrowUp className="h-4 w-4" />
          JUMP
        </button>
      </div>
    </div>
  );
}
