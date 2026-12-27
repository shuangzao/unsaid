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
  primary key (post_id, voter) -- satu voter hanya satu reaksi per pengakuan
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

-- Identitas perangkat (FingerprintJS visitorId) & kepemilikan
create table if not exists unsaid_device_accounts (
  id text primary key,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
alter table unsaid_posts add column if not exists owner_id text;
alter table unsaid_comments add column if not exists owner_id text;
alter table unsaid_comments add column if not exists parent_id uuid references unsaid_comments(id) on delete cascade;
alter table unsaid_comments add column if not exists read_at timestamptz;
create table if not exists unsaid_reports (
  post_id uuid not null references unsaid_posts(id) on delete cascade,
  device_id text not null,
  created_at timestamptz not null default now(),
  primary key (post_id, device_id)
);
create index if not exists unsaid_posts_owner_idx on unsaid_posts (owner_id, created_at desc);
create index if not exists unsaid_comments_post_idx on unsaid_comments (post_id, created_at asc);
create table if not exists unsaid_device_aliases (
  fingerprint text primary key,
  device_id text not null references unsaid_device_accounts(id) on delete cascade,
  signals jsonb not null default '{}',
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
alter table unsaid_device_accounts add column if not exists recovery_code_hash text;
create extension if not exists pg_trgm;
create index if not exists unsaid_posts_text_trgm_idx on unsaid_posts using gin (text gin_trgm_ops);
create index if not exists unsaid_posts_category_idx on unsaid_posts (status, category, created_at desc);
create index if not exists unsaid_posts_kampus_idx on unsaid_posts (status, kampus_nama, created_at desc);
create index if not exists unsaid_reactions_post_idx on unsaid_reactions (post_id, reaction);
create table if not exists unsaid_mentions (
  post_id uuid references unsaid_posts(id) on delete cascade,
  comment_id uuid references unsaid_comments(id) on delete cascade,
  mentioned_alias text not null,
  device_id text,
  created_at timestamptz not null default now()
);
create table if not exists unsaid_hashtags (
  post_id uuid not null references unsaid_posts(id) on delete cascade,
  tag text not null,
  primary key (post_id, tag)
);
create index if not exists unsaid_hashtags_tag_idx on unsaid_hashtags (tag);
create index if not exists unsaid_mentions_alias_idx on unsaid_mentions (lower(mentioned_alias));
create table if not exists unsaid_comment_reactions (
  comment_id uuid not null references unsaid_comments(id) on delete cascade,
  voter text not null,
  created_at timestamptz not null default now(),
  primary key (comment_id, voter)
);
