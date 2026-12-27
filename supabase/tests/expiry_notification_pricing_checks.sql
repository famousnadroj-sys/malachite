do $$
declare v_definition text;
begin
  select pg_get_functiondef('private.check_my_entitlement_expirations()'::regprocedure) into v_definition;
  if position('not_authenticated' in lower(v_definition))=0 then
    raise exception 'entitlement_expiry_rpc_must_require_authentication';
  end if;
  if position('p.user_id=(selectauth.uid())' in regexp_replace(lower(v_definition), '\s+', '', 'g'))=0 then
    raise exception 'entitlement_expiry_rpc_must_be_scoped_to_current_user';
  end if;
  if position('3 USD' in v_definition)>0 or position('2 USD' in v_definition)>0
     or position('0,50 USD' in v_definition)>0 or position('1 USD pour 7 jours' in v_definition)>0
     or position('30 jours' in v_definition)>0 or position('24 heures' in v_definition)>0 then
    raise exception 'expiry_notifications_must_not_hardcode_unapproved_prices_or_durations';
  end if;
  select v_definition || E'\\n' || pg_get_functiondef('private.process_expired_entitlements()'::regprocedure) into v_definition;
  if position('3 USD' in v_definition)>0 or position('2 USD' in v_definition)>0
     or position('0,50 USD' in v_definition)>0 or position('1 USD pour 7 jours' in v_definition)>0
     or position('30 jours' in v_definition)>0 or position('24 heures' in v_definition)>0 then
    raise exception 'scheduled_expiry_notifications_must_not_hardcode_unapproved_prices_or_durations';
  end if;
  if not has_function_privilege('authenticated','public.check_my_entitlement_expirations()','EXECUTE')
     or has_function_privilege('anon','public.check_my_entitlement_expirations()','EXECUTE') then
    raise exception 'expiry_rpc_permissions_invalid';
  end if;
end
$$;


DO $$
DECLARE
  premium_user uuid := '60000000-0000-0000-0000-000000000011';
  paid_user uuid := '60000000-0000-0000-0000-000000000012';
  active_user uuid := '60000000-0000-0000-0000-000000000013';
  v_badge boolean;
  v_count integer;
BEGIN
  INSERT INTO public.profiles(id) VALUES (premium_user),(paid_user),(active_user);
  INSERT INTO public.statuts(user_id,premium_until)
  VALUES (premium_user,pg_catalog.now()+interval '1 day');

  IF NOT private.entitlement_is_active(premium_user,'Boost')
     OR NOT private.entitlement_is_active(premium_user,'Appels')
     OR NOT private.entitlement_is_active(premium_user,'Spotlight')
     OR NOT private.entitlement_is_active(premium_user,'Malachite Rencontre')
     OR NOT private.entitlement_is_active(premium_user,'Rencontre') THEN
    RAISE EXCEPTION 'premium_must_include_all_paid_member_services';
  END IF;

  PERFORM set_config('request.jwt.claim.sub',premium_user::text,true);
  SELECT b.boost_active INTO v_badge
  FROM public.public_status_badges() b
  WHERE b.user_id=premium_user;
  IF NOT coalesce(v_badge,false) THEN
    RAISE EXCEPTION 'premium_member_must_receive_boost_visibility_badge';
  END IF;

  INSERT INTO public.paiements(id,user_id,statut,offre,entitlement_expires_at)
  VALUES
    (1,premium_user,'valide','Boost',pg_catalog.now()-interval '1 day'),
    (2,paid_user,'valide','Spotlight',pg_catalog.now()-interval '1 day'),
    (3,paid_user,'valide','Malachite Rencontre',pg_catalog.now()-interval '1 day'),
    (4,active_user,'valide','Spotlight',pg_catalog.now()+interval '1 day'),
    (5,active_user,'valide','Rencontre',pg_catalog.now()+interval '1 day');

  IF NOT private.entitlement_is_active(active_user,'Spotlight')
     OR NOT private.entitlement_is_active(active_user,'Malachite Rencontre') THEN
    RAISE EXCEPTION 'standalone_spotlight_and_rencontre_entitlements_must_be_recognized';
  END IF;

  PERFORM private.process_expired_entitlements();

  IF EXISTS (SELECT 1 FROM public.user_notifications WHERE related_payment_id=1 AND kind='entitlement_expired') THEN
    RAISE EXCEPTION 'premium_must_not_receive_separate_boost_expiry_notice';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.user_notifications WHERE related_payment_id=2 AND kind='entitlement_expired')
     OR NOT EXISTS (SELECT 1 FROM public.user_notifications WHERE related_payment_id=3 AND kind='entitlement_expired') THEN
    RAISE EXCEPTION 'standalone_spotlight_and_rencontre_expiry_notices_missing';
  END IF;

  INSERT INTO public.paiements(id,user_id,statut,offre,entitlement_expires_at)
  VALUES (6,paid_user,'valide','Appels',pg_catalog.now()-interval '1 day');
  PERFORM set_config('request.jwt.claim.sub',paid_user::text,true);
  PERFORM public.check_my_entitlement_expirations();
  PERFORM public.check_my_entitlement_expirations();
  SELECT count(*)::integer INTO v_count
  FROM public.user_notifications
  WHERE related_payment_id=6 AND kind='entitlement_expired';
  IF v_count<>1 THEN
    RAISE EXCEPTION 'per_user_expiry_notice_must_be_idempotent';
  END IF;
