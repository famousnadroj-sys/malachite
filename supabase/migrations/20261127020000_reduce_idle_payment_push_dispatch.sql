-- Keep the direct payment insert trigger immediate, but make the cron worker a
-- low-frequency recovery path. It must not call the Edge Function while idle.
-- Production currently stores the public project URL directly in the cron command;
-- only the hook is in Vault. Do not depend on a project-URL secret that is absent.
select cron.schedule(
  'malachite-admin-payment-push-batch',
  '*/5 * * * *',
  $cron$
    select net.http_post(
      url := 'https://tscsmemsvgacqioncash.supabase.co/functions/v1/malachite-admin-push',
      headers := jsonb_build_object(
        'Content-Type','application/json',
        'x-malachite-hook',(select decrypted_secret from vault.decrypted_secrets where name='malachite_push_hook')
      ),
      body := jsonb_build_object('action','drain')
    )
    where coalesce((select decrypted_secret from vault.decrypted_secrets where name='malachite_push_hook'),'') <> ''
      and exists(select 1 from public.admin_push_queue where delivered_at is null)
      and exists(select 1 from public.admin_push_subscriptions where revoked_at is null);
  $cron$
);
