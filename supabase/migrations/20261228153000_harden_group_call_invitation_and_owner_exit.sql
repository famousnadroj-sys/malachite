-- Tighten group-call admission: only members invited when the call began may join.
create or replace function public.join_chat_group_call(p_session_id uuid)
returns boolean language plpgsql security definer set search_path=''
as $function$
declare v_uid uuid:=auth.uid(); v_session public.chat_group_call_sessions;
begin
 if v_uid is null then raise exception 'authentication_required'; end if;
 if private.is_suspended(v_uid) then raise exception 'account_suspended'; end if;
 select * into v_session from public.chat_group_call_sessions where id=p_session_id for update;
 if not found or v_session.status<>'active' or v_session.expires_at<=clock_timestamp() then raise exception 'group_call_not_active'; end if;
 if not private.is_active_chat_group_member(v_session.group_id,v_uid) then raise exception 'group_membership_required'; end if;
 if not exists(select 1 from public.chat_group_call_participants p where p.session_id=p_session_id and p.user_id=v_uid and p.status in ('invited','joined')) then
  raise exception 'group_call_invitation_required';
 end if;
 update public.chat_group_call_participants set status='joined',joined_at=clock_timestamp(),left_at=null
  where session_id=p_session_id and user_id=v_uid;
 return true;
end;
$function$;

-- The creator leaving ends the room so an orphaned conference cannot remain active.
create or replace function public.leave_chat_group_call(p_session_id uuid)
returns boolean language plpgsql security definer set search_path=''
as $function$
declare v_uid uuid:=auth.uid(); v_session public.chat_group_call_sessions;
begin
 if v_uid is null then raise exception 'authentication_required'; end if;
 if private.is_suspended(v_uid) then raise exception 'account_suspended'; end if;
 select * into v_session from public.chat_group_call_sessions where id=p_session_id for update;
 if not found or v_session.status<>'active' then return false; end if;
 update public.chat_group_call_participants set status='left',left_at=clock_timestamp()
  where session_id=p_session_id and user_id=v_uid and status='joined';
 if v_session.creator_id=v_uid then
  update public.chat_group_call_sessions set status='ended',ended_at=clock_timestamp() where id=p_session_id and status='active';
  update public.chat_group_call_participants set status='left',left_at=clock_timestamp() where session_id=p_session_id and status='joined';
 end if;
 return found;
end;
$function$;
revoke all on function public.join_chat_group_call(uuid) from public,anon;
revoke all on function public.leave_chat_group_call(uuid) from public,anon;
grant execute on function public.join_chat_group_call(uuid) to authenticated;
grant execute on function public.leave_chat_group_call(uuid) to authenticated;
