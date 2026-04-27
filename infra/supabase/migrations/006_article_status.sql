-- Add article workflow/publication status column
ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS status text;

COMMENT ON COLUMN public.articles.status IS 'Pipeline/publication status such as ready, needs_review, or published';

CREATE INDEX IF NOT EXISTS idx_articles_status ON public.articles (status);
