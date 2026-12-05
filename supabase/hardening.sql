-- =============================================================================
-- Insurance Portal: security hardening (size limits and locked doors)
-- =============================================================================
-- Run this ONCE in the Supabase SQL Editor, after schema.sql, storage.sql,
-- profiles.sql, chat_limits.sql and reminders.sql.
-- Safe to run again: every step first removes what it is about to add.
--
-- What it does:
--   1. Logged-out visitors (the "anon" role) get no access at all to the
--      main tables, and new tables won't give them access automatically.
--      (They already saw nothing: every rule is for logged-in users only.
--      This is a second lock on the same door.)
--   2. Length limits on text, so one account can't fill the database with
--      huge values. The limits are far above anything a real policy needs.
--   3. Count limits per user (policies, documents, contacts) and per policy
--      (vehicles, drivers).
--   4. File limits in Storage: at most 350 files and 500 MB per user.
--
-- If step 2 fails with "is violated by some row", an existing row is longer
-- than the new limit: shorten or delete it, then run this file again.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. No access for logged-out visitors
-- -----------------------------------------------------------------------------
revoke all on public.policies, public.vehicles, public.drivers, public.contacts, public.documents
  from anon;

-- Tables, sequences and functions created LATER in the public schema won't
-- be opened to logged-out visitors automatically either. (Each new table
-- still needs its own grants for logged-in users, as our SQL files do.)
alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public revoke all on sequences from anon;
alter default privileges for role postgres in schema public revoke execute on functions from anon;


-- -----------------------------------------------------------------------------
-- 2. Length limits
-- -----------------------------------------------------------------------------
-- char_length() counts characters. Each limit is a named "check" rule, so it
-- can be dropped and added again when this file is re-run.

-- ---- policies ----
alter table public.policies drop constraint if exists policies_text_lengths;
alter table public.policies add constraint policies_text_lengths check (
  char_length(company) <= 200
  and char_length(policy_number) <= 100
  and char_length(insured_name) <= 200
  and char_length(coalesce(additional_insured, '')) <= 500
  and char_length(coalesce(company_phone, '')) <= 50
  and char_length(coalesce(company_email, '')) <= 254
  and char_length(coalesce(company_website, '')) <= 500
  and char_length(coalesce(company_claims_phone, '')) <= 50
  and char_length(coalesce(broker_agency_name, '')) <= 200
  and char_length(coalesce(broker_agent_name, '')) <= 200
  and char_length(coalesce(broker_phone, '')) <= 50
  and char_length(coalesce(broker_email, '')) <= 254
);

-- "What's covered" lines: a list of at most 50 lines, 20,000 characters in all.
alter table public.policies drop constraint if exists policies_covered_item_size;
alter table public.policies add constraint policies_covered_item_size check (
  jsonb_typeof(covered_item) = 'array'
  and jsonb_array_length(covered_item) <= 50
  and char_length(covered_item::text) <= 20000
);

-- ---- vehicles ----
alter table public.vehicles drop constraint if exists vehicles_text_lengths;
alter table public.vehicles add constraint vehicles_text_lengths check (
  char_length(year) <= 10
  and char_length(make) <= 100
  and char_length(model) <= 100
  and char_length(vin) <= 50
);

-- ---- drivers ----
alter table public.drivers drop constraint if exists drivers_text_lengths;
alter table public.drivers add constraint drivers_text_lengths check (
  char_length(name) <= 200
  and char_length(license_number) <= 50
);

-- ---- contacts ----
alter table public.contacts drop constraint if exists contacts_text_lengths;
alter table public.contacts add constraint contacts_text_lengths check (
  char_length(name) <= 200
  and char_length(coalesce(agent_name, '')) <= 200
  and char_length(phone) <= 50
  and char_length(email) <= 254
  and char_length(address) <= 500
  and char_length(coalesce(website, '')) <= 500
);

