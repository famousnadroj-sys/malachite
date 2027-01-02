-- Suspended members must not use group media even if their membership row remains active.
drop policy if exists group_chat_media_member_read on storage.objects;
create policy group_chat_media_member_read on storage.objects
 for select to authenticated using (
  bucket_id='group-chat-media'
  and not private.is_suspended((select auth.uid()))
  and split_part(name,'/',1) ~* '^[0-9a-f-]{36}$'
  and exists(select 1 from public.chat_group_members m
   where m.group_id::text=split_part(name,'/',1)
    and m.user_id=(select auth.uid()) and m.status='active')
 );

drop policy if exists group_chat_media_member_upload on storage.objects;
create policy group_chat_media_member_upload on storage.objects
 for insert to authenticated with check (
  bucket_id='group-chat-media'
  and not private.is_suspended((select auth.uid()))
  and split_part(name,'/',1) ~* '^[0-9a-f-]{36}$'
  and split_part(name,'/',2)=(select auth.uid())::text
  and exists(select 1 from public.chat_group_members m
   where m.group_id::text=split_part(name,'/',1)
    and m.user_id=(select auth.uid()) and m.status='active')
 );

drop policy if exists group_chat_media_owner_delete on storage.objects;
create policy group_chat_media_owner_delete on storage.objects
 for delete to authenticated using (
  bucket_id='group-chat-media'
  and not private.is_suspended((select auth.uid()))
  and split_part(name,'/',2)=(select auth.uid())::text
  and exists(select 1 from public.chat_group_members m
   where m.group_id::text=split_part(name,'/',1)
    and m.user_id=(select auth.uid()) and m.status='active')
 );