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


## Semantic triage of the 20 unmatched ledger names

This second pass uses only evidence already recorded in the migration reconciliation runbook. It classifies source/effect coverage, not whether a migration is safe to replay.

| Applied ledger name(s) | Current tracked source / evidence | Status |
|---|---|---|
| `202611180003_admin_audit_private_media` | Original historical SQL is not tracked. Reviewed final-state reconstruction exists in `20261126270000_reconcile_admin_audit_and_allowlist_from_live.sql`, with `admin_audit_reconciliation_checks.sql` covering private allowlist access, audit read restrictions, service-role writes, and Auth-user deletion behavior | **Original source gap remains; reconstructed final-state candidate has isolated regression coverage. Full object-by-object equivalence and production restore replay still required** |
| `malachite_support_and_payment_operators` | `20261119100500_support_and_payment_operators.sql`; support/payment operator tables and policies exist | Alias/effect documented; replay safety still unproven |
| `malachite_avatar_and_chat_video_types` | `20261119100600_avatars_and_chat_video.sql`; avatar/chat media fields exist | Alias/effect documented; replay safety still unproven |
| `add_username_login_and_rate_limits`; `secure_username_login_mapping`; `scope_username_login_rate_limit_policy` | Production table state recovered in `20261126205000_reconcile_username_login_tables_from_live.sql`; atomic throttle candidate `20261126210000_atomic_username_login_throttle.sql`; matching Edge source tracked | Consolidated source exists; original historical SQL unavailable; isolated replay still required |
| `preserve_call_url_validation`; `fix_call_validation_after_media_types`; `chat_media_documents_and_video_formats` | Live `public.limite_messages()` recovered in `20261126240000_reconcile_message_media_types_from_live.sql`, with a dedicated regression fixture | Consolidated source/effect documented; isolated replay still required |
| `premium_includes_calls_and_entitlement_notifications` | `202611200004_premium_includes_calls_notifications.sql`; premium expiry fields and notifications exist | Alias/effect documented; replay safety still unproven |
| `malachite_call_policy_performance_indexes` | `202611200005_call_policy_performance_indexes.sql`; call indexes and policies exist | Alias/effect documented; replay safety still unproven |
| `restrict_notification_updates_to_read_state` | `202611200006_restrict_notification_updates.sql`; notification update policy exists | Alias/effect documented; replay safety still unproven |
| `private_payment_receipts_additive` | `20261120140000_private_payment_receipts.sql`; private receipt policies and owner-path constraint exist | Alias/effect documented; replay safety still unproven |
| `enforce_payment_receipt_policy_after_frontend_deploy` | Live private receipt policies and `paiements_receipt_path_owner_check` are present; later policy source is tracked in the candidate | Effect partially evidenced; exact historical source/version mapping remains unproven |
| `malachite_ai_autonomous_operations_foundation` | `20261120220000_ai_autonomous_operations_foundation.sql`; worker/run/HMAC/15-minute cron foundation tracked | Alias/effect documented; replay safety still unproven |
| `enable_scheduled_ai_briefings`; `malachite_ai_autonomous_alerts_v1`; `malachite_ai_review_queue_v1` | Final AI settings/alert/review state reconstructed in `20261126260000_reconcile_ai_alerts_and_review_queue_from_live.sql`, with service-only access | Consolidated source/effect documented; isolated replay still required |
| `instant_admin_payment_push_dispatch`; `send_instant_payment_push_per_submission` | Final queue/subscription tables, trigger, Vault lookup, immediate signed dispatch and fallback cron reconstructed in `20261126250000_reconcile_admin_payment_push_dispatch.sql` | Consolidated source/effect documented; external VAPID key material remains a separate setup dependency |

### Triage outcome

- All 20 unmatched ledger entries now have a documented triage path: aliases/consolidated sources for 19, and a reviewed final-state reconstruction candidate for the twentieth.
- `admin_audit_private_media` remains the one explicit **original historical SQL** gap. Its reconstructed candidate is covered by isolated ACL/deletion regression checks, but this does not prove exact historical equivalence or full restore replay.
- **None of the mappings is a replay authorization.** A production-equivalent isolated restore must prove the complete ordered chain, including idempotency and role grants, before any production cutover.


## Direct production recheck — 29 November 2026 (latest connector read-only)

- Production project status: `ACTIVE_HEALTHY`, PostgreSQL 17.12.
- The live migration ledger now returns **67 rows**, not 66. The latest row is `20261129205015 / harden_profile_privacy_and_referrer_preview`. The previous 66-row snapshot is superseded.
- The live definition of `public.get_malachite_referrer_preview(uuid)` was inspected directly. It remains `SECURITY DEFINER` and executable by anon/authenticated (consistent with the public referral-preview use case), but its current body now filters private profiles, suspended profiles, and (for signed-in visitors) blocked relationships. Its `search_path` is empty. The Security Advisor still flags the SECURITY DEFINER grant; that warning is not by itself proof that the current body leaks those filtered profiles. Keep the function narrowly reviewed; do not revoke its public EXECUTE blindly because anonymous referral capture depends on the public preview contract.
- Production still has six active Edge Functions; `malachite-jaas-token` is absent. Private JaaS calling is therefore not certified and must remain unavailable.
- The latest Security Advisor still reports 13 RLS-enabled/no-policy tables (INFO), one anon-executable SECURITY DEFINER function, nine authenticated-executable SECURITY DEFINER functions, and leaked-password protection disabled. The no-policy findings require privilege context; they do not all establish API exposure.
- No export or isolated restore of the full DB/Auth/Storage set was performed by this check. Backup/restore remains an unmet release gate.
- This was a read-only verification. No production SQL, migration, data, secrets, cron, Edge Function, payment destination, or frontend deployment was changed.

**Decision remains NO-GO for public launch.** This recheck updates live evidence only; it does not authorize merging PR #158 or applying further migrations.


## Recontrôle ciblé des appels en production — 29/11/2026

Lecture directe de la base de production (SQL en lecture seule), après comparaison avec les paragraphes plus anciens de la description de PR #158 :

- `authenticated` : SELECT sur `public.call_sessions` autorisé; INSERT, UPDATE et DELETE refusés.
- `public.update_my_call_session_status(uuid,text)` existe. EXECUTE est accordé à authenticated et refusé à anon.
- `public.start_call_session(uuid,uuid,text,text,timestamptz)` existe, mais sa définition lève systématiquement `secure_call_provider_not_configured`; authenticated n'a pas EXECUTE.
- `public.call_provider_is_enabled()` retourne false.
- `public.call_session_token_eligible(uuid,uuid)` existe, mais EXECUTE n'est accordé ni à anon ni à authenticated; il est appelé côté serveur par la fonction token via le service role.
- La logique du RPC de transition exige un participant, refuse les appels acceptés si le fournisseur privé est désactivé, vérifie suspension/blocage et limite les transitions autorisées.
- L'Edge Function `malachite-jaas-token` reste absente de l'inventaire production; aucun déploiement de cette fonction ni configuration des secrets JaaS n'a été effectué.

**Correction de précision :** les anciennes phrases de la description PR indiquant que le RPC de statut est absent et que authenticated conserve tous les droits DML sur `call_sessions` ne décrivent plus l'état live actuel. Le contrôle ci-dessus les remplace. La décision opérationnelle ne change pas : appels désactivés et privés non certifiés tant que le token issuer, les secrets JaaS et le test réel à deux comptes ne sont pas effectués.

Aucune écriture SQL, migration, modification de secret ou déploiement n'a été réalisé.
