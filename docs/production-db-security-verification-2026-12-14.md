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
