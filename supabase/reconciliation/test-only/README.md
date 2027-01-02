# Migrations de réconciliation réservées à la recette

Ces fichiers ont été utilisés pour aligner l'environnement de test sur des objets déjà présents en production. Ils sont conservés pour audit et ne doivent pas être exécutés via `supabase db push` sur la production.

- `20261227214440_align_call_session_lifecycle_with_production.sql`
- `20261227221551_align_realtime_publication_with_production.sql`
- `20261227222556_align_entitlement_expiry_notifications_cron.sql`
- `20261227231358_align_profile_city_field_from_existing_migration.sql`

Les migrations de registre de session de prévisualisation propriétaire sont exclues de la branche publique.
