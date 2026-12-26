# Malachite Business — test founder access

Date: 2026-12-26

The isolated Business source is maintained on `feature/business-accounts-foundation` and published at `/business-preview/` by the controlled Pages build.

## Founder demonstration

On the isolated test site, selecting **Créer mon compte professionnel** opens the Business workspace directly in a clearly marked in-memory demonstration mode. It does not require personal-account registration, does not create a business account or merchant profile, and does not create subscriptions, payments, or persistent data.

The demonstration uses no Supabase client for Business operations. Write actions are blocked while demonstration mode is active. The preview build continues to replace production Supabase configuration with the staging project and checks that production project identifiers and keys are absent from the artifact.

This change is limited to the isolated Business preview source. No production application source, production database, payment configuration, or production Business signup behavior is changed by this preview-only update.

## Manual test

1. Open `https://famousnadroj-sys.github.io/malachite/business-preview/`.
2. Select **Créer mon compte professionnel**.
3. Confirm the Business workspace opens directly with the founder demonstration notice.
4. Navigate through the workspace sections; attempt a write action and confirm it is blocked.
5. Confirm the staging banner remains visible and no real account or payment is created.
