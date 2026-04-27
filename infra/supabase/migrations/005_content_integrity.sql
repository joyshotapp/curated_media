-- 005_content_integrity.sql
-- Content integrity & editorial approval workflow

-- Article review/approval status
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
