-- Route message push through each project's own Vault URL.
-- Production and staging must never share Edge Function endpoints.

create or replace function private.enqueue_member_message_push()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  hook_secret text;
  project_url text;
begin
  if new.de is null or new.a is null or new.de = new.a or new.media_type = 'call' then
    return new;
  end if;
  insert into public.message_push_queue(message_id)
  values (new.id)
  on conflict (message_id) do nothing;
  select decrypted_secret into hook_secret
  from vault.decrypted_secrets
  where name = 'malachite_push_hook'
  limit 1;
  select decrypted_secret into project_url
  from vault.decrypted_secrets
  where name = 'malachite_push_project_url'
  limit 1;
  if hook_secret is not null and length(hook_secret) > 0
     and project_url is not null and length(trim(project_url)) > 0 then
    perform net.http_post(
      url := rtrim(project_url, '/') || '/functions/v1/malachite-message-push',
      headers := jsonb_build_object('Content-Type','application/json','x-malachite-hook',hook_secret),
      body := jsonb_build_object('action','message','message_id',new.id)
    );
  else
    raise warning 'Malachite message push configuration is incomplete; message % remains queued.', new.id;
  end if;
  return new;
exception when others then
  raise warning 'Malachite message push enqueue/dispatch failed for message %: %', new.id, SQLERRM;
  return new;
end;
$function$;
revoke all on function private.enqueue_member_message_push() from public, anon, authenticated;
