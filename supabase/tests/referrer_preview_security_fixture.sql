create role anon nologin;
create role authenticated nologin;

create schema auth;
create schema private;

create table public.profiles (
  id uuid primary key,
  prenom text not null,
  username text not null,
  profile_private boolean not null default false
);

create table private.suspended_users (
  user_id uuid primary key
);

create table private.blocked_users (
  actor_id uuid not null,
  target_id uuid not null,
  primary key (actor_id, target_id)
);

create or replace function auth.uid()
returns uuid
language sql stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

create or replace function private.is_suspended(p_user_id uuid)
returns boolean
language sql stable
as $$
  select exists (
    select 1 from private.suspended_users s where s.user_id = p_user_id
  )
$$;

create or replace function private.is_blocked_with(p_other uuid)
returns boolean
language sql stable
as $$
  select exists (
    select 1 from private.blocked_users b
    where b.actor_id = (select auth.uid())
      and b.target_id = p_other
  )
$$;
