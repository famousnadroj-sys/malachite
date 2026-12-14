begin;

-- Server-owned expiry ignores a deliberately stale client clock value.
insert into public.profiles(id) values
 ('20000000-0000-0000-0000-000000000011'),
 ('30000000-0000-0000-0000-000000000011');
insert into public.statuts(user_id,premium_until)
values ('20000000-0000-0000-0000-000000000011',now()+interval '1 day');
insert into public.avis_match(user_id,autre,ok) values
 ('20000000-0000-0000-0000-000000000011','30000000-0000-0000-0000-000000000011',true),
 ('30000000-0000-0000-0000-000000000011','20000000-0000-0000-0000-000000000011',true);
select set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000011',true);
select * from public.start_call_session(
 '10000000-0000-0000-0000-000000000011',
 '30000000-0000-0000-0000-000000000011',
 'Malachite-abcdefabcdefabcdefabcdefabcdefab',
 'audio','2000-01-01T00:00:00Z'::timestamptz
);
do $$
begin
 if not exists(
  select 1 from public.call_sessions
  where id='10000000-0000-0000-0000-000000000011'
    and expires_at>clock_timestamp()+interval '80 seconds'
    and expires_at<clock_timestamp()+interval '95 seconds'
 ) then raise exception 'test_failed_server_owned_expiry'; end if;
end
$$;

-- Callee can accept a pending call; caller's stale expiry cannot overwrite it.
insert into public.call_sessions(id,caller_id,callee_id,room,mode,status,expires_at)
values ('10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001','room-accepted','audio','pending',now()+interval '1 minute');
select set_config('request.jwt.claim.sub','30000000-0000-0000-0000-000000000001',true);
select (public.update_my_call_session_status('10000000-0000-0000-0000-000000000001','accepted')).status;
do $verify$
begin
 if not exists (
   select 1 from public.call_sessions
   where id='10000000-0000-0000-0000-000000000001'
     and status='accepted'
     and expires_at > statement_timestamp() + interval '59 minutes'
     and expires_at < statement_timestamp() + interval '61 minutes'
 ) then
   raise exception 'test_failed_accepted_call_lifetime_not_extended_to_60_minutes';
 end if;
end
$verify$;
select set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000001',true);
select (public.update_my_call_session_status('10000000-0000-0000-0000-000000000001','expired')).status;
do $$
begin
 if (select status from public.call_sessions where id='10000000-0000-0000-0000-000000000001')<>'accepted'
 then raise exception 'test_failed_stale_expiry_overwrote_accepted'; end if;
end
$$;

-- Repeated ended/rejected events are idempotent after a terminal transition.
select (public.update_my_call_session_status('10000000-0000-0000-0000-000000000001','ended')).status;
select (public.update_my_call_session_status('10000000-0000-0000-0000-000000000001','ended')).status;
select (public.update_my_call_session_status('10000000-0000-0000-0000-000000000001','rejected')).status;
do $$
begin
 if (select status from public.call_sessions where id='10000000-0000-0000-0000-000000000001')<>'ended'
 then raise exception 'test_failed_terminal_state_changed'; end if;
end
$$;

-- A premature timeout remains pending and can be retried after the server deadline.
insert into public.call_sessions(id,caller_id,callee_id,room,mode,status,expires_at)
values ('10000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000002','30000000-0000-0000-0000-000000000002','room-early-expiry','audio','pending',now()+interval '1 minute');
select set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000002',true);
select (public.update_my_call_session_status('10000000-0000-0000-0000-000000000002','expired')).status;
do $$
begin
 if (select status from public.call_sessions where id='10000000-0000-0000-0000-000000000002')<>'pending'
 then raise exception 'test_failed_early_expiry_changed_state'; end if;
end
$$;

-- A genuinely expired pending call becomes expired; only the caller may do so.
insert into public.call_sessions(id,caller_id,callee_id,room,mode,status,expires_at)
values ('10000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-000000000003','30000000-0000-0000-0000-000000000003','room-expired','audio','pending',now()-interval '1 second');
select set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000003',true);
select (public.update_my_call_session_status('10000000-0000-0000-0000-000000000003','expired')).status;
do $$
begin
 if (select status from public.call_sessions where id='10000000-0000-0000-0000-000000000003')<>'expired'
 then raise exception 'test_failed_due_expiry_not_recorded'; end if;
end
$$;

-- Rejection remains callee-only and valid while pending.
insert into public.call_sessions(id,caller_id,callee_id,room,mode,status,expires_at)
values ('10000000-0000-0000-0000-000000000004','20000000-0000-0000-0000-000000000004','30000000-0000-0000-0000-000000000004','room-rejected','audio','pending',now()+interval '1 minute');
select set_config('request.jwt.claim.sub','30000000-0000-0000-0000-000000000004',true);
select (public.update_my_call_session_status('10000000-0000-0000-0000-000000000004','rejected')).status;
select (public.update_my_call_session_status('10000000-0000-0000-0000-000000000004','rejected')).status;
do $$
begin
 if (select status from public.call_sessions where id='10000000-0000-0000-0000-000000000004')<>'rejected'
 then raise exception 'test_failed_rejection_not_recorded'; end if;
end
$$;

-- A callee cannot expire and a caller cannot accept.
insert into public.call_sessions(id,caller_id,callee_id,room,mode,status,expires_at)
values ('10000000-0000-0000-0000-000000000005','20000000-0000-0000-0000-000000000005','30000000-0000-0000-0000-000000000005','room-roles','audio','pending',now()-interval '1 second');
select set_config('request.jwt.claim.sub','30000000-0000-0000-0000-000000000005',true);
do $$
begin
 begin
  perform public.update_my_call_session_status('10000000-0000-0000-0000-000000000005','expired');
  raise exception 'test_failed_callee_expired_call';
 exception when others then
  if sqlerrm<>'call_transition_forbidden' then raise; end if;
 end;
end
$$;
select set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000005',true);
do $$
begin
 begin
  perform public.update_my_call_session_status('10000000-0000-0000-0000-000000000005','accepted');
  raise exception 'test_failed_caller_accepted_call';
 exception when others then
  if sqlerrm<>'call_transition_forbidden' then raise; end if;
 end;
end
$$;

-- The callee cannot accept after the server expiry.
select set_config('request.jwt.claim.sub','30000000-0000-0000-0000-000000000005',true);
do $$
begin
 begin
  perform public.update_my_call_session_status('10000000-0000-0000-0000-000000000005','accepted');
  raise exception 'test_failed_expired_call_accepted';
 exception when others then
  if sqlerrm<>'call_session_expired' then raise; end if;
 end;
end
$$;

-- Either participant can cancel a still-ringing pending call.
insert into public.call_sessions(id,caller_id,callee_id,room,mode,status,expires_at)
values ('10000000-0000-0000-0000-000000000006','20000000-0000-0000-0000-000000000006','30000000-0000-0000-0000-000000000006','room-cancel-pending','audio','pending',now()+interval '1 minute');
select set_config('request.jwt.claim.sub','30000000-0000-0000-0000-000000000006',true);
select (public.update_my_call_session_status('10000000-0000-0000-0000-000000000006','ended')).status;
do $$
begin
 if (select status from public.call_sessions where id='10000000-0000-0000-0000-000000000006')<>'ended'
 then raise exception 'test_failed_pending_cancel_not_recorded'; end if;
end
$$;

rollback;
