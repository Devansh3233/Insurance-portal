-- =============================================================================
-- Insurance Portal: usage limits for the policy assistant (Edge Function "policy-chat")
-- =============================================================================
-- Run this ONCE in the Supabase SQL Editor (after schema.sql).
-- Safe to run again: it only creates things that don't exist yet, and
-- replaces the function with the same code.
--
-- Why: every question costs one or more requests to the AI on its free tier,
-- which has a daily limit for the WHOLE project. These limits stop a single
-- user (or a stuck browser tab) from using it all up.
--
-- Each user may ask at most:
--   *  5 questions per minute
--   * 50 questions per 24 hours
-- (To change them, edit the two numbers in use_chat_request() and run it again.)
--
-- How it works: the table below remembers WHEN each user asked a question.
-- Nobody can read or change it directly (RLS is on and there are no rules):
-- the only way in is use_chat_request(), which the Edge Function calls before
-- asking the AI.
-- =============================================================================

create table if not exists public.chat_requests (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now()
);

create index if not exists chat_requests_user_time_idx
  on public.chat_requests (user_id, created_at);

-- RLS on with NO rules = nobody can read or write this table through the API.
alter table public.chat_requests enable row level security;
revoke all on public.chat_requests from anon, authenticated;


-- Returns 'ok' and records the question if the user is under both limits.
-- Otherwise records nothing and returns 'minute_limit' or 'day_limit'.
--
-- "security definer" lets it use the locked table above; it only ever
-- touches the rows of the user calling it (auth.uid()).
-- "set search_path = ''" is Supabase's recommended safety setting for such
-- functions (every table name is written in full, e.g. public.chat_requests).
create or replace function public.use_chat_request()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  last_minute integer;
  last_day integer;
begin
  if uid is null then
    return 'not_logged_in';
  end if;

  -- If the same user sends two questions at the very same moment, handle
  -- them one after the other, so both can't slip past the limit together.
  perform pg_advisory_xact_lock(hashtext('chat_requests:' || uid::text));

  select count(*) into last_minute
    from public.chat_requests
    where user_id = uid and created_at > now() - interval '1 minute';
  if last_minute >= 5 then
    return 'minute_limit';
  end if;

  select count(*) into last_day
    from public.chat_requests
    where user_id = uid and created_at > now() - interval '24 hours';
  if last_day >= 50 then
    return 'day_limit';
  end if;

  insert into public.chat_requests (user_id) values (uid);

  -- Tidy up: older rows are never needed again.
  delete from public.chat_requests
    where user_id = uid and created_at < now() - interval '2 days';

  return 'ok';
end;
$$;

-- Only logged-in users may call it (never logged-out visitors).
revoke execute on function public.use_chat_request() from public, anon;
grant execute on function public.use_chat_request() to authenticated;
