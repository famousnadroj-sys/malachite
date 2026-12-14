begin;

do $test$
declare
  v_rejected boolean := false;
begin
  begin
    insert into public.messages(media_type, media_url)
    values ('call', 'https://meet.jit.si/Malachite00000000000000000000');
  exception
    when check_violation then
      v_rejected := true;
  end;

  if not v_rejected then
    raise exception 'test_failed_legacy_public_call_message_was_accepted';
  end if;

  insert into public.messages(media_type, media_url)
  values ('image', '00000000-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000002/photo.png');

  if (select count(*) from public.messages where media_type = 'image') <> 1 then
    raise exception 'test_failed_non_call_message_was_blocked';
  end if;

  if has_function_privilege('anon', 'private.reject_legacy_public_call_message()', 'EXECUTE')
     or has_function_privilege('authenticated', 'private.reject_legacy_public_call_message()', 'EXECUTE') then
    raise exception 'test_failed_trigger_function_is_directly_executable';
  end if;
end
$test$;

rollback;
