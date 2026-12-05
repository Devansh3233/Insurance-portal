-- =============================================================================
-- Insurance Portal: usage limits for dec page auto-fill (Edge Function "extract-policy")
-- =============================================================================
-- Run this ONCE in the Supabase SQL Editor (after schema.sql).
-- Safe to run again: it only creates things that don't exist yet, and
-- replaces the function with the same code.
--
-- Why: every dec page read costs AI requests. The free tier has one daily
-- limit for the WHOLE project, and on a paid plan each read costs money.
-- Without these limits, one account (or a script) could use it all up.
--
-- Each user may auto-fill at most:
--   * 10 dec pages per hour
--   * 30 dec pages per 24 hours
-- (To change them, edit the two numbers in use_autofill_request() and run it again.)
--
-- Works exactly like chat_limits.sql: the table remembers WHEN each user
-- used auto-fill, nobody can read or change it directly, and the Edge
-- Function calls use_autofill_request() before asking the AI.
-- =============================================================================

create table if not exists public.autofill_requests (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now()
);

create index if not exists autofill_requests_user_time_idx
  on public.autofill_requests (user_id, created_at);

-- RLS on with NO rules = nobody can read or write this table through the API.
alter table public.autofill_requests enable row level security;
revoke all on public.autofill_requests from anon, authenticated;


-- Returns 'ok' and records the use if the user is under both limits.
-- Otherwise records nothing and returns 'hour_limit' or 'day_limit'.
-- "security definer" lets it use the locked table above; it only ever
-- touches the rows of the user calling it (auth.uid()).
create or replace function public.use_autofill_request()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  last_hour integer;
  last_day integer;
begin
  if uid is null then
    return 'not_logged_in';
  end if;

  -- Two requests from the same user at the very same moment are handled one
  -- after the other, so both can't slip past the limit together.
  perform pg_advisory_xact_lock(hashtext('autofill_requests:' || uid::text));

  select count(*) into last_hour
    from public.autofill_requests
    where user_id = uid and created_at > now() - interval '1 hour';
  if last_hour >= 10 then
    return 'hour_limit';
  end if;

  select count(*) into last_day
    from public.autofill_requests
    where user_id = uid and created_at > now() - interval '24 hours';
  if last_day >= 30 then
    return 'day_limit';
  end if;

  insert into public.autofill_requests (user_id) values (uid);

  -- Tidy up: older rows are never needed again.
  delete from public.autofill_requests
    where user_id = uid and created_at < now() - interval '2 days';

  return 'ok';
end;
$$;

-- Only logged-in users may call it (never logged-out visitors).
revoke execute on function public.use_autofill_request() from public, anon;
grant execute on function public.use_autofill_request() to authenticated;
