-- =============================================================================
-- Insurance Portal: user profiles
-- =============================================================================
-- Run this ONCE in the Supabase SQL Editor (after schema.sql).
-- It is safe to run again: every step checks whether it was already done.
--
-- What it does:
--   1. Creates public.profiles: one row per user, with their name, phone and
--      business name. The row's id IS the user's id from auth.users.
--   2. Row Level Security: a user can only see and change their OWN row.
--   3. Grants: what logged-in users may do with the table at all.
--   4. A trigger: when someone signs up, their profile row is created
--      automatically from the details they typed on the signup form.
--   5. Creates profile rows for users who already exist.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. The table
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  -- The user's id. "on delete cascade": deleting the account deletes the profile.
  id             uuid primary key references auth.users (id) on delete cascade,
  first_name     text not null default '',
  last_name      text not null default '',
  -- US phone number, stored as exactly 10 digits, e.g. '3125550100'.
  -- The app shows it as (312) 555-0100.
  phone          text check (phone is null or phone ~ '^[0-9]{10}$'),
  business_name  text,  -- optional
  updated_at     timestamptz not null default now()
);


-- -----------------------------------------------------------------------------
-- 2. Row Level Security: only your own row
-- -----------------------------------------------------------------------------
-- There is no insert or delete rule: rows are only created by the trigger
-- below, and only removed when the account itself is deleted.
alter table public.profiles enable row level security;

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)         -- which row they may change
  with check ((select auth.uid()) = id);   -- and they can't change whose it is


-- -----------------------------------------------------------------------------
-- 3. Grants: what the app's users may do with the table
-- -----------------------------------------------------------------------------
-- Supabase normally gives every role full access to new tables and lets RLS
-- do the filtering. We tighten that: logged-out visitors (anon) get nothing,
-- and logged-in users may only READ, and only CHANGE these four columns
-- (never id or updated_at).
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (first_name, last_name, phone, business_name) on public.profiles to authenticated;


-- -----------------------------------------------------------------------------
-- updated_at: filled in automatically on every change
-- -----------------------------------------------------------------------------
create or replace function public.set_profile_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_profile_updated_at();


-- -----------------------------------------------------------------------------
-- 4. Create the profile automatically when someone signs up
-- -----------------------------------------------------------------------------
-- The signup form sends first_name, last_name, phone and business_name as
-- "user metadata"; Supabase keeps it in auth.users.raw_user_meta_data.
--
-- "security definer" lets this function add the row even though users
-- themselves aren't allowed to insert into profiles.
-- IMPORTANT: if this function failed, the SIGNUP would fail too. So it never
-- trusts the metadata: a phone that isn't exactly 10 digits is saved as empty,
-- and names are cut to the length limits in hardening.sql, instead of
-- breaking the signup.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  phone_digits text := regexp_replace(coalesce(new.raw_user_meta_data ->> 'phone', ''), '[^0-9]', '', 'g');
begin
  insert into public.profiles (id, first_name, last_name, phone, business_name)
  values (
    new.id,
    left(btrim(coalesce(new.raw_user_meta_data ->> 'first_name', '')), 100),
    left(btrim(coalesce(new.raw_user_meta_data ->> 'last_name', '')), 100),
    case when phone_digits ~ '^[0-9]{10}$' then phone_digits else null end,
    nullif(left(btrim(coalesce(new.raw_user_meta_data ->> 'business_name', '')), 200), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Functions in the public schema can be called from the browser. This one
-- must only ever run from the trigger, so nobody else may call it.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- -----------------------------------------------------------------------------
-- 5. Profiles for users who signed up BEFORE this file was run
-- -----------------------------------------------------------------------------
-- They have no phone yet (the old signup form didn't ask); they can add it
-- on the Profile / Settings page.
insert into public.profiles (id, first_name, last_name, business_name)
select
  u.id,
  btrim(coalesce(u.raw_user_meta_data ->> 'first_name', '')),
  btrim(coalesce(u.raw_user_meta_data ->> 'last_name', '')),
  nullif(btrim(coalesce(u.raw_user_meta_data ->> 'business_name', '')), '')
from auth.users u
on conflict (id) do nothing;
