# Local Setup Guide (Phase A)

## 1) Environment
1. Copy `ops/env/.env.template` to `.env.local` in repo root.
2. Set `APP_MODE=local` and `USE_MOCK_SERVICES=true`.

## 2) Database
Apply migrations in order:
- `infra/supabase/migrations/001_init_core_tables.sql`
- `infra/supabase/migrations/002_workflow_governance_tables.sql`

Apply seed:
- `infra/supabase/seeds/001_local_seed.sql`

## 3) n8n Workflows
Import all JSON files under:
- `infra/n8n/workflows/`

## 4) API + Web
Run API in `app/api` and Web in `app/web` with mock mode first.

## 5) Smoke test
Follow:
- `tests/fixtures/smoke_test_t01_t20.md`
