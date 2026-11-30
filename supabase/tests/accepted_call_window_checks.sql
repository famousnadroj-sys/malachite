begin;
insert into auth.users(id) values
 ('f1000000-0000-4000-8000-000000000001'),
 ('f2000000-0000-4000-8000-000000000002');
insert into public.profiles(id,prenom,username) values
 ('f1000000-0000-4000-8000-000000000001','TestCaller','testcallera'),
 ('f2000000-0000-4000-8000-000000000002','TestCallee','testcalleeb');
insert into public.call_sessions(id,caller_id,callee_id,room,mode,status,expires_at)
values('f3000000-0000-4000-8000-000000000003','f1000000-0000-4000-8000-000000000001','f2000000-0000-4000-8000-000000000002','Malachite-ffffffffffffffffffffffffffffffff','audio','pending',now()+interval '90 seconds');
set local role authenticated;
select set_config('request.jwt.claim.sub','f2000000-0000-4000-8000-000000000002',true);
select (public.update_my_call_session_status('f3000000-0000-4000-8000-000000000003','accepted')).status;
reset role;
do $verify$
begin
 if not exists(select 1 from public.call_sessions where id='f3000000-0000-4000-8000-000000000003' and status='accepted' and expires_at>now()+interval '59 minutes') then
  raise exception 'accepted_call_window_not_extended';
 end if;
end
$verify$;
rollback;
