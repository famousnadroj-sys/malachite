begin;

insert into auth.users(id) values
 ('30000000-0000-0000-0000-000000000001'),
 ('40000000-0000-0000-0000-000000000001');

set local role authenticated;
select set_config('request.jwt.claim.sub','30000000-0000-0000-0000-000000000001',true);

do $privileges$
begin
  if has_table_privilege('authenticated','public.profiles','INSERT')
     or has_table_privilege('authenticated','public.profiles','DELETE')
     or has_column_privilege('authenticated','public.profiles','age','UPDATE')
     or has_column_privilege('authenticated','public.profiles','profile_private','UPDATE')
     or has_column_privilege('authenticated','public.profiles','photos','UPDATE') then
    raise exception 'direct_profile_identity_write_still_granted';
  end if;

  if has_column_privilege('authenticated','public.profiles','avatar','UPDATE')
     or not has_column_privilege('authenticated','public.profiles','derniere_vue','UPDATE') then
    raise exception 'narrow_profile_client_updates_missing';
  end if;

  if has_table_privilege('authenticated','public.prives','INSERT')
     or has_table_privilege('authenticated','public.prives','UPDATE')
     or has_table_privilege('authenticated','public.prives','DELETE')
     or has_table_privilege('authenticated','public.login_names','INSERT')
     or has_table_privilege('authenticated','public.login_names','UPDATE')
     or has_table_privilege('authenticated','public.login_names','DELETE') then
    raise exception 'direct_private_or_login_write_still_granted';
  end if;

  if not has_function_privilege('authenticated','public.save_my_profile(jsonb,jsonb)','EXECUTE')
     or has_function_privilege('anon','public.save_my_profile(jsonb,jsonb)','EXECUTE')
     or not has_function_privilege('authenticated','public.update_my_preferences(jsonb)','EXECUTE')
     or has_function_privilege('anon','public.update_my_preferences(jsonb)','EXECUTE')
     or not has_function_privilege('authenticated','public.update_my_avatar(jsonb)','EXECUTE')
     or has_function_privilege('anon','public.update_my_avatar(jsonb)','EXECUTE') then
    raise exception 'trusted_rpc_execute_grants_invalid';
  end if;

  if not has_table_privilege('authenticated','public.drc_provinces','SELECT')
     or not has_table_privilege('anon','public.drc_local_areas','SELECT')
     or has_table_privilege('authenticated','public.drc_provinces','INSERT')
     or has_table_privilege('authenticated','public.drc_local_areas','UPDATE') then
    raise exception 'location_reference_permissions_invalid';
  end if;
  if not has_column_privilege('authenticated','public.profiles','province_id','SELECT')
     or not has_column_privilege('authenticated','public.profiles','location_area_id','SELECT')
     or not has_column_privilege('authenticated','public.profiles','ville','SELECT')
     or has_column_privilege('authenticated','public.profiles','province_id','UPDATE')
     or has_column_privilege('authenticated','public.profiles','location_area_id','UPDATE')
     or has_column_privilege('authenticated','public.profiles','ville','UPDATE') then
    raise exception 'profile_location_column_acl_invalid';
  end if;

  if (select count(*) from public.drc_provinces) <> 26
     or (select count(*) from public.drc_local_areas) <> 169
     or not exists(select 1 from public.drc_local_areas where id='CD54-CITY-BUNIA' and province_id='CD54')
     or not exists(select 1 from public.drc_local_areas where id='CD83-CITY-LUMUMBAVILLE' and province_id='CD83') then
    raise exception 'national_location_catalog_incomplete';
  end if;
end
$privileges$;

-- The trusted RPC must still be able to create all profile rows after direct
-- authenticated INSERT/UPDATE privileges have been revoked.
select public.save_my_profile(
  '{"id":"30000000-0000-0000-0000-000000000001","username":"adult_user","prenom":"Adulte","age":25,"profile_private":false,"province_id":"CD10","location_area_id":"CD1000","ville":"Kinshasa","commune":"Gombe","avatar":{}}'::jsonb,
  '{"nom_complet":"Adulte","profile_age":25,"prefs":{"profile_private":{"age":25,"bio":"privé"}}}'::jsonb
);

do $location_persistence$
begin
  if not exists (
    select 1 from public.profiles
    where id='30000000-0000-0000-0000-000000000001'
      and province_id='CD10'
      and location_area_id='CD1000'
      and ville='Kinshasa'
      and commune='Gombe'
  ) then
    raise exception 'profile_city_or_commune_not_persisted';
  end if;
end
$location_persistence$;

