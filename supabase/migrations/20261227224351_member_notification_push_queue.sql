-- Deliver member notifications to subscribed devices without duplicating the dedicated message-push path.
CREATE TABLE IF NOT EXISTS public.user_notification_push_queue (
  notification_id bigint PRIMARY KEY REFERENCES public.user_notifications(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  processing_at timestamptz,
  delivered_at timestamptz,
  last_error text
);
ALTER TABLE public.user_notification_push_queue ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.user_notification_push_queue FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.user_notification_push_queue TO service_role;
CREATE INDEX IF NOT EXISTS user_notification_push_queue_pending_idx
  ON public.user_notification_push_queue(created_at) WHERE delivered_at IS NULL;

CREATE OR REPLACE FUNCTION public.claim_user_notification_push(p_notification_id bigint)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE v_count integer;
BEGIN
  UPDATE public.user_notification_push_queue
  SET processing_at = pg_catalog.clock_timestamp(), attempts = attempts + 1
  WHERE notification_id = p_notification_id
    AND delivered_at IS NULL
    AND attempts < 12
    AND (processing_at IS NULL OR processing_at < pg_catalog.clock_timestamp() - interval '10 minutes');
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count > 0;
END
$function$;
REVOKE ALL ON FUNCTION public.claim_user_notification_push(bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_user_notification_push(bigint) TO service_role;

CREATE OR REPLACE FUNCTION private.enqueue_member_notification_push()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE hook_secret text; project_url text;
BEGIN
  IF NEW.kind = 'message_received' THEN
    RETURN NEW;
  END IF;
  INSERT INTO public.user_notification_push_queue(notification_id)
  VALUES (NEW.id)
  ON CONFLICT (notification_id) DO NOTHING;
  SELECT decrypted_secret INTO hook_secret FROM vault.decrypted_secrets WHERE name='malachite_push_hook' LIMIT 1;
  SELECT decrypted_secret INTO project_url FROM vault.decrypted_secrets WHERE name='malachite_push_project_url' LIMIT 1;
  IF hook_secret IS NOT NULL AND length(hook_secret)>0
     AND project_url IS NOT NULL AND length(trim(project_url))>0 THEN
    PERFORM net.http_post(
      url := rtrim(project_url,'/') || '/functions/v1/malachite-message-push',
      headers := jsonb_build_object('Content-Type','application/json','x-malachite-hook',hook_secret),
      body := jsonb_build_object('action','notification','notification_id',NEW.id)
    );
  ELSE
    RAISE WARNING 'Malachite member notification push configuration is incomplete; notification % remains queued.', NEW.id;
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'Malachite member notification push enqueue/dispatch failed for notification %: %', NEW.id, SQLERRM;
  RETURN NEW;
END
$function$;
REVOKE ALL ON FUNCTION private.enqueue_member_notification_push() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_enqueue_member_notification_push ON public.user_notifications;
CREATE TRIGGER trg_enqueue_member_notification_push
AFTER INSERT ON public.user_notifications
FOR EACH ROW EXECUTE FUNCTION private.enqueue_member_notification_push();

CREATE OR REPLACE FUNCTION private.dispatch_pending_member_notification_push()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE hook_secret text; project_url text; queued record;
BEGIN
  SELECT decrypted_secret INTO hook_secret FROM vault.decrypted_secrets WHERE name='malachite_push_hook' LIMIT 1;
  SELECT decrypted_secret INTO project_url FROM vault.decrypted_secrets WHERE name='malachite_push_project_url' LIMIT 1;
  IF hook_secret IS NULL OR length(hook_secret)=0
     OR project_url IS NULL OR length(trim(project_url))=0 THEN RETURN; END IF;
  FOR queued IN
    SELECT notification_id FROM public.user_notification_push_queue
    WHERE delivered_at IS NULL AND attempts < 12
      AND (processing_at IS NULL OR processing_at < pg_catalog.now() - interval '10 minutes')
    ORDER BY created_at ASC LIMIT 30
  LOOP
    BEGIN
      PERFORM net.http_post(
        url := rtrim(project_url,'/') || '/functions/v1/malachite-message-push',
        headers := jsonb_build_object('Content-Type','application/json','x-malachite-hook',hook_secret),
        body := jsonb_build_object('action','notification','notification_id',queued.notification_id)
      );
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'Malachite member notification push retry dispatch failed for notification %: %', queued.notification_id, SQLERRM;
    END;
  END LOOP;
END
$function$;
REVOKE ALL ON FUNCTION private.dispatch_pending_member_notification_push() FROM PUBLIC, anon, authenticated;

DO $migration$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname='malachite-member-notification-push-retry') THEN
    PERFORM cron.schedule(
      'malachite-member-notification-push-retry',
      '* * * * *',
      'select private.dispatch_pending_member_notification_push();'
    );
  END IF;
END
$migration$;
