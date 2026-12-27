-- One-time owner bootstrap for the isolated preview only.
-- Production has no staging marker or claim code, so this RPC fails closed there.
create table if not exists private.preview_admin_claim_state (
  claim_key boolean primary key default true check (claim_key),
  claimed_by uuid,
  claimed_at timestamptz,
  failed_attempts integer not null default 0,
  locked_until timestamptz
);
insert into private.preview_admin_claim_state(claim_key)
values (true)
on conflict (claim_key) do nothing;
revoke all on table private.preview_admin_claim_state from public, anon, authenticated, service_role;

create or replace function public.mal_preview_claim_admin(p_code text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_expected text;
  v_claimed_by uuid;
  v_failed integer;
  v_locked_until timestamptz;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  if not exists (
    select 1
    from vault.decrypted_secrets
    where name = 'malachite_business_staging_trial_marker'
      and decrypted_secret = 'sbawknyxcjslvhknomkd'
  ) then
    raise exception 'preview_admin_claim_staging_only' using errcode = '42501';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('malachite_preview_admin_claim', 0)
  );

  select claimed_by, failed_attempts, locked_until
  into v_claimed_by, v_failed, v_locked_until
  from private.preview_admin_claim_state
  where claim_key = true
  for update;

  if v_claimed_by is not null then
    if v_claimed_by = v_uid then
      return true;
    end if;
    raise exception 'preview_admin_claim_already_used' using errcode = '42501';
  end if;

  if v_locked_until is not null and v_locked_until > pg_catalog.clock_timestamp() then
    raise exception 'preview_admin_claim_temporarily_locked' using errcode = '42501';
  end if;

  if exists (select 1 from private.admins where user_id = v_uid) then
    update private.preview_admin_claim_state
    set claimed_by = v_uid, claimed_at = pg_catalog.clock_timestamp()
    where claim_key = true;
    return true;
  end if;

  if exists (select 1 from private.admins) then
    raise exception 'preview_admin_already_configured' using errcode = '42501';
  end if;

  select decrypted_secret into v_expected
  from vault.decrypted_secrets
  where name = 'malachite_preview_admin_claim_code'
  limit 1;

  if v_expected is null or p_code is null or p_code <> v_expected then
    update private.preview_admin_claim_state
    set failed_attempts = failed_attempts + 1,
        locked_until = case
          when failed_attempts + 1 >= 5
          then pg_catalog.clock_timestamp() + interval '30 minutes'
          else null
        end
    where claim_key = true;
    raise exception 'preview_admin_claim_invalid_code' using errcode = '42501';
  end if;

  insert into private.admins(user_id)
  values (v_uid)
  on conflict (user_id) do nothing;

  update private.preview_admin_claim_state
  set claimed_by = v_uid,
      claimed_at = pg_catalog.clock_timestamp(),
      failed_attempts = 0,
      locked_until = null
  where claim_key = true;

  return true;
end;
$function$;

revoke all on function public.mal_preview_claim_admin(text) from public, anon;
grant execute on function public.mal_preview_claim_admin(text) to authenticated;
