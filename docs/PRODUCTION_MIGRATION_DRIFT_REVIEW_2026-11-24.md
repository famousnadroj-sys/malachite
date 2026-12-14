# Production migration history reconciliation — 2026-11-24

## Scope

Read-only comparison of the Supabase project's recorded migration history against the SQL migration files currently committed in MALACHITE. No database migrations were applied during this review.

## Observed differences

The production migration history records:

- `20261124122025` — `retire_advertising_surfaces`
- `20261124122733` — `account_deletion_fk_cleanup`

The repository currently contains:

- `20261124120000_account_deletion_fk_cleanup.sql`
- `20261124130000_disable_public_campaign_storage.sql`
- `20261124150000_retire_advertising_surfaces.sql`

These names and versions do not line up one-to-one. In particular, production records the advertising retirement under a different timestamp than the repository file, and production does not list the separate `disable_public_campaign_storage` migration. The production retirement migration may have covered that same bucket/policy work, but migration history alone cannot prove file-content equivalence.

## Verified live state (read-only)

- Campaign table: 0 rows; 0 currently active campaigns.
- Deployed `malachite-ad-creative` Edge Function: ACTIVE with JWT verification enabled, version 6.
- Deployed function source returns HTTP 410 `advertising_generation_disabled` for POST requests. It currently disables both the creative and voiceover actions, not just ad creatives.
- Campaign storage was previously confirmed private with no objects; confirm again before any future storage changes.

## Safety instructions for future database work

1. Do not run `supabase db push`, reset, or bulk migration repair based on filenames alone.
2. Preserve the production migration history as evidence; do not delete or rewrite applied migration records.
3. Compare the SQL effects of the production-applied retirement migration with the repository files using a trusted migration artifact or exact SQL history.
4. If they are equivalent, create a documented reconciliation decision and ensure future fresh environments get the equivalent schema. Do not reapply duplicate DDL to production.
5. If they differ, write a new forward-only corrective migration with explicit guards and review it in isolation first.
6. Verify storage bucket flags and all campaign-related RLS policies in separate read-only queries before and after any approved migration.
7. Keep the separate account-deletion FK migration's actual production version aligned in documentation; do not assume the repository timestamp reflects the applied version.

## Conclusion

The live campaign feature is retired and empty, but migration filenames/history have drifted. The correct next step is a controlled reconciliation, not a blind migration push. This is an operational consistency issue, not proof that the production schema is currently broken.


## Extended ledger comparison — 2026-12-14

A further read-only comparison was performed against the complete production migration ledger and every SQL migration filename on `main`. This comparison uses exact version + normalized migration-name pairs, then separately checks normalized names only.

Observed counts at this check:
- Production ledger: **98** entries.
- Repository: **96** SQL migration files.
- Exact version + name matches: **23**.
- Production entries whose normalized name does not appear in the repository: **38**.
- Repository migration names that do not appear in the production ledger: **34**.
- Repository contains two duplicated normalized migration names under different timestamps: `restrict_direct_config_and_status_mutations` and `limit_public_config_reads_to_payment_operators`.
- A further set of same-name entries have different timestamps between production and repository. The latest three security migrations have been aligned to their recorded production versions; this does not reconcile the historical drift.

This is broader than the two advertising/account-deletion examples in the original review. It indicates substantial historical version/name divergence, and the simple totals (98 versus 96) materially understate the mismatch. It does **not** prove the live schema is missing or incorrectly applying any particular change: the production ledger stores names/versions, not a cryptographic record of the SQL text, and several historical files appear to have been renamed/re-timestamped or consolidated.

### Required handling

- Treat the repository migration directory as **not yet a trustworthy replay of the production migration history**.
- Do not run `supabase db push`, `migration repair`, `db reset`, bulk replay, or manually alter `supabase_migrations.schema_migrations`.
- Do not rename or delete old migration files simply to make the counts look equal.
- For a fresh environment, build a reviewed baseline from a schema-only dump of production plus explicitly documented forward migrations, or reconstruct the historical migration artifacts from trusted backups/CI artifacts. Verify all objects, grants, RLS policies, functions, triggers, buckets and extensions before calling it equivalent.
- Maintain a separate manifest mapping each production ledger version to its repository artifact (or documented missing artifact) and the evidence used to prove equivalence. Resolve one migration at a time; where equivalence cannot be proven, use a reviewed forward-only migration for the intended state, not a fabricated history entry.
- This issue remains an operational release blocker for repeatable disaster recovery and clean environment provisioning.

No production schema, data, or migration ledger was changed during this comparison.


## Addendum — settings migration version mismatch found 2026-12-14

The current production ledger records `20261214112745_malachite_user_app_settings_sync`, while the repository file is named `20261214121500_malachite_user_app_settings_sync.sql`. The live catalog confirms both settings RPCs exist and are SECURITY INVOKER, with empty `search_path`, execution denied to `anon` and allowed to `authenticated`. This confirms the intended live object/ACL state, but does not prove the exact historical SQL artifact is byte-for-byte equivalent to the production-applied migration.

Do not rename the migration, edit the ledger, run `db push`, or replay it as a shortcut. Add this pair to the controlled version-to-artifact manifest and reconcile from trusted SQL/CI artifacts. Until then, the migration history remains a repeatable-provisioning and disaster-recovery blocker, even though the live settings functions are currently present and verified.
