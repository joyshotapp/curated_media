-- Global AI content strategy: region, country, language, content type, and editorial fields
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