-- ---- documents ----
-- (The AI's dec page summary is at most 4,000 characters; 10,000 leaves room.)
alter table public.documents drop constraint if exists documents_text_lengths;
alter table public.documents add constraint documents_text_lengths check (
  char_length(file_name) <= 255
  and char_length(file_type) <= 255
  and char_length(coalesce(storage_path, '')) <= 300
  and char_length(coalesce(extracted_summary, '')) <= 10000
  and char_length(coalesce(extraction_status, '')) <= 20
);

-- ---- profiles ----
alter table public.profiles drop constraint if exists profiles_text_lengths;
alter table public.profiles add constraint profiles_text_lengths check (
  char_length(first_name) <= 100
  and char_length(last_name) <= 100
  and char_length(coalesce(business_name, '')) <= 200
);

-- The signup trigger (profiles.sql) copies names from the signup form. A name
-- over the limit would make the whole signup fail, so the trigger now cuts
-- them to size instead. Same function as in profiles.sql, plus left(...).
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

revoke execute on function public.handle_new_user() from public, anon, authenticated;


-- -----------------------------------------------------------------------------
-- 3. Count limits
-- -----------------------------------------------------------------------------
-- One trigger function shared by all five tables. It runs BEFORE each new row
-- is added and refuses it when the limit is reached. The settings come from
-- the trigger (TG_ARGV):
--   [0] 'user'   = count this user's rows, or
--       'policy' = count this policy's rows
--   [1] the most rows allowed
--   [2] the message the app shows
-- The message starts with "LIMIT: " so the app can recognise it and show it
-- to the user (src/lib/apiErrors.ts).
--
-- It runs with the user's own permissions (no "security definer"), so it can
-- only count rows the user can see anyway, which are exactly the rows it needs.
create or replace function public.enforce_row_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  scope text := TG_ARGV[0];
  max_rows integer := TG_ARGV[1]::integer;
  row_count integer;
begin
  -- Two rows added at the very same moment are checked one after the other,
  -- so both can't slip past the limit together.
  if scope = 'user' then
    perform pg_advisory_xact_lock(hashtext(TG_TABLE_NAME || ':user:' || new.user_id::text));
    execute format('select count(*) from public.%I where user_id = $1', TG_TABLE_NAME)
      into row_count using new.user_id;
  else
    perform pg_advisory_xact_lock(hashtext(TG_TABLE_NAME || ':policy:' || new.policy_id::text));
    execute format('select count(*) from public.%I where policy_id = $1', TG_TABLE_NAME)
      into row_count using new.policy_id;
  end if;

  if row_count >= max_rows then
    raise exception 'LIMIT: %', TG_ARGV[2] using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists policies_row_limit on public.policies;
create trigger policies_row_limit before insert on public.policies
  for each row execute function public.enforce_row_limit(
    'user', '200', 'You can save up to 200 policies. Delete one you no longer need, then try again.');

drop trigger if exists documents_row_limit on public.documents;
create trigger documents_row_limit before insert on public.documents
  for each row execute function public.enforce_row_limit(
    'user', '300', 'You can upload up to 300 documents. Delete one you no longer need, then try again.');

drop trigger if exists contacts_row_limit on public.contacts;
create trigger contacts_row_limit before insert on public.contacts
  for each row execute function public.enforce_row_limit(
    'user', '500', 'You can save up to 500 contacts. Delete one you no longer need, then try again.');

drop trigger if exists vehicles_row_limit on public.vehicles;
create trigger vehicles_row_limit before insert on public.vehicles
  for each row execute function public.enforce_row_limit(
    'policy', '50', 'A policy can have up to 50 vehicles.');

drop trigger if exists drivers_row_limit on public.drivers;
create trigger drivers_row_limit before insert on public.drivers
  for each row execute function public.enforce_row_limit(
    'policy', '50', 'A policy can have up to 50 drivers.');


-- -----------------------------------------------------------------------------
-- 4. File limits in Storage
-- -----------------------------------------------------------------------------
-- The upload rule from storage.sql, with two more conditions: the user may
-- have at most 350 files, using at most 500 MB in all, before this upload.
-- (350 leaves room above the 300-document limit for dec pages that are
-- waiting on the Add Policy page.) The counts only include the user's own
-- folder.
drop policy if exists "Users can upload their own policy documents" on storage.objects;
create policy "Users can upload their own policy documents"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'policy-documents'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and (
      select count(*)
      from storage.objects existing
      where existing.bucket_id = 'policy-documents'
        and (storage.foldername(existing.name))[1] = (select auth.uid()::text)
    ) < 350
    and (
      select coalesce(sum((existing.metadata ->> 'size')::bigint), 0)
      from storage.objects existing
      where existing.bucket_id = 'policy-documents'
        and (storage.foldername(existing.name))[1] = (select auth.uid()::text)
    ) < 500 * 1024 * 1024
  );
