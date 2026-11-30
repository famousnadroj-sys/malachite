drop policy if exists "profile photos read" on storage.objects;

create policy "profile photos read"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'profile-photos'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or exists (
      select 1
      from public.profiles p
      where p.id::text = (storage.foldername(name))[1]
        and p.profile_private = false
        and not private.is_blocked_with(p.id)
        and not private.is_suspended(p.id)
        and (
          name = any(coalesce(p.photos, '{}'::text[]))
          or name = p.avatar->>'imagePath'
        )
    )
  )
);
