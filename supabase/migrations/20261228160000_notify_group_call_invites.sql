-- Notify every active invited group member when a new group call starts.
create or replace function public.start_chat_group_call(p_group_id uuid,p_mode text)
returns uuid language plpgsql security definer set search_path=''
as $function$
declare v_uid uuid:=auth.uid(); v_id uuid:=gen_random_uuid(); v_room text; v_group_name text;
begin
 if v_uid is null then raise exception 'authentication_required'; end if;
 if private.is_suspended(v_uid) then raise exception 'account_suspended'; end if;
 if p_group_id is null or p_mode is null or p_mode not in ('audio','video') then raise exception 'invalid_group_call'; end if;
 if not public.call_provider_is_enabled() then raise exception 'secure_call_provider_unavailable'; end if;
 if not private.is_active_chat_group_member(p_group_id,v_uid) then raise exception 'group_membership_required'; end if;
 select g.name into v_group_name from public.chat_groups g where g.id=p_group_id and g.archived_at is null;
 if not found then raise exception 'group_not_available'; end if;
 if not (
  exists(select 1 from public.statuts s where s.user_id=v_uid and s.premium_until>now())
  or exists(select 1 from public.paiements p where p.user_id=v_uid and p.offre='Appels' and p.statut='valide'
   and coalesce(p.entitlement_expires_at,p.reviewed_at+interval '7 days',p.created_at+interval '7 days')>now())
 ) then raise exception 'call_entitlement_required'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_group_id::text,0));
 if exists(select 1 from public.chat_group_call_sessions s where s.group_id=p_group_id and s.status='active' and s.expires_at>clock_timestamp()) then raise exception 'group_call_already_active'; end if;
 update public.chat_group_call_sessions set status='expired',ended_at=clock_timestamp() where group_id=p_group_id and status='active' and expires_at<=clock_timestamp();
 v_room:='Malachite-Group-'||replace(v_id::text,'-','');
 insert into public.chat_group_call_sessions(id,group_id,creator_id,room,mode,status,expires_at)
 values(v_id,p_group_id,v_uid,v_room,p_mode,'active',clock_timestamp()+interval '60 minutes');
 insert into public.chat_group_call_participants(session_id,group_id,user_id,status,joined_at)
 values(v_id,p_group_id,v_uid,'joined',clock_timestamp());
 insert into public.chat_group_call_participants(session_id,group_id,user_id,status)
 select v_id,p_group_id,m.user_id,'invited' from public.chat_group_members m
 where m.group_id=p_group_id and m.status='active' and m.user_id<>v_uid and not private.is_suspended(m.user_id);
 insert into public.user_notifications(user_id,kind,category,title,body,related_user_id,announcement_key,action_type,action_id)
 select p.user_id,'group_invitation','message',
  case p_mode when 'video' then 'Appel vidéo · ' else 'Appel audio · ' end||left(v_group_name,48),
  'Un appel audio/vidéo démarre dans ton groupe. Appuie pour rejoindre.',
  v_uid,'group-call:'||v_id::text||':'||p.user_id::text,'group',p_group_id::text
 from public.chat_group_call_participants p
 where p.session_id=v_id and p.status='invited'
 on conflict(user_id,announcement_key) where announcement_key is not null do nothing;
 return v_id;
end;
$function$;
revoke all on function public.start_chat_group_call(uuid,text) from public,anon;
grant execute on function public.start_chat_group_call(uuid,text) to authenticated;
