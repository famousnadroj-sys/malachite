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
;

DO $queue$
DECLARE v_claim boolean; v_second_claim boolean; v_requests integer;
BEGIN
  IF (SELECT count(*) FROM public.message_push_queue WHERE message_id = 1) <> 1 THEN
    RAISE EXCEPTION 'message insert did not create exactly one queue row';
  END IF;
  IF (SELECT count(*) FROM net.requests) <> 1 THEN
    RAISE EXCEPTION 'message insert did not dispatch the first push request';
  END IF;
  IF (SELECT request_headers->>'x-malachite-hook' FROM net.requests ORDER BY id LIMIT 1) <> 'test-hook-secret' THEN
    RAISE EXCEPTION 'database dispatch did not use the Vault hook secret';
  END IF;
  SELECT public.claim_message_push(1) INTO v_claim;
  SELECT public.claim_message_push(1) INTO v_second_claim;
  IF v_claim IS DISTINCT FROM true OR v_second_claim IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'message push claim must be idempotent';
  END IF;
  UPDATE public.message_push_queue SET processing_at = NULL WHERE message_id = 1;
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


DO $notification_security$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_class WHERE oid='public.user_notification_push_queue'::regclass AND relrowsecurity
  ) THEN RAISE EXCEPTION 'user notification push queue must have RLS enabled'; END IF;
  IF has_table_privilege('anon','public.user_notification_push_queue','SELECT')
     OR has_table_privilege('authenticated','public.user_notification_push_queue','SELECT') THEN
    RAISE EXCEPTION 'API roles must not read user notification push queue';
  END IF;
  IF has_function_privilege('anon','public.claim_user_notification_push(bigint)','EXECUTE')
     OR has_function_privilege('authenticated','public.claim_user_notification_push(bigint)','EXECUTE') THEN
    RAISE EXCEPTION 'API roles must not claim user notification push queue rows';
  END IF;
  IF NOT has_function_privilege('service_role','public.claim_user_notification_push(bigint)','EXECUTE') THEN
    RAISE EXCEPTION 'service role must be able to claim user notification push queue rows';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname='malachite-member-notification-push-retry') THEN
    RAISE EXCEPTION 'member notification push retry job was not scheduled';
  END IF;
END
$notification_security$;

INSERT INTO public.user_notifications(user_id,kind,title,body)
VALUES ('10000000-0000-4000-8000-000000000002','system_notice','Alerte de test','Une notification importante est disponible.');

DO $notification_queue$
DECLARE v_id bigint; v_claim boolean; v_second_claim boolean; v_requests integer;
BEGIN
  SELECT id INTO v_id FROM public.user_notifications ORDER BY id DESC LIMIT 1;
  IF (SELECT count(*) FROM public.user_notification_push_queue WHERE notification_id=v_id)<>1 THEN
    RAISE EXCEPTION 'user notification insert did not create exactly one Push queue row';
  END IF;
  SELECT count(*) INTO v_requests FROM net.requests;
  IF v_requests<>3 THEN
    RAISE EXCEPTION 'user notification insert did not dispatch the first Push request';
  END IF;
  IF (SELECT request_body->>'action' FROM net.requests ORDER BY id DESC LIMIT 1)<>'notification'
     OR (SELECT (request_body->>'notification_id')::bigint FROM net.requests ORDER BY id DESC LIMIT 1)<>v_id THEN
    RAISE EXCEPTION 'notification Push dispatch payload is incorrect';
  END IF;
  SELECT public.claim_user_notification_push(v_id) INTO v_claim;
  SELECT public.claim_user_notification_push(v_id) INTO v_second_claim;
  IF v_claim IS DISTINCT FROM true OR v_second_claim IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'notification Push claim must be idempotent';
  END IF;
  UPDATE public.user_notification_push_queue SET processing_at=NULL WHERE notification_id=v_id;
  PERFORM private.dispatch_pending_member_notification_push();
  SELECT count(*) INTO v_requests FROM net.requests;
  IF v_requests<>4 THEN
    RAISE EXCEPTION 'pending notification Push was not retried';
  END IF;
END
$notification_queue$;

INSERT INTO public.user_notifications(user_id,kind,title,body)
VALUES ('10000000-0000-4000-8000-000000000002','message_received','Message reçu','Un membre t’a envoyé un message.');

DO $notification_exclusion$
BEGIN
  IF (SELECT count(*) FROM public.user_notification_push_queue)<>1 THEN
    RAISE EXCEPTION 'message_received must not duplicate the dedicated message Push path';
  END IF;
  IF (SELECT count(*) FROM net.requests)<>4 THEN
    RAISE EXCEPTION 'message_received must not dispatch a duplicate generic notification Push';
  END IF;
END
$notification_exclusion$;


INSERT INTO public.stories(id,owner_id,expires_at)
VALUES
  ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001',now()+interval '1 hour'),
  ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001',now()-interval '1 hour');

SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',false);
INSERT INTO public.story_reactions(story_id,reactor_id,emoji)
VALUES
  ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002','❤️'),
  ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000002','🔥');
SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
INSERT INTO public.story_reactions(story_id,reactor_id,emoji)
VALUES ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','👏');

DO $story_notification$
DECLARE v_count integer; v_requests integer;
BEGIN
  SELECT count(*)::integer INTO v_count
  FROM public.user_notifications
  WHERE user_id='10000000-0000-4000-8000-000000000001'
    AND kind='story_reaction'
    AND related_user_id='10000000-0000-4000-8000-000000000002'
    AND announcement_key='story_reaction:20000000-0000-4000-8000-000000000001:10000000-0000-4000-8000-000000000002';
  IF v_count<>1 THEN
    RAISE EXCEPTION 'visible Story reaction must create one owner notification';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.user_notifications
    WHERE user_id='10000000-0000-4000-8000-000000000001'
      AND kind='story_reaction'
      AND action_type='story'
      AND action_id='20000000-0000-4000-8000-000000000001'
  ) THEN
    RAISE EXCEPTION 'Story reaction notification must deep-link to the exact Story';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.user_notifications
    WHERE kind='story_reaction'
      AND announcement_key IN (
        'story_reaction:20000000-0000-4000-8000-000000000002:10000000-0000-4000-8000-000000000002',
        'story_reaction:20000000-0000-4000-8000-000000000001:10000000-0000-4000-8000-000000000001'
      )
  ) THEN
    RAISE EXCEPTION 'expired Stories and self-reactions must not notify the owner';
  END IF;
  IF (SELECT count(*) FROM public.user_notification_push_queue)<>2 THEN
    RAISE EXCEPTION 'Story reaction must enqueue exactly one member Push notification';
  END IF;
  SELECT count(*) INTO v_requests FROM net.requests;
  IF v_requests<>5 THEN
    RAISE EXCEPTION 'Story reaction must dispatch one generic member Push request';
  END IF;
END
$story_notification$;
