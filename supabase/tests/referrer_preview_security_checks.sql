-- Runtime regression checks for the public referral preview RPC.
insert into public.profiles(id, prenom, username, profile_private) values
  ('11111111-1111-4111-8111-111111111111', 'Public', 'public-member', false),
  ('22222222-2222-4222-8222-222222222222', 'Private', 'private-member', true),
  ('33333333-3333-4333-8333-333333333333', 'Suspended', 'suspended-member', false);

insert into private.suspended_users(user_id)
values ('33333333-3333-4333-8333-333333333333'),
       ('55555555-5555-4555-8555-555555555555');

do $$
declare
  definition text;
begin
  select pg_get_functiondef('public.get_malachite_referrer_preview(uuid)'::regprocedure)
    into definition;

  if definition not ilike '%not private.is_suspended(p.id)%'
     or definition not ilike '%not private.is_suspended(auth.uid())%'
     or definition not ilike '%not private.is_blocked_with(p.id)%' then
    raise exception 'Referrer preview is missing a required privacy guard';
  end if;

  if not has_function_privilege('anon', 'public.get_malachite_referrer_preview(uuid)', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.get_malachite_referrer_preview(uuid)', 'EXECUTE') then
    raise exception 'Referral preview grants must remain available to anon and authenticated';
  end if;

  perform set_config('request.jwt.claim.sub', '', false);
  if not exists (
    select 1 from public.get_malachite_referrer_preview('11111111-1111-4111-8111-111111111111')
    where prenom = 'Public' and username = 'public-member'
  ) then
    raise exception 'Anonymous preview of a public profile should remain available';
  end if;
  if exists (select 1 from public.get_malachite_referrer_preview('22222222-2222-4222-8222-222222222222')) then
    raise exception 'Private profile must not be exposed by referral preview';
  end if;
  if exists (select 1 from public.get_malachite_referrer_preview('33333333-3333-4333-8333-333333333333')) then
    raise exception 'Suspended profile must not be exposed by referral preview';
  end if;

  perform set_config('request.jwt.claim.sub', '44444444-4444-4444-8444-444444444444', false);
  if not exists (select 1 from public.get_malachite_referrer_preview('11111111-1111-4111-8111-111111111111')) then
    raise exception 'Active authenticated member should resolve a public referral preview';
  end if;

  insert into private.blocked_users(actor_id, target_id)
  values ('44444444-4444-4444-8444-444444444444', '11111111-1111-4111-8111-111111111111');
  if exists (select 1 from public.get_malachite_referrer_preview('11111111-1111-4111-8111-111111111111')) then
    raise exception 'Blocked actor must not resolve the target referral preview';
  end if;

  perform set_config('request.jwt.claim.sub', '55555555-5555-4555-8555-555555555555', false);
  if exists (select 1 from public.get_malachite_referrer_preview('11111111-1111-4111-8111-111111111111')) then
    raise exception 'Suspended authenticated actor must not resolve referral previews';
  end if;

  perform set_config('request.jwt.claim.sub', '', false);
end;
$$;
