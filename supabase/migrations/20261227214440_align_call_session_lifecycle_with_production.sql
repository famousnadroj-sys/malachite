-- Keep the staging call lifecycle aligned with the stricter, verified production implementation.

-- The database owns the pending-call expiry; repeated status transitions are idempotent.

CREATE OR REPLACE FUNCTION public.start_call_session(p_id uuid, p_callee_id uuid, p_room text, p_mode text, p_expires_at timestamp with time zone)
 RETURNS SETOF call_sessions
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
  v_server_expires_at timestamptz;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode='28000'; end if;
  if not public.call_provider_is_enabled() then raise exception 'secure_call_provider_unavailable' using errcode='55000'; end if;
  if p_id is null or p_callee_id is null or p_callee_id=v_uid then raise exception 'invalid_call_participants' using errcode='22023'; end if;
  if p_mode is null or p_mode not in ('audio','video') then raise exception 'invalid_call_mode' using errcode='22023'; end if;
  if p_room is null or p_room !~ '^Malachite-[a-f0-9]{32}$' then raise exception 'invalid_call_room' using errcode='22023'; end if;

  if v_uid::text<p_callee_id::text then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_uid::text,0));
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_callee_id::text,0));
  else
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_callee_id::text,0));
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_uid::text,0));
  end if;

  if not exists(select 1 from public.profiles where id=v_uid)
     or not exists(select 1 from public.profiles where id=p_callee_id) then
    raise exception 'call_profile_not_found' using errcode='23503';
  end if;
  if private.is_suspended(v_uid) or private.is_suspended(p_callee_id) then
    raise exception 'call_participant_suspended' using errcode='42501';
  end if;
  if private.is_blocked_with(p_callee_id) then raise exception 'call_blocked' using errcode='42501'; end if;
  if not (
    exists(select 1 from public.statuts where user_id=v_uid and premium_until>clock_timestamp())
    or exists(
      select 1 from public.paiements pay
      where pay.user_id=v_uid and pay.offre='Appels' and pay.statut='valide'
        and coalesce(pay.entitlement_expires_at,pay.reviewed_at+interval '7 days',pay.created_at+interval '7 days')>clock_timestamp()
    )
  ) then raise exception 'call_entitlement_required' using errcode='42501'; end if;
  if not exists(select 1 from public.avis_match where user_id=v_uid and autre=p_callee_id and ok=true)
     or not exists(select 1 from public.avis_match where user_id=p_callee_id and autre=v_uid and ok=true) then
    raise exception 'mutual_match_required' using errcode='42501';
  end if;
  if exists(
    select 1 from public.call_sessions cs
    where (cs.caller_id in (v_uid,p_callee_id) or cs.callee_id in (v_uid,p_callee_id))
      and cs.status in ('pending','accepted') and cs.expires_at>clock_timestamp()
  ) then raise exception 'call_already_active' using errcode='55000'; end if;

  v_server_expires_at := clock_timestamp() + interval '90 seconds';
  return query
    insert into public.call_sessions(id,caller_id,callee_id,room,mode,status,expires_at)
    values(p_id,v_uid,p_callee_id,p_room,p_mode,'pending',v_server_expires_at)
    returning *;
end
$function$;

CREATE OR REPLACE FUNCTION public.update_my_call_session_status(p_id uuid, p_status text)
 RETURNS call_sessions
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
  v_session public.call_sessions;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if p_status is null or p_status not in ('accepted','rejected','expired','ended') then
    raise exception 'invalid_call_status';
  end if;

  select * into v_session
  from public.call_sessions
  where id=p_id and (caller_id=v_uid or callee_id=v_uid)
  for update;
  if not found then raise exception 'call_session_not_found'; end if;

  if private.is_suspended(v_session.caller_id)
     or private.is_suspended(v_session.callee_id) then
    raise exception 'call_participant_suspended';
  end if;
  if private.is_blocked_with(case when v_session.caller_id=v_uid then v_session.callee_id else v_session.caller_id end) then
    raise exception 'call_blocked';
  end if;

  if v_session.status in ('rejected','ended','expired') then return v_session; end if;

  if p_status in ('accepted','rejected') then
    if v_session.status='accepted' then return v_session; end if;
    if v_uid<>v_session.callee_id or v_session.status<>'pending' then
      raise exception 'call_transition_forbidden';
    end if;
    if v_session.expires_at<=clock_timestamp() then
      raise exception 'call_session_expired';
    end if;
    if p_status='accepted' and not public.call_provider_is_enabled() then
      raise exception 'secure_call_provider_unavailable';
    end if;
  elsif p_status='expired' then
    if v_session.status<>'pending' then return v_session; end if;
    if v_uid<>v_session.caller_id then raise exception 'call_transition_forbidden'; end if;
    if v_session.expires_at>clock_timestamp()+interval '5 seconds' then return v_session; end if;
  elsif p_status='ended' then
    if v_session.status not in ('pending','accepted') then return v_session; end if;
  end if;

  update public.call_sessions
  set status=p_status
  where id=p_id
  returning * into v_session;
  return v_session;
end
$function$;

revoke all on function public.start_call_session(uuid,uuid,text,text,timestamptz) from public, anon;

grant execute on function public.start_call_session(uuid,uuid,text,text,timestamptz) to authenticated, service_role;

revoke all on function public.update_my_call_session_status(uuid,text) from public, anon;

grant execute on function public.update_my_call_session_status(uuid,text) to authenticated, service_role;
