-- Private Story media must follow the same audience, expiry, block and suspension rules as the Story row.
-- A private bucket alone is not enough: signed URLs are issued through storage.objects SELECT policies.
drop policy if exists story_media_audience_read on storage.objects;
create policy story_media_audience_read on storage.objects
for select to authenticated
using (
  bucket_id = 'story-media'
  and exists (
    select 1
    from public.stories s
    where s.media_path = objects.name
      and (storage.foldername(objects.name))[1] = s.owner_id::text
      and private.can_view_story(s.id)
  )
);
