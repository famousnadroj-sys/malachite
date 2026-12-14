-- Persist a small allowlist of member-facing preferences in the owner's private profile.
create or replace function public.get_my_app_settings()
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $function$
declare v_uid uuid := auth.uid(); v_settings jsonb;
begin
  if v_uid is null then raise exception 'Authentification requise'; end if;
  select coalesce(prefs->'app_settings', '{}'::jsonb) into v_settings
  from public.prives where id = v_uid;
  if not found then raise exception 'Profil privé introuvable'; end if;
  return v_settings;
end;
$function$;

create or replace function public.update_my_app_settings(p_settings jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid(); v_existing jsonb; v_settings jsonb;
  v_key text; v_value jsonb; v_number numeric;
begin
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
$function$;

revoke all on function public.get_my_app_settings() from public, anon;
revoke all on function public.update_my_app_settings(jsonb) from public, anon;
grant execute on function public.get_my_app_settings() to authenticated;
grant execute on function public.update_my_app_settings(jsonb) to authenticated;
