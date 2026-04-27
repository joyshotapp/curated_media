-- migration: 009_llm_cost_log
-- LLM 呼叫成本記錄（持久化，取代 in-memory callLog）

create table if not exists public.llm_cost_log (
  id            bigserial primary key,
  task          text        not null,
  task_label    text,
  model         text        not null,
  provider      text        not null,
  prompt_tokens     integer not null default 0,
  completion_tokens integer not null default 0,
  total_tokens      integer not null default 0,
  cost_usd      numeric(14, 8) not null default 0,
  article_id    uuid references public.articles(id) on delete set null,
  created_at    timestamptz not null default now()
);

create index if not exists idx_llm_cost_log_created  on public.llm_cost_log(created_at desc);
create index if not exists idx_llm_cost_log_task      on public.llm_cost_log(task);
create index if not exists idx_llm_cost_log_model     on public.llm_cost_log(model);
create index if not exists idx_llm_cost_log_article   on public.llm_cost_log(article_id);
