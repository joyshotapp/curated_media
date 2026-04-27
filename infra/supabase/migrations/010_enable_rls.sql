-- Migration 010: Enable Row Level Security (RLS) on sensitive tables
-- All CREATE POLICY statements are idempotent (drop-if-exists first).

-- ── users ─────────────────────────────────────────────────────────────────────
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "users_service_only" ON users;
CREATE POLICY "users_service_only" ON users
  FOR ALL
  USING (current_user = 'stevechen');

-- ── user_behaviors ────────────────────────────────────────────────────────────
ALTER TABLE user_behaviors ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "behaviors_service_only" ON user_behaviors;
CREATE POLICY "behaviors_service_only" ON user_behaviors
  FOR ALL
  USING (current_user = 'stevechen');

-- ── newsletters ───────────────────────────────────────────────────────────────
ALTER TABLE newsletters ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "newsletters_service_only" ON newsletters;
CREATE POLICY "newsletters_service_only" ON newsletters
  FOR ALL
  USING (current_user = 'stevechen');

-- ── content_proposals ─────────────────────────────────────────────────────────
ALTER TABLE content_proposals ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "proposals_service_only" ON content_proposals;
CREATE POLICY "proposals_service_only" ON content_proposals
  FOR ALL
  USING (current_user = 'stevechen');

-- ── manual_send_checks ────────────────────────────────────────────────────────
ALTER TABLE manual_send_checks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "manual_checks_service_only" ON manual_send_checks;
CREATE POLICY "manual_checks_service_only" ON manual_send_checks
  FOR ALL
  USING (current_user = 'stevechen');

