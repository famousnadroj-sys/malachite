-- Keep entitlement-expiry notifications running in staging so renewal flows can be validated safely.
-- The production project already has this job; the existence check makes this migration safe in both environments.
DO $migration$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM cron.job
    WHERE jobname = 'malachite-entitlement-expiry-notifications'
  ) THEN
    PERFORM cron.schedule(
      'malachite-entitlement-expiry-notifications',
      '*/5 * * * *',
      'select private.process_expired_entitlements()'
    );
  END IF;
END
$migration$;
