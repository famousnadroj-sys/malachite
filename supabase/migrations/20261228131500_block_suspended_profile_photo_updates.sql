-- Keep profile photo updates aligned with the suspended-account write lock.
drop policy if exists "profile photos update own" on storage.objects;
create policy "profile photos update own"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'profile-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and not private.is_suspended((select auth.uid()))
)
with check (
  bucket_id = 'profile-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and not private.is_suspended((select auth.uid()))
);
