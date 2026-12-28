-- Premium includes all paid member services; keep entitlement checks and public Boost badges consistent.
CREATE OR REPLACE FUNCTION private.entitlement_is_active(uid uuid, offer_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path TO ''
AS $function$
  SELECT CASE
    WHEN offer_name = 'Premium' THEN
      EXISTS (SELECT 1 FROM public.statuts s WHERE s.user_id = uid AND s.premium_until > pg_catalog.now())
    WHEN offer_name = 'Boost' THEN
      EXISTS (SELECT 1 FROM public.statuts s WHERE s.user_id = uid AND (s.premium_until > pg_catalog.now() OR s.boost_until > pg_catalog.now()))
      OR EXISTS (SELECT 1 FROM public.paiements p WHERE p.user_id = uid AND p.offre = 'Boost' AND p.statut = 'valide' AND p.entitlement_expires_at > pg_catalog.now())
    WHEN offer_name = 'Badge Vérifié' THEN
      EXISTS (SELECT 1 FROM public.statuts s WHERE s.user_id = uid AND s.verified_until > pg_catalog.now())
    WHEN offer_name = 'Appels' THEN
      EXISTS (SELECT 1 FROM public.statuts s WHERE s.user_id = uid AND s.premium_until > pg_catalog.now())
      OR EXISTS (SELECT 1 FROM public.paiements p WHERE p.user_id = uid AND p.offre = 'Appels' AND p.statut = 'valide' AND p.entitlement_expires_at > pg_catalog.now())
    WHEN offer_name = 'Spotlight' THEN
      EXISTS (SELECT 1 FROM public.statuts s WHERE s.user_id = uid AND s.premium_until > pg_catalog.now())
      OR EXISTS (SELECT 1 FROM public.paiements p WHERE p.user_id = uid AND p.offre = 'Spotlight' AND p.statut = 'valide' AND p.entitlement_expires_at > pg_catalog.now())
    WHEN offer_name IN ('Malachite Rencontre', 'Rencontre') THEN
      EXISTS (SELECT 1 FROM public.statuts s WHERE s.user_id = uid AND s.premium_until > pg_catalog.now())
      OR EXISTS (SELECT 1 FROM public.paiements p WHERE p.user_id = uid AND p.offre IN ('Malachite Rencontre', 'Rencontre') AND p.statut = 'valide' AND p.entitlement_expires_at > pg_catalog.now())
    ELSE false
  END
$function$;

CREATE OR REPLACE FUNCTION public.public_status_badges()
RETURNS TABLE(user_id uuid, premium_active boolean, verified_active boolean, boost_active boolean)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT s.user_id,
         coalesce(s.premium_until > pg_catalog.now(), false),
         coalesce(s.verified_until > pg_catalog.now(), false),
         coalesce(private.entitlement_is_active(s.user_id, 'Boost'), false)
  FROM public.statuts s
  JOIN public.profiles p ON p.id = s.user_id
  WHERE (p.profile_private = false OR s.user_id = (SELECT auth.uid()))
    AND NOT private.is_suspended(s.user_id)
    AND (s.user_id = (SELECT auth.uid()) OR NOT private.is_blocked_with(s.user_id))
    AND (SELECT auth.uid()) IS NOT NULL;
$function$;

CREATE OR REPLACE FUNCTION private.process_expired_entitlements()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE affected integer;
BEGIN
  INSERT INTO public.user_notifications(user_id, kind, title, body, related_payment_id)
  SELECT p.user_id, 'entitlement_expired',
    CASE p.offre
      WHEN 'Premium' THEN 'Ton abonnement Premium est terminé'
      WHEN 'Appels' THEN 'Ton accès aux appels est terminé'
      WHEN 'Boost' THEN 'Ton Boost est terminé'
      WHEN 'Spotlight' THEN 'Ton Spotlight est terminé'
      WHEN 'Malachite Rencontre' THEN 'Ton accès Malachite Rencontre est terminé'
      WHEN 'Rencontre' THEN 'Ton accès Malachite Rencontre est terminé'
      ELSE 'Ton avantage est terminé'
    END,
    CASE p.offre
      WHEN 'Premium' THEN 'Tes avantages Premium ont expiré. Consulte la page Offres pour renouveler Premium. Les appels audio et vidéo, Boost, Malachite Rencontre et Spotlight sont inclus pendant Premium.'
      WHEN 'Appels' THEN 'Ton accès aux appels audio et vidéo est terminé. Consulte la page Offres pour le renouveler, ou passe à Premium : les appels y sont inclus.'
      WHEN 'Boost' THEN 'Ton Boost de visibilité est terminé. Tu peux en activer un autre depuis la page Offres.'
      WHEN 'Spotlight' THEN 'Ton Spotlight est terminé. Consulte la page Offres pour le renouveler.'
      WHEN 'Malachite Rencontre' THEN 'Ton accès Malachite Rencontre est terminé. Consulte la page Offres pour le renouveler.'
      WHEN 'Rencontre' THEN 'Ton accès Malachite Rencontre est terminé. Consulte la page Offres pour le renouveler.'
      ELSE 'La durée de cet avantage est terminée.'
    END,
    p.id
  FROM public.paiements p
  WHERE p.statut = 'valide'
    AND p.offre IN ('Premium', 'Appels', 'Boost', 'Spotlight', 'Malachite Rencontre', 'Rencontre', 'Badge Vérifié')
    AND p.entitlement_expires_at IS NOT NULL
    AND p.entitlement_expires_at <= pg_catalog.now()
    AND p.expiry_notified_at IS NULL
    AND NOT private.entitlement_is_active(p.user_id, p.offre)
  ON CONFLICT (user_id, related_payment_id, kind) DO NOTHING;

  UPDATE public.paiements p
  SET expiry_notified_at = pg_catalog.now()
  WHERE p.statut = 'valide'
    AND p.offre IN ('Premium', 'Appels', 'Boost', 'Spotlight', 'Malachite Rencontre', 'Rencontre', 'Badge Vérifié')
    AND p.entitlement_expires_at IS NOT NULL
    AND p.entitlement_expires_at <= pg_catalog.now()
    AND p.expiry_notified_at IS NULL;

  GET DIAGNOSTICS affected = ROW_COUNT;
  RETURN affected;
END
$function$;

CREATE OR REPLACE FUNCTION private.check_my_entitlement_expirations()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;

  INSERT INTO public.user_notifications(user_id, kind, title, body, related_payment_id)
  SELECT p.user_id, 'entitlement_expired',
    CASE p.offre
      WHEN 'Premium' THEN 'Ton abonnement Premium est terminé'
      WHEN 'Appels' THEN 'Ton accès aux appels est terminé'
      WHEN 'Boost' THEN 'Ton Boost est terminé'
      WHEN 'Spotlight' THEN 'Ton Spotlight est terminé'
      WHEN 'Malachite Rencontre' THEN 'Ton accès Malachite Rencontre est terminé'
      WHEN 'Rencontre' THEN 'Ton accès Malachite Rencontre est terminé'
      ELSE 'Ton avantage est terminé'
    END,
    CASE p.offre
      WHEN 'Premium' THEN 'Tes avantages Premium ont expiré. Consulte la page Offres pour renouveler Premium. Les appels audio et vidéo, Boost, Malachite Rencontre et Spotlight sont inclus pendant Premium.'
      WHEN 'Appels' THEN 'Ton accès aux appels audio et vidéo est terminé. Consulte la page Offres pour le renouveler, ou passe à Premium : les appels y sont inclus.'
      WHEN 'Boost' THEN 'Ton Boost de visibilité est terminé. Tu peux en activer un autre depuis la page Offres.'
      WHEN 'Spotlight' THEN 'Ton Spotlight est terminé. Consulte la page Offres pour le renouveler.'
      WHEN 'Malachite Rencontre' THEN 'Ton accès Malachite Rencontre est terminé. Consulte la page Offres pour le renouveler.'
      WHEN 'Rencontre' THEN 'Ton accès Malachite Rencontre est terminé. Consulte la page Offres pour le renouveler.'
      ELSE 'La durée de cet avantage est terminée.'
    END,
    p.id
  FROM public.paiements p
  WHERE p.user_id = (SELECT auth.uid())
    AND p.statut = 'valide'
    AND p.offre IN ('Premium', 'Appels', 'Boost', 'Spotlight', 'Malachite Rencontre', 'Rencontre', 'Badge Vérifié')
    AND p.entitlement_expires_at IS NOT NULL
    AND p.entitlement_expires_at <= pg_catalog.now()
    AND p.expiry_notified_at IS NULL
    AND NOT private.entitlement_is_active(p.user_id, p.offre)
  ON CONFLICT (user_id, related_payment_id, kind) DO NOTHING;

  UPDATE public.paiements p
  SET expiry_notified_at = pg_catalog.now()
  WHERE p.user_id = (SELECT auth.uid())
    AND p.statut = 'valide'
    AND p.offre IN ('Premium', 'Appels', 'Boost', 'Spotlight', 'Malachite Rencontre', 'Rencontre', 'Badge Vérifié')
    AND p.entitlement_expires_at IS NOT NULL
    AND p.entitlement_expires_at <= pg_catalog.now()
    AND p.expiry_notified_at IS NULL;

  RETURN 1;
END
$function$;
