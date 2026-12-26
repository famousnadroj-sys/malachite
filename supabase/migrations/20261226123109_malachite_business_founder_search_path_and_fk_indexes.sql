-- Complete the founder RPC hardening and index the Business foreign-key lookup paths.
create or replace function public.mal_business_create_founder_account(
  p_business_type text,
  p_display_name text,
  p_category text
) returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_business_id uuid;
begin
  if v_uid is null or not exists (
    select 1 from private.admins a where a.user_id = v_uid
  ) then
    raise exception 'Accès réservé à l’administrateur Malachite.';
  end if;
  if p_business_type not in ('merchant','company','service_provider') then
    raise exception 'Type d’activité invalide.';
  end if;
  if length(btrim(coalesce(p_display_name,''))) not between 2 and 100 then
    raise exception 'Le nom commercial doit contenir entre 2 et 100 caractères.';
  end if;
  if length(btrim(coalesce(p_category,''))) not between 2 and 80 then
    raise exception 'La catégorie doit contenir entre 2 et 80 caractères.';
  end if;

  select id into v_business_id
  from public.business_accounts where owner_id = v_uid;

  if v_business_id is not null then
    update public.business_accounts set plan='growth' where id=v_business_id;
    return v_business_id;
  end if;

  insert into public.business_accounts(
    owner_id,business_type,plan,account_status,verification_status,
    subscription_status,subscription_ends_at
  ) values (
    v_uid,p_business_type,'growth','active','verified',
    'active',now()+interval '100 years'
  ) returning id into v_business_id;

  insert into public.business_profiles(
    business_id,display_name,category,description,city
  ) values (
    v_business_id,btrim(p_display_name),btrim(p_category),
    'Espace professionnel officiel de Malachite.',
    'Lubumbashi'
  );

  return v_business_id;
end;
$function$;

revoke all on function public.mal_business_create_founder_account(text,text,text) from public, anon;
grant execute on function public.mal_business_create_founder_account(text,text,text) to authenticated;

create index if not exists business_messages_sender_id_idx on public.business_messages(sender_id);
create index if not exists business_post_comments_author_id_idx on public.business_post_comments(author_id);
create index if not exists business_post_reactions_user_id_idx on public.business_post_reactions(user_id);
create index if not exists business_stories_business_id_idx on public.business_stories(business_id);
create index if not exists business_story_reactions_user_id_idx on public.business_story_reactions(user_id);
create index if not exists business_story_views_viewer_id_idx on public.business_story_views(viewer_id);
create index if not exists business_subscriptions_business_id_idx on public.business_subscriptions(business_id);