begin;
do $test$
declare
  v_caller uuid := gen_random_uuid();
  v_callee uuid := gen_random_uuid();
  v_session uuid := gen_random_uuid();
begin
  insert into auth.users(id) values (v_caller),(v_callee);
  insert into public.profiles(id,prenom,username,profile_private)
  values (v_caller,'Call test','ct_'||replace(v_caller::text,'-',''),false),
         (v_callee,'Call target','ct_'||replace(v_callee::text,'-',''),false);
  insert into public.statuts(user_id,premium_until)
  values(v_caller,now()+interval '1 day');

  alter table public.avis_match disable trigger user;
  insert into public.avis_match(user_id,autre,ok)
  values(v_caller,v_callee,true),(v_callee,v_caller,true);
  alter table public.avis_match enable trigger user;

  insert into public.call_sessions(id,caller_id,callee_id,room,mode,status,expires_at)
  values(v_session,v_caller,v_callee,'Malachite-'||replace(v_session::text,'-',''),
         'audio','accepted',now()+interval '30 minutes');

  if not public.call_session_token_eligible(v_session,v_caller) then
    raise exception 'valid_premium_mutual_match_not_eligible';
  end if;

  delete from public.statuts where user_id=v_caller;
  if public.call_session_token_eligible(v_session,v_caller) then
    raise exception 'expired_entitlement_still_eligible';
  end if;

  insert into public.statuts(user_id,premium_until)
  values(v_caller,now()+interval '1 day');
  delete from public.avis_match where user_id=v_callee and autre=v_caller;
  if public.call_session_token_eligible(v_session,v_callee) then
    raise exception 'non_mutual_match_still_eligible';
  end if;
end
$test$;
rollback;
