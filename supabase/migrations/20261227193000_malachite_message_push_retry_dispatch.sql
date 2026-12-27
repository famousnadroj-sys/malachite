-- Durable retry dispatch for staging member-message push.
-- Every request uses this project's own Vault URL and hook secret.
create or replace function private.dispatch_pending_member_message_push()
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  hook_secret text;
  project_url text;
  queued record;
begin
  select decrypted_secret into hook_secret
  from vault.decrypted_secrets where name='malachite_push_hook' limit 1;
  select decrypted_secret into project_url
  from vault.decrypted_secrets where name='malachite_push_project_url' limit 1;
  if hook_secret is null or length(hook_secret)=0
     or project_url is null or length(trim(project_url))=0 then
    return;
  end if;
  for queued in
    select message_id
    from public.message_push_queue
    where delivered_at is null and attempts < 12
      and (processing_at is null or processing_at < now() - interval '10 minutes')
    order by created_at asc
    limit 30
  loop
    begin
      perform net.http_post(
        url := rtrim(project_url,'/') || '/functions/v1/malachite-message-push',
        headers := jsonb_build_object('Content-Type','application/json','x-malachite-hook',hook_secret),
        body := jsonb_build_object('action','message','message_id',queued.message_id)
      );
    exception when others then
      raise warning 'Malachite staging message push retry dispatch failed for message %: %',queued.message_id,SQLERRM;
    end;
  end loop;
end;
$function$;
revoke all on function private.dispatch_pending_member_message_push() from public,anon,authenticated;
do $schedule$
declare existing_job record;
begin
  for existing_job in select jobid from cron.job where jobname='malachite-member-message-push-retry' loop
    perform cron.unschedule(existing_job.jobid);
  end loop;
  perform cron.schedule('malachite-member-message-push-retry','* * * * *','select private.dispatch_pending_member_message_push();');
end;
$schedule$;
