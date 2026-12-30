-- The new public location columns are visible only through the existing
-- profiles SELECT RLS policy. Private profiles keep these columns NULL.
-- Do not grant INSERT or UPDATE on these columns to API roles.
grant select (province_id, location_area_id, ville)
on public.profiles to authenticated;
