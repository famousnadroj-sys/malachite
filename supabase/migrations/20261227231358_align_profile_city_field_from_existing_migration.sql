-- Reconcile staging snapshots that did not record the existing city-field migration.
-- Fresh environments already apply 20261225120000 first, so this is a safe no-op there.
alter table public.profiles add column if not exists ville text;

create index if not exists profiles_ville_commune_created_at_idx
  on public.profiles (ville, commune, created_at desc, id desc)
  where profile_private = false;

do $city_patch$
declare
 v_definition text;
 v_original text;
begin
 select pg_get_functiondef('public.save_my_profile(jsonb,jsonb)'::regprocedure)
 into v_definition;

 if position('p_profile->>''ville''' in v_definition)>0
    and (position('ville=excluded.ville' in v_definition)>0
      or position('ville=case when p_profile ? ''ville''' in v_definition)>0) then
  return;
 end if;

 v_original:=v_definition;
 v_definition:=replace(
  v_definition,
  'insert into public.profiles(id,username,prenom,age,genre,commune,quartier,profession,bio,interets,photos,prompts,profile_private,avatar)',
  'insert into public.profiles(id,username,prenom,age,genre,ville,commune,quartier,profession,bio,interets,photos,prompts,profile_private,avatar)'
 );
 v_definition:=replace(
  v_definition,
  'p_profile->>''genre'',p_profile->>''commune'',p_profile->>''quartier''',
  'p_profile->>''genre'',nullif(trim(p_profile->>''ville''),''''),p_profile->>''commune'',p_profile->>''quartier'''
 );
 v_definition:=replace(
  v_definition,
  'genre=excluded.genre,commune=excluded.commune',
  'genre=excluded.genre,ville=excluded.ville,commune=excluded.commune'
 );

 if v_definition=v_original
    or position('ville=excluded.ville' in v_definition)=0
    or position('p_profile->>''ville''' in v_definition)=0 then
  raise exception 'Could not safely align the city field in save_my_profile; migration stopped.';
 end if;
 execute v_definition;
end;
$city_patch$;
