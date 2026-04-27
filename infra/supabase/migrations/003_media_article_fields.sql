-- T-public-site: media-grade article fields
-- Adds editorial presentation and Smart Brevity-style structure.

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
  add column if not exists media_locked boolean not null default false;

create index if not exists idx_articles_media_locked on public.articles(media_locked);
