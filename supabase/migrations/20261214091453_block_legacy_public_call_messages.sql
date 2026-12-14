-- Legacy chat call links used the public meet.jit.si service. MALACHITE now
-- creates calls only through authenticated JaaS call_sessions and signed
-- participant tokens. Keep historical messages readable, but prevent new
-- legacy call-link messages from being inserted through the public Data API.
create or replace function private.reject_legacy_public_call_message()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if new.media_type = 'call' then
    raise exception 'legacy_public_call_message_disabled'
      using errcode = '23514';
  end if;
  return new;
end;
$function$;

revoke all on function private.reject_legacy_public_call_message()
  from public, anon, authenticated;

drop trigger if exists reject_legacy_public_call_message on public.messages;
create trigger reject_legacy_public_call_message
before insert on public.messages
for each row
execute function private.reject_legacy_public_call_message();
