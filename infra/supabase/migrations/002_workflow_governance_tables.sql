-- T01 extension: workflow governance and audit tables
-- Supports T03-T09 delivery, review, and send gates.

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
