-- Prevent suspended members from mutating their profile and personal settings.
CREATE OR REPLACE FUNCTION public.save_my_profile(p_profile jsonb, p_private jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 v_uid uuid := auth.uid();
 v_profile public.profiles;
 v_username text := nullif(lower(trim(coalesce(p_profile->>'username',''))),'');
 v_avatar jsonb;
 v_profile_age_text text := nullif(trim(coalesce(p_private->>'profile_age','')),'');
 v_profile_age integer;
 v_public_age_text text := nullif(trim(coalesce(p_profile->>'age','')),'');
 v_is_private boolean := coalesce((p_profile->>'profile_private')::boolean,false);
begin
  if private.is_suspended(v_uid) then raise exception 'account_suspended'; end if;
 if v_uid is null then raise exception 'Authentification requise'; end if;
 if nullif(p_profile->>'id','')::uuid is distinct from v_uid then raise exception 'Profil non autorisé'; end if;
 if nullif(p_profile->>'prenom','') is null then raise exception 'Le prénom est obligatoire'; end if;
 if v_username is not null and v_username !~ ('^[a-z0-9_]{3,24}' || chr(36)) then raise exception 'Nom d’utilisateur invalide'; end if;
 -- Always require an integer age from 18 to 100 in the owner-only record.
 if v_profile_age_text is null
    or length(v_profile_age_text) not between 1 and 3
    or v_profile_age_text ~ '[^0-9]' then
  raise exception 'Âge obligatoire : 18 à 100 ans';
 end if;
 v_profile_age := v_profile_age_text::integer;
 if v_profile_age < 18 or v_profile_age > 100 then
  raise exception 'Âge minimum : 18 ans (maximum 100 ans)';
 end if;

 -- Public profiles expose the same validated age; private profiles keep it
 -- exclusively in the owner-only record.
 if not v_is_private and v_public_age_text is null then
  raise exception 'Âge obligatoire sur un profil public';
 end if;
 if v_public_age_text is not null then
  if length(v_public_age_text) not between 1 and 3
     or v_public_age_text ~ '[^0-9]'
     or v_public_age_text::integer <> v_profile_age then
   raise exception 'Les informations d’âge ne correspondent pas';
  end if;
 end if;

 if p_profile ? 'avatar' then
  if jsonb_typeof(p_profile->'avatar') is distinct from 'object' or octet_length((p_profile->'avatar')::text) > 8192 then
   raise exception 'Format d’avatar invalide';
  end if;
  v_avatar := p_profile->'avatar';
  if v_avatar = '{}'::jsonb then
   null;
  elsif v_avatar->>'type' = 'pro-vector' then
   if v_avatar->>'version' is distinct from '3'
      or jsonb_typeof(v_avatar->'config') is distinct from 'object'
      or (v_avatar - array['type','version','config']::text[]) <> '{}'::jsonb then
    raise exception 'Avatar vectoriel invalide';
   end if;
  elsif v_avatar->>'type' = 'humanforge-3d' then
   -- imageUrl is a short-lived signed URL and must never be persisted.
   v_avatar := v_avatar - 'imageUrl';
   if v_avatar->>'version' is distinct from '1'
      or jsonb_typeof(v_avatar->'config') is distinct from 'object'
      or coalesce(v_avatar->>'imagePath','') !~ ('^' || v_uid::text || '/avatar-[0-9]+[.]png' || chr(36))
      or (v_avatar - array['type','version','config','imagePath']::text[]) <> '{}'::jsonb then
    raise exception 'Avatar 3D invalide';
   end if;
  else
   raise exception 'Type d’avatar non autorisé';
  end if;
 end if;

 insert into public.prives(id,nom_complet,adresse,telephone,prefs)
 values(v_uid,p_private->>'nom_complet',p_private->>'adresse',p_private->>'telephone',coalesce(p_private->'prefs','{}'::jsonb))
 on conflict(id) do update set nom_complet=excluded.nom_complet,adresse=excluded.adresse,telephone=excluded.telephone, prefs=case
   when jsonb_typeof(excluded.prefs->'profile_private')='object' then
    jsonb_set(
     excluded.prefs,
     '{profile_private}',
     coalesce(excluded.prefs->'profile_private','{}'::jsonb)
      || jsonb_build_object(
       'province_id',
       case when excluded.prefs->'profile_private' ? 'province_id'
        then excluded.prefs->'profile_private'->'province_id'
        else public.prives.prefs->'profile_private'->'province_id' end,
       'location_area_id',
       case when excluded.prefs->'profile_private' ? 'location_area_id'
        then excluded.prefs->'profile_private'->'location_area_id'
        else public.prives.prefs->'profile_private'->'location_area_id' end,
       'ville',
       case when excluded.prefs->'profile_private' ? 'ville'
        then excluded.prefs->'profile_private'->'ville'
        else public.prives.prefs->'profile_private'->'ville' end,
       'commune',
       case when excluded.prefs->'profile_private' ? 'commune'
        then excluded.prefs->'profile_private'->'commune'
        else public.prives.prefs->'profile_private'->'commune' end
      ),
     true
    )
   else
    jsonb_set(
     excluded.prefs,
     '{profile_private}',
     coalesce(public.prives.prefs->'profile_private','{}'::jsonb),
     true
    )
  end;

 if v_username is not null then
  insert into public.login_names(user_id,username) values(v_uid,v_username)
  on conflict(user_id) do update set username=excluded.username;
 end if;

 insert into public.profiles(id,username,prenom,age,genre,province_id,location_area_id,ville,commune,quartier,profession,bio,interets,photos,prompts,profile_private,avatar)
 values(v_uid,v_username,p_profile->>'prenom',nullif(p_profile->>'age','')::integer,p_profile->>'genre',case when coalesce((p_profile->>'profile_private')::boolean,false) then null else nullif(trim(p_profile->>'province_id'),'') end,case when coalesce((p_profile->>'profile_private')::boolean,false) then null else nullif(trim(p_profile->>'location_area_id'),'') end,nullif(trim(p_profile->>'ville'),''),p_profile->>'commune',p_profile->>'quartier',p_profile->>'profession',p_profile->>'bio',
 case when jsonb_typeof(p_profile->'interets')='array' then array(select jsonb_array_elements_text(p_profile->'interets')) else '{}'::text[] end,
 case when jsonb_typeof(p_profile->'photos')='array' then array(select jsonb_array_elements_text(p_profile->'photos')) else '{}'::text[] end,
 coalesce(p_profile->'prompts','[]'::jsonb),coalesce((p_profile->>'profile_private')::boolean,false),coalesce(v_avatar,'{}'::jsonb))
 on conflict(id) do update set username=coalesce(excluded.username,public.profiles.username),prenom=excluded.prenom,age=excluded.age,genre=excluded.genre,province_id=case when excluded.profile_private then null when p_profile ? 'province_id' then excluded.province_id else public.profiles.province_id end,location_area_id=case when excluded.profile_private then null when p_profile ? 'location_area_id' then excluded.location_area_id else public.profiles.location_area_id end,ville=case when p_profile ? 'ville' then excluded.ville else public.profiles.ville end,commune=case when p_profile ? 'commune' then excluded.commune else public.profiles.commune end,quartier=excluded.quartier,profession=excluded.profession,bio=excluded.bio,interets=excluded.interets,photos=excluded.photos,prompts=excluded.prompts,profile_private=excluded.profile_private,avatar=case when p_profile ? 'avatar' then excluded.avatar else public.profiles.avatar end
 returning * into v_profile;
 return to_jsonb(v_profile);
end;
$function$
;

CREATE OR REPLACE FUNCTION public.update_my_app_settings(p_settings jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid(); v_existing jsonb; v_settings jsonb;
  v_key text; v_value jsonb; v_number numeric;
begin
  if private.is_suspended(v_uid) then raise exception 'account_suspended'; end if;
  if v_uid is null then raise exception 'Authentification requise'; end if;
  if p_settings is null or jsonb_typeof(p_settings) <> 'object' then raise exception 'Réglages invalides'; end if;
  if (p_settings - array['text_scale','photo_scale','density_scale','theme_index','notif_sound','notif_vibration','reduced_effects','data_saver']::text[]) <> '{}'::jsonb then
    raise exception 'Réglage non autorisé';
  end if;
  for v_key, v_value in select key, value from jsonb_each(p_settings) loop
    if v_key in ('text_scale','photo_scale','density_scale','theme_index') then
      if jsonb_typeof(v_value) <> 'number' then raise exception 'Valeur numérique invalide'; end if;
      v_number := (v_value #>> '{}')::numeric;
      if trunc(v_number) <> v_number then raise exception 'Valeur entière requise'; end if;
      if v_key = 'text_scale' and (v_number < 85 or v_number > 120 or mod(v_number,5) <> 0) then raise exception 'Échelle de texte invalide'; end if;
      if v_key = 'photo_scale' and (v_number < 65 or v_number > 100 or mod(v_number,5) <> 0) then raise exception 'Échelle photo invalide'; end if;
      if v_key = 'density_scale' and (v_number < 80 or v_number > 110 or mod(v_number,5) <> 0) then raise exception 'Densité invalide'; end if;
      if v_key = 'theme_index' and (v_number < 0 or v_number > 9) then raise exception 'Thème invalide'; end if;
    elsif v_key in ('notif_sound','notif_vibration','reduced_effects','data_saver') then
      if jsonb_typeof(v_value) <> 'boolean' then raise exception 'Valeur booléenne invalide'; end if;
    end if;
  end loop;
  select coalesce(prefs, '{}'::jsonb) into v_existing from public.prives where id = v_uid for update;
  if not found then raise exception 'Profil privé introuvable'; end if;
  v_settings := coalesce(v_existing->'app_settings','{}'::jsonb) || p_settings;
  update public.prives set prefs = v_existing || jsonb_build_object('app_settings',v_settings) where id = v_uid;
  return v_settings;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.update_my_avatar(p_avatar jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
  v_type text;
  v_result jsonb;
begin
  if private.is_suspended(v_uid) then raise exception 'account_suspended'; end if;
  if v_uid is null then
    raise exception 'Authentification requise';
  end if;

  if p_avatar is null or jsonb_typeof(p_avatar) <> 'object'
     or octet_length(p_avatar::text) > 8192 then
    raise exception 'Configuration de l’avatar invalide';
  end if;

  v_type := p_avatar->>'type';
  if v_type is null or v_type not in ('pro-vector','humanforge-3d')
     or jsonb_typeof(p_avatar->'config') is distinct from 'object' then
    raise exception 'Type ou configuration d’avatar invalide';
  end if;

  if v_type = 'pro-vector' then
    if p_avatar->>'version' is distinct from '3'
       or p_avatar ? 'imagePath'
       or (p_avatar - array['type','version','config']::text[]) <> '{}'::jsonb then
      raise exception 'Avatar vectoriel invalide';
    end if;
  elsif v_type = 'humanforge-3d' then
    if p_avatar->>'version' is distinct from '1'
       or coalesce(p_avatar->>'imagePath','') !~ (
         '^' || v_uid::text || '/avatar-[0-9]+[.]png$'
       )
       or (p_avatar - array['type','version','config','imagePath']::text[]) <> '{}'::jsonb then
      raise exception 'Fichier ou configuration d’avatar non autorisé';
    end if;
  end if;

  update public.profiles
  set avatar = p_avatar
  where id = v_uid
  returning jsonb_build_object('id',id,'avatar',avatar) into v_result;

  if not found then
    raise exception 'Profil introuvable';
  end if;

  return v_result;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.update_my_preferences(p_preferences jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
  v_prefs jsonb;
  v_existing_prefs jsonb;
  v_merged_prefs jsonb;
  v_amin integer;
  v_amax integer;
  v_key text;
begin
  if private.is_suspended(v_uid) then raise exception 'account_suspended'; end if;
  if v_uid is null then
    raise exception 'Authentification requise';
  end if;

  if p_preferences is null or jsonb_typeof(p_preferences) <> 'object' then
    raise exception 'Préférences invalides';
  end if;

  if (p_preferences - array['genre','amin','amax','communes','ints','rel','desc']::text[]) <> '{}'::jsonb then
    raise exception 'Champ de préférence non autorisé';
  end if;

  if p_preferences ? 'genre' and coalesce(p_preferences->>'genre','') not in ('','H','F') then
    raise exception 'Préférence de genre invalide';
  end if;

  select coalesce(prefs, '{}'::jsonb)
    into v_existing_prefs
  from public.prives
  where id = v_uid
  for update;

  if not found then
    raise exception 'Profil privé introuvable';
  end if;

  v_merged_prefs := v_existing_prefs || p_preferences;

  if v_merged_prefs ? 'amin' then
    if jsonb_typeof(v_merged_prefs->'amin') <> 'number' then
      raise exception 'Âge minimum invalide';
    end if;
    v_amin := (v_merged_prefs->>'amin')::integer;
  else
    v_amin := 18;
  end if;

  if v_merged_prefs ? 'amax' then
    if jsonb_typeof(v_merged_prefs->'amax') <> 'number' then
      raise exception 'Âge maximum invalide';
    end if;
    v_amax := (v_merged_prefs->>'amax')::integer;
  else
    v_amax := 100;
  end if;

  if v_amin < 18 or v_amin > 100 then
    raise exception 'Âge minimum autorisé : 18 à 100 ans';
  end if;
  if v_amax < 18 or v_amax > 100 then
    raise exception 'Âge maximum autorisé : 18 à 100 ans';
  end if;
  if v_amin > v_amax then
    raise exception 'La tranche d’âge est invalide';
  end if;

  foreach v_key in array array['communes','ints','rel'] loop
    if p_preferences ? v_key then
      if jsonb_typeof(p_preferences->v_key) is distinct from 'array'
         or jsonb_array_length(p_preferences->v_key) > 20
         or exists (
           select 1
           from jsonb_array_elements(p_preferences->v_key) item(value)
           where jsonb_typeof(item.value) is distinct from 'string'
              or length(item.value #>> '{}') not between 1 and 60
         ) then
        raise exception 'Liste de préférence invalide';
      end if;
    end if;
  end loop;

  if p_preferences ? 'desc' then
    if jsonb_typeof(p_preferences->'desc') is distinct from 'string'
       or length(p_preferences->>'desc') > 300 then
      raise exception 'Description de préférence invalide';
    end if;
  end if;

  update public.prives
  set prefs = v_merged_prefs
  where id = v_uid
  returning prefs into v_prefs;

  return v_prefs;
end;
$function$
;
