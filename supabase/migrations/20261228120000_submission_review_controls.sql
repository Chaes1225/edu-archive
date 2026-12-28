-- Rejection reason + student control over their own pending submissions.
-- Run this in the Supabase SQL editor before deploying the matching app code.

-- 1. Reason shown to the student when a study is rejected.
alter table public.studies
  add column if not exists rejection_reason text;

-- 2. A student can edit their own study while it is still pending.
drop policy if exists "Students can update their own pending studies" on public.studies;
create policy "Students can update their own pending studies"
  on public.studies
  for update
  to authenticated
  using (auth.uid() = uploaded_by and status = 'pending')
  with check (auth.uid() = uploaded_by and status = 'pending');

-- 3. A student can delete their own study while it is still pending.
drop policy if exists "Students can delete their own pending studies" on public.studies;
create policy "Students can delete their own pending studies"
  on public.studies
  for delete
  to authenticated
  using (auth.uid() = uploaded_by and status = 'pending');

-- 4. A student can delete their own PDF files (needed when they delete a study
--    or replace its PDF while pending). Files live at {userId}/file.pdf.
drop policy if exists "Students can delete their own study files" on storage.objects;
create policy "Students can delete their own study files"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'edu-archive-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
