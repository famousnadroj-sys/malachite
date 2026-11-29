begin;

do $acl$
declare
  v_acl aclitem[];
begin
  if not has_function_privilege('anon','public.get_malachite_referrer_preview(uuid)','EXECUTE') then
    raise exception 'anonymous_referrer_preview_execute_grant_missing';
  end if;
  if not has_function_privilege('authenticated','public.get_malachite_referrer_preview(uuid)','EXECUTE') then
    raise exception 'authenticated_referrer_preview_execute_grant_missing';
  end if;
  select coalesce(p.proacl,acldefault('f',p.proowner)) into v_acl
  from pg_proc p
  join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname='get_malachite_referrer_preview';
  if exists(select 1 from aclexplode(v_acl) a where a.grantee=0 and a.privilege_type='EXECUTE') then
    raise exception 'public_role_referrer_preview_execute_must_be_revoked';
  end if;
  if not exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public'
      and p.proname='get_malachite_referrer_preview'
      and p.prosecdef
      and p.proconfig @> array['search_path=""']
      and pg_get_functiondef(p.oid) ilike '%private.is_suspended%'
      and pg_get_functiondef(p.oid) ilike '%private.is_blocked_with%'
  ) then
    raise exception 'referrer_preview_visibility_guards_missing';
  end if;
end
$acl$;

-- Anonymous signup attribution may preview public, non-suspended profiles.
set local role anon;
select set_config('request.jwt.claim.sub','',true);
do $anon$
begin
  if (select count(*) from public.get_malachite_referrer_preview('10000000-0000-0000-0000-000000000001')) <> 1 then
    raise exception 'anonymous_public_referrer_preview_failed';
  end if;
  if (select count(*) from public.get_malachite_referrer_preview('20000000-0000-0000-0000-000000000001')) <> 0 then
    raise exception 'anonymous_private_referrer_preview_leaked';
  end if;
  if (select count(*) from public.get_malachite_referrer_preview('30000000-0000-0000-0000-000000000001')) <> 0 then
    raise exception 'anonymous_suspended_referrer_preview_leaked';
  end if;
  if (select count(*) from public.get_malachite_referrer_preview('40000000-0000-0000-0000-000000000001')) <> 1 then
    raise exception 'anonymous_public_referrer_should_not_apply_member_block_graph';
  end if;
end
$anon$;

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','60000000-0000-0000-0000-000000000001',true);
do $member$
begin
  if (select count(*) from public.get_malachite_referrer_preview('10000000-0000-0000-0000-000000000001')) <> 1 then
    raise exception 'authenticated_public_referrer_preview_failed';
  end if;
  if (select count(*) from public.get_malachite_referrer_preview('20000000-0000-0000-0000-000000000001')) <> 0 then
    raise exception 'authenticated_private_referrer_preview_leaked';
  end if;
  if (select count(*) from public.get_malachite_referrer_preview('30000000-0000-0000-0000-000000000001')) <> 0 then
    raise exception 'authenticated_suspended_referrer_preview_leaked';
  end if;
  if (select count(*) from public.get_malachite_referrer_preview('40000000-0000-0000-0000-000000000001')) <> 0 then
    raise exception 'authenticated_referrer_blocked_by_viewer_leaked';
  end if;
  if (select count(*) from public.get_malachite_referrer_preview('50000000-0000-0000-0000-000000000001')) <> 0 then
    raise exception 'authenticated_referrer_who_blocked_viewer_leaked';
  end if;
end
$member$;

reset role;
rollback;
