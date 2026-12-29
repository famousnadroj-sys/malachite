-- Make owner logout revocation idempotent for retries and duplicate tabs.
create or replace function public.malachite_owner_session_revoke(p_jti text, p_secret text)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_secret_hash text;
begin
  if p_jti is null or length(p_jti) < 32 or length(p_jti) > 128
     or p_secret is null or length(p_secret) < 48 then
    return false;
  end if;
  select c.secret_hash into v_secret_hash
    from public.owner_preview_session_registry_config c
    where c.singleton = true;
  if v_secret_hash is null
     or v_secret_hash <> pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_secret, 'UTF8')), 'hex') then
    return false;
  end if;
  update public.owner_preview_sessions
     set revoked_at = coalesce(revoked_at, pg_catalog.now())
   where jti_hash = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_jti, 'UTF8')), 'hex');
  return found;
end;
$$;
revoke all on function public.malachite_owner_session_revoke(text, text) from public, authenticated, service_role;
grant execute on function public.malachite_owner_session_revoke(text, text) to anon;
