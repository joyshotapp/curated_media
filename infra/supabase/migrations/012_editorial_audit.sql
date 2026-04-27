-- 012_editorial_audit.sql
-- Adds audit trail and image relevance fields required by editorial compliance standards.

ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS approval_notes    text    DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS image_relevance   jsonb   DEFAULT NULL;

COMMENT ON COLUMN public.articles.approval_notes  IS 'Editor notes recorded at time of approval (rationale, caveats, overrides)';
COMMENT ON COLUMN public.articles.image_relevance IS 'AI vision model result verifying hero image relevance and editorial appropriateness';
