# Production database security verification — 2026-12-14

Project: `tscsmemsvgacqioncash`  
Region: `eu-west-1`  
Method: read-only production inspection after applying the migration `20261214081117_skip_empty_admin_push_dispatch`.

## Database exposure checks

The production SQL checks returned:

- 30 public tables; all 30 have Row Level Security enabled.
- 0 public tables with a direct `SELECT` grant to `anon`.
- 0 `INSERT` grants on `public.paiements` to either `anon` or `authenticated`.
- 0 public Storage buckets.
- No critical Security Advisor finding. Security, performance and health checks completed.

The payment intake remains closed. No payment offer or payment collection was enabled by this work.

## Security Advisor warnings retained for targeted review

- Leaked-password protection remains disabled in Supabase Auth. The available project connector does not expose the Auth configuration control needed to enable it; an authorized project owner must enable it in the Dashboard.
- One anon-executable `SECURITY DEFINER` function remains: `public.get_malachite_referrer_preview(uuid)`. Its live definition returns only `prenom` and `username` for a profile with `profile_private=false`, excludes suspended profiles, and checks blocks/suspension for signed-in callers. Do not revoke this public preview blindly; preserve the targeted behavior and regression checks.
- Thirteen authenticated-executable `SECURITY DEFINER` RPCs remain flagged. They are application RPCs, not blanket table grants. Do not globally revoke or convert them without a per-function authorization review and negative tests.

## Operations performance correction

The live cron job `malachite-admin-payment-push-batch` remains active at its existing one-minute cadence. The previous command invoked the Edge Function on every tick even when `public.admin_push_queue` was empty. The queue was observed empty during this audit.

Migration `20261214081117_skip_empty_admin_push_dispatch` was applied successfully and the live job was read back. Its command now calls the Edge Function only when at least one row has `delivered_at IS NULL`, and bounds the outbound HTTP request to 10 seconds. The job remains active and retains its existing internal hook authentication. The cron command was verified to contain the empty-queue guard and timeout.

This changes only scheduled dispatch behavior; it does not change table data, RLS, grants, Auth settings, or payment activation.

## Remaining launch blockers (not cleared by this audit)

- Auth leaked-password protection must be enabled by an authorized owner.
- Backup restore must be performed and evidenced in an isolated recovery environment.
- Account deletion and retention must be legally approved and tested end-to-end.
- DRC legal review is required for processing and international data transfers; production Supabase remains in Ireland.
- Signup, age assurance, account recovery, session revocation, moderation, appeals and support procedures require owner decisions and tests.
- Public URL/domain acceptance, operational alerting, quotas, cost limits and rollback procedure remain to be signed off.
- Real device/browser tests remain outstanding, including the two-phone audio/video call test. These are intentionally left to the owner as requested.

**Verdict: NO-GO for general public launch.** This read-only audit and the cron optimization do not constitute legal, recovery, or physical-device signoff. Do not set `MALACHITE_LAUNCH_APPROVED=true`.

## Additional authentication hardening — 2026-12-14

After the initial read-only audit, a targeted weakness was found in the username login Edge Function: it emitted wildcard CORS headers and the username availability check had no shared rate limiter. The following correction was applied:

- Migration `20261214081813_harden_username_login_edge_rate_limits` adds a username hash to the existing attempts table, indexes IP/username time windows, and installs an atomic rate-limit RPC.
- The RPC serializes concurrent attempts by IP and username, caps each IP at 40 attempts and each normalized username at 20 attempts per 15-minute window, and removes attempt rows older than 24 hours.
- The RPC is executable only by `service_role`; a live privilege query confirmed `anon=false`, `authenticated=false`, `service_role=true`.
- The username-login Edge Function was deployed as version 14. It now permits browser CORS only from the exact GitHub Pages production origin and the configured Vercel host, rejects other supplied origins, applies the rate limiter to both username-availability checks and password sign-in, and rejects request bodies over 8 KiB.
- The deployed function source was read back and its version/hash verified. The database migration is present in the production migration ledger.

This is source/deployment/ACL verification, not a live browser authentication test. No member credentials were used and no account state was changed.

## Additional private-schema hardening — 2026-12-14

A deeper function-ACL review found that authenticated users could directly execute `private.is_suspended(uuid)` with an arbitrary account UUID. Although application call paths already used it for server-side enforcement, this exposed a direct suspension-status probe if the private schema were made available through an API surface.

Migration `20261214082218_restrict_direct_suspension_status_probe` now revokes direct EXECUTE from `PUBLIC`, `anon` and `authenticated`. Trusted `SECURITY DEFINER` application functions continue to call it as the function owner. The change does not expose or modify suspension records. The post-migration privilege check confirmed direct execution is denied to both public roles; the existing public call, profile and moderation wrappers retain their owner-context checks.

