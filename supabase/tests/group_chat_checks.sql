DO $security$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid='public.chat_groups'::regclass AND relrowsecurity)
 OR NOT EXISTS(SELECT 1 FROM pg_class WHERE oid='public.chat_group_members'::regclass AND relrowsecurity)
 OR NOT EXISTS(SELECT 1 FROM pg_class WHERE oid='public.chat_group_messages'::regclass AND relrowsecurity)
 OR NOT EXISTS(SELECT 1 FROM pg_class WHERE oid='public.chat_group_message_receipts'::regclass AND relrowsecurity) THEN
  RAISE EXCEPTION 'group_chat_rls_not_enabled';
 END IF;
 IF has_table_privilege('authenticated','public.chat_groups','INSERT')
 OR has_table_privilege('authenticated','public.chat_group_members','INSERT')
 OR has_table_privilege('authenticated','public.chat_group_messages','INSERT')
 OR has_table_privilege('authenticated','public.chat_group_message_receipts','INSERT') THEN
  RAISE EXCEPTION 'group_chat_direct_writes_must_be_rpc_only';
 END IF;
 IF has_function_privilege('anon','public.create_chat_group(text,text,uuid[])','EXECUTE')
 OR has_function_privilege('anon','public.send_chat_group_message(uuid,text,text,text)','EXECUTE')
 OR NOT has_function_privilege('authenticated','public.create_chat_group(text,text,uuid[])','EXECUTE')
 OR NOT has_function_privilege('authenticated','public.send_chat_group_message(uuid,text,text,text)','EXECUTE') THEN
  RAISE EXCEPTION 'group_chat_rpc_acl_invalid';
 END IF;
 IF (SELECT public FROM storage.buckets WHERE id='group-chat-media') IS DISTINCT FROM false THEN
  RAISE EXCEPTION 'group_media_bucket_must_be_private';
 END IF;
END;
$security$;

SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
SET ROLE authenticated;
SELECT set_config('test.group_id',public.create_chat_group(
 'Les amis de Malachite','Groupe de test sécurisé',
 ARRAY['10000000-0000-4000-8000-000000000002'::uuid,'10000000-0000-4000-8000-000000000003'::uuid]
)::text,false);

DO $owner_view$
DECLARE v_group uuid:=current_setting('test.group_id')::uuid;
BEGIN
 IF (SELECT count(*) FROM public.chat_groups WHERE id=v_group)<>1 THEN
  RAISE EXCEPTION 'group_owner_cannot_read_group';
 END IF;
 IF (SELECT count(*) FROM public.chat_group_members WHERE group_id=v_group)<>3 THEN
  RAISE EXCEPTION 'group_owner_cannot_read_members';
 END IF;
 IF (SELECT count(*) FROM public.chat_group_messages WHERE group_id=v_group)<>0 THEN
  RAISE EXCEPTION 'new_group_should_have_no_messages';
 END IF;
END;
$owner_view$;
RESET ROLE;

DO $invitation_delivery$
DECLARE v_group uuid:=current_setting('test.group_id')::uuid;
BEGIN
 IF (SELECT count(*) FROM public.user_notifications WHERE kind='group_invitation'
   AND action_type='group' AND action_id=v_group::text)<>2 THEN
  RAISE EXCEPTION 'each invitee must receive one group invitation';
 END IF;
 IF (SELECT count(*) FROM public.user_notification_push_queue q
   JOIN public.user_notifications n ON n.id=q.notification_id
   WHERE n.kind='group_invitation' AND n.action_id=v_group::text)<>2 THEN
  RAISE EXCEPTION 'group invitations must enter the generic Push queue';
 END IF;
END;
$invitation_delivery$;

SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',false);
SET ROLE authenticated;
DO $pending_invitee$
DECLARE v_group uuid:=current_setting('test.group_id')::uuid;
BEGIN
 IF (SELECT count(*) FROM public.chat_groups WHERE id=v_group)<>1 THEN
  RAISE EXCEPTION 'pending_invitee_cannot_read_invitation';
 END IF;
 IF (SELECT count(*) FROM public.chat_group_members WHERE group_id=v_group)<>1 THEN
  RAISE EXCEPTION 'pending_invitee_can_read_other_members';
 END IF;
 IF (SELECT count(*) FROM public.chat_group_messages WHERE group_id=v_group)<>0 THEN
  RAISE EXCEPTION 'pending_invitee_can_read_group_messages';
 END IF;
END;
$pending_invitee$;
SELECT public.respond_chat_group_invitation(current_setting('test.group_id')::uuid,true);
SELECT set_config('test.message_id',public.send_chat_group_message(
 current_setting('test.group_id')::uuid,'Bonjour à tous !',null,null
)::text,false);

DO $media_validation$
DECLARE v_group uuid:=current_setting('test.group_id')::uuid;
BEGIN
 BEGIN
  PERFORM public.send_chat_group_message(v_group,'','not-the-group/10000000-0000-4000-8000-000000000002/file.jpg','image');
  RAISE EXCEPTION 'invalid_group_media_path_was_accepted';
 EXCEPTION WHEN OTHERS THEN
  IF SQLERRM<>'group_media_path_invalid' THEN RAISE; END IF;
 END;
