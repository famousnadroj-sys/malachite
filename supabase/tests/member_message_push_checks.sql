\set ON_ERROR_STOP on
DO $assert$
DECLARE v_id bigint; v_count integer; v_enabled boolean;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_class WHERE oid = 'public.message_push_subscriptions'::regclass AND relrowsecurity
  ) THEN RAISE EXCEPTION 'message push subscriptions must have RLS enabled'; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_class WHERE oid = 'public.message_push_queue'::regclass AND relrowsecurity
  ) THEN RAISE EXCEPTION 'message push queue must have RLS enabled'; END IF;
  IF has_table_privilege('authenticated', 'public.message_push_subscriptions', 'SELECT')
     OR has_table_privilege('authenticated', 'public.message_push_queue', 'SELECT') THEN
    RAISE EXCEPTION 'authenticated users must not read push subscription or queue tables directly';
  END IF;
  IF has_function_privilege('anon', 'public.claim_message_push(bigint)', 'EXECUTE') THEN
    RAISE EXCEPTION 'anonymous users must not claim message push queue rows';
  END IF;
  IF NOT has_function_privilege('service_role', 'public.claim_message_push(bigint)', 'EXECUTE') THEN
    RAISE EXCEPTION 'service role must be able to claim message push queue rows';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'malachite-member-message-push-retry') THEN
    RAISE EXCEPTION 'message push retry job was not scheduled';
  END IF;
END;
$assert$;

SELECT set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', false);
SET ROLE authenticated;
SELECT public.update_my_app_settings('{"message_push_enabled":true}'::jsonb);
DO $invalid_setting$
BEGIN
  BEGIN
    PERFORM public.update_my_app_settings('{"unexpected_key":true}'::jsonb);
    RAISE EXCEPTION 'unexpected settings key was accepted';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM <> 'Réglage non autorisé' THEN RAISE; END IF;
  END;
  BEGIN
    PERFORM public.update_my_app_settings('{"message_push_enabled":"true"}'::jsonb);
    RAISE EXCEPTION 'non-boolean message push preference was accepted';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM <> 'Valeur booléenne invalide' THEN RAISE; END IF;
  END;
END;
$invalid_setting$;
RESET ROLE;

DO $preference$
DECLARE v_enabled text;
BEGIN
  SELECT prefs->'app_settings'->>'message_push_enabled' INTO v_enabled
  FROM public.prives WHERE id = '10000000-0000-4000-8000-000000000001';
  IF v_enabled <> 'true' THEN RAISE EXCEPTION 'message push preference did not persist'; END IF;
END;
$preference$;

INSERT INTO public.messages(de, a, media_type)
VALUES ('10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'text')
RETURNING id AS first_message_id \gset

DO $queue$
DECLARE v_claim boolean; v_second_claim boolean; v_requests integer;
BEGIN
  IF (SELECT count(*) FROM public.message_push_queue WHERE message_id = :first_message_id) <> 1 THEN
    RAISE EXCEPTION 'message insert did not create exactly one queue row';
  END IF;
  IF (SELECT count(*) FROM net.requests) <> 1 THEN
    RAISE EXCEPTION 'message insert did not dispatch the first push request';
  END IF;
  IF (SELECT request_headers->>'x-malachite-hook' FROM net.requests ORDER BY id LIMIT 1) <> 'test-hook-secret' THEN
    RAISE EXCEPTION 'database dispatch did not use the Vault hook secret';
  END IF;
  SELECT public.claim_message_push(:first_message_id) INTO v_claim;
  SELECT public.claim_message_push(:first_message_id) INTO v_second_claim;
  IF v_claim IS DISTINCT FROM true OR v_second_claim IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'message push claim must be idempotent';
  END IF;
  UPDATE public.message_push_queue SET processing_at = NULL WHERE message_id = :first_message_id;
  PERFORM private.dispatch_pending_member_message_push();
  SELECT count(*) INTO v_requests FROM net.requests;
  IF v_requests <> 2 THEN RAISE EXCEPTION 'pending message push was not retried'; END IF;
END;
$queue$;

INSERT INTO public.messages(de, a, media_type)
VALUES ('10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'text');
INSERT INTO public.messages(de, a, media_type)
VALUES ('10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'call');

DO $exclusions$
BEGIN
  IF (SELECT count(*) FROM public.message_push_queue) <> 1 THEN
    RAISE EXCEPTION 'self messages or call events must not enqueue member message pushes';
  END IF;
  IF (SELECT count(*) FROM net.requests) <> 2 THEN
    RAISE EXCEPTION 'self messages or call events must not dispatch push requests';
  END IF;
END;
$exclusions$;
