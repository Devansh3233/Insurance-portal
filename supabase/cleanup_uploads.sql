-- =============================================================================
-- Insurance Portal: daily cleanup of unused auto-fill uploads
-- =============================================================================
-- Run this in the Supabase SQL Editor AFTER:
--   * the cleanup-uploads function is deployed,
--   * reminders_cron.sql has been run (this uses the same Vault secret,
--     'reminders_cron_secret', and the same CRON_SECRET).
-- Safe to run again: it replaces the function and updates the existing job.
--
-- What it does:
--   1. stale_autofill_uploads(): lists dec pages uploaded for auto-fill more
--      than 24 hours ago that were never saved with a policy.
--   2. A daily job (10:30 UTC, early morning in the US) that calls the
--      cleanup-uploads Edge Function, which deletes those files through the
--      Storage API. (Supabase doesn't allow deleting files with SQL directly.)
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Find the unused uploads
-- -----------------------------------------------------------------------------
-- Files live at '<user id>/autofill/<random>.<ext>', so the SECOND folder
-- is 'autofill'. A dec page that WAS saved keeps that path in
-- documents.storage_path, so "not exists" leaves it alone.
-- "security definer" lets it read storage.objects; only the server
-- (service_role) may call it.
create or replace function public.stale_autofill_uploads()
returns table (name text)
language sql
stable
security definer
set search_path = ''
as $$
  select o.name
  from storage.objects o
  where o.bucket_id = 'policy-documents'
    and (storage.foldername(o.name))[2] = 'autofill'
    and o.created_at < now() - interval '24 hours'
    and not exists (
      select 1 from public.documents d where d.storage_path = o.name
    )
  order by o.created_at
  limit 1000;
$$;

revoke execute on function public.stale_autofill_uploads() from public, anon, authenticated;
grant execute on function public.stale_autofill_uploads() to service_role;


-- -----------------------------------------------------------------------------
-- 2. The daily job: "30 10 * * *" = 10:30 UTC every day
-- -----------------------------------------------------------------------------
-- Change the URL to your own project's URL (same as in reminders_cron.sql).
select cron.schedule(
  'cleanup-autofill-uploads',
  '30 10 * * *',
  $$
  select net.http_post(
    url := 'https://ypwckjludyrsdumkivfr.supabase.co/functions/v1/cleanup-uploads',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets
                        where name = 'reminders_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  ) as request_id;
  $$
);


-- =============================================================================
-- USEFUL COMMANDS (run one at a time when you need them)
-- =============================================================================
--
-- How many files would be deleted right now?
--   select count(*) from public.stale_autofill_uploads();
--
-- TEST NOW, without waiting (count only, deletes nothing):
--   select net.http_post(
--     url := 'https://ypwckjludyrsdumkivfr.supabase.co/functions/v1/cleanup-uploads',
--     headers := jsonb_build_object('Content-Type', 'application/json',
--       'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets
--                         where name = 'reminders_cron_secret')),
--     body := '{"dry_run": true}'::jsonb,
--     timeout_milliseconds := 60000);
--   Then read the answer:
--     select created, status_code, content::text from net._http_response
--     order by created desc limit 3;
--
-- Stop the daily cleanup:
--   select cron.unschedule('cleanup-autofill-uploads');
