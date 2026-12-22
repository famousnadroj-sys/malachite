-- Bind each Story media path to its owner and block suspended uploads.
begin;
drop policy if exists stories_owner_insert on public.stories;
create policy stories_owner_insert on public.stories
for insert to authenticated
with check (
  owner_id = (select auth.uid())
  and not private.is_suspended((select auth.uid()))
  and (
    media_path is null
    or (storage.foldername(media_path))[1] = (select auth.uid())::text
  )
);

drop policy if exists story_media_audience_read on storage.objects;
create policy story_media_audience_read on storage.objects
for select to authenticated
using (
  bucket_id = 'story-media'
  and exists (
    select 1 from public.stories s
    where s.media_path = objects.name
      and (storage.foldername(objects.name))[1] = s.owner_id::text
  )
);
commit;
