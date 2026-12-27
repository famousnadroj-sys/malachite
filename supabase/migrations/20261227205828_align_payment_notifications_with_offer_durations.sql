CREATE OR REPLACE FUNCTION private.notify_payment_status_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare title_text text; body_text text; kind_text text;
begin
 if new.statut is not distinct from old.statut then return new; end if;
 if new.statut='valide' then
  kind_text:='payment_approved';
  title_text:='Paiement validé';
  body_text:=case new.offre
   when 'Premium' then 'Ton abonnement Premium est activé pour 30 jours. Tous les services payants Malachite sont inclus, notamment les appels audio et vidéo illimités, Boost, Malachite Rencontre et Spotlight.'
   when 'Appels' then 'Ton Pass Appels audio et vidéo est activé pour 7 jours.'
   when 'Boost' then 'Ton Boost est activé pour 30 jours. Ton profil est mis en avant dans Découvrir.'
   when 'Badge Vérifié' then 'Ton badge vérifié est activé pour 14 jours.'
   when 'Contact' then 'Ton déblocage de contact a été activé.'
   else 'Ton avantage a été activé.'
  end;
  if new.entitlement_expires_at is not null then
   body_text:=body_text||' Expire le '||to_char(new.entitlement_expires_at at time zone 'UTC','DD/MM/YYYY à HH24:MI')||' UTC.';
  end if;
 elsif new.statut='rejete' then
  kind_text:='payment_rejected';
  title_text:='Paiement refusé';
  body_text:='Ta demande pour '||new.offre||' a été refusée. Motif : '||coalesce(new.admin_reason,'raison non précisée')||'.';
 else
  return new;
 end if;
 insert into public.user_notifications(user_id,kind,title,body,related_payment_id)
 values(new.user_id,kind_text,title_text,body_text,new.id)
 on conflict(user_id,related_payment_id,kind) do nothing;
 return new;
end
$function$;
