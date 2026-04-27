-- Migration 011: Data retention policy using pg_cron
-- pg_cron is optional: jobs are only registered when the extension is available.
-- On standard pgvector/pg16 (local dev), this migration skips gracefully.
-- On Supabase or custom images with pg_cron, full scheduling is applied.

DO $outer$
BEGIN
  BEGIN
    CREATE EXTENSION IF NOT EXISTS pg_cron;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'pg_cron not available – skipping data retention job registration.';
    RETURN;
  END;

  PERFORM cron.schedule(
    'nullify-old-article-fulltext',
    '0 3 * * 0',
    $sql$
      UPDATE articles
      SET full_text = NULL
      WHERE full_text IS NOT NULL
        AND published_at < NOW() - INTERVAL '90 days';
    $sql$
  );

  PERFORM cron.schedule(
    'delete-old-behaviors',
    '0 4 * * 0',
    $sql$
      DELETE FROM user_behaviors
      WHERE occurred_at < NOW() - INTERVAL '365 days';
    $sql$
  );

  RAISE NOTICE 'pg_cron data retention jobs registered.';
END;
$outer$;
