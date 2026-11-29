# Production migration ledger recheck — 29 November 2026

Project: `tscsmemsvgacqioncash` (production), PostgreSQL 17.12.
Branch inspected: `fix/profile-rpc-cutover-main-sync-20261126`.

## Direct inventory

- Production ledger returned by Supabase: **66 rows**.
- Candidate branch migration directory: **120 SQL files**.
- Exact normalized logical-name matches: **46**.
- Production ledger entries without an exact normalized current filename: **20**.
- Branch files without an exact normalized production ledger name: **74**.

Normalization used only to compare names: lowercase, remove the leading numeric filename prefix and `.sql`, replace punctuation with underscores. This is a naming comparison, not a semantic equivalence proof.

## Confirmed version-alias example

Production ledger row:
- version: `20261129195209`
- name: `fail_closed_calls_until_jaas_auth`

Candidate source file:
- `supabase/migrations/20261126140000_fail_closed_calls_until_jaas_auth.sql`

The logical migration name matches although the ledger version differs from the filename prefix by several days. The live call boundary currently matches the fail-closed intent: authenticated has SELECT only on `public.call_sessions`, direct call creation is revoked, and the status RPC/provider configuration exist. This confirms why timestamp-prefix sorting cannot be used as an apply queue. It also means the source filename and applied ledger version need to be recorded as an explicit alias in the release manifest.

## Ledger entries without an exact current filename

| Production version | Applied logical name |
|---|---|
| 20261118105915 | 202611180003_admin_audit_private_media |
| 20261119095954 | malachite_support_and_payment_operators |
| 20261119100008 | malachite_avatar_and_chat_video_types |
| 20261119143509 | add_username_login_and_rate_limits |
| 20261119144611 | secure_username_login_mapping |
| 20261119145039 | scope_username_login_rate_limit_policy |
| 20261119174748 | preserve_call_url_validation |
| 20261119175304 | fix_call_validation_after_media_types |
| 20261119180826 | chat_media_documents_and_video_formats |
| 20261120085213 | premium_includes_calls_and_entitlement_notifications |
| 20261120085709 | malachite_call_policy_performance_indexes |
| 20261120085733 | restrict_notification_updates_to_read_state |
| 20261120195812 | private_payment_receipts_additive |
| 20261120205648 | enforce_payment_receipt_policy_after_frontend_deploy |
| 20261120215420 | malachite_ai_autonomous_operations_foundation |
| 20261120225206 | enable_scheduled_ai_briefings |
| 20261120225514 | malachite_ai_autonomous_alerts_v1 |
| 20261120225718 | malachite_ai_review_queue_v1 |
| 20261121083430 | instant_admin_payment_push_dispatch |
| 20261121083542 | send_instant_payment_push_per_submission |

Some of these have documented replacement or consolidated source files. They are not automatically missing schema changes; each requires source/effect/dependency evidence before being marked reconciled.

## Interpretation of the 74 branch files without an exact ledger name

This set includes a mixture of:
- candidate-only hardening migrations not yet applied;
- historical source files whose effects were superseded by later migrations;
- renamed or consolidated source files;
- migrations whose final live effect must be checked against production.

Therefore **74 is not a pending migration count**. No SQL was applied and no migration was marked applied by this inventory.

## Safe next step

Build a migration manifest with one row per file and these required fields: source filename, logical migration identity, production ledger alias/version, live-object evidence, superseded-by relationship, dependencies/order, replay safety, and isolated-restore test result. Only migrations with complete evidence may enter a production forward-only sequence.

A full replay is still not certified because there is no evidenced off-site DB/Auth/Storage backup and no isolated full restore. Do not replay staging history or apply the branch directory wholesale to production.

## Safety

This was a read-only inventory. No production schema, data, secrets, cron, Edge Functions, payment recipients, or public deployment were changed.
