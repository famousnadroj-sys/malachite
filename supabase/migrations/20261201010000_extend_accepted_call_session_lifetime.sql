create or replace function public.update_my_call_session_status(p_id uuid, p_status text)
returns public.call_sessions
language plpgsql
security definer
set search_path to ''
as $function$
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

  if p_status in ('accepted','rejected') then
    if v_uid<>v_session.callee_id or v_session.status<>'pending'
       or v_session.expires_at<=now() then
      raise exception 'call_transition_forbidden';
    end if;
    if p_status='accepted' and not public.call_provider_is_enabled() then
      raise exception 'secure_call_provider_unavailable';
    end if;
  elsif p_status='expired' then
    if v_uid<>v_session.caller_id or v_session.status<>'pending'
       or v_session.expires_at>now()+interval '5 seconds' then
      raise exception 'call_transition_forbidden';
    end if;
  elsif p_status='ended' then
    if v_session.status not in ('pending','accepted') then
      raise exception 'call_transition_forbidden';
    end if;
  end if;

  update public.call_sessions
  set status=p_status,
      expires_at=case
        when p_status='accepted' then now()+interval '2 hours'
        else expires_at
      end
  where id=p_id
  returning * into v_session;
  return v_session;
end;
$function$;
