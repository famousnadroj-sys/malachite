-- RLS helper RPCs must never let an authenticated member probe another
-- member's group membership by supplying an arbitrary user UUID.
create or replace function private.is_active_chat_group_member(p_group_id uuid,p_user_id uuid)
returns boolean language sql stable security definer set search_path=''
as $function$
 select p_user_id=(select auth.uid())
  and exists(select 1 from public.chat_group_members m
   where m.group_id=p_group_id and m.user_id=p_user_id and m.status='active')
  and not private.is_suspended((select auth.uid()));
$function$;

create or replace function private.can_read_chat_group(p_group_id uuid,p_user_id uuid)
returns boolean language sql stable security definer set search_path=''
as $function$
 select p_user_id=(select auth.uid())
  and exists(select 1 from public.chat_group_members m
   where m.group_id=p_group_id and m.user_id=p_user_id and m.status in ('active','pending'))
  and not private.is_suspended((select auth.uid()));
$function$;

create or replace function private.can_read_chat_group_message(p_message_id bigint,p_user_id uuid)
returns boolean language sql stable security definer set search_path=''
as $function$
 select p_user_id=(select auth.uid())
  and exists(select 1 from public.chat_group_messages gm
   where gm.id=p_message_id and private.is_active_chat_group_member(gm.group_id,(select auth.uid())));
$function$;

revoke all on function private.is_active_chat_group_member(uuid,uuid) from public,anon;
revoke all on function private.can_read_chat_group(uuid,uuid) from public,anon;
revoke all on function private.can_read_chat_group_message(bigint,uuid) from public,anon;
grant execute on function private.is_active_chat_group_member(uuid,uuid) to authenticated;
grant execute on function private.can_read_chat_group(uuid,uuid) to authenticated;
grant execute on function private.can_read_chat_group_message(bigint,uuid) to authenticated;