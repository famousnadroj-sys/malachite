-- Keep profile reads available while limiting direct client writes to last-seen.
-- Profile data, privacy, preferences and avatars are written only through validated RPCs.
-- REVOKE TABLE privileges does not clear column-level grants, so remove those too.
do $$
declare
  r record;
begin
  for r in
    select column_name, privilege_type, grantee
    from information_schema.column_privileges
    where table_schema='public'
      and table_name='profiles'
      and grantee in ('PUBLIC','anon','authenticated')
  loop
    execute format(
      'revoke %s (%I) on table public.profiles from %s',
      r.privilege_type,
      r.column_name,
      case when r.grantee='PUBLIC' then 'PUBLIC' else quote_ident(r.grantee) end
    );
  end loop;
end
$$;

revoke all privileges on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (derniere_vue) on table public.profiles to authenticated;
