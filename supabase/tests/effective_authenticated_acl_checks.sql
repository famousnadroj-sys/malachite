-- Effective PostgreSQL ACL assertions. RLS definitions alone are not enough.
-- Calls and payment intake are deliberately paused until activation is audited.
do $$
declare
  t text;
  c record;
  v_priv text;
begin
  foreach t in array array[
    'call_sessions','config','paiements','statuts','prives','profiles'
  ] loop
    if t='config' then
      if has_table_privilege('authenticated',format('public.%I',t),'SELECT') then
        raise exception 'payment_destination_config_must_remain_hidden';
      end if;
    elsif t='profiles' then
      if has_table_privilege('authenticated','public.profiles','SELECT') then
        raise exception 'profile_select_must_remain_column_scoped';
      end if;
      if not has_column_privilege('authenticated','public.profiles','id','SELECT')
         or not has_column_privilege('authenticated','public.profiles','prenom','SELECT')
         or not has_column_privilege('authenticated','public.profiles','age','SELECT')
         or not has_column_privilege('authenticated','public.profiles','bio','SELECT')
         or not has_column_privilege('authenticated','public.profiles','photos','SELECT')
         or not has_column_privilege('authenticated','public.profiles','avatar','SELECT')
         or not has_column_privilege('authenticated','public.profiles','profile_private','SELECT')
         or not has_column_privilege('authenticated','public.profiles','derniere_vue','SELECT') then
        raise exception 'profile_public_column_select_missing';
      end if;
      if has_column_privilege('authenticated','public.profiles','prefs','SELECT') then
        raise exception 'legacy_profile_prefs_must_remain_hidden';
      end if;
    elsif not has_table_privilege('authenticated',format('public.%I',t),'SELECT') then
      raise exception 'authenticated_select_missing:%',t;
    end if;

    -- Anonymous clients must not inherit even SELECT via PUBLIC.
    if has_table_privilege('anon',format('public.%I',t),'SELECT') then
      raise exception 'anon_table_access_not_revoked:%',t;
    end if;

    foreach v_priv in array array['INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'] loop
      if has_table_privilege('authenticated',format('public.%I',t),v_priv) then
        raise exception 'unexpected_authenticated_table_acl:%:%',t,v_priv;
      end if;
      if has_table_privilege('anon',format('public.%I',t),v_priv) then
        raise exception 'unexpected_anon_table_acl:%:%',t,v_priv;
      end if;
    end loop;

    for c in
      select column_name from information_schema.columns
      where table_schema='public' and table_name=t
    loop
      if has_column_privilege('anon',format('public.%I',t),c.column_name,'SELECT')
         or has_column_privilege('authenticated',format('public.%I',t),c.column_name,'INSERT')
         or has_column_privilege('anon',format('public.%I',t),c.column_name,'INSERT')
         or has_column_privilege('anon',format('public.%I',t),c.column_name,'UPDATE')
         or (
           has_column_privilege('authenticated',format('public.%I',t),c.column_name,'UPDATE')
           and not (t='profiles' and c.column_name='derniere_vue')
         ) then
        raise exception 'unexpected_column_write_acl:%:%',t,c.column_name;
      end if;
    end loop;
  end loop;

  if not has_column_privilege('authenticated','public.profiles','derniere_vue','UPDATE') then
    raise exception 'profile_presence_update_missing';
  end if;

  if has_table_privilege('authenticated','public.login_names','SELECT')
     or has_table_privilege('authenticated','public.login_names','INSERT')
     or has_table_privilege('authenticated','public.login_names','UPDATE')
     or has_table_privilege('authenticated','public.login_names','DELETE')
     or has_table_privilege('anon','public.login_names','SELECT') then
    raise exception 'username_mapping_must_remain_hidden_from_browser_roles';
  end if;

  if has_function_privilege('authenticated','public.start_call_session(uuid,uuid,text,text,timestamptz)','EXECUTE')
     or has_function_privilege('anon','public.start_call_session(uuid,uuid,text,text,timestamptz)','EXECUTE') then
    raise exception 'paused_call_rpc_must_not_be_executable_by_client_roles';
  end if;
end
$$;


-- SECURITY DEFINER entrypoints must not be anonymously callable,
-- except the deliberately public-profile-only referral preview.
do $definer_rpc_acl$
declare
  v record;
begin
  for v in
    select p.oid, p.proname
    from pg_proc p
    join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.prosecdef
  loop
    if has_function_privilege('anon',v.oid,'EXECUTE')
       and v.proname <> 'get_malachite_referrer_preview' then
      raise exception 'unexpected_anon_security_definer_execute:%',v.proname;
    end if;
  end loop;

  if has_function_privilege('authenticated',
       'public.start_call_session(uuid,uuid,text,text,timestamptz)','EXECUTE')
     or has_function_privilege('anon',
       'public.start_call_session(uuid,uuid,text,text,timestamptz)','EXECUTE') then
    raise exception 'paused_call_rpc_must_not_be_executable_by_client_roles';
  end if;
end
$definer_rpc_acl$;

begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','70000000-0000-0000-0000-000000000003',true);

-- Even a participant cannot mutate a session directly while calls are paused.
do $direct_write_check$
begin
  begin
    update public.call_sessions set status='accepted'
    where id='70000000-0000-0000-0000-000000000001';
    raise exception 'direct_call_session_update_was_allowed';
  exception when insufficient_privilege then
    null;
  end;
end
$direct_write_check$;
reset role;
rollback;
