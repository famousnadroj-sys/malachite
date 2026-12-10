# Production database security verification — 2026-12-10

- Project: `tscsmemsvgacqioncash`
- Audited production commit: `789ccbeb0c32f9cd45adfd8325390f834daaff2a`
- Method: read-only SQL and Supabase Security Advisor checks through the connected production project. No rows, accounts, settings, or schema were changed during this verification.

## Verified production state

- All nine required production migrations are present in `supabase_migrations.schema_migrations`:
  - `20261130021109 pause_call_pass_sales_until_jaas_activation_live`
  - `20261130021939 secure_profile_save_rpc_live`
  - `20261130022403 restrict_direct_profile_writes_keep_presence_live`
  - `20261130022853 add_owner_scoped_preferences_rpc_live`
  - `20261130023236 restrict_direct_private_preferences_writes_live`
  - `20261130023828 add_owner_scoped_avatar_rpc_live`
  - `20261201061447 reclose_payment_intake_until_owner_activation`
  - `20261201191112 revoke_direct_call_session_updates`
  - `20261204161205 server_authoritative_call_transitions`
- Row-level security is enabled on `profiles`, `paiements`, and `call_sessions`.
- `anon` and `authenticated` have no direct INSERT or UPDATE table privileges on those three tables. Profile writes and call transitions use owner/participant-scoped server-side RPCs.
- Storage buckets `chat-media`, `photos`, and `profile-photos` all report `public=false`.
- `public.call_provider_is_enabled()` returned `true`.
- The public referrer-preview SECURITY DEFINER function was inspected: it returns only the first name and username for a public, non-suspended profile; it does not return private profile fields.
- Other exposed SECURITY DEFINER RPCs were inspected and retain authentication, owner, participant, or admin checks as appropriate.

## Remaining warnings and limits

- Supabase Security Advisor still reports the leaked-password protection setting as disabled. The current plan does not expose that feature; this audit does not claim it is enabled.
- Security Advisor also reports SECURITY DEFINER RPC warnings. Several are intentional, authenticated wrappers around private functions; they were not blindly revoked because that would break legitimate app operations.
- This was a read-only database security verification, not a complete penetration test or a two-device end-to-end test.
- This report does not certify legal review, domain ownership/recovery, payment-provider integration, or full public-launch readiness.
- The payment intake remains intentionally paused pending owner activation. No payment setting was changed.

## Deployment use

This attestation applies to the database state observed on 2026-12-10. The production deployment workflow checks that no SQL migration has changed since the audited commit before using this attestation for routine website maintenance deployments. Any migration change requires a new live production database verification. A full product launch remains separately gated by explicit launch approval.
