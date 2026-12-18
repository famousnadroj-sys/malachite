# Production database security verification — 2026-12-18

Project: `tscsmemsvgacqioncash`  
Region: `eu-west-1`  
PostgreSQL: `17.12.0.000`  
Method: read-only production catalog, ACL, RLS, Storage and Supabase Advisor inspection after applying the discovery ordering index migration `20261218042416_profiles_discovery_order_index`.

Migration tree SHA: `dcfad12de6cb9f8ae987bab3a47154bc71a9e82c`

## Live database checks

- Project status: `ACTIVE_HEALTHY`.
- 30 public tables; all 30 have Row Level Security enabled.
- No direct `SELECT` or `INSERT` table privileges for `anon` on public tables.
- Some `authenticated` write grants remain on application tables; these are protected by table-specific RLS policies and are required for normal member actions. They were not globally revoked.
- `public.paiements`: no `INSERT` privilege for `anon` or `authenticated`; authenticated `SELECT` remains constrained by the owner-or-admin RLS policy. Payment intake remains closed.
- Six Storage buckets exist. `chat-media`, `malachite-campaigns`, `payment-receipts`, `photos` and `profile-photos` are private. The only public bucket is `malachite-campaign-media`, restricted to MP4/WebM campaign video content; upload and update policies require administrator status. Member profile, chat and payment media remain in private buckets.

## Discovery feed database change

- The live catalog contains `profiles_created_at_desc_idx` on `public.profiles(created_at DESC)`.
- The matching migration file is `20261218042416_profiles_discovery_order_index.sql`, aligned with the version recorded in `supabase_migrations.schema_migrations`.
- The discovery query sorts newest profiles first and limits the result set. The index is intended to avoid a full-table sort as the member base grows. The current table contains only seven profiles, so PostgreSQL may correctly choose a sequential scan at this small size; no immediate latency reduction is claimed from the index alone.
- All seven current profiles have explicit public visibility and a non-null `created_at` value.

## Advisor results and retained warnings

- Security Advisor: no critical findings.
- Performance Advisor: no warning-level findings.
- Security warnings remain documented:
  - `public.get_malachite_referrer_preview(uuid)` is intentionally callable by anonymous users for referral signup. Its output is limited to public first-name/username fields and its definition applies profile visibility, suspension and block checks.
  - Authenticated `SECURITY DEFINER` application RPCs remain flagged by the generic advisor. Their owner, participant or administrator checks were reviewed individually in the existing production security audit; do not revoke them globally or convert them blindly.
  - Supabase Auth leaked-password protection remains disabled. This audit does not claim it is enabled; an authorized owner must enable it when the project plan supports the feature.
- No payment feature, Auth setting, user record, profile or Storage object was changed during this read-only verification.

## Discovery request telemetry

The available 24-hour sample contained 25 profile-list GET requests, all HTTP 200. Average origin time was 324 ms, p95 was approximately 781 ms and the maximum was 918 ms. No profile-list GET error was present in that sample. This is a limited sample, not proof that intermittent client/network failures never occur; browser-side timeouts and real-device behavior still require testing.

## Remaining launch limitations

This technical verification does not clear the existing general-launch NO-GO:
- leaked-password protection is still disabled;
- legal review and international data-transfer approval remain outstanding for the EU-hosted production project;
- backup restoration and account deletion/retention still require end-to-end evidence;
- real two-device call and browser testing remains outstanding.

Payment intake remains closed. Do not set `MALACHITE_LAUNCH_APPROVED=true` based on this maintenance audit.
