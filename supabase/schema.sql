-- =============================================================================
-- Insurance Portal: database tables for Supabase
-- =============================================================================
-- Run this ONCE in the Supabase SQL Editor of a new project.
-- It creates 5 tables: policies, vehicles, drivers, contacts, documents.
--
-- Rules followed everywhere:
--   * Every row has a user_id that points to the user who owns it
--     (Supabase keeps its users in auth.users).
--   * Row Level Security (RLS) is ON for every table, so a logged-in user
--     can only see, add, edit and delete THEIR OWN rows.
--   * Payment details never include a full card or bank number: only the
--     method type (Visa, Bank Account, ...) and the last 4 digits.
--
-- Names use snake_case (policy_number), the usual style for databases.
-- The frontend uses camelCase (policyNumber); we'll translate when we connect it.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. POLICIES: one row per insurance policy
-- -----------------------------------------------------------------------------
-- The company contact, broker and payment details are stored as plain columns
-- on the policy, just like the frontend keeps its own copy inside each Policy.
-- (Changing a contact in the Brokers / Carriers list does NOT change policies.)
--
-- Policy status (Active / Expiring Soon / Expired) is NOT stored: the app works
-- it out from expiration_date, so it is always up to date.
create table public.policies (
  id                    bigint generated always as identity primary key,
  -- Who owns this policy. "default auth.uid()" fills it in automatically with
  -- the logged-in user's id. "on delete cascade": if the user account is
  -- deleted, their policies are deleted too.
  user_id               uuid not null default auth.uid()
                          references auth.users (id) on delete cascade,

  type                  text not null check (type in (
                          'Auto', 'Home', 'Truck / Commercial Auto',
                          'Business', 'Life', 'Health', 'Other')),
  company               text not null check (btrim(company) <> ''),
  policy_number         text not null check (btrim(policy_number) <> ''),
  effective_date        date not null,
  expiration_date       date not null,
  insured_name          text not null check (btrim(insured_name) <> ''),
  additional_insured    text,

  -- Company contact (Policy.companyContact). All optional.
  company_phone         text,
  company_email         text,
  company_website       text,
  company_claims_phone  text,

  -- Broker (Policy.broker). Optional: some policies are bought directly.
  broker_agency_name    text,
  broker_agent_name     text,
  broker_phone          text,
  broker_email          text,

  -- Payment (Policy.payment). Payment INFORMATION only, not payment processing.
  -- SECURITY: no full card number, no CVV, no full bank account number.
  premium               numeric(12, 2) check (premium > 0),
  payment_frequency     text check (payment_frequency in (
                          'Paid in full', 'Monthly', 'Quarterly', 'Semi-annually', 'Other')),
  payment_amount        numeric(12, 2) check (payment_amount > 0),
  payment_method_type   text check (payment_method_type in (
                          'Visa', 'Mastercard', 'American Express', 'Discover',
                          'Bank Account', 'Other')),
  -- Exactly 4 digits, nothing more. The database refuses anything longer,
  -- so a full card number can never be saved here by mistake.
  payment_method_last4  text check (payment_method_last4 ~ '^[0-9]{4}$'),
  next_payment_date     date,

  renewed               boolean not null default false,

  -- "What's covered" lines, e.g. [{"label": "Property address", "value": "..."}].
  -- Stored as a JSON list because the labels differ for each policy type.
  covered_item          jsonb not null default '[]'::jsonb,

  created_at            timestamptz not null default now(),

  -- The policy must end after it starts.
  constraint policies_dates_in_order check (expiration_date > effective_date),

  -- If a broker is added, it needs an agency name and an agent name.
  constraint policies_broker_complete check (
    broker_agency_name is null
    or (btrim(broker_agency_name) <> '' and btrim(coalesce(broker_agent_name, '')) <> '')
  ),

  -- A card or bank account needs its last 4 digits ('Other' doesn't).
  constraint policies_last4_when_needed check (
    payment_method_type is null
    or payment_method_type = 'Other'
    or payment_method_last4 is not null
  ),

  -- Lets the child tables below check that a policy belongs to the SAME user
  -- (see "Safety check" in the vehicles table).
  constraint policies_id_user_unique unique (id, user_id)
);


-- -----------------------------------------------------------------------------
-- 2. VEHICLES: the cars/trucks on an Auto or Truck / Commercial Auto policy
-- -----------------------------------------------------------------------------
-- One policy can have many vehicles, so they get their own table, and each
-- row says which policy it belongs to (policy_id).
create table public.vehicles (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid()
                references auth.users (id) on delete cascade,
  policy_id   bigint not null,
  year        text not null check (btrim(year) <> ''),
  make        text not null check (btrim(make) <> ''),
  model       text not null check (btrim(model) <> ''),
  vin         text not null check (btrim(vin) <> ''),
  created_at  timestamptz not null default now(),

  -- Safety check: the policy must exist AND belong to the same user.
  -- Without this, someone could attach a vehicle to another person's policy
  -- just by guessing its id. "on delete cascade": deleting a policy also
  -- deletes its vehicles.
  constraint vehicles_policy_same_user
    foreign key (policy_id, user_id)
    references public.policies (id, user_id) on delete cascade
);


-- -----------------------------------------------------------------------------
-- 3. DRIVERS: the people who drive on an Auto or Truck policy
-- -----------------------------------------------------------------------------
-- SENSITIVE: date of birth and license number are personal information.
-- Row Level Security (below) makes sure only the owner can ever read them.
create table public.drivers (
  id              bigint generated always as identity primary key,
  user_id         uuid not null default auth.uid()
                    references auth.users (id) on delete cascade,
  policy_id       bigint not null,
  name            text not null check (btrim(name) <> ''),
  date_of_birth   date not null,
  license_number  text not null check (btrim(license_number) <> ''),
  created_at      timestamptz not null default now(),

  constraint drivers_policy_same_user
    foreign key (policy_id, user_id)
    references public.policies (id, user_id) on delete cascade
);


-- -----------------------------------------------------------------------------
-- 4. CONTACTS: the Brokers / Carriers directory
-- -----------------------------------------------------------------------------
-- Separate from policies: deleting a contact never changes a policy.
create table public.contacts (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid()
                references auth.users (id) on delete cascade,
  kind        text not null check (kind in ('broker', 'carrier')),
  name        text not null check (btrim(name) <> ''),  -- company or agency name
  agent_name  text,                                      -- brokers only
  phone       text not null default '',
  email       text not null default '',
  address     text not null default '',
  website     text,                                      -- carriers only
  created_at  timestamptz not null default now()
);


-- -----------------------------------------------------------------------------
-- 5. DOCUMENTS: information about files uploaded to a policy
-- -----------------------------------------------------------------------------
-- This table stores the file's DETAILS (name, size, category...), not the file
-- itself. The actual file will go into Supabase Storage in a later step, and
-- storage_path will say where it is. (Today's frontend "url" is a temporary
-- browser link, so it is not stored.)
create table public.documents (
  id            bigint generated always as identity primary key,
  user_id       uuid not null default auth.uid()
                  references auth.users (id) on delete cascade,
  policy_id     bigint not null,
  file_name     text not null,
  file_type     text not null default '',   -- e.g. 'application/pdf'
  file_size     bigint not null check (file_size >= 0),  -- in bytes
  category      text not null check (category in (
                  'Policy Declaration', 'Insurance Card', 'Renewal Notice',
                  'Proof of Insurance', 'Other')),
  storage_path  text,                        -- filled in when uploads are built
  uploaded_at   timestamptz not null default now(),

  constraint documents_policy_same_user
    foreign key (policy_id, user_id)
    references public.policies (id, user_id) on delete cascade
);


-- -----------------------------------------------------------------------------
-- Indexes: make "show me my rows" and "rows for this policy" fast
-- -----------------------------------------------------------------------------
create index policies_user_id_idx   on public.policies  (user_id);
create index vehicles_policy_id_idx on public.vehicles  (policy_id, user_id);
create index drivers_policy_id_idx  on public.drivers   (policy_id, user_id);
create index contacts_user_id_idx   on public.contacts  (user_id);
create index documents_policy_id_idx on public.documents (policy_id, user_id);


-- -----------------------------------------------------------------------------
-- Table access for logged-in users
-- -----------------------------------------------------------------------------
-- Newer Supabase projects don't give the "authenticated" role (logged-in
-- users) access to new tables automatically, so without this the app gets
-- "permission denied" and nothing loads. This only opens the door to the
-- tables: the RLS rules below still limit each user to their OWN rows.
grant select, insert, update, delete
  on public.policies, public.vehicles, public.drivers, public.contacts, public.documents
  to authenticated;


