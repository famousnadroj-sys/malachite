-- Apply the same caller entitlement and provider gate as private calls.
create or replace function public.start_chat_group_call(p_group_id uuid,p_mode text)
returns uuid language plpgsql security definer set search_path=''
as $function$
declare v_uid uuid:=auth.uid(); v_id uuid:=gen_random_uuid(); v_room text;
begin
 if v_uid is null then raise exception 'authentication_required'; end if;
 if private.is_suspended(v_uid) then raise exception 'account_suspended'; end if;
 if p_group_id is null or p_mode is null or p_mode not in ('audio','video') then raise exception 'invalid_group_call'; end if;
 if not public.call_provider_is_enabled() then raise exception 'secure_call_provider_unavailable'; end if;
 if not private.is_active_chat_group_member(p_group_id,v_uid) then raise exception 'group_membership_required'; end if;
 if not exists(select 1 from public.chat_groups g where g.id=p_group_id and g.archived_at is null) then raise exception 'group_not_available'; end if;
 if not (
  exists(select 1 from public.statuts s where s.user_id=v_uid and s.premium_until>now())
  or exists(select 1 from public.paiements p where p.user_id=v_uid and p.offre='Appels' and p.statut='valide'
   and coalesce(p.entitlement_expires_at,p.reviewed_at+interval '7 days',p.created_at+interval '7 days')>now())
 ) then raise exception 'call_entitlement_required'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_group_id::text,0));
 if exists(select 1 from public.chat_group_call_sessions s where s.group_id=p_group_id and s.status='active' and s.expires_at>clock_timestamp()) then raise exception 'group_call_already_active'; end if;
 update public.chat_group_call_sessions set status='expired',ended_at=clock_timestamp() where group_id=p_group_id and status='active' and expires_at<=clock_timestamp();
 v_room:='Malachite-Group-'||replace(v_id::text,'-','');
 insert into public.chat_group_call_sessions(id,group_id,creator_id,room,mode,status,expires_at) values(v_id,p_group_id,v_uid,v_room,p_mode,'active',clock_timestamp()+interval '60 minutes');
 insert into public.chat_group_call_participants(session_id,group_id,user_id,status,joined_at) values(v_id,p_group_id,v_uid,'joined',clock_timestamp());
 insert into public.chat_group_call_participants(session_id,group_id,user_id,status)
 select v_id,p_group_id,m.user_id,'invited' from public.chat_group_members m
 where m.group_id=p_group_id and m.status='active' and m.user_id<>v_uid and not private.is_suspended(m.user_id);
 return v_id;
end;
$function$;

create or replace function public.join_chat_group_call(p_session_id uuid)
returns boolean language plpgsql security definer set search_path=''
as $function$
declare v_uid uuid:=auth.uid(); v_session public.chat_group_call_sessions;
begin
 if v_uid is null then raise exception 'authentication_required'; end if;
 if private.is_suspended(v_uid) then raise exception 'account_suspended'; end if;
 select * into v_session from public.chat_group_call_sessions where id=p_session_id for update;
 if not found or v_session.status<>'active' or v_session.expires_at<=clock_timestamp() then raise exception 'group_call_not_active'; end if;
 if not exists(select 1 from public.chat_groups g where g.id=v_session.group_id and g.archived_at is null) then raise exception 'group_not_available'; end if;
 if not private.is_active_chat_group_member(v_session.group_id,v_uid) then raise exception 'group_membership_required'; end if;
 if not exists(select 1 from public.chat_group_call_participants p where p.session_id=p_session_id and p.user_id=v_uid and p.status in ('invited','joined','left')) then raise exception 'group_call_invitation_required'; end if;
 update public.chat_group_call_participants set status='joined',joined_at=clock_timestamp(),left_at=null where session_id=p_session_id and user_id=v_uid;
 return found;
end;
$function$;

create or replace function public.leave_chat_group_call(p_session_id uuid)
returns boolean language plpgsql security definer set search_path=''
as $function$
declare v_uid uuid:=auth.uid(); v_session public.chat_group_call_sessions; v_changed boolean:=false;
begin
 if v_uid is null then raise exception 'authentication_required'; end if;
 if private.is_suspended(v_uid) then raise exception 'account_suspended'; end if;
 select * into v_session from public.chat_group_call_sessions where id=p_session_id for update;
 if not found or v_session.status<>'active' then return false; end if;
 update public.chat_group_call_participants set status='left',left_at=clock_timestamp()
  where session_id=p_session_id and user_id=v_uid and status='joined';
 v_changed:=found;
 if v_session.creator_id=v_uid then
  update public.chat_group_call_sessions set status='ended',ended_at=clock_timestamp() where id=p_session_id and status='active';
  update public.chat_group_call_participants set status='left',left_at=clock_timestamp() where session_id=p_session_id and status='joined';
  return true;
 end if;
 return v_changed;
end;
$function$;

create or replace function public.group_call_token_eligible(p_session_id uuid,p_user_id uuid)
returns boolean language sql security definer set search_path=''
as $function$
 select exists(
  select 1 from public.chat_group_call_sessions s
  join public.chat_group_call_participants p on p.session_id=s.id and p.user_id=p_user_id
  join public.chat_group_members m on m.group_id=s.group_id and m.user_id=p_user_id and m.status='active'
  join public.chat_groups g on g.id=s.group_id and g.archived_at is null
  where s.id=p_session_id and s.status='active' and s.expires_at>clock_timestamp()
   and p.status='joined' and p.group_id=s.group_id
   and public.call_provider_is_enabled() and not private.is_suspended(p_user_id)
 )
$function$;
revoke all on function public.start_chat_group_call(uuid,text) from public,anon;
revoke all on function public.join_chat_group_call(uuid) from public,anon;
revoke all on function public.leave_chat_group_call(uuid) from public,anon;
revoke all on function public.group_call_token_eligible(uuid,uuid) from public,anon,authenticated;
grant execute on function public.start_chat_group_call(uuid,text) to authenticated;
grant execute on function public.join_chat_group_call(uuid) to authenticated;
grant execute on function public.leave_chat_group_call(uuid) to authenticated;
grant execute on function public.group_call_token_eligible(uuid,uuid) to service_role;
