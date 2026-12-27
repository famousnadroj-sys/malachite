-- Public Business discovery and interactions require an approved verification state.
-- Owners keep access to their own workspace while pending review.
create or replace function private.business_is_publicly_verified(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.business_accounts b
    where b.id = p_business_id
      and b.account_status = 'active'
      and b.verification_status = 'verified'
      and b.subscription_status = 'active'
      and b.subscription_ends_at > pg_catalog.now()
      and not private.is_suspended(b.owner_id)
  );
$function$;
revoke all on function private.business_is_publicly_verified(uuid) from public, anon, authenticated;
grant execute on function private.business_is_publicly_verified(uuid) to anon, authenticated, service_role;