-- A legacy client that does not send the new keys must not erase the
-- structured location already saved by a newer client.
select public.save_my_profile(
  '{"id":"30000000-0000-0000-0000-000000000001","username":"adult_user","prenom":"Adulte","age":25,"profile_private":false,"commune":"Gombe","avatar":{}}'::jsonb,
  '{"nom_complet":"Adulte","profile_age":25,"prefs":{"profile_private":{"age":25,"bio":"privé"}}}'::jsonb
);

do $legacy_location_preservation$
begin
  if not exists(select 1 from public.profiles where id='30000000-0000-0000-0000-000000000001' and province_id='CD10' and location_area_id='CD1000' and ville='Kinshasa') then
    raise exception 'legacy_profile_save_erased_structured_location';
  end if;
end
$legacy_location_preservation$;

do $location_parent_integrity$
begin
  begin
    perform public.save_my_profile(
      '{"id":"30000000-0000-0000-0000-000000000001","username":"adult_user","prenom":"Adulte","age":25,"profile_private":false,"province_id":"CD71","location_area_id":"CD1000","ville":"Kinshasa","commune":"Gombe","avatar":{}}'::jsonb,
      '{"nom_complet":"Adulte","profile_age":25,"prefs":{}}'::jsonb
    );
    raise exception 'cross_province_location_was_accepted';
  exception when foreign_key_violation then
    null;
  end;
end
$location_parent_integrity$;

do $direct_profile_update$
begin
  begin
    update public.profiles set age=17
    where id='30000000-0000-0000-0000-000000000001';
    raise exception 'direct_age_update_was_accepted';
  exception when insufficient_privilege then
    null;
  end;

  begin
    update public.prives set prefs='{"profile_private":{"age":16}}'::jsonb
    where id='30000000-0000-0000-0000-000000000001';
    raise exception 'direct_private_preferences_update_was_accepted';
  exception when insufficient_privilege then
    null;
  end;

  begin
    update public.profiles set avatar='{"type":"pro-vector","version":3,"config":{}}'::jsonb
    where id='30000000-0000-0000-0000-000000000001';
    raise exception 'direct_avatar_update_was_accepted';
  exception when insufficient_privilege then
    null;
  end;

  begin
    insert into public.login_names(user_id,username)
    values('30000000-0000-0000-0000-000000000001','bypass_user');
    raise exception 'direct_login_name_insert_was_accepted';
  exception when insufficient_privilege then
    null;
  end;
end
$direct_profile_update$;

-- Avatar writes go through an owner-scoped validator; only last-seen
-- remains a narrow direct update for the existing frontend.
select public.update_my_avatar(
  '{"type":"pro-vector","version":3,"config":{"style":"clean"}}'::jsonb
);
select public.update_my_avatar(
  '{"type":"humanforge-3d","version":1,"config":{"style":"3d"},"imagePath":"30000000-0000-0000-0000-000000000001/avatar-12345.png"}'::jsonb
);

update public.profiles
set derniere_vue=now()
where id='30000000-0000-0000-0000-000000000001';

do $narrow_update$
begin
  if not exists (
    select 1 from public.profiles
    where id='30000000-0000-0000-0000-000000000001'
      and age=25
      and avatar->>'type'='humanforge-3d'
      and avatar->>'imagePath'='30000000-0000-0000-0000-000000000001/avatar-12345.png'
      and derniere_vue is not null
  ) then
    raise exception 'narrow_avatar_presence_update_failed';
  end if;

  begin
    perform public.update_my_avatar(
      '{"type":"humanforge-3d","version":1,"config":{},"imagePath":"40000000-0000-0000-0000-000000000001/avatar-12345.png"}'::jsonb
    );
    raise exception 'foreign_avatar_path_was_accepted';
  exception when others then
    if sqlerrm = 'foreign_avatar_path_was_accepted' then raise; end if;
    if sqlerrm <> 'Fichier ou configuration d’avatar non autorisé' then
      raise exception 'unexpected_foreign_avatar_path_error: %', sqlerrm;
    end if;
  end;

  begin
    perform public.update_my_avatar('{}'::jsonb);
    raise exception 'empty_avatar_payload_was_accepted';
  exception when others then
    if sqlerrm = 'empty_avatar_payload_was_accepted' then raise; end if;
    if sqlerrm <> 'Type ou configuration d’avatar invalide' then
      raise exception 'unexpected_empty_avatar_error: %', sqlerrm;
    end if;
  end;
end
$narrow_update$;

-- Preference updates accept only the discovery preference allowlist and merge
-- it into the existing JSON without overwriting private profile fields.
select public.update_my_preferences(
  '{"genre":"F","amin":20,"amax":45,"communes":["Lubumbashi"],"ints":["Musique"],"rel":["Relation sérieuse"],"desc":"Profil sérieux"}'::jsonb
);

