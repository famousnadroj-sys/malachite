-- Send one reminder shortly before a valid entitlement expires, without duplicating Premium-included services.
CREATE OR REPLACE FUNCTION private.process_entitlement_renewal_reminders()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  affected integer;
BEGIN
  INSERT INTO public.user_notifications(user_id,kind,title,body,related_payment_id)
  SELECT
    p.user_id,
    'entitlement_renewal_reminder',
    CASE p.offre
      WHEN 'Premium' THEN 'Ton Premium arrive bientôt à expiration'
      WHEN 'Appels' THEN 'Ton Pass Appels arrive bientôt à expiration'
      WHEN 'Boost' THEN 'Ton Boost arrive bientôt à expiration'
      WHEN 'Spotlight' THEN 'Ton Spotlight arrive bientôt à expiration'
      WHEN 'Malachite Rencontre' THEN 'Ton accès Malachite Rencontre arrive bientôt à expiration'
      WHEN 'Rencontre' THEN 'Ton accès Malachite Rencontre arrive bientôt à expiration'
      ELSE 'Ton badge vérifié arrive bientôt à expiration'
    END,
    CASE p.offre
      WHEN 'Premium' THEN 'Renouvelle depuis Offres pour conserver les appels audio et vidéo, Boost, Malachite Rencontre et Spotlight.'
      WHEN 'Appels' THEN 'Renouvelle depuis Offres ou passe à Premium, qui inclut les appels audio et vidéo.'
      WHEN 'Boost' THEN 'Renouvelle depuis Offres pour prolonger la visibilité de ton profil. Le Boost est inclus avec Premium.'
      WHEN 'Spotlight' THEN 'Renouvelle depuis Offres pour conserver la mise en avant de ton profil. Spotlight est inclus avec Premium.'
      WHEN 'Malachite Rencontre' THEN 'Renouvelle depuis Offres pour conserver tes recommandations personnalisées. Malachite Rencontre est inclus avec Premium.'
      WHEN 'Rencontre' THEN 'Renouvelle depuis Offres pour conserver tes recommandations personnalisées. Malachite Rencontre est inclus avec Premium.'
      ELSE 'Consulte Offres pour renouveler ton badge vérifié.'
    END,
    p.id
  FROM public.paiements p
  WHERE p.statut = 'valide'
    AND p.offre IN ('Premium','Appels','Boost','Spotlight','Malachite Rencontre','Rencontre','Badge Vérifié')
    AND p.entitlement_expires_at > pg_catalog.now()
    AND p.entitlement_expires_at <= pg_catalog.now() + interval '3 days'
    AND p.id = (
      SELECT p2.id
      FROM public.paiements p2
      WHERE p2.user_id = p.user_id
        AND p2.statut = 'valide'
        AND p2.entitlement_expires_at IS NOT NULL
        AND (
          p2.offre = p.offre
          OR (p.offre IN ('Malachite Rencontre','Rencontre') AND p2.offre IN ('Malachite Rencontre','Rencontre'))
        )
      ORDER BY p2.entitlement_expires_at DESC, p2.id DESC
      LIMIT 1
    )
    AND private.entitlement_is_active(p.user_id,p.offre)
    AND (p.offre = 'Premium' OR NOT private.entitlement_is_active(p.user_id,'Premium'))
  ON CONFLICT (user_id,related_payment_id,kind) DO NOTHING;

  GET DIAGNOSTICS affected = ROW_COUNT;
  RETURN affected;
END
$function$;

REVOKE ALL ON FUNCTION private.process_entitlement_renewal_reminders() FROM PUBLIC, anon, authenticated;

DO $migration$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM cron.job
    WHERE jobname = 'malachite-entitlement-renewal-reminders'
  ) THEN
    PERFORM cron.schedule(
      'malachite-entitlement-renewal-reminders',
      '*/5 * * * *',
      'select private.process_entitlement_renewal_reminders()'
    );
  END IF;
END
$migration$;
