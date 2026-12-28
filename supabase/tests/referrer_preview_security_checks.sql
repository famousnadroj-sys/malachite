-- Regression contract for the public referral preview RPC.
do $$
declare
  definition text;
begin
  select pg_get_functiondef('public.get_malachite_referrer_preview(uuid)'::regprocedure)
    into definition;

  if definition not ilike '%not private.is_suspended(p.id)%' then
    raise exception 'Referrer preview must exclude suspended profiles';
  end if;

  if definition not ilike '%not private.is_suspended(auth.uid())%' then
    raise exception 'Authenticated suspended actors must not resolve referral previews';
  end if;

  if definition not ilike '%not private.is_blocked_with(p.id)%' then
    raise exception 'Blocked actors must not resolve referral previews';
  end if;

  if has_function_privilege('anon', 'public.get_malachite_referrer_preview(uuid)', 'EXECUTE') is not true then
    raise exception 'Anonymous referral preview access is intentionally required before sign-in';
  end if;

  if has_function_privilege('authenticated', 'public.get_malachite_referrer_preview(uuid)', 'EXECUTE') is not true then
    raise exception 'Authenticated referral preview access must remain available';
  end if;
end;
$$;
