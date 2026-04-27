-- Local seed for end-to-end development (T01-T20)

insert into public.sources (code, name, region, language, category, channel_type, rss_url, paywall, status, notes)
values
  ('S001', 'iThome', 'TW', 'zh-TW', 'A', 'rss', 'https://www.ithome.com.tw/rss', 'free', 'enabled', 'local seed'),
  ('S002', 'Digitimes', 'TW', 'en', 'A', 'rss', 'https://www.digitimes.com/rss/daily.xml', 'free', 'enabled', 'local seed'),
  ('S004', 'SCMP Business', 'HK', 'en', 'A', 'rss', 'https://www.scmp.com/rss/11/feed', 'partial', 'enabled', 'local seed'),
  ('S005', 'CNA Business', 'SG', 'en', 'A', 'rss', 'https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml&category=6936', 'free', 'enabled', 'local seed'),
  ('S007', 'Korea Times', 'KR', 'en', 'A', 'rss', 'https://feed.koreatimes.co.kr/k/allnews.xml', 'free', 'enabled', 'local seed')
on conflict (code) do nothing;

insert into public.users (email, profession, industry, company_size, interests, expertise_level, desired_action)
values
  ('demo.user@example.com', '營運經理', '製造業', '50-200', array['半導體','供應鏈','AI'], 'intermediate', '每週決策摘要'),
  ('finance.lead@example.com', '投資經理', '金融業', '200+', array['資本市場','政策','科技'], 'advanced', '投資風險研判')
on conflict (email) do nothing;

insert into public.articles (title, source, url, published_at, author, full_text, trust_level, topics, entities, importance_score, summary)
values
  (
    '全球半導體設備支出年增 12%',
    'Digitimes',
    'https://example.com/articles/chips-capex-up-12',
    now() - interval '2 hours',
    'Demo Reporter',
    '全球半導體設備投資在 2026 年第一季出現年增 12%，主要由先進製程與封裝擴產帶動。',
    'high',
    array['半導體','供應鏈'],
    '[{"type":"org","text":"SEMI"},{"type":"number","text":"12%"}]'::jsonb,
    8,
    '半導體設備投資在 2026Q1 年增 12%，擴產動能集中在先進製程。'
  ),
  (
    '東南亞資料中心需求升溫',
    'CNA',
    'https://example.com/articles/sea-datacenter-demand',
    now() - interval '3 hours',
    'Demo Editor',
    '東南亞地區雲端與 AI 算力需求提升，帶動新加坡與馬來西亞資料中心投資。',
    'high',
    array['雲端','東南亞','AI'],
    '[{"type":"region","text":"東南亞"},{"type":"org","text":"CNA"}]'::jsonb,
    7,
    'AI 算力需求升高，東南亞資料中心投資持續增長。'
  )
on conflict (url) do nothing;
