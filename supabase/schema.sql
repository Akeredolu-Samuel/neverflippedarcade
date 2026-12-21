-- NEVERFLIPPED NFT Holder Arcade — Supabase Schema
-- Run this in your Supabase SQL Editor.

create extension if not exists "pgcrypto";

-- Holder profiles (one per wallet, active token selectable)
create table if not exists public.holder_profiles (
  wallet_address text primary key,
  username text unique,
  avatar_color text default '#38bdf8',
  active_token_id integer,
  verified_badge text not null default 'IRON' check (verified_badge in ('IRON', 'GOLD', 'DIAMOND')),
  verified_days_held integer not null default 0,
  holding_started_at timestamptz,
  last_verified_at timestamptz not null default now(),
  high_score integer not null default 0,
  games_played integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Individual game runs (inserted only by server API with service role after validation)
create table if not exists public.game_scores (
  id uuid primary key default gen_random_uuid(),
  wallet_address text not null references public.holder_profiles(wallet_address) on delete cascade,
  token_id integer not null,
  badge text not null check (badge in ('IRON', 'GOLD', 'DIAMOND')),
  score integer not null check (score >= 0 and score <= 500000),
  distance integer not null check (distance >= 0),
  duration_seconds numeric(10, 2) not null check (duration_seconds >= 0),
  pickups integer not null default 0 check (pickups >= 0),
  level_reached integer not null default 1 check (level_reached >= 1),
  run_token text not null unique,
  created_at timestamptz not null default now()
);

create index if not exists idx_game_scores_wallet on public.game_scores(wallet_address);
create index if not exists idx_game_scores_score_desc on public.game_scores(score desc);
create index if not exists idx_game_scores_created_at on public.game_scores(created_at desc);

-- Achievement definitions
create table if not exists public.achievements (
  id text primary key,
  title text not null,
  description text not null,
  category text not null,
  target_value integer not null,
  badge_tier text not null default 'IRON' check (badge_tier in ('IRON', 'GOLD', 'DIAMOND'))
);

-- Unlocked achievements per wallet
create table if not exists public.holder_achievements (
  wallet_address text not null references public.holder_profiles(wallet_address) on delete cascade,
  achievement_id text not null references public.achievements(id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key (wallet_address, achievement_id)
);

-- Seed core achievements
insert into public.achievements (id, title, description, category, target_value, badge_tier) values
  ('first-run', 'First Run', 'Complete your first run in NEVERFALL.', 'Milestone', 1, 'IRON'),
  ('still-standing', 'Still Standing', 'Survive for 60 seconds in a single run.', 'Endurance', 60, 'IRON'),
  ('unbreakable', 'Unbreakable', 'Reach 5,000 points in a single run.', 'Score', 5000, 'GOLD'),
  ('the-grinder', 'The Grinder', 'Play 50 total games in the arcade.', 'Dedication', 50, 'GOLD'),
  ('diamond-run', 'Diamond Run', 'Reach 10,000 points in a single run.', 'Score', 10000, 'DIAMOND'),
  ('daily-champion', 'Daily Champion', 'Finish inside the top 3 on the daily leaderboard.', 'Ranking', 1, 'DIAMOND'),
  ('collector-50', 'Momentum', 'Collect 50 energy shards in a single run.', 'Skill', 50, 'IRON'),
  ('distance-1k', 'Horizon', 'Travel 1,000 meters in a single run.', 'Endurance', 1000, 'GOLD')
on conflict (id) do nothing;

-- Server-issued game sessions (anti-cheat run token)
create table if not exists public.game_sessions (
  run_token text primary key,
  wallet_address text not null,
  token_id integer not null,
  badge text not null check (badge in ('IRON', 'GOLD', 'DIAMOND')),
  started_at timestamptz not null default now(),
  used boolean not null default false
);

-- Row Level Security
alter table public.holder_profiles enable row level security;
alter table public.game_scores enable row level security;
alter table public.achievements enable row level security;
alter table public.holder_achievements enable row level security;
alter table public.game_sessions enable row level security;

-- Public read policies (leaderboards, profiles, achievements catalog)
create policy "Public read holder_profiles"
  on public.holder_profiles for select using (true);

create policy "Public read game_scores"
  on public.game_scores for select using (true);

create policy "Public read achievements"
  on public.achievements for select using (true);

create policy "Public read holder_achievements"
  on public.holder_achievements for select using (true);

-- Note: All writes (INSERT/UPDATE/DELETE) are performed strictly by Next.js API routes
-- using the Supabase service_role key after server-side NFT ownership & run validation.
