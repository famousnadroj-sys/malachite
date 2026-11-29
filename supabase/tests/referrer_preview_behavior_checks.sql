begin;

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
