-- Read-only assertions for direct call-session mutation lockdown.
do $$
begin
  if has_table_privilege('authenticated', 'public.call_sessions', 'UPDATE')
     or has_any_column_privilege('authenticated', 'public.call_sessions', 'UPDATE') then
    raise exception 'authenticated_direct_call_session_update_still_granted';
  end if;
  if has_table_privilege('anon', 'public.call_sessions', 'UPDATE')
     or has_any_column_privilege('anon', 'public.call_sessions', 'UPDATE') then
    raise exception 'anon_direct_call_session_update_still_granted';
  end if;
  if has_function_privilege('anon', 'public.update_my_call_session_status(uuid,text)', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.update_my_call_session_status(uuid,text)', 'EXECUTE') then
    raise exception 'call_status_rpc_grants_invalid';
  end if;
  if not exists (
    select 1 from pg_proc p
    where p.oid = 'public.update_my_call_session_status(uuid,text)'::regprocedure
      and p.prosecdef
      and coalesce(p.proconfig, array[]::text[]) @> array['search_path=""']
  ) then
    raise exception 'call_status_rpc_security_definer_hardening_missing';
  end if;
end
$$;

-- Keep call status transitions exclusively on the validated RPC path.