-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================
-- With RLS on, the database hides every row unless a "policy" (a rule) allows
-- it. Each table gets 4 rules, one per action, all saying the same thing:
--   "only if user_id is the logged-in user's id".
-- auth.uid() = the id of the user making the request (empty if logged out).
-- "to authenticated" = the rule only applies to logged-in users, so logged-out
-- visitors get nothing at all.
-- (Writing "(select auth.uid())" instead of "auth.uid()" is Supabase's
-- recommended form: same result, but faster on big tables.)
-- =============================================================================

-- ---- policies ----
alter table public.policies enable row level security;

create policy "Users can view their own policies"
  on public.policies for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can add their own policies"
  on public.policies for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can edit their own policies"
  on public.policies for update to authenticated
  using ((select auth.uid()) = user_id)         -- which rows they may change
  with check ((select auth.uid()) = user_id);   -- and they can't give them away

create policy "Users can delete their own policies"
  on public.policies for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ---- vehicles ----
alter table public.vehicles enable row level security;

create policy "Users can view their own vehicles"
  on public.vehicles for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can add their own vehicles"
  on public.vehicles for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can edit their own vehicles"
  on public.vehicles for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own vehicles"
  on public.vehicles for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ---- drivers ----
alter table public.drivers enable row level security;

create policy "Users can view their own drivers"
  on public.drivers for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can add their own drivers"
  on public.drivers for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can edit their own drivers"
  on public.drivers for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own drivers"
  on public.drivers for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ---- contacts ----
alter table public.contacts enable row level security;

create policy "Users can view their own contacts"
  on public.contacts for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can add their own contacts"
  on public.contacts for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can edit their own contacts"
  on public.contacts for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own contacts"
  on public.contacts for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ---- documents ----
alter table public.documents enable row level security;

create policy "Users can view their own documents"
  on public.documents for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can add their own documents"
  on public.documents for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can edit their own documents"
  on public.documents for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own documents"
  on public.documents for delete to authenticated
  using ((select auth.uid()) = user_id);
