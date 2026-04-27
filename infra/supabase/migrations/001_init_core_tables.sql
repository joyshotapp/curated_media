-- T01: Core schema v1 for personalized media platform
-- Target: Supabase PostgreSQL

create extension if not exists pgcrypto;

-- Optional for later vector features.
create extension if not exists vector;

-- 1) articles
create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  source text not null,
  url text not null unique,
  published_at timestamptz,
  author text,
  full_text text,
  trust_level text check (trust_level in ('high', 'medium', 'low')),
  topics text[] default '{}',
  entities jsonb default '[]'::jsonb,
  importance_score int check (importance_score between 1 and 10),
  summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2) users
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  profession text,
  industry text,
  company_size text,
  interests text[] default '{}',
  expertise_level text check (expertise_level in ('beginner', 'intermediate', 'advanced')),
  desired_action text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3) user_behaviors
create table if not exists public.user_behaviors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  article_id uuid not null references public.articles(id) on delete cascade,
  action text not null check (action in ('view', 'click', 'save', 'skip')),
  duration_seconds int check (duration_seconds >= 0),
  occurred_at timestamptz not null default now()
);

-- 4) newsletters
create table if not exists public.newsletters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  content text not null,
  generated_at timestamptz not null default now(),
  sent_at timestamptz,
  open_rate numeric(5,2),
  click_rate numeric(5,2),
  created_at timestamptz not null default now()
);

-- 5) sources
create table if not exists public.sources (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  region text,
  language text,
  category text check (category in ('A', 'B', 'C')),
  channel_type text,
  rss_url text,
  paywall text,
  status text check (status in ('enabled', 'paused', 'evaluating')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_articles_published_at on public.articles(published_at desc);
create index if not exists idx_articles_source on public.articles(source);
create index if not exists idx_articles_topics on public.articles using gin(topics);
create index if not exists idx_articles_entities on public.articles using gin(entities);

create index if not exists idx_user_behaviors_user_time on public.user_behaviors(user_id, occurred_at desc);
create index if not exists idx_user_behaviors_article on public.user_behaviors(article_id);

create index if not exists idx_newsletters_user_generated on public.newsletters(user_id, generated_at desc);
create index if not exists idx_sources_status on public.sources(status);
create index if not exists idx_sources_category on public.sources(category);
