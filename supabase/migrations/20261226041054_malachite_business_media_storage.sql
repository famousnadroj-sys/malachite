-- Private media bucket for professional photos and videos.
-- Business media is readable only by authenticated users when attached to an active
-- published post or unexpired Story. Uploads require an active paid business owner.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('business-media','business-media',false,104857600,array['image/jpeg','image/png','image/webp','video/mp4','video/webm'])
on conflict (id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

create policy business_media_owner_upload on storage.objects for insert to authenticated
with check (bucket_id='business-media' and (storage.foldername(name))[2]=(select auth.uid())::text and exists (
 select 1 from public.business_accounts b where b.id::text=(storage.foldername(name))[1] and b.owner_id=(select auth.uid()) and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()
));

create policy business_media_owner_read on storage.objects for select to authenticated
using (bucket_id='business-media' and exists (
 select 1 from public.business_accounts b where b.id::text=(storage.foldername(name))[1] and b.owner_id=(select auth.uid())
));

create policy business_media_published_read on storage.objects for select to authenticated
using (bucket_id='business-media' and (
 exists (select 1 from public.business_posts p join public.business_accounts b on b.id=p.business_id where p.media_path=objects.name and p.status='published' and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now())
 or exists (select 1 from public.business_stories s join public.business_accounts b on b.id=s.business_id where s.media_path=objects.name and s.expires_at>now() and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now())
));

create policy business_media_owner_update on storage.objects for update to authenticated
using (bucket_id='business-media' and exists (select 1 from public.business_accounts b where b.id::text=(storage.foldername(name))[1] and b.owner_id=(select auth.uid())))
with check (bucket_id='business-media' and (storage.foldername(name))[2]=(select auth.uid())::text and exists (
 select 1 from public.business_accounts b where b.id::text=(storage.foldername(name))[1] and b.owner_id=(select auth.uid()) and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()
));

create policy business_media_owner_delete on storage.objects for delete to authenticated
using (bucket_id='business-media' and exists (select 1 from public.business_accounts b where b.id::text=(storage.foldername(name))[1] and b.owner_id=(select auth.uid())));
