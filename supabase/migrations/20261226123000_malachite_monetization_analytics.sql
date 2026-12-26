-- Ethical advertising analytics for Malachite.
-- Events are pseudonymous, session-scoped, deduplicated daily, and never store IPs.
create table if not exists public.malachite_ad_events (
  id bigint generated always as identity primary key,
  campaign_id uuid not null references public.campagnes(id) on delete cascade,
  event_type text not null check (event_type in ('impression','click')),
  visitor_key uuid not null,
  event_day date not null default current_date,
  created_at timestamptz not null default now()
);
create unique index if not exists malachite_ad_events_daily_unique
  on public.malachite_ad_events (campaign_id,event_type,visitor_key,event_day);
create index if not exists malachite_ad_events_campaign_created_idx
  on public.malachite_ad_events (campaign_id,created_at desc);
alter table public.malachite_ad_events enable row level security;
revoke all on public.malachite_ad_events from anon, authenticated;

create or replace function public.track_malachite_ad_event(
  p_campaign_id uuid,
  p_event_type text,
  p_visitor_key uuid
) returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_inserted bigint;
begin
  if p_campaign_id is null or p_visitor_key is null or p_event_type is null
     or p_event_type not in ('impression','click') then
    return false;
  end if;
  if not exists (
    select 1 from public.campagnes c
    where c.id = p_campaign_id
      and c.statut = 'active'
      and c.debut <= now()
      and (c.fin is null or c.fin > now())
  ) then
    return false;
  end if;
  insert into public.malachite_ad_events(campaign_id,event_type,visitor_key)
  values (p_campaign_id,p_event_type,p_visitor_key)
  on conflict do nothing;
  get diagnostics v_inserted = row_count;
  return v_inserted = 1;
end;
$function$;
revoke all on function public.track_malachite_ad_event(uuid,text,uuid) from public;
grant execute on function public.track_malachite_ad_event(uuid,text,uuid) to anon, authenticated;

create or replace function public.founder_monetization_overview(
  p_from timestamptz default null,
  p_to timestamptz default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_result jsonb;
begin
  if (select auth.uid()) is null or not private.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_from is not null and p_to is not null and p_from >= p_to then
    raise exception 'invalid_date_range' using errcode = '22023';
  end if;
  select jsonb_build_object(
    'period',jsonb_build_object('from',p_from,'to',p_to),
    'active_campaigns',(select count(*) from public.campagnes c
      where c.statut='active' and c.debut <= now() and (c.fin is null or c.fin > now())),
    'impressions',(select count(*) from public.malachite_ad_events e
      where e.event_type='impression' and (p_from is null or e.created_at >= p_from)
        and (p_to is null or e.created_at < p_to)),
    'clicks',(select count(*) from public.malachite_ad_events e
      where e.event_type='click' and (p_from is null or e.created_at >= p_from)
        and (p_to is null or e.created_at < p_to)),
    'campaigns',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',c.id,'title',c.titre,'status',c.statut,
        'impressions',coalesce(s.impressions,0),'clicks',coalesce(s.clicks,0)
      ) order by c.created_at desc)
      from public.campagnes c
      left join lateral (
        select count(*) filter (where e.event_type='impression') as impressions,
               count(*) filter (where e.event_type='click') as clicks
        from public.malachite_ad_events e
        where e.campaign_id=c.id
          and (p_from is null or e.created_at >= p_from)
          and (p_to is null or e.created_at < p_to)
      ) s on true
    ),'[]'::jsonb),
    'revenue_note','Les impressions et clics ne sont pas des recettes. Les revenus ne sont comptabilisés qu’après confirmation réelle du paiement annonceur.'
  ) into v_result;
  return v_result;
end;
$function$;
revoke all on function public.founder_monetization_overview(timestamptz,timestamptz) from public, anon;
grant execute on function public.founder_monetization_overview(timestamptz,timestamptz) to authenticated;

create or replace function public.malachite_active_sponsored_campaigns(
  p_placement text default 'discover_top'
) returns table (
  id uuid, titre text, description text, image_path text, lien text,
  media_type text, duration_seconds smallint, audio_enabled boolean
)
language sql
stable
security definer
set search_path = ''
as $function$
  select c.id,c.titre,c.description,c.image_path,c.lien,c.media_type,c.duration_seconds,c.audio_enabled
  from public.campagnes c
  where c.statut='active'
    and c.debut <= now()
    and (c.fin is null or c.fin > now())
    and c.placement = p_placement
  order by c.created_at desc
  limit 3;
$function$;
revoke all on function public.malachite_active_sponsored_campaigns(text) from public;
grant execute on function public.malachite_active_sponsored_campaigns(text) to anon, authenticated;

create or replace function public.founder_create_sponsored_campaign(
  p_titre text,
  p_description text,
  p_lien text
) returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_id uuid;
begin
  if (select auth.uid()) is null or not private.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if char_length(trim(coalesce(p_titre,''))) not between 3 and 90
     or char_length(trim(coalesce(p_description,''))) not between 5 and 500
     or coalesce(p_lien,'') !~ '^https?://' then
    raise exception 'invalid_campaign' using errcode = '22023';
  end if;
  insert into public.campagnes(titre,description,image_path,lien,statut,cree_par,media_type,placement,audio_enabled)
  values (trim(p_titre),trim(p_description),'',trim(p_lien),'brouillon',(select auth.uid()),'notice','discover_top',false)
  returning id into v_id;
  return v_id;
end;
$function$;
revoke all on function public.founder_create_sponsored_campaign(text,text,text) from public, anon;
grant execute on function public.founder_create_sponsored_campaign(text,text,text) to authenticated;

create or replace function public.founder_set_sponsored_campaign_status(
  p_campaign_id uuid,
  p_status text
) returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if (select auth.uid()) is null or not private.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_status not in ('brouillon','active','pause','terminee') then
    raise exception 'invalid_status' using errcode = '22023';
  end if;
  update public.campagnes
  set statut=p_status,updated_at=now()
  where id=p_campaign_id;
  return found;
end;
$function$;
revoke all on function public.founder_set_sponsored_campaign_status(uuid,text) from public, anon;
grant execute on function public.founder_set_sponsored_campaign_status(uuid,text) to authenticated;