END;
$media_validation$;

INSERT INTO storage.objects(bucket_id,name)
VALUES('group-chat-media',current_setting('test.group_id')||'/10000000-0000-4000-8000-000000000002/photo.jpg');
SELECT public.send_chat_group_message(
 current_setting('test.group_id')::uuid,'',
 current_setting('test.group_id')||'/10000000-0000-4000-8000-000000000002/photo.jpg','image'
);
RESET ROLE;

DO $message_fanout$
DECLARE v_group uuid:=current_setting('test.group_id')::uuid;
DECLARE v_message bigint:=current_setting('test.message_id')::bigint;
BEGIN
 IF (SELECT count(*) FROM public.user_notifications WHERE kind='group_message_received'
   AND action_type='group' AND action_id=v_group::text
   AND user_id='10000000-0000-4000-8000-000000000001')<>2 THEN
  RAISE EXCEPTION 'group messages must notify each active member once';
 END IF;
 IF EXISTS(SELECT 1 FROM public.user_notifications WHERE kind='group_message_received'
   AND user_id='10000000-0000-4000-8000-000000000003') THEN
  RAISE EXCEPTION 'pending members must not receive group message notifications';
 END IF;
 IF NOT EXISTS(SELECT 1 FROM public.chat_group_message_receipts
   WHERE message_id=v_message AND user_id='10000000-0000-4000-8000-000000000001' AND read_at IS NULL) THEN
  RAISE EXCEPTION 'active recipients must receive group message receipts';
 END IF;
 IF EXISTS(SELECT 1 FROM public.chat_group_message_receipts WHERE message_id=v_message
   AND user_id='10000000-0000-4000-8000-000000000003') THEN
  RAISE EXCEPTION 'pending members must not receive message receipts';
 END IF;
END;
$message_fanout$;

SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',false);
SET ROLE authenticated;
DO $third_pending$
DECLARE v_group uuid:=current_setting('test.group_id')::uuid;
BEGIN
 IF (SELECT count(*) FROM public.chat_group_messages WHERE group_id=v_group)<>0 THEN
  RAISE EXCEPTION 'pending_third_member_read_messages';
 END IF;
END;
$third_pending$;
SELECT public.respond_chat_group_invitation(current_setting('test.group_id')::uuid,true);
DO $third_active$
DECLARE v_group uuid:=current_setting('test.group_id')::uuid;
BEGIN
 IF (SELECT count(*) FROM public.chat_group_messages WHERE group_id=v_group)<>2 THEN
  RAISE EXCEPTION 'accepted_member_cannot_read_group_history';
 END IF;
 IF (SELECT count(*) FROM storage.objects WHERE bucket_id='group-chat-media')<>1 THEN
  RAISE EXCEPTION 'accepted_member_cannot_read_group_media';
 END IF;
END;
$third_active$;
SELECT public.mark_chat_group_messages_read(
 current_setting('test.group_id')::uuid,
 (SELECT max(id) FROM public.chat_group_messages WHERE group_id=current_setting('test.group_id')::uuid)
);
RESET ROLE;

DO $read_receipts$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.chat_group_message_receipts r
   JOIN public.chat_group_messages m ON m.id=r.message_id
   WHERE m.group_id=current_setting('test.group_id')::uuid
    AND r.user_id='10000000-0000-4000-8000-000000000003' AND r.read_at IS NOT NULL) THEN
  RAISE EXCEPTION 'group_read_receipt_was_not_saved';
 END IF;
END;
$read_receipts$;

SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',false);
SET ROLE authenticated;
DO $member_acl$
BEGIN
 BEGIN
  PERFORM public.remove_chat_group_member(current_setting('test.group_id')::uuid,'10000000-0000-4000-8000-000000000001');
  RAISE EXCEPTION 'ordinary_member_removed_group_owner';
 EXCEPTION WHEN OTHERS THEN
  IF SQLERRM<>'group_member_removal_not_allowed' THEN RAISE; END IF;
 END;
END;
$member_acl$;
SELECT public.leave_chat_group(current_setting('test.group_id')::uuid);
RESET ROLE;

DO $owner_transfer$
BEGIN
 IF (SELECT owner_id FROM public.chat_groups WHERE id=current_setting('test.group_id')::uuid)
    <>'10000000-0000-4000-8000-000000000002'::uuid THEN
  RAISE EXCEPTION 'group_owner_did_not_transfer_on_owner_leave';
 END IF;
END;
$owner_transfer$;

INSERT INTO public.blocages(user_id,cible)
VALUES('10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003');
SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',false);
DO $blocked_invite$
BEGIN
 BEGIN
  PERFORM public.create_chat_group('Groupe bloqué','',ARRAY['10000000-0000-4000-8000-000000000003'::uuid]);
  RAISE EXCEPTION 'blocked_member_was_invited';
 EXCEPTION WHEN OTHERS THEN
  IF SQLERRM<>'group_member_blocked' THEN RAISE; END IF;
 END;
END;
$blocked_invite$;
