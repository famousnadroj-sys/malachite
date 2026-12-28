-- Older installed PWAs may omit the newer city field while saving another profile field.
-- Preserve the structured public and private location instead of replacing it with NULL.
do $function_patch$
declare
 v_definition text;
 v_original text;
begin
 select pg_get_functiondef('public.save_my_profile(jsonb,jsonb)'::regprocedure)
 into v_definition;

 if position('ville=case when p_profile ? ''ville''' in v_definition)=0 then
  v_original:=v_definition;
  v_definition:=replace(
   v_definition,
   $old$ville=excluded.ville,commune=excluded.commune$old$,
   $new$ville=case when p_profile ? 'ville' then excluded.ville else public.profiles.ville end,commune=case when p_profile ? 'commune' then excluded.commune else public.profiles.commune end$new$
  );
  if v_definition=v_original or position('else public.profiles.ville end' in v_definition)=0 then
   raise exception 'Could not preserve public city fields for legacy profile clients; migration stopped.';
  end if;
 end if;

 if position('''ville'',case when excluded.prefs->''profile_private'' ? ''ville''' in v_definition)=0 then
  v_original:=v_definition;
  v_definition:=replace(
   v_definition,
   $old$'location_area_id',
       case when excluded.prefs->'profile_private' ? 'location_area_id'
        then excluded.prefs->'profile_private'->'location_area_id'
        else public.prives.prefs->'profile_private'->'location_area_id' end$old$,
   $new$'location_area_id',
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
        else public.prives.prefs->'profile_private'->'commune' end$ new$
  );
  if v_definition=v_original or position('public.prives.prefs->''profile_private''->''ville''' in v_definition)=0 then
   raise exception 'Could not preserve private city fields for legacy profile clients; migration stopped.';
  end if;
 end if;

 execute v_definition;
end;
$function_patch$;
