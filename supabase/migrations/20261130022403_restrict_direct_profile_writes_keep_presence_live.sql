-- Preserve the deployed app's public profile projection without granting
-- SELECT on the entire row (notably the legacy prefs column).
-- The client reads these explicit public fields and updates only last-seen.
do $$
declare r record;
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

grant select (
  id, username, prenom, age, genre, commune, quartier, profession, bio,
  interets, photos, created_at, prompts, derniere_vue, avatar, profile_private
) on table public.profiles to authenticated;

grant update (derniere_vue) on table public.profiles to authenticated;
