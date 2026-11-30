do $roles$
begin
  if not exists(select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
end
$roles$;

create schema if not exists auth;
create schema if not exists private;

create table public.profiles (
  id uuid primary key,
  prenom text not null,
  username text,
  profile_private boolean not null default false
);
create table public.suspensions (
  user_id uuid primary key
);
create table public.blocages (
  user_id uuid not null,
  cible uuid not null
);

create or replace function auth.uid()
returns uuid language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

create or replace function private.is_suspended(p_user uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.suspensions s where s.user_id=p_user) $$;

create or replace function private.is_blocked_with(p_other uuid)
returns boolean language sql stable security definer set search_path=''
as $$
  select exists(
    select 1 from public.blocages b
    where (b.user_id=(select auth.uid()) and b.cible=p_other)
       or (b.user_id=p_other and b.cible=(select auth.uid()))
  )
$$;

insert into public.profiles(id,prenom,username,profile_private) values
 ('10000000-0000-0000-0000-000000000001','Public','public_user',false),
 ('20000000-0000-0000-0000-000000000001','Private','private_user',true),
 ('30000000-0000-0000-0000-000000000001','Suspended','suspended_user',false),
 ('40000000-0000-0000-0000-000000000001','Blocked by reader','blocked_target',false),
 ('50000000-0000-0000-0000-000000000001','Blocks reader','blocker',false),
 ('60000000-0000-0000-0000-000000000001','Reader','reader',false);

insert into public.suspensions(user_id) values
 ('30000000-0000-0000-0000-000000000001');

insert into public.blocages(user_id,cible) values
 ('60000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000001'),
 ('50000000-0000-0000-0000-000000000001','60000000-0000-0000-0000-000000000001');

create or replace function public.get_malachite_referrer_preview(p_referrer_id uuid)
returns table(prenom text,username text)
language sql security definer set search_path=''
as $$
  select p.prenom,p.username from public.profiles p
  where p.id=p_referrer_id and coalesce(p.profile_private,false)=false
  limit 1
$$;

grant usage on schema public,auth,private to anon,authenticated;
grant execute on function auth.uid() to anon,authenticated;
grant execute on function private.is_suspended(uuid) to anon,authenticated;
grant execute on function private.is_blocked_with(uuid) to anon,authenticated;
grant execute on function public.get_malachite_referrer_preview(uuid) to anon,authenticated;
