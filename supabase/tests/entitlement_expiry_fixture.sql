do $$
begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
end
$$;

create schema auth;
create schema private;
create schema cron;
create table cron.job(
  jobid bigint generated always as identity primary key,
  jobname text unique,
  schedule text not null,
  command text not null,
  active boolean not null default true
);
create or replace function cron.schedule(p_job_name text, p_schedule text, p_command text)
returns bigint language plpgsql
as $cron$
declare v_jobid bigint;
begin
  insert into cron.job(jobname,schedule,command)
  values (p_job_name,p_schedule,p_command)
  on conflict(jobname) do update set schedule=excluded.schedule,command=excluded.command
  returning jobid into v_jobid;
  return v_jobid;
end
$cron$;

create or replace function auth.uid()
returns uuid language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;

create table public.profiles(
  id uuid primary key,
  profile_private boolean not null default false
);
create table public.statuts(
  user_id uuid primary key references public.profiles(id),
  premium_until timestamptz,
  verified_until timestamptz,
  boost_until timestamptz
);

create or replace function private.is_suspended(p_user_id uuid)
returns boolean language sql stable
as $$ select false $$;
create or replace function private.is_blocked_with(p_user_id uuid)
returns boolean language sql stable
as $$ select false $$;

create or replace function public.public_status_badges()
returns table(user_id uuid,premium_active boolean,verified_active boolean,boost_active boolean)
language sql stable security definer set search_path=''
as $$ select null::uuid,false,false,false where false $$;

create table public.paiements(
  id bigint primary key,
  user_id uuid not null,
  statut text not null,
  offre text not null,
  entitlement_expires_at timestamptz,
  expiry_notified_at timestamptz
);
create table public.user_notifications(
  id bigint generated always as identity primary key,
  user_id uuid not null,
  kind text not null,
  title text not null,
  body text not null,
  related_payment_id bigint,
  constraint user_notifications_expiry_unique unique(user_id,related_payment_id,kind)
);

create or replace function private.entitlement_is_active(uid uuid,offer_name text)
returns boolean language sql stable security definer set search_path=''
as $$ select false $$;

create or replace function private.check_my_entitlement_expirations()
returns integer language sql security definer set search_path=''
as $body$ select 0 $body$;

create or replace function public.check_my_entitlement_expirations()
returns integer language sql security definer set search_path=''
as $$ select private.check_my_entitlement_expirations() $$;

revoke all on function public.check_my_entitlement_expirations() from public,anon;
grant execute on function public.check_my_entitlement_expirations() to authenticated;
