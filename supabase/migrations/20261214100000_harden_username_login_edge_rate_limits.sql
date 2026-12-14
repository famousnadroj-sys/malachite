-- Harden the public username-login Edge Function against cross-origin abuse,
-- username enumeration and concurrent rate-limit bypasses.
begin;

alter table public.username_login_attempts
  add column if not exists username_hash text;

create index if not exists username_login_attempts_ip_time_idx
  on public.username_login_attempts (ip_hash, attempted_at desc);

create index if not exists username_login_attempts_username_time_idx
  on public.username_login_attempts (username_hash, attempted_at desc)
  where username_hash is not null;

create or replace function public.consume_username_login_attempt(
  p_ip_hash text,
  p_username_hash text
)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_ip_count integer;
  v_username_count integer;
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$'
     or p_username_hash is null or p_username_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid_rate_limit_key' using errcode = '22023';
  end if;

  -- Serialize per IP and per account identifier so parallel requests cannot
  -- all pass a count-then-insert check at the same time.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('malachite-username-ip:' || p_ip_hash, 0)
  );
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('malachite-username-name:' || p_username_hash, 0)
  );

  delete from public.username_login_attempts
  where attempted_at < pg_catalog.clock_timestamp() - interval '24 hours';

  select count(*)::integer into v_ip_count
  from public.username_login_attempts
  where ip_hash = p_ip_hash
    and attempted_at >= pg_catalog.clock_timestamp() - interval '15 minutes';

  select count(*)::integer into v_username_count
  from public.username_login_attempts
  where username_hash = p_username_hash
    and attempted_at >= pg_catalog.clock_timestamp() - interval '15 minutes';

  if v_ip_count >= 40 or v_username_count >= 20 then
    return false;
  end if;

  insert into public.username_login_attempts (ip_hash, username_hash)
  values (p_ip_hash, p_username_hash);

  return true;
end;
$function$;

revoke all on function public.consume_username_login_attempt(text, text) from public, anon, authenticated;
grant execute on function public.consume_username_login_attempt(text, text) to service_role;

commit;
