-- Transactional isolation and authorization checks for group calls.
BEGIN;
INSERT INTO auth.users(id,email) VALUES
 ('cccccccc-cccc-4ccc-8ccc-ccccccccccc1','gcall-owner@invalid.test'),
 ('cccccccc-cccc-4ccc-8ccc-ccccccccccc2','gcall-member@invalid.test'),
 ('cccccccc-cccc-4ccc-8ccc-ccccccccccc3','gcall-late@invalid.test');
INSERT INTO public.profiles(id,prenom,username) VALUES
 ('cccccccc-cccc-4ccc-8ccc-ccccccccccc1','Owner','gcall-owner'),
 ('cccccccc-cccc-4ccc-8ccc-ccccccccccc2','Member','gcall-member'),
 ('cccccccc-cccc-4ccc-8ccc-ccccccccccc3','Late','gcall-late');
INSERT INTO public.statuts(user_id,premium_until) VALUES ('cccccccc-cccc-4ccc-8ccc-ccccccccccc1',now()+interval '1 day');
INSERT INTO public.chat_groups(id,owner_id,name,description) VALUES
 ('cccccccc-cccc-4ccc-8ccc-ccccccccccc9','cccccccc-cccc-4ccc-8ccc-ccccccccccc1','Group Call Runtime Test','Temporary');
INSERT INTO public.chat_group_members(group_id,user_id,role,status,invited_by,joined_at) VALUES
 ('cccccccc-cccc-4ccc-8ccc-ccccccccccc9','cccccccc-cccc-4ccc-8ccc-ccccccccccc1','owner','active','cccccccc-cccc-4ccc-8ccc-ccccccccccc1',now()),
 ('cccccccc-cccc-4ccc-8ccc-ccccccccccc9','cccccccc-cccc-4ccc-8ccc-ccccccccccc2','member','active','cccccccc-cccc-4ccc-8ccc-ccccccccccc1',now());

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','cccccccc-cccc-4ccc-8ccc-ccccccccccc1',true);
SELECT public.start_chat_group_call('cccccccc-cccc-4ccc-8ccc-ccccccccccc9','audio');
RESET ROLE;
DO $creator_token$
BEGIN
 IF NOT public.group_call_token_eligible((SELECT id FROM public.chat_group_call_sessions WHERE group_id='cccccccc-cccc-4ccc-8ccc-ccccccccccc9'),'cccccccc-cccc-4ccc-8ccc-ccccccccccc1') THEN
  RAISE EXCEPTION 'creator_group_token_not_eligible_after_start';
 END IF;
 IF NOT EXISTS(SELECT 1 FROM public.user_notifications WHERE user_id='cccccccc-cccc-4ccc-8ccc-ccccccccccc2' AND kind='group_invitation' AND action_type='group' AND action_id='cccccccc-cccc-4ccc-8ccc-ccccccccccc9' AND announcement_key LIKE 'group-call:%') THEN
  RAISE EXCEPTION 'invited_member_did_not_receive_group_call_notification';
 END IF;
 IF EXISTS(SELECT 1 FROM public.user_notifications WHERE user_id='cccccccc-cccc-4ccc-8ccc-ccccccccccc1' AND announcement_key LIKE 'group-call:%') THEN
  RAISE EXCEPTION 'group_call_creator_received_self_invitation';
 END IF;
END
$creator_token$;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','cccccccc-cccc-4ccc-8ccc-ccccccccccc1',true);
DO $one_active$
DECLARE v_error text;
BEGIN
 BEGIN
  PERFORM public.start_chat_group_call('cccccccc-cccc-4ccc-8ccc-ccccccccccc9','video');
  RAISE EXCEPTION 'second_active_group_call_was_allowed';
 EXCEPTION WHEN others THEN
  GET STACKED DIAGNOSTICS v_error=message_text;
  IF v_error<>'group_call_already_active' THEN RAISE; END IF;
 END;
END
$one_active$;

SELECT set_config('request.jwt.claim.sub','cccccccc-cccc-4ccc-8ccc-ccccccccccc2',true);
SELECT public.join_chat_group_call((SELECT id FROM public.chat_group_call_sessions WHERE group_id='cccccccc-cccc-4ccc-8ccc-ccccccccccc9'));
RESET ROLE;
DO $member_token$
BEGIN
 IF NOT public.group_call_token_eligible((SELECT id FROM public.chat_group_call_sessions WHERE group_id='cccccccc-cccc-4ccc-8ccc-ccccccccccc9'),'cccccccc-cccc-4ccc-8ccc-ccccccccccc2') THEN
  RAISE EXCEPTION 'joined_member_group_token_not_eligible';
 END IF;
END
$member_token$;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','cccccccc-cccc-4ccc-8ccc-ccccccccccc2',true);
SELECT public.leave_chat_group_call((SELECT id FROM public.chat_group_call_sessions WHERE group_id='cccccccc-cccc-4ccc-8ccc-ccccccccccc9'));
SELECT public.join_chat_group_call((SELECT id FROM public.chat_group_call_sessions WHERE group_id='cccccccc-cccc-4ccc-8ccc-ccccccccccc9'));
RESET ROLE;
INSERT INTO public.chat_group_members(group_id,user_id,role,status,invited_by,joined_at) VALUES
 ('cccccccc-cccc-4ccc-8ccc-ccccccccccc9','cccccccc-cccc-4ccc-8ccc-ccccccccccc3','member','active','cccccccc-cccc-4ccc-8ccc-ccccccccccc1',now());
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','cccccccc-cccc-4ccc-8ccc-ccccccccccc3',true);
DO $late_member$
DECLARE v_error text;
BEGIN
 BEGIN
  PERFORM public.join_chat_group_call((SELECT id FROM public.chat_group_call_sessions WHERE group_id='cccccccc-cccc-4ccc-8ccc-ccccccccccc9'));
  RAISE EXCEPTION 'late_member_joined_without_invitation';
 EXCEPTION WHEN others THEN
  GET STACKED DIAGNOSTICS v_error=message_text;
  IF v_error<>'group_call_invitation_required' THEN RAISE; END IF;
 END;
END
$late_member$;

SELECT set_config('request.jwt.claim.sub','cccccccc-cccc-4ccc-8ccc-ccccccccccc1',true);
SELECT public.leave_chat_group_call((SELECT id FROM public.chat_group_call_sessions WHERE group_id='cccccccc-cccc-4ccc-8ccc-ccccccccccc9'));
RESET ROLE;
DO $end_check$
DECLARE v_direct_count bigint;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.chat_group_call_sessions WHERE group_id='cccccccc-cccc-4ccc-8ccc-ccccccccccc9' AND status='ended') THEN
  RAISE EXCEPTION 'creator_leave_did_not_end_call';
 END IF;
 IF EXISTS(SELECT 1 FROM public.chat_group_call_participants WHERE group_id='cccccccc-cccc-4ccc-8ccc-ccccccccccc9' AND status='joined') THEN
  RAISE EXCEPTION 'participant_remained_joined';
 END IF;
 SELECT count(*) INTO v_direct_count FROM public.call_sessions;
 IF v_direct_count<>0 THEN RAISE EXCEPTION 'direct_call_sessions_changed_during_group_call_test'; END IF;
 IF public.group_call_token_eligible((SELECT id FROM public.chat_group_call_sessions WHERE group_id='cccccccc-cccc-4ccc-8ccc-ccccccccccc9'),'cccccccc-cccc-4ccc-8ccc-ccccccccccc1') THEN
  RAISE EXCEPTION 'ended_group_call_still_issues_tokens';
 END IF;
END
$end_check$;
RESET ROLE;
ROLLBACK;
