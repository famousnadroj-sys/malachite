-- Extend the call window only when the callee accepts; ringing remains capped at 90 seconds.
create or replace function private.guard_call_session_update()
returns trigger language plpgsql set search_path=''
as $$
begin
 if new.caller_id<>old.caller_id or new.callee_id<>old.callee_id or new.room<>old.room or new.mode<>old.mode or new.created_at<>old.created_at then raise exception 'call_session_immutable_fields'; end if;
 if old.status in ('rejected','ended','expired') then raise exception 'call_session_closed'; end if;
 if old.status='pending' and new.status not in ('accepted','rejected','ended','expired') then raise exception 'invalid_call_transition'; end if;
 if old.status='accepted' and new.status<>'ended' then raise exception 'invalid_call_transition'; end if;
 if auth.uid()=old.caller_id and new.status in ('accepted','rejected') then raise exception 'only_callee_can_answer'; end if;
 if auth.uid()=old.callee_id and new.status='expired' then raise exception 'callee_cannot_expire_call'; end if;
 if old.status='pending' and new.status='accepted' then
  new.expires_at:=now()+interval '60 minutes';
 elsif new.status in ('ended','rejected','expired') then
  new.ended_at:=now();
 end if;
 return new;
end
$$;
