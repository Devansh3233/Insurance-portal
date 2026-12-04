-- =============================================================================
-- Insurance Portal: run "send-reminders" every day at 8 AM Pacific
-- =============================================================================
-- Run this in the Supabase SQL Editor AFTER:
--   * reminders.sql has been run,
--   * the send-reminders function is deployed,
--   * the CRON_SECRET has been stored in Supabase Vault as
--     'reminders_cron_secret' (see the setup steps; the secret itself is
--     NEVER written in this file).
-- Safe to run again: it updates the existing job instead of adding a second one.
--
-- How it works: Supabase Cron (the pg_cron extension) runs the command below
-- on a schedule. The command uses pg_net to call our Edge Function over the
-- internet, with the secret in the "x-cron-secret" header.
--
-- About the time: Supabase Cron uses UTC time. 8 AM in California is 15:00 UTC
-- in summer (daylight saving) and 16:00 UTC in winter. So the job runs at
-- BOTH times, and the function only sends at whichever run is 8 AM Pacific
-- (it's told so with "scheduled": true). The other run does nothing.
-- =============================================================================

-- 1. Turn on the two extensions (does nothing if they're already on).
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

-- 2. The daily job. "0 15,16 * * *" = minute 0 of hours 15 and 16 UTC, every day.
select cron.schedule(
  'send-renewal-reminders',
  '0 15,16 * * *',
  $$
  select net.http_post(
    url := 'https://ypwckjludyrsdumkivfr.supabase.co/functions/v1/send-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets
                        where name = 'reminders_cron_secret')
    ),
    body := '{"scheduled": true}'::jsonb,
    -- Wait up to 140 seconds for the function (the default is only 5).
    timeout_milliseconds := 140000
  ) as request_id;
  $$
);


-- =============================================================================
-- USEFUL COMMANDS (run one at a time when you need them; they are not part
-- of the setup above)
-- =============================================================================
--
-- Is the job scheduled?
--   select jobname, schedule, active from cron.job;
--
-- Did it run, and did the run succeed? (newest first)
--   select start_time, status, return_message from cron.job_run_details
--   order by start_time desc limit 10;
--
-- TEST NOW, without waiting: same call as the job, but without
-- "scheduled": true, so it runs at any hour.
--   Preview only (sends nothing):
--     select net.http_post(
--       url := 'https://ypwckjludyrsdumkivfr.supabase.co/functions/v1/send-reminders',
--       headers := jsonb_build_object('Content-Type', 'application/json',
--         'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets
--                           where name = 'reminders_cron_secret')),
--       body := '{"dry_run": true}'::jsonb,
--       timeout_milliseconds := 140000);
--   Really send: the same command with  body := '{}'::jsonb
--
-- The function's answer to those calls (wait a few seconds after calling):
--   select created, status_code, content::text from net._http_response
--   order by created desc limit 3;
--
-- Stop the daily emails:
--   select cron.unschedule('send-renewal-reminders');
