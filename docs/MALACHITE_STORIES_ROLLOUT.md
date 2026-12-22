# MALACHITE Stories — staging rollout and owner approval

## Current implementation

- Stories strip is mounted at the top of Messages, above conversations.
- The owner's Story tile is first and includes the add action; member Stories are arranged horizontally with unseen indicators.
- Text, JPEG, PNG, WebP, MP4 and WebM publishing; 400-character caption limit; 10 MB image limit; 15-second browser-side video check and 20 MB video limit.
- Full-screen viewer, progress, previous/next navigation, reactions, private replies through the existing `messages` table, author view list and deletion.
- Stories expire after 24 hours.
- The client uses the staging schema: `stories`, `story_views`, `story_reactions`, and the private `story-media` bucket.
- Audience defaults to mutual Matches. Custom recipients and exclusions are stored in private UUID arrays; ordinary members cannot read those arrays.
- The custom audience picker obtains only mutual-match IDs through `my_story_match_candidates()`.

## Staging environment

- Supabase staging project: `sbawknyxcjslvhknomkd` (`malachite-match-test`).
- Vercel preview project: `malachite-call-preview`.
- Vercel preview hosts are explicitly routed to the staging Supabase project. The production GitHub Pages host continues to use production.
- Vercel Authentication protection is enabled for preview deployments. Visitors must sign in with an account that has access to the Vercel team.
- PWA static cache is bumped to `malachite-static-v320`; the current app core and Stories CSS/JS are included in both the app and install shells.
- Vercel password protection is not enabled because it requires a Pro plan.
- The staging schema, private bucket, RLS, cleanup Edge Function, Vault secrets and five-minute cleanup cron are already installed in the staging project.
- No production tables, buckets, Edge Functions, secrets, Auth settings or payments were changed.

## Database source files

- `supabase/migrations/20261222173821_create_private_stories_and_expiry_cleanup.sql`
- `supabase/migrations/20261222174323_harden_story_audience_column_privacy.sql`
- `supabase/migrations/20261222181509_harden_story_interaction_and_suspension.sql`
- `supabase/migrations/20261222181748_harden_story_media_owner_path.sql`

These migrations describe the isolated staging schema. Do not apply them to production without a separate review, backup/restore readiness check and explicit owner approval.

## Acceptance tests still required

Use at least two real, separate staging accounts for the initial browser test, then add further accounts for all audience cases.

- Confirm the owner can create a text-only Story.
- Confirm image and video uploads, preview, signed media access and deletion.
- Confirm a mutual match can view the default Story.
- Confirm a one-sided like, blocked account and suspended account cannot view or record a view/reaction.
- Confirm exclusions prevent a mutual match from viewing.
- Confirm a custom recipient can view and an unselected account cannot.
- Confirm the author can see view records and unrelated members cannot.
- Confirm reactions and replies work; replies arrive as private messages.
- Confirm expired Stories disappear and the cleanup job deletes both database records and actual Storage objects.
- Confirm account switching, sign-out, reconnect/error handling and mobile/desktop layout.
- Re-run existing messaging, notification, media and call regression tests on Android Chrome and desktop.

## Known validation boundaries

- The 15-second video duration is currently checked in the browser before upload. Storage enforces MIME type and the 20 MB size ceiling but does not inspect media duration. A trusted server-side media probe/transcode step is still required before treating 15 seconds as an unbypassable limit.
- The cleanup cron successfully deleted a synthetic expired image Story and its Storage object. Both rows/objects were confirmed absent afterward, and the synthetic Auth user was removed.
- Staging had no real Auth users at the last audit. Real multi-account browser tests remain outstanding.
- Automated contract tests are not a substitute for the owner's physical Android and desktop tests.

## Release process

1. Keep this PR in draft until automated checks, source/migration consistency and end-to-end staging tests pass.
2. Test the preview on the owner's Android phone and desktop using separate staging accounts.
3. Record and fix any defects, then rerun regression tests.
4. Obtain the owner's explicit approval for the exact release candidate.
5. Only then prepare a separate production migration/deployment request. Do not merge or deploy to production as part of staging validation.
6. Keep a rollback plan; never use dropping tables or deleting media as a rollback shortcut.