do $preference_checks$
declare current_prefs jsonb;
begin
  select prefs into current_prefs from public.prives
  where id='30000000-0000-0000-0000-000000000001';

  if current_prefs->>'amin' <> '20'
     or current_prefs->'profile_private'->>'age' <> '25'
     or current_prefs->'profile_private'->>'bio' <> 'privé' then
    raise exception 'preference_update_overwrote_private_profile_data';
  end if;

  begin
    perform public.update_my_preferences('{"profile_private":{"age":16}}'::jsonb);
    raise exception 'private_profile_fields_accepted_by_preferences_rpc';
  exception when others then
    if sqlerrm = 'private_profile_fields_accepted_by_preferences_rpc' then raise; end if;
    if sqlerrm <> 'Champ de préférence non autorisé' then
      raise exception 'unexpected_private_preference_error: %', sqlerrm;
    end if;
  end;

  begin
    perform public.update_my_preferences('{"amin":17,"amax":40}'::jsonb);
    raise exception 'underage_preference_was_accepted';
  exception when others then
    if sqlerrm = 'underage_preference_was_accepted' then raise; end if;
    if sqlerrm <> 'Âge minimum autorisé : 18 à 100 ans' then
      raise exception 'unexpected_underage_preference_error: %', sqlerrm;
    end if;
  end;

  begin
    perform public.update_my_preferences('{"amin":50}'::jsonb);
    raise exception 'partial_age_range_bypass_was_accepted';
  exception when others then
    if sqlerrm = 'partial_age_range_bypass_was_accepted' then raise; end if;
    if sqlerrm <> 'La tranche d’âge est invalide' then
      raise exception 'unexpected_partial_age_range_error: %', sqlerrm;
    end if;
  end;
end
$preference_checks$;

-- Private profiles retain the member's location in the owner-only JSON
-- record while exposing no structured location columns to other members.
select set_config('request.jwt.claim.sub','40000000-0000-0000-0000-000000000001',true);
select public.save_my_profile(
  '{"id":"40000000-0000-0000-0000-000000000001","username":"private_user","prenom":"Privé","age":null,"profile_private":true,"province_id":"CD10","location_area_id":"CD1000","ville":null,"commune":null,"avatar":{}}'::jsonb,
  '{"nom_complet":"Privé","profile_age":25,"prefs":{"profile_visibility":{"mode":"private"},"profile_private":{"age":25,"province_id":"CD10","location_area_id":"CD1000","ville":"Kinshasa","commune":"Gombe"}}}'::jsonb
);

select set_config('request.jwt.claim.sub','30000000-0000-0000-0000-000000000001',true);
do $private_profile_not_visible$
begin
  if exists(select 1 from public.profiles where id='40000000-0000-0000-0000-000000000001') then
    raise exception 'private_profile_location_row_visible_to_other_member';
  end if;
end
$private_profile_not_visible$;
select set_config('request.jwt.claim.sub','40000000-0000-0000-0000-000000000001',true);

do $private_location_visibility$
begin
  if exists(select 1 from public.profiles where id='40000000-0000-0000-0000-000000000001' and (province_id is not null or location_area_id is not null)) then
    raise exception 'private_profile_location_was_exposed';
  end if;
  if not exists(select 1 from public.prives where id='40000000-0000-0000-0000-000000000001' and prefs->'profile_private'->>'province_id'='CD10' and prefs->'profile_private'->>'location_area_id'='CD1000') then
    raise exception 'private_profile_location_not_retained';
  end if;
end
$private_location_visibility$;

-- An older installed client sends city/commune but omits the new structured
-- IDs. The RPC must merge the old private location keys instead of deleting them.
select public.save_my_profile(
  '{"id":"40000000-0000-0000-0000-000000000001","username":"private_user","prenom":"Privé","age":null,"profile_private":true,"ville":null,"commune":null,"avatar":{}}'::jsonb,
  '{"nom_complet":"Privé","profile_age":25,"prefs":{"profile_visibility":{"mode":"private"},"profile_private":{"age":25,"commune":"Gombe","bio":"mise à jour ancienne"}}}'::jsonb
);

do $private_location_legacy_preservation$
begin
  if not exists(
    select 1 from public.prives
    where id='40000000-0000-0000-0000-000000000001'
      and prefs->'profile_private'->>'province_id'='CD10'
      and prefs->'profile_private'->>'location_area_id'='CD1000'
      and prefs->'profile_private'->>'ville'='Kinshasa'
      and prefs->'profile_private'->>'commune'='Gombe'
  ) then
    raise exception 'legacy_private_profile_save_erased_location';
  end if;
end
$private_location_legacy_preservation$;

reset role;
rollback;
