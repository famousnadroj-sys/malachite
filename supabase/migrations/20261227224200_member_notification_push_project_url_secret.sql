-- The project URL is public configuration, not an authentication secret.
-- Keep it in Vault so database-triggered push dispatch does not hard-code an environment URL.
DO $migration$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM vault.secrets WHERE name = 'malachite_push_project_url'
  ) THEN
    PERFORM vault.create_secret(
      'https://tscsmemsvgacqioncash.supabase.co',
      'malachite_push_project_url',
      'Public Supabase project URL used by Malachite member notification push dispatch'
    );
  END IF;
END
$migration$;
