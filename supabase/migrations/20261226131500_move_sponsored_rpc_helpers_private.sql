-- Keep privileged SECURITY DEFINER implementations outside the exposed public API schema.
grant usage on schema private to anon, authenticated;
create or replace function private.track_malachite_ad_event(p_campaign_id uuid,p_event_type text,p_visitor_key uuid) returns boolean
language plpgsql security definer set search_path = ''
as $function$
declare v_inserted bigint;
begin
 if p_campaign_id is null or p_visitor_key is null or p_event_type is null or p_event_type not in ('impression','click') then return false; end if;
 if not exists(select 1 from public.campagnes c where c.id=p_campaign_id and c.statut='active' and c.debut<=now() and (c.fin is null or c.fin>now())) then return false; end if;
 insert into public.malachite_ad_events(campaign_id,event_type,visitor_key) values(p_campaign_id,p_event_type,p_visitor_key) on conflict do nothing;
 get diagnostics v_inserted=row_count; return v_inserted=1;
end;
$function$;
create or replace function private.malachite_active_sponsored_campaigns(p_placement text)
returns table(id uuid,titre text,description text,image_path text,lien text,media_type text,duration_seconds smallint,audio_enabled boolean)
language sql stable security definer set search_path = ''
as $function$
 select c.id,c.titre,c.description,c.image_path,c.lien,c.media_type,c.duration_seconds,c.audio_enabled
 from public.campagnes c where c.statut='active' and c.debut<=now() and (c.fin is null or c.fin>now()) and c.placement=p_placement
 order by c.created_at desc limit 3;
$function$;
create or replace function private.founder_monetization_overview(p_from timestamptz default null,p_to timestamptz default null)
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare v_result jsonb;
begin
 if (select auth.uid()) is null or not private.is_admin() then raise exception 'forbidden' using errcode='42501'; end if;
 if p_from is not null and p_to is not null and p_from>=p_to then raise exception 'invalid_date_range' using errcode='22023'; end if;
 select jsonb_build_object(
  'period',jsonb_build_object('from',p_from,'to',p_to),
  'active_campaigns',(select count(*) from public.campagnes c where c.statut='active' and c.debut<=now() and (c.fin is null or c.fin>now())),
  'impressions',(select count(*) from public.malachite_ad_events e where e.event_type='impression' and (p_from is null or e.created_at>=p_from) and (p_to is null or e.created_at<p_to)),
  'clicks',(select count(*) from public.malachite_ad_events e where e.event_type='click' and (p_from is null or e.created_at>=p_from) and (p_to is null or e.created_at<p_to)),
  'confirmed_revenue',coalesce((select jsonb_agg(jsonb_build_object('currency',r.currency,'amount',r.amount) order by r.currency) from
   (select l.currency,sum(l.net_amount)::numeric(18,2) amount from private.founder_finance_ledger l where l.event_type='campaign_revenue' and l.source_table='campagnes' and l.status='confirmed' and (p_from is null or l.occurred_at>=p_from) and (p_to is null or l.occurred_at<p_to) group by l.currency) r),'[]'::jsonb),
  'campaigns',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'title',c.titre,'status',c.statut,'impressions',coalesce(s.impressions,0),'clicks',coalesce(s.clicks,0),
   'confirmed_revenue',coalesce((select jsonb_agg(jsonb_build_object('currency',r.currency,'amount',r.amount) order by r.currency) from
    (select l.currency,sum(l.net_amount)::numeric(18,2) amount from private.founder_finance_ledger l where l.event_type='campaign_revenue' and l.source_table='campagnes' and l.source_id like c.id::text||':%' and l.status='confirmed' and (p_from is null or l.occurred_at>=p_from) and (p_to is null or l.occurred_at<p_to) group by l.currency) r),'[]'::jsonb)
   ) order by c.created_at desc) from public.campagnes c left join lateral(select count(*) filter(where e.event_type='impression') impressions,count(*) filter(where e.event_type='click') clicks from public.malachite_ad_events e where e.campaign_id=c.id and (p_from is null or e.created_at>=p_from) and (p_to is null or e.created_at<p_to)) s on true),'[]'::jsonb),
  'revenue_note','Seuls les paiements annonceurs vérifiés et enregistrés par le Fondateur sont comptés comme recettes. Les impressions et clics ne sont pas des revenus.'
 ) into v_result; return v_result;
end;
$function$;
create or replace function private.founder_create_sponsored_campaign(p_titre text,p_description text,p_lien text) returns uuid
language plpgsql security definer set search_path = ''
as $function$
declare v_id uuid;
begin
 if (select auth.uid()) is null or not private.is_admin() then raise exception 'forbidden' using errcode='42501'; end if;
 if char_length(trim(coalesce(p_titre,''))) not between 3 and 90 or char_length(trim(coalesce(p_description,''))) not between 5 and 500 or coalesce(p_lien,'') !~ '^https?://' then raise exception 'invalid_campaign' using errcode='22023'; end if;
 insert into public.campagnes(titre,description,image_path,lien,statut,cree_par,media_type,placement,audio_enabled) values(trim(p_titre),trim(p_description),'',trim(p_lien),'brouillon',(select auth.uid()),'notice','discover_top',false) returning id into v_id; return v_id;
end;
$function$;
create or replace function private.founder_set_sponsored_campaign_status(p_campaign_id uuid,p_status text) returns boolean
language plpgsql security definer set search_path = ''
as $function$
begin
 if (select auth.uid()) is null or not private.is_admin() then raise exception 'forbidden' using errcode='42501'; end if;
 if p_status not in ('brouillon','active','pause','terminee') then raise exception 'invalid_status' using errcode='22023'; end if;
 update public.campagnes set statut=p_status,updated_at=now() where id=p_campaign_id; return found;
