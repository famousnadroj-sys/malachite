-- The Social ACL migration must remove all anon access and non-CRUD
-- privileges from authenticated without changing RLS or normal member CRUD.
do $$
declare
  t text;
  p text;
begin
  foreach t in array array[
    'community_posts',
    'community_post_comments',
    'community_post_reactions'
  ] loop
    foreach p in array array[
      'SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'
    ] loop
      if has_table_privilege('anon', format('public.%I',t), p) then
        raise exception 'anon_privilege_remains:%:%',t,p;
      end if;
    end loop;

    foreach p in array array['SELECT','INSERT','UPDATE','DELETE'] loop
      if not has_table_privilege('authenticated', format('public.%I',t), p) then
        raise exception 'authenticated_crud_missing:%:%',t,p;
      end if;
    end loop;

    foreach p in array array['TRUNCATE','REFERENCES','TRIGGER'] loop
      if has_table_privilege('authenticated', format('public.%I',t), p) then
        raise exception 'authenticated_extra_privilege_remains:%:%',t,p;
      end if;
    end loop;

    if not (select relrowsecurity from pg_class where oid=format('public.%I',t)::regclass) then
      raise exception 'rls_disabled:%',t;
    end if;

    if not exists (
      select 1 from pg_policies
      where schemaname='public' and tablename=t and 'authenticated'=any(roles)
    ) then
      raise exception 'authenticated_rls_policy_missing:%',t;
    end if;
  end loop;
end;
$$;
