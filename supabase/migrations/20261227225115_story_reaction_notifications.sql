-- Allow the new renewal reminder and notify Story owners when a member reacts.
ALTER TABLE public.user_notifications
  DROP CONSTRAINT IF EXISTS user_notifications_kind_check;
ALTER TABLE public.user_notifications
  ADD CONSTRAINT user_notifications_kind_check
  CHECK (kind = ANY (ARRAY[
    'payment_approved'::text,
    'payment_rejected'::text,
    'entitlement_expired'::text,
    'entitlement_renewal_reminder'::text,
    'message_received'::text,
    'announcement'::text,
    'system_alert'::text,
    'promotion'::text,
    'system_notice'::text,
    'story_reaction'::text
  ]));

CREATE OR REPLACE FUNCTION private.notify_story_reaction_owner()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_owner_id uuid;
  v_expires_at timestamptz;
BEGIN
  IF (SELECT auth.uid()) IS NULL OR NEW.reactor_id <> (SELECT auth.uid()) THEN
    RETURN NEW;
  END IF;

  SELECT s.owner_id, s.expires_at
  INTO v_owner_id, v_expires_at
  FROM public.stories s
  WHERE s.id = NEW.story_id;

  IF v_owner_id IS NULL
     OR v_owner_id = NEW.reactor_id
     OR v_expires_at <= pg_catalog.now()
     OR private.is_suspended(v_owner_id)
     OR NOT private.can_view_story(NEW.story_id) THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.user_notifications(
    user_id, kind, category, title, body, announcement_key, related_user_id
  )
  VALUES (
    v_owner_id,
    'story_reaction',
    'alert',
    'Ta Story a reçu une réaction',
    'Un membre a réagi à ta Story. Ouvre Malachite pour voir la réaction.',
    'story_reaction:' || NEW.story_id::text || ':' || NEW.reactor_id::text,
    NEW.reactor_id
  )
  ON CONFLICT (user_id, announcement_key) WHERE announcement_key IS NOT NULL
  DO NOTHING;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'Malachite Story reaction notification failed for story %: %', NEW.story_id, SQLERRM;
  RETURN NEW;
END
$function$;
REVOKE ALL ON FUNCTION private.notify_story_reaction_owner() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_notify_story_reaction_owner ON public.story_reactions;
CREATE TRIGGER trg_notify_story_reaction_owner
AFTER INSERT ON public.story_reactions
FOR EACH ROW EXECUTE FUNCTION private.notify_story_reaction_owner();
