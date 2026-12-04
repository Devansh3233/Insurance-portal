-- =============================================================================
-- Insurance Portal: file storage for policy documents
-- =============================================================================
-- Run this ONCE in the Supabase SQL Editor, AFTER schema.sql.
-- (It is safe to run again: every step checks whether it was already done.)
--
-- What it does:
--   1. Creates a PRIVATE storage bucket (a folder in the cloud for files)
--      called "policy-documents".
--   2. Adds security rules: each user may only upload, open and delete files
--      inside a folder named after their own user id, e.g.
--        policy-documents/3f2a...-user-id/12/9b1c...-random.pdf
--                         ^^^^^^^^^^^^^^^ must be YOUR id
--   3. Adds two empty columns to the documents table, for AI auto-fill later.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. The bucket
-- -----------------------------------------------------------------------------
-- public = false: there are NO public links. A file can only be opened by its
-- owner, through a short-lived "signed" link the app asks for.
-- The bucket also enforces the same limits as the app (so they can't be
-- skipped): at most 10 MB per file, and only PDF, PNG, JPG and DOCX.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'policy-documents',
  'policy-documents',
  false,
  10485760, -- 10 MB in bytes (10 * 1024 * 1024)
  array[
    'application/pdf',
    'image/png',
    'image/jpeg',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do nothing; -- already created? then leave it as it is


-- -----------------------------------------------------------------------------
-- 2. Security rules for the files (Row Level Security on storage.objects)
-- -----------------------------------------------------------------------------
-- Supabase keeps every stored file as a row in storage.objects; "name" is the
-- file's path inside the bucket. storage.foldername(name) splits the path into
-- its folders, and [1] is the first one, which must equal the user's id.
-- There is no "update" rule on purpose: files are never changed, only added
-- and deleted.

drop policy if exists "Users can upload their own policy documents" on storage.objects;
create policy "Users can upload their own policy documents"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'policy-documents'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

-- Needed to open/download (create a signed link) and also to delete.
drop policy if exists "Users can read their own policy documents" on storage.objects;
create policy "Users can read their own policy documents"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'policy-documents'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

drop policy if exists "Users can delete their own policy documents" on storage.objects;
create policy "Users can delete their own policy documents"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'policy-documents'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );


-- -----------------------------------------------------------------------------
-- 3. Two new columns on the documents table (for AI auto-fill later)
-- -----------------------------------------------------------------------------
-- Both start empty (null) for every document. Nothing uses them yet.
alter table public.documents
  add column if not exists extracted_summary text,  -- what the AI read from the file
  add column if not exists extraction_status text;  -- e.g. 'pending', 'done', 'failed'
