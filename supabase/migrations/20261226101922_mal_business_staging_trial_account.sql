-- Isolated Malachite Business demo onboarding.
-- This RPC is intentionally deployed only to the staging project.
-- It grants a 30-day no-payment trial to the authenticated user, never to an arbitrary owner id.
create or replace function public.mal_business_create_test_account(
  p_business_type text,
  p_display_name text,
  p_category text
)
returns uuid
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

  -- This RPC must fail closed everywhere except the isolated staging project.
  if not exists (
    select 1
    from vault.decrypted_secrets
    where name = 'malachite_business_staging_trial_marker'
      and decrypted_secret = 'sbawknyxcjslvhknomkd'
  ) then
    raise exception 'business_trial_staging_only' using errcode = '42501';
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
  if private.is_suspended(v_uid) then
    raise exception 'Ce compte ne peut pas créer un espace professionnel.';
  end if;
  if exists(select 1 from public.business_accounts where owner_id=v_uid) then
    raise exception 'Un espace professionnel existe déjà pour ce compte.';
  end if;

  insert into public.business_accounts(
    owner_id,business_type,plan,account_status,verification_status,
    subscription_status,subscription_ends_at
  ) values (
    v_uid,p_business_type,'essential','active','pending',
    'active',now()+interval '30 days'
  ) returning id into v_business_id;

  insert into public.business_profiles(
    business_id,display_name,category,description,city
  ) values (
    v_business_id,btrim(p_display_name),btrim(p_category),
    'Compte de démonstration dans l’environnement isolé Malachite Business.',
    'Lubumbashi'
  );

  return v_business_id;
end;
$function$;

revoke all on function public.mal_business_create_test_account(text,text,text) from public, anon;
grant execute on function public.mal_business_create_test_account(text,text,text) to authenticated, service_role;
