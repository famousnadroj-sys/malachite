-- Durable, individually revocable sessions for the isolated owner preview only.
create table if not exists public.owner_preview_session_registry_config (
  singleton boolean primary key default true check (singleton),
  secret_hash text not null,
  updated_at timestamptz not null default pg_catalog.now()
);
create table if not exists public.owner_preview_sessions (
  jti_hash text primary key check (length(jti_hash) = 64),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default pg_catalog.now()
);
create index if not exists owner_preview_sessions_expiry_idx
  on public.owner_preview_sessions (expires_at);
alter table public.owner_preview_session_registry_config enable row level security;
alter table public.owner_preview_session_registry_config force row level security;
alter table public.owner_preview_sessions enable row level security;
alter table public.owner_preview_sessions force row level security;
revoke all on public.owner_preview_session_registry_config from public, anon, authenticated, service_role;
revoke all on public.owner_preview_sessions from public, anon, authenticated, service_role;

create or replace function public.malachite_owner_session_register(p_jti text, p_expires_at timestamptz, p_secret text)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_secret_hash text;
begin
  if p_jti is null or length(p_jti) < 32 or length(p_jti) > 128
     or p_secret is null or length(p_secret) < 48
     or p_expires_at is null or p_expires_at <= pg_catalog.now()
     or p_expires_at > pg_catalog.now() + interval '31 minutes' then
    return false;
  end if;
  select c.secret_hash into v_secret_hash
    from public.owner_preview_session_registry_config c
    where c.singleton = true;
  if v_secret_hash is null
     or v_secret_hash <> pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_secret, 'UTF8')), 'hex') then
    return false;
  end if;
  delete from public.owner_preview_sessions
    where expires_at <= pg_catalog.now() or revoked_at < pg_catalog.now() - interval '7 days';
  insert into public.owner_preview_sessions (jti_hash, expires_at)
    values (pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_jti, 'UTF8')), 'hex'), p_expires_at)
    on conflict (jti_hash) do nothing;
  return found;
end;
$$;

create or replace function public.malachite_owner_session_validate(p_jti text, p_secret text)
returns boolean
language sql
security definer
set search_path = pg_catalog, public
as $$
  select p_jti is not null and length(p_jti) between 32 and 128
    and p_secret is not null and length(p_secret) >= 48
    and exists (
      select 1
      from public.owner_preview_session_registry_config c
      where c.singleton = true
        and c.secret_hash = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_secret, 'UTF8')), 'hex')
    )
    and exists (
      select 1
      from public.owner_preview_sessions s
      where s.jti_hash = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_jti, 'UTF8')), 'hex')
        and s.expires_at > pg_catalog.now()
        and s.revoked_at is null
    );
$$;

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
     set revoked_at = pg_catalog.now()
   where jti_hash = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_jti, 'UTF8')), 'hex')
     and revoked_at is null;
  return found;
end;
$$;

revoke all on function public.malachite_owner_session_register(text, timestamptz, text) from public, authenticated, service_role;
revoke all on function public.malachite_owner_session_validate(text, text) from public, authenticated, service_role;
revoke all on function public.malachite_owner_session_revoke(text, text) from public, authenticated, service_role;
grant execute on function public.malachite_owner_session_register(text, timestamptz, text) to anon;
grant execute on function public.malachite_owner_session_validate(text, text) to anon;
grant execute on function public.malachite_owner_session_revoke(text, text) to anon;
