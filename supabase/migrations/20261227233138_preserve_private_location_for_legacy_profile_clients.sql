-- Keep private province/city values when an older installed PWA saves
-- another profile field without knowing the new location keys.
do $function_patch$
declare
 v_definition text;
 v_original text;
begin
 select pg_get_functiondef('public.save_my_profile(jsonb,jsonb)'::regprocedure)
 into v_definition;

 if position('jsonb_typeof(excluded.prefs->''profile_private'')' in v_definition)>0 then
  return;
 end if;

 v_original:=v_definition;
 v_definition:=replace(
  v_definition,
  'prefs=excluded.prefs',
  $replacement$ prefs=case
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
        else public.prives.prefs->'profile_private'->'location_area_id' end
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
  end$replacement$
 );

 if v_definition=v_original
    or position('jsonb_typeof(excluded.prefs->''profile_private'')' in v_definition)=0 then
  raise exception 'Could not safely preserve structured private location for older clients; migration stopped.';
 end if;

 execute v_definition;
end;
$function_patch$;