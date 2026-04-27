-- =================================================================
-- Legacy snapshot for manual SQL Editor use only.
-- Canonical source of truth: infra/supabase/migrations/*.sql
-- Preferred workflow: cd app/api && npm run db:migrate
-- This file is no longer guaranteed to stay fully up to date.
-- =================================================================

-- ─────────────────────────────────────────
-- Migration 002: 工作流程治理資料表
-- ─────────────────────────────────────────
create extension if not exists pgcrypto;

create table if not exists public.ingest_runs (
  id uuid primary key default gen_random_uuid(),
  workflow_name text not null,
  source_code text references public.sources(code),
  status text not null check (status in ('queued', 'running', 'succeeded', 'failed')),
  fetched_count int not null default 0,
  inserted_count int not null default 0,
  deduped_count int not null default 0,
  error_message text,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create table if not exists public.content_proposals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  article_ids uuid[] not null default '{}',
  proposal_payload jsonb not null default '{}'::jsonb,
  risk_level text not null check (risk_level in ('low', 'medium', 'high')),
  unsupported_claims_count int not null default 0,
  approval_status text not null check (approval_status in ('approved', 'rejected', 'needs_revision')) default 'needs_revision',
  approved_by text,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.newsletter_reviews (
  id uuid primary key default gen_random_uuid(),
  newsletter_id uuid references public.newsletters(id) on delete cascade,
  proposal_id uuid references public.content_proposals(id) on delete set null,
  generated_model text not null,
  review_model text not null,
  review_payload jsonb not null default '{}'::jsonb,
  numeric_mismatch_count int not null default 0,
  unsupported_claims_count int not null default 0,
  citation_missing_count int not null default 0,
  gate_result text not null check (gate_result in ('pass', 'fail')),
  created_at timestamptz not null default now()
);

create table if not exists public.manual_send_checks (
  id uuid primary key default gen_random_uuid(),
  newsletter_id uuid not null references public.newsletters(id) on delete cascade,
  checker_name text not null,
  checklist jsonb not null default '{}'::jsonb,
  all_passed boolean not null default false,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.delivery_logs (
  id uuid primary key default gen_random_uuid(),
  newsletter_id uuid not null references public.newsletters(id) on delete cascade,
  recipient_email text not null,
  provider text not null default 'resend',
  provider_message_id text,
  status text not null check (status in ('queued', 'sent', 'failed')),
  response_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_ingest_runs_workflow_time
  on public.ingest_runs(workflow_name, started_at desc);
create index if not exists idx_content_proposals_user_created
  on public.content_proposals(user_id, created_at desc);
create index if not exists idx_newsletter_reviews_newsletter
  on public.newsletter_reviews(newsletter_id, created_at desc);
create index if not exists idx_manual_send_checks_newsletter
  on public.manual_send_checks(newsletter_id, created_at desc);
create index if not exists idx_delivery_logs_newsletter
  on public.delivery_logs(newsletter_id, created_at desc);

-- ─────────────────────────────────────────
-- Migration 003: 媒體文章欄位
-- ─────────────────────────────────────────
alter table public.articles
  add column if not exists subtitle text,
  add column if not exists deck text,
  add column if not exists hero_image_url text,
  add column if not exists thumbnail_url text,
  add column if not exists image_url text,
  add column if not exists image_caption text,
  add column if not exists image_credit text,
  add column if not exists visual_type text,
  add column if not exists key_points text[] default '{}',
  add column if not exists why_it_matters text,
  add column if not exists big_picture text,
  add column if not exists what_to_watch text,
  add column if not exists read_time_minutes int check (read_time_minutes > 0),
  add column if not exists media_locked boolean not null default false,
  add column if not exists status text;

create index if not exists idx_articles_media_locked on public.articles(media_locked);

-- ─────────────────────────────────────────
-- Migration 004: 全球 AI 內容欄位
-- ─────────────────────────────────────────
ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS source_region text,
  ADD COLUMN IF NOT EXISTS source_country text,
  ADD COLUMN IF NOT EXISTS source_lang text DEFAULT 'zh',
  ADD COLUMN IF NOT EXISTS content_type text,
  ADD COLUMN IF NOT EXISTS sections jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS taiwan_angle text;

COMMENT ON COLUMN public.articles.source_region IS 'north_america, europe, northeast_asia, southeast_asia, greater_china';
COMMENT ON COLUMN public.articles.source_country IS 'ISO-like code: US, JP, KR, SG, TW, etc.';
COMMENT ON COLUMN public.articles.source_lang IS 'Original language: en, ja, ko, zh';
COMMENT ON COLUMN public.articles.content_type IS 'case_study, policy_analysis, tech_deep_dive, market_report, global_roundup, interview';
COMMENT ON COLUMN public.articles.sections IS 'Structured sections array for long-form articles';
COMMENT ON COLUMN public.articles.taiwan_angle IS 'AI-generated Taiwan relevance analysis';

-- ─────────────────────────────────────────
-- Migration 005: 內容真實性稽核
-- ─────────────────────────────────────────
ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS review_status text NOT NULL DEFAULT 'draft'
    CHECK (review_status IN ('draft','pending_review','approved','published','rejected')),
  ADD COLUMN IF NOT EXISTS source_quotes jsonb DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS fact_check_result jsonb DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS approved_by text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS approved_at timestamptz DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS original_content text DEFAULT NULL;

COMMENT ON COLUMN public.articles.review_status IS 'Editorial workflow status: draft → pending_review → approved → published (or rejected)';
COMMENT ON COLUMN public.articles.source_quotes IS 'Array of {quote, source_url, source_title} linking claims to original sources';
COMMENT ON COLUMN public.articles.fact_check_result IS 'Structured result from automated fact-checking service';
COMMENT ON COLUMN public.articles.approved_by IS 'Editor who approved this article for publication';
COMMENT ON COLUMN public.articles.approved_at IS 'Timestamp of editorial approval';
COMMENT ON COLUMN public.articles.original_content IS 'Untouched original text from source, preserved for audit trail';

CREATE INDEX IF NOT EXISTS idx_articles_review_status ON public.articles (review_status);
