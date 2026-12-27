-- Align the paid Boost entitlement with the approved 30-day offer.
-- Premium already includes Boost and calls, so neither may be charged separately while Premium is active.
CREATE OR REPLACE FUNCTION private.traiter_paiement(pid bigint, accepter boolean, raison text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare p public.paiements%rowtype; motif text; starts_at timestamptz:=now(); ends_at timestamptz;
begin
 if not private.is_admin() then raise exception 'interdit'; end if;
 select * into p from public.paiements where id=pid and statut='attente' for update;
 if not found then return 'introuvable'; end if;
 if p.offre not in ('Premium','Boost','Badge Vérifié','Contact','Appels') then raise exception 'offre_invalide'; end if;
 if p.offre='Contact' and (p.cible is null or p.cible=p.user_id or not exists(select 1 from public.profiles where id=p.cible)) then
  raise exception 'cible_invalide';
 end if;
 if not accepter then
  motif:=nullif(left(btrim(coalesce(raison,'')),500),'');
  if motif is null then raise exception 'motif_refus_obligatoire'; end if;
  update public.paiements set statut='rejete',admin_reason=motif,reviewed_at=now() where id=pid;
  insert into public.admin_actions(admin_id,action,cible,details)
  values ((select auth.uid()),'paiement_rejete',p.user_id,jsonb_build_object('paiement',pid,'offre',p.offre,'raison',motif));
  return 'rejete';
 end if;
 if p.offre in ('Appels','Boost') and exists(select 1 from public.statuts s where s.user_id=p.user_id and s.premium_until>now()) then
  raise exception 'service_deja_inclus_dans_premium';
 end if;
 insert into public.statuts(user_id) values(p.user_id) on conflict do nothing;
 if p.offre='Premium' then
  update public.statuts set premium_until=greatest(coalesce(premium_until,now()),now())+interval '30 days' where user_id=p.user_id;
  select premium_until into ends_at from public.statuts where user_id=p.user_id;
 elsif p.offre='Boost' then
  update public.statuts set boost_until=greatest(coalesce(boost_until,now()),now())+interval '30 days' where user_id=p.user_id;
  select boost_until into ends_at from public.statuts where user_id=p.user_id;
 elsif p.offre='Badge Vérifié' then
  update public.statuts set verified_until=greatest(coalesce(verified_until,now()),now())+interval '14 days' where user_id=p.user_id;
  select verified_until into ends_at from public.statuts where user_id=p.user_id;
 elsif p.offre='Contact' then
  insert into public.deblocages(user_id,cible) values(p.user_id,p.cible) on conflict do nothing;
 elsif p.offre='Appels' then
  select greatest(coalesce(max(entitlement_expires_at),now()),now())+interval '7 days'
    into ends_at from public.paiements
    where user_id=p.user_id and offre='Appels' and statut='valide' and entitlement_expires_at>now();
 end if;
 update public.paiements
 set statut='valide',admin_reason=null,reviewed_at=now(),
     entitlement_starts_at=starts_at,entitlement_expires_at=ends_at
 where id=pid;
 insert into public.admin_actions(admin_id,action,cible,details)
 values ((select auth.uid()),'paiement_valide',p.user_id,jsonb_build_object('paiement',pid,'offre',p.offre,'expire_le',ends_at));
 return 'ok';
end
$function$

