-- Allow ordinary authenticated members to create one Malachite Business workspace.
-- The helper remains in the private schema; the public PostgREST wrapper is SECURITY INVOKER.
-- Public visibility is still gated by the verified-business RLS policies.

create or replace function private.mal_business_create_member_account(
  p_business_type text,
  p_display_name text,
  p_category text
) returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, auth, private
as $function$
declare
  v_uid uuid := auth.uid();
  v_business_id uuid;
begin
  if v_uid is null then
    raise exception 'Connectez-vous avant de créer votre espace professionnel.';
  end if;

  if private.is_suspended(v_uid) then
    raise exception 'Ce compte ne peut pas créer un espace professionnel.';
  end if;

  if p_business_type is null or p_business_type not in ('merchant','company','service_provider') then
    raise exception 'Type d’activité invalide.';
  end if;
  if length(btrim(coalesce(p_display_name,''))) not between 2 and 100 then
    raise exception 'Le nom commercial doit contenir entre 2 et 100 caractères.';
  end if;
  if length(btrim(coalesce(p_category,''))) not between 2 and 80 then
    raise exception 'La catégorie doit contenir entre 2 et 80 caractères.';
  end if;

  select id into v_business_id
  from public.business_accounts
  where owner_id = v_uid;

  if v_business_id is not null then
    return v_business_id;
  end if;

  insert into public.business_accounts(
    owner_id, business_type, plan, account_status, verification_status,
    subscription_status, subscription_ends_at
  ) values (
    v_uid, p_business_type, 'essential', 'active', 'pending',
    'active', now() + interval '30 days'
  )
  returning id into v_business_id;

  insert into public.business_profiles(
    business_id, display_name, category, description
  ) values (
    v_business_id, btrim(p_display_name), btrim(p_category),
    'Espace professionnel en préparation dans Malachite.'
  );

  return v_business_id;
end;
$function$;

revoke all on function private.mal_business_create_member_account(text,text,text) from public, anon;
grant execute on function private.mal_business_create_member_account(text,text,text) to authenticated;

create or replace function public.mal_business_create_member_account(
  p_business_type text,
  p_display_name text,
  p_category text
) returns uuid
language sql
security invoker
set search_path = pg_catalog, public, auth, private
as $function$
  select private.mal_business_create_member_account(
    p_business_type, p_display_name, p_category
  );
$function$;

revoke all on function public.mal_business_create_member_account(text,text,text) from public, anon;
grant execute on function public.mal_business_create_member_account(text,text,text) to authenticated;
