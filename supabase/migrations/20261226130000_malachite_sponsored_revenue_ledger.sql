-- Record only advertiser payments that the founder has actually verified.
create or replace function public.founder_record_campaign_revenue(
  p_campaign_id uuid,
  p_amount numeric,
  p_currency text,
  p_reference text,
  p_notes text default null
) returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_id uuid;
  v_reference text;
  v_currency text;
begin
  if (select auth.uid()) is null or not private.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  v_reference := trim(coalesce(p_reference,''));
  v_currency := upper(trim(coalesce(p_currency,'')));
  if p_campaign_id is null or p_amount is null or p_amount <= 0 or p_amount > 1000000000
     or v_currency !~ '^[A-Z]{3}$'
     or char_length(v_reference) < 3 or char_length(v_reference) > 100
     or char_length(coalesce(p_notes,'')) > 500 then
    raise exception 'invalid_campaign_payment' using errcode = '22023';
  end if;
  if not exists (select 1 from public.campagnes c where c.id = p_campaign_id) then
    raise exception 'campaign_not_found' using errcode = 'P0002';
  end if;
  insert into private.founder_finance_ledger(
    event_type,source_table,source_id,status,gross_amount,fee_amount,
    commission_amount,net_amount,currency,occurred_at,recorded_at,
    channel,reference_code,notes,metadata
  )
  values (
    'campaign_revenue','campagnes',p_campaign_id::text || ':' || v_reference,
    'confirmed',p_amount,0,0,p_amount,v_currency,now(),now(),
    'sponsored_campaign',v_reference,nullif(trim(coalesce(p_notes,'')),''),
    jsonb_build_object('campaign_id',p_campaign_id)
  )
  on conflict (source_table,source_id,event_type) do nothing
  returning id into v_id;
  if v_id is null then raise exception 'duplicate_campaign_payment_reference' using errcode = '23505'; end if;
  return v_id;
end;
$function$;
revoke all on function public.founder_record_campaign_revenue(uuid,numeric,text,text,text) from public, anon;
grant execute on function public.founder_record_campaign_revenue(uuid,numeric,text,text,text) to authenticated;

create or replace function public.founder_monetization_overview(
  p_from timestamptz default null, p_to timestamptz default null
) returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare v_result jsonb;
begin
  if (select auth.uid()) is null or not private.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_from is not null and p_to is not null and p_from >= p_to then raise exception 'invalid_date_range' using errcode = '22023'; end if;
  select jsonb_build_object(
    'period',jsonb_build_object('from',p_from,'to',p_to),
    'active_campaigns',(select count(*) from public.campagnes c where c.statut='active' and c.debut <= now() and (c.fin is null or c.fin > now())),
    'impressions',(select count(*) from public.malachite_ad_events e where e.event_type='impression' and (p_from is null or e.created_at >= p_from) and (p_to is null or e.created_at < p_to)),
    'clicks',(select count(*) from public.malachite_ad_events e where e.event_type='click' and (p_from is null or e.created_at >= p_from) and (p_to is null or e.created_at < p_to)),
    'confirmed_revenue',coalesce((
      select jsonb_agg(jsonb_build_object('currency',r.currency,'amount',r.amount) order by r.currency)
      from (select l.currency,sum(l.net_amount)::numeric(18,2) amount from private.founder_finance_ledger l
        where l.event_type='campaign_revenue' and l.source_table='campagnes' and l.status='confirmed'
          and (p_from is null or l.occurred_at >= p_from) and (p_to is null or l.occurred_at < p_to)
        group by l.currency) r
    ),'[]'::jsonb),
    'campaigns',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',c.id,'title',c.titre,'status',c.statut,
        'impressions',coalesce(s.impressions,0),'clicks',coalesce(s.clicks,0),
        'confirmed_revenue',coalesce((
          select jsonb_agg(jsonb_build_object('currency',r.currency,'amount',r.amount) order by r.currency)
          from (select l.currency,sum(l.net_amount)::numeric(18,2) amount from private.founder_finance_ledger l
            where l.event_type='campaign_revenue' and l.source_table='campagnes' and l.source_id like c.id::text || ':%'
              and l.status='confirmed' and (p_from is null or l.occurred_at >= p_from) and (p_to is null or l.occurred_at < p_to)
            group by l.currency) r
        ),'[]'::jsonb)
      ) order by c.created_at desc)
      from public.campagnes c
      left join lateral (
        select count(*) filter (where e.event_type='impression') impressions,
               count(*) filter (where e.event_type='click') clicks
        from public.malachite_ad_events e where e.campaign_id=c.id
          and (p_from is null or e.created_at >= p_from) and (p_to is null or e.created_at < p_to)
      ) s on true
    ),'[]'::jsonb),
    'revenue_note','Seuls les paiements annonceurs vérifiés et enregistrés par le Fondateur sont comptés comme recettes. Les impressions et clics ne sont pas des revenus.'
  ) into v_result;
  return v_result;
end;
$function$;
revoke all on function public.founder_monetization_overview(timestamptz,timestamptz) from public, anon;
grant execute on function public.founder_monetization_overview(timestamptz,timestamptz) to authenticated;
