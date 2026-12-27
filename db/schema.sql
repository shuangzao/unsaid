-- Unsaid di Neon Postgres. Akses hanya server-side (DATABASE_URL di env Vercel).
create table if not exists unsaid_posts (
  id uuid primary key default gen_random_uuid(),
  text text not null check (char_length(text) between 10 and 500),
  category text not null check (category in ('Cinta','Sekolah/Kampus','Kerja','Keluarga','Rahasia','Lucu')),
  color text not null default '#FFE89A',
  alias text not null default 'Anonim' check (char_length(alias) <= 24),
  kampus_id text,
  kampus_nama text check (char_length(kampus_nama) <= 160),
  status text not null default 'tahan' check (status in ('lolos','tahan','tolak')),
  moderation_reason text,
  reports int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists unsaid_reactions (
  post_id uuid not null references unsaid_posts(id) on delete cascade,
  reaction text not null check (reaction in ('hati','peluk','tertawa')),
  voter text not null,
  primary key (post_id, reaction, voter)
);
create table if not exists unsaid_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references unsaid_posts(id) on delete cascade,
  alias text not null default 'Anonim' check (char_length(alias) <= 24),
  text text not null check (char_length(text) between 2 and 240),
  status text not null default 'tahan' check (status in ('lolos','tahan','tolak')),
  created_at timestamptz not null default now()
);
create table if not exists unsaid_notification_tokens (
  token text primary key,
  device_id text not null,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index if not exists unsaid_posts_board_idx on unsaid_posts (status, created_at desc);