end;
$function$;
create or replace function private.founder_record_campaign_revenue(p_campaign_id uuid,p_amount numeric,p_currency text,p_reference text,p_notes text default null) returns uuid
language plpgsql security definer set search_path = ''
as $function$
declare v_id uuid; v_reference text; v_currency text;
begin
 if (select auth.uid()) is null or not private.is_admin() then raise exception 'forbidden' using errcode='42501'; end if;
 v_reference:=trim(coalesce(p_reference,'')); v_currency:=upper(trim(coalesce(p_currency,'')));
 if p_campaign_id is null or p_amount is null or p_amount<=0 or p_amount>1000000000 or v_currency !~ '^[A-Z]{3}$' or char_length(v_reference)<3 or char_length(v_reference)>100 or char_length(coalesce(p_notes,''))>500 then raise exception 'invalid_campaign_payment' using errcode='22023'; end if;
 if not exists(select 1 from public.campagnes c where c.id=p_campaign_id) then raise exception 'campaign_not_found' using errcode='P0002'; end if;
 insert into private.founder_finance_ledger(event_type,source_table,source_id,status,gross_amount,fee_amount,commission_amount,net_amount,currency,occurred_at,recorded_at,channel,reference_code,notes,metadata)
 values('campaign_revenue','campagnes',p_campaign_id::text||':'||v_reference,'confirmed',p_amount,0,0,p_amount,v_currency,now(),now(),'sponsored_campaign',v_reference,nullif(trim(coalesce(p_notes,'')),''),jsonb_build_object('campaign_id',p_campaign_id))
 on conflict(source_table,source_id,event_type) do nothing returning id into v_id;
 if v_id is null then raise exception 'duplicate_campaign_payment_reference' using errcode='23505'; end if; return v_id;
end;
$function$;
revoke all on function private.track_malachite_ad_event(uuid,text,uuid) from public;
revoke all on function private.malachite_active_sponsored_campaigns(text) from public;
revoke all on function private.founder_monetization_overview(timestamptz,timestamptz) from public;
revoke all on function private.founder_create_sponsored_campaign(text,text,text) from public;
revoke all on function private.founder_set_sponsored_campaign_status(uuid,text) from public;
revoke all on function private.founder_record_campaign_revenue(uuid,numeric,text,text,text) from public;
grant execute on function private.track_malachite_ad_event(uuid,text,uuid) to anon,authenticated;
grant execute on function private.malachite_active_sponsored_campaigns(text) to anon,authenticated;
grant execute on function private.founder_monetization_overview(timestamptz,timestamptz) to authenticated;
grant execute on function private.founder_create_sponsored_campaign(text,text,text) to authenticated;
grant execute on function private.founder_set_sponsored_campaign_status(uuid,text) to authenticated;
grant execute on function private.founder_record_campaign_revenue(uuid,numeric,text,text,text) to authenticated;
create or replace function public.track_malachite_ad_event(p_campaign_id uuid,p_event_type text,p_visitor_key uuid) returns boolean
language sql security invoker set search_path = '' as $function$ select private.track_malachite_ad_event(p_campaign_id,p_event_type,p_visitor_key); $function$;
create or replace function public.malachite_active_sponsored_campaigns(p_placement text default 'discover_top')
returns table(id uuid,titre text,description text,image_path text,lien text,media_type text,duration_seconds smallint,audio_enabled boolean)
language sql stable security invoker set search_path = '' as $function$ select * from private.malachite_active_sponsored_campaigns(p_placement); $function$;
create or replace function public.founder_monetization_overview(p_from timestamptz default null,p_to timestamptz default null) returns jsonb
language sql security invoker set search_path = '' as $function$ select private.founder_monetization_overview(p_from,p_to); $function$;
create or replace function public.founder_create_sponsored_campaign(p_titre text,p_description text,p_lien text) returns uuid
language sql security invoker set search_path = '' as $function$ select private.founder_create_sponsored_campaign(p_titre,p_description,p_lien); $function$;
create or replace function public.founder_set_sponsored_campaign_status(p_campaign_id uuid,p_status text) returns boolean
language sql security invoker set search_path = '' as $function$ select private.founder_set_sponsored_campaign_status(p_campaign_id,p_status); $function$;
create or replace function public.founder_record_campaign_revenue(p_campaign_id uuid,p_amount numeric,p_currency text,p_reference text,p_notes text default null) returns uuid
language sql security invoker set search_path = '' as $function$ select private.founder_record_campaign_revenue(p_campaign_id,p_amount,p_currency,p_reference,p_notes); $function$;
revoke all on function public.track_malachite_ad_event(uuid,text,uuid) from public;
revoke all on function public.malachite_active_sponsored_campaigns(text) from public;
revoke all on function public.founder_monetization_overview(timestamptz,timestamptz) from public,anon;
revoke all on function public.founder_create_sponsored_campaign(text,text,text) from public,anon;
revoke all on function public.founder_set_sponsored_campaign_status(uuid,text) from public,anon;
revoke all on function public.founder_record_campaign_revenue(uuid,numeric,text,text,text) from public,anon;
grant execute on function public.track_malachite_ad_event(uuid,text,uuid) to anon,authenticated;
grant execute on function public.malachite_active_sponsored_campaigns(text) to anon,authenticated;
grant execute on function public.founder_monetization_overview(timestamptz,timestamptz) to authenticated;
grant execute on function public.founder_create_sponsored_campaign(text,text,text) to authenticated;
grant execute on function public.founder_set_sponsored_campaign_status(uuid,text) to authenticated;
grant execute on function public.founder_record_campaign_revenue(uuid,numeric,text,text,text) to authenticated;