- Migration `20261214090009_index_username_login_attempt_cleanup` adds a dedicated `attempted_at` index so the 24-hour rate-limit cleanup remains bounded as the login-attempt table grows. The index was verified in the live production catalog; the table currently contains only a handful of rows.
- Six additional authenticated/internal Edge Function entry points now use a shared streaming request-body cap (4–64 KiB by endpoint) rather than unbounded `req.json()`/`req.text()` buffering. The HMAC worker's 8 KiB cap matches its database-side verifier. All six deployments were completed and read back from Supabase: `malachite-jaas-token` v16, `malachite-call-push` v8, `admin-user-moderation` v10, `malachite-admin-push` v11, `malachite-ai-manager` v29 and `malachite-ai-worker` v19. The shared helper was present in each deployment. The live HTTPS smoke test passed for exact-origin CORS preflights and oversized-body rejection on the unauthenticated testable endpoints; no member credentials or account data were used.

## Final automated verification — 14 December 2026

- The production website and isolated Match preview were published successfully from commit `4c4396c87636b69940ea6139d6c8e8ec241c94f3`. The latest validation workflow (14 jobs), production/preview deployment, and live Pages verification all completed successfully for that commit.
- All 13 repository validation jobs completed successfully, including JavaScript validation, Deno type-checking, bounded-body unit tests, SQL parsing, account-deletion FK fixture, private profile/photo access, age enforcement, call session expiry/transition, call suspension, participant access, entitlement visibility/expiry and payment-intake pause.
- The public HTTPS verification passed against the deployed GitHub Pages artifact. It confirmed production assets, Supabase project isolation, service-worker cache marker, JaaS call entry points, preview isolation and required static resources.
- A second live HTTPS smoke test passed against six Edge Function CORS preflights (production origin accepted; untrusted origin rejected) and the 8 KiB body caps on username login, admin push and the HMAC worker.
- Production Supabase Security Advisor still reports no critical findings and the project health check reports no issues. The remaining warnings are documented and intentional/owner-action items: compromised-password protection is not enabled, and the referral preview is intentionally callable by anon but returns only limited fields for profiles explicitly marked public. Authenticated SECURITY DEFINER RPCs remain guarded by per-function authorization checks; they were not revoked globally.
- This is technical verification only. It does not constitute legal approval, backup restoration proof, account-deletion/retention signoff, Auth configuration signoff, custom-domain approval or physical two-device call verification.


## Legacy public call-link closure — 14 December 2026

A source-to-database review found that the legacy `public.messages` insert trigger still accepted new rows with `media_type='call'` when the URL matched the old public `meet.jit.si` room pattern. The current call implementation uses authenticated JaaS sessions and does not create chat call-link messages; the chat renderer already displays historical legacy call rows as unavailable text, not as a clickable link.

Forward-only migration `block_legacy_public_call_messages` was applied to production. It adds a `BEFORE INSERT` trigger that rejects new `media_type='call'` rows with SQLSTATE `23514`, while leaving historical rows and ordinary image/audio/video/document messages untouched. The trigger helper is not directly executable by `anon` or `authenticated`.

Live catalog verification confirmed:
- trigger installed on `public.messages`;
- function definition contains the rejection and empty `search_path`;
- direct EXECUTE is denied to anon and authenticated;
- two historical rows of the legacy call type remain unchanged (no data deletion).

An isolated PostgreSQL 17 CI fixture and assertion were added to verify rejection of new legacy call rows, acceptance of an ordinary media row, and denial of direct function execution. CI must pass before treating the repository change as fully validated.


## Revalidation after the December 14 integration — read-only, 2026-12-14 11:51 UTC

The production migration ledger and live PostgreSQL catalog were rechecked after the two post-audit migration changes present in commit `b7bf48e0c5d77821fbbed2fc4700b4172998a14b`.

- The production migration ledger contains `20261214102929_grant_authenticated_execute_private_is_suspended_for_rls` and `20261214112745_malachite_user_app_settings_sync`.
- `private.is_suspended(uuid)`: direct execution is false for `anon`, true for `authenticated` (needed by the authenticated profile RLS policy), and true for the function owner.
- Both settings RPCs exist. `get_my_app_settings()` and `update_my_app_settings(jsonb)` are SECURITY INVOKER, have an empty `search_path`, deny execution to `anon`, and allow execution to `authenticated`.
- The settings are stored in the existing private profile preferences; no separate `public.user_app_settings` table is expected.
- Rechecked: 0 public tables with RLS disabled and 0 public Storage buckets.
- No member rows were read or changed. No migration, data mutation, Auth setting, or production configuration was executed during this revalidation.

**Migration filename note:** the repository currently names the settings migration file `20261214121500_malachite_user_app_settings_sync.sql`, while the production ledger records the applied migration version as `20261214112745`. The live functions and ACLs are verified above, but this version-name mismatch remains a migration-history reconciliation item. Do not run `supabase db push`, migration repair, reset, or replay until the migration manifest is reconciled deliberately.

The previous CI gate compared all migrations against the earlier audited commit `6f9d9aa2861a943e56d3ecaffa7758274110f5e1`, so it rejected already-applied and now reverified migration changes. The new audited source baseline is `b7bf48e0c5d77821fbbed2fc4700b4172998a14b`; subsequent SQL migration changes will still fail the deployment gate until a fresh live read-only audit is recorded.

This revalidation does not clear any owner, legal, backup-restore, account-deletion, or physical-device launch blocker. **Verdict remains NO-GO.**
