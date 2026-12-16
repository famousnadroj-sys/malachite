-- The owner-scoped settings RPC validates every key and derives the target row
-- exclusively from auth.uid(). It must update private prefs despite direct client
-- UPDATE privileges being revoked from public.prives.
alter function public.update_my_app_settings(jsonb) security definer;
alter function public.update_my_app_settings(jsonb) set search_path = '';

revoke all on function public.update_my_app_settings(jsonb) from public, anon;
grant execute on function public.update_my_app_settings(jsonb) to authenticated, service_role;