END
$$;


DO $$
DECLARE
  premium_user uuid := '60000000-0000-0000-0000-000000000011';
  paid_user uuid := '60000000-0000-0000-0000-000000000012';
  active_user uuid := '60000000-0000-0000-0000-000000000013';
  v_count integer;
BEGIN
  UPDATE public.statuts
  SET premium_until=pg_catalog.now()+interval '2 days'
  WHERE user_id=premium_user;
  INSERT INTO public.statuts(user_id,verified_until)
  VALUES (active_user,pg_catalog.now()+interval '1 day')
  ON CONFLICT(user_id) DO UPDATE SET verified_until=EXCLUDED.verified_until;

  INSERT INTO public.paiements(id,user_id,statut,offre,entitlement_expires_at)
  VALUES
    (7,premium_user,'valide','Premium',pg_catalog.now()+interval '2 days'),
    (8,premium_user,'valide','Boost',pg_catalog.now()+interval '1 day'),
    (9,paid_user,'valide','Spotlight',pg_catalog.now()+interval '2 days'),
    (10,active_user,'valide','Malachite Rencontre',pg_catalog.now()+interval '2 days'),
    (11,paid_user,'valide','Appels',pg_catalog.now()+interval '1 day'),
    (12,active_user,'valide','Badge Vérifié',pg_catalog.now()+interval '1 day');

  IF NOT EXISTS (
    SELECT 1 FROM cron.job
    WHERE jobname='malachite-entitlement-renewal-reminders'
      AND active=true
      AND schedule='*/5 * * * *'
  ) THEN
    RAISE EXCEPTION 'entitlement_renewal_reminder_cron_missing';
  END IF;
  IF has_function_privilege('anon','private.process_entitlement_renewal_reminders()','EXECUTE')
     OR has_function_privilege('authenticated','private.process_entitlement_renewal_reminders()','EXECUTE') THEN
    RAISE EXCEPTION 'renewal_reminder_worker_must_not_be_api_executable';
  END IF;

  PERFORM private.process_entitlement_renewal_reminders();
  PERFORM private.process_entitlement_renewal_reminders();

  SELECT count(*)::integer INTO v_count
  FROM public.user_notifications
  WHERE kind='entitlement_renewal_reminder'
    AND related_payment_id IN (7,9,10,11,12);
  IF v_count<>5 THEN
    RAISE EXCEPTION 'renewal_reminders_missing_or_not_idempotent';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.user_notifications
    WHERE kind='entitlement_renewal_reminder' AND related_payment_id=8
  ) THEN
    RAISE EXCEPTION 'premium_included_boost_must_not_receive_separate_renewal_reminder';
  END IF;
END
$$;
