-- Separate the member's city from the commune/sector used for local discovery.
alter table public.profiles
  add column if not exists ville text;

-- Existing records use "Lubumbashi" in the old commune field as a city value.
-- The live data audit found only this value; preserve all other values untouched.
update public.profiles
set ville = 'Lubumbashi',
    commune = null
where ville is null
  and profile_private = false
  and lower(trim(coalesce(commune, ''))) = 'lubumbashi';

create index if not exists profiles_ville_commune_created_at_idx
  on public.profiles (ville, commune, created_at desc, id desc)
  where profile_private = false;

-- Keep the existing authenticated profile-save RPC and its validation intact,
-- while allowing the new public city field to be saved.
do $migration$
declare
  v_definition text;
  v_original text;
begin
  select pg_get_functiondef('public.save_my_profile(jsonb,jsonb)'::regprocedure)
    into v_definition;
  v_original := v_definition;

  v_definition := replace(
    v_definition,
    'insert into public.profiles(id,username,prenom,age,genre,commune,quartier,profession,bio,interets,photos,prompts,profile_private,avatar)',
    'insert into public.profiles(id,username,prenom,age,genre,ville,commune,quartier,profession,bio,interets,photos,prompts,profile_private,avatar)'
  );
  v_definition := replace(
    v_definition,
    'p_profile->>''genre'',p_profile->>''commune'',p_profile->>''quartier''',
    'p_profile->>''genre'',nullif(trim(p_profile->>''ville''),''''),p_profile->>''commune'',p_profile->>''quartier'''
  );
  v_definition := replace(
    v_definition,
    'genre=excluded.genre,commune=excluded.commune',
    'genre=excluded.genre,ville=excluded.ville,commune=excluded.commune'
  );

  if v_definition = v_original
     or position('ville=excluded.ville' in v_definition) = 0
     or position('p_profile->>''ville''' in v_definition) = 0 then
    raise exception 'Could not safely adapt save_my_profile to the city field; migration stopped.';
  end if;

  execute v_definition;
end;
$migration$;
