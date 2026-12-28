INSERT INTO auth.users(id,email) VALUES
 ('10000000-0000-0000-0000-000000000001','owner@test.invalid'),
 ('10000000-0000-0000-0000-000000000002','member@test.invalid'),
 ('10000000-0000-0000-0000-000000000003','blocked@test.invalid'),
 ('10000000-0000-0000-0000-000000000004','suspended@test.invalid');
INSERT INTO public.profiles(id,prenom,username) VALUES
 ('10000000-0000-0000-0000-000000000001','Aline','aline'),
 ('10000000-0000-0000-0000-000000000002','Benoit','benoit'),
 ('10000000-0000-0000-0000-000000000003','Chantal','chantal'),
 ('10000000-0000-0000-0000-000000000004','David','david');

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000001',false);
SELECT set_config(
 'test.group_id',
 public.create_chat_group('Voyage ensemble','Organisation du voyage',ARRAY['10000000-0000-0000-0000-000000000002'::uuid])::text,
 false
);
SELECT public.send_chat_group_message(current_setting('test.group_id')::uuid,'Premier message avant acceptation');
DO $helper_scope$
BEGIN
 IF private.is_active_chat_group_member(current_setting('test.group_id')::uuid,'10000000-0000-0000-0000-000000000002') THEN
  RAISE EXCEPTION 'group membership helper must not reveal another user membership';
 END IF;
 IF private.can_read_chat_group(current_setting('test.group_id')::uuid,'10000000-0000-0000-0000-000000000002') THEN
  RAISE EXCEPTION 'group read helper must not reveal another user membership';
 END IF;
 IF private.can_read_chat_group_message((SELECT min(id) FROM public.chat_group_messages),'10000000-0000-0000-0000-000000000002') THEN
  RAISE EXCEPTION 'group message helper must not reveal another user membership';
 END IF;
 IF NOT private.is_active_chat_group_member(current_setting('test.group_id')::uuid,auth.uid()) THEN
  RAISE EXCEPTION 'group owner must retain access to own membership';
 END IF;
END
$helper_scope$;
RESET ROLE;

DO $check$
BEGIN
 IF (SELECT count(*) FROM public.chat_group_members WHERE group_id=current_setting('test.group_id')::uuid AND status='pending')<>1 THEN
  RAISE EXCEPTION 'new group invite must remain pending';
 END IF;
 IF (SELECT count(*) FROM public.user_notifications WHERE kind='group_invitation' AND user_id='10000000-0000-0000-0000-000000000002')<>1 THEN
  RAISE EXCEPTION 'group invitation must create one notification';
 END IF;
END
$check$;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000002',false);
DO $pending$
DECLARE v_count integer;
BEGIN
 SELECT count(*) INTO v_count FROM public.chat_group_messages WHERE group_id=current_setting('test.group_id')::uuid;
 IF v_count<>0 THEN RAISE EXCEPTION 'pending invitee must not read group messages'; END IF;
END
$pending$;
SELECT public.respond_chat_group_invitation(current_setting('test.group_id')::uuid,true);
DO $accepted$
DECLARE v_count integer;
BEGIN
 SELECT count(*) INTO v_count FROM public.chat_group_messages WHERE group_id=current_setting('test.group_id')::uuid;
 IF v_count<>1 THEN RAISE EXCEPTION 'accepted member must read previous group messages'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.chat_group_message_receipts r JOIN public.chat_group_messages m ON m.id=r.message_id
   WHERE m.group_id=current_setting('test.group_id')::uuid AND r.user_id=auth.uid() AND r.read_at IS NOT NULL) THEN
  RAISE EXCEPTION 'acceptance must mark earlier messages read';
 END IF;
END
$accepted$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000001',false);
SELECT public.send_chat_group_message(current_setting('test.group_id')::uuid,'Le départ est samedi.');
RESET ROLE;

DO $message$
BEGIN
 IF (SELECT count(*) FROM public.user_notifications WHERE kind='group_message_received' AND user_id='10000000-0000-0000-0000-000000000002')<>1 THEN
  RAISE EXCEPTION 'new group message must notify each active recipient exactly once';
 END IF;
 IF NOT EXISTS(SELECT 1 FROM public.user_notifications WHERE kind='group_message_received' AND user_id='10000000-0000-0000-0000-000000000002' AND action_type='group' AND action_id=current_setting('test.group_id')) THEN
  RAISE EXCEPTION 'group notification must carry its group deep link';
 END IF;
END
$message$;

INSERT INTO public.chat_group_members(group_id,user_id,role,status,invited_by,joined_at)
VALUES (current_setting('test.group_id')::uuid,'10000000-0000-0000-0000-000000000004','admin','active','10000000-0000-0000-0000-000000000001',now());
INSERT INTO public.suspensions(user_id) VALUES ('10000000-0000-0000-0000-000000000004');

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000004',false);
DO $suspended_group_actor$
DECLARE v_blocked boolean;
BEGIN
 v_blocked:=false;
 BEGIN
  PERFORM public.mark_chat_group_messages_read(current_setting('test.group_id')::uuid,(SELECT max(id) FROM public.chat_group_messages WHERE group_id=current_setting('test.group_id')::uuid));
 EXCEPTION WHEN OTHERS THEN
  IF SQLERRM='account_suspended' THEN v_blocked:=true; ELSE RAISE; END IF;
 END;
 IF NOT v_blocked THEN RAISE EXCEPTION 'suspended member must not mark group messages read'; END IF;

 v_blocked:=false;
 BEGIN
  PERFORM public.leave_chat_group(current_setting('test.group_id')::uuid);
 EXCEPTION WHEN OTHERS THEN
  IF SQLERRM='account_suspended' THEN v_blocked:=true; ELSE RAISE; END IF;
 END;
 IF NOT v_blocked THEN RAISE EXCEPTION 'suspended member must not mutate group membership'; END IF;

 v_blocked:=false;
 BEGIN
  PERFORM public.remove_chat_group_member(current_setting('test.group_id')::uuid,'10000000-0000-0000-0000-000000000002');
 EXCEPTION WHEN OTHERS THEN
  IF SQLERRM='account_suspended' THEN v_blocked:=true; ELSE RAISE; END IF;
 END;
 IF NOT v_blocked THEN RAISE EXCEPTION 'suspended admin must not remove another group member'; END IF;
END
$suspended_group_actor$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000002',false);
SELECT public.mark_chat_group_messages_read(current_setting('test.group_id')::uuid,(SELECT max(id) FROM public.chat_group_messages WHERE group_id=current_setting('test.group_id')::uuid));
SELECT public.leave_chat_group(current_setting('test.group_id')::uuid);
RESET ROLE;

DO $final$
BEGIN
 IF (SELECT status FROM public.chat_group_members WHERE group_id=current_setting('test.group_id')::uuid AND user_id='10000000-0000-0000-0000-000000000002')<>'left' THEN
  RAISE EXCEPTION 'member leave must update membership status';
 END IF;
 IF has_table_privilege('authenticated','public.chat_group_messages','INSERT') OR has_table_privilege('authenticated','public.chat_group_messages','UPDATE') THEN
  RAISE EXCEPTION 'members must not write group messages directly';
 END IF;
 IF has_function_privilege('anon','public.send_chat_group_message(uuid,text,text,text)','EXECUTE') THEN
  RAISE EXCEPTION 'anonymous users must not execute group send RPC';
 END IF;
END
$final$;
