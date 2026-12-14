-- Avoid invoking the admin push Edge Function every minute when there is no pending work.
-- The queue is checked inside PostgreSQL; the authenticated internal webhook is only sent
-- when at least one undelivered payment notification exists.
begin;

do $migration$
declare
  v_job_id bigint;
  v_command text := $command$
    select case
      when exists (
        select 1
        from public.admin_push_queue
        where delivered_at is null
      )
      then net.http_post(
        url := 'https://tscsmemsvgacqioncash.supabase.co/functions/v1/malachite-admin-push',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'x-malachite-hook', (
            select decrypted_secret
            from vault.decrypted_secrets
            where name = 'malachite_push_hook'
          )
        ),
        body := jsonb_build_object('action', 'drain'),
        timeout_milliseconds := 10000
      )
      else null
    end;
  $command$;
begin
  select jobid
    into v_job_id
  from cron.job
  where jobname = 'malachite-admin-payment-push-batch'
    and schedule = '* * * * *'
    and active = true;

  if v_job_id is null then
    raise exception 'Expected active admin payment push cron job was not found';
  end if;

  if (select count(*) from cron.job
      where jobname = 'malachite-admin-payment-push-batch'
        and schedule = '* * * * *'
        and active = true) <> 1 then
    raise exception 'Expected exactly one active admin payment push cron job';
  end if;

  perform cron.alter_job(v_job_id, command := v_command);

  if not exists (
    select 1 from cron.job
    where jobid = v_job_id
      and active = true
      and command = v_command
  ) then
    raise exception 'Admin payment push cron command was not updated';
  end if;
end;
$migration$;

commit;
