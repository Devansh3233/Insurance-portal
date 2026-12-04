-- =============================================================================
-- Insurance Portal: renewal reminder emails
-- =============================================================================
-- Run this ONCE in the Supabase SQL Editor (after schema.sql and profiles.sql).
-- Safe to run again: every step checks whether it was already done.
--
-- What it does:
--   1. reminders_sent: a record of every reminder email that was sent, so the
--      same reminder can never go out twice.
--   2. profiles.email_reminders: the "Email me renewal reminders" setting on
--      the Profile / Settings page (on by default).
--
-- The emails themselves are sent by the Edge Function "send-reminders"
-- (supabase/functions/send-reminders), once a day (see reminders_cron.sql).
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. reminders_sent
-- -----------------------------------------------------------------------------
create table if not exists public.reminders_sent (
  id               bigint generated always as identity primary key,
  -- Deleting a policy also deletes its reminder history.
  policy_id        bigint not null references public.policies (id) on delete cascade,
  reminder_type    text not null check (reminder_type in ('30_days', '15_days')),
  -- The expiration date the reminder was about. Part of the "never twice" rule
  -- below: when a policy is renewed, it gets a NEW expiration date, so next
  -- year's reminders can still be sent.
  expiration_date  date not null,
  sent_at          timestamptz not null default now(),

  -- THE "NEVER TWICE" RULE: the database itself refuses a second row for the
  -- same policy, reminder and expiration date. The function saves this row
  -- BEFORE sending, so even two runs at the same moment can't both send.
  constraint reminders_sent_once unique (policy_id, reminder_type, expiration_date)
);

-- Row Level Security on, with NO rules: nobody can read or change this table
-- through the app's API. Only the server function (which uses the secret key
-- and bypasses RLS) works with it.
alter table public.reminders_sent enable row level security;
revoke all on public.reminders_sent from anon, authenticated;


-- -----------------------------------------------------------------------------
-- 2. The "Email me renewal reminders" setting
-- -----------------------------------------------------------------------------
alter table public.profiles
  add column if not exists email_reminders boolean not null default true;

-- profiles.sql lets users change only certain columns of their own row.
-- Add this one to that list.
grant update (email_reminders) on public.profiles to authenticated;


-- -----------------------------------------------------------------------------
-- 3. Let the server function (service_role) use the tables
-- -----------------------------------------------------------------------------
-- send-reminders runs with the project's secret key, as the "service_role".
-- In this project that role didn't have table access, so the function failed
-- with error 42501 ("permission denied"). service_role is only ever used on
-- the server (never in the browser), so giving it full access is safe.
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
