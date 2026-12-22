# MALACHITE Stories — staging rollout and owner approval

## Scope implemented in this branch

- Stories strip appears at the top of the Messages list, above conversations.
- Own Story tile with a plus action; horizontal member Story row; unseen ring.
- Text, JPEG, PNG, WebP, MP4 and WebM publishing; 500-character text limit; 10 MB image limit; 15-second video check in the browser and 20 MB video limit.
- Full-screen viewer, progress, previous/next navigation, reactions, private replies through the existing `messages` table, author view list and deletion.
- Stories expire after 24 hours. A dedicated private bucket and RLS enforce the author/match/custom-audience boundary, mutual blocks and suspension checks.
- Match audience is the default. Custom audience rows support explicit recipients and exclusions without equating a match with a permanent friendship.

## Important rollout boundary

This branch prepares the schema and frontend but does not apply any database migration, deploy an Edge Function, configure secrets, publish to GitHub Pages, or change payment configuration. Do not run the migration against production without explicit owner approval.

## Staging setup required before end-to-end tests

1. Create/confirm a genuinely isolated staging Supabase project with separate data, storage, secrets and auth users. Do not point the feature preview at production data.
2. Deploy `supabase/functions/malachite-story-cleanup/index.ts` to that staging project.
3. Generate a long random secret and configure it as the Edge Function secret `MALACHITE_STORY_CLEANUP_SECRET`.
4. Store the same value in the staging Vault under `malachite_story_cleanup_hook`, and store the staging project base URL (for example, `https://<staging-project-ref>.supabase.co`) under `malachite_story_cleanup_url`. The migration schedules cleanup only when both Vault values exist; it does not hard-code the production project URL.
5. Apply `supabase/migrations/20261222100000_malachite_private_stories.sql` to staging only.
6. Verify that the `malachite-stories` bucket is private, that its MIME/size limits are correct, and that the `malachite-story-expiry-cleanup` cron job is scheduled.
7. Deploy the feature branch to a private preview that uses only the staging Supabase URL and publishable key.

## Acceptance tests

Use at least four test accounts: author, mutual match, one-sided like and blocked member.

- Confirm the mutual match can view the default Story; one-sided and blocked accounts cannot.
- Confirm an excluded mutual match cannot view a default Story.
- Confirm a custom recipient can view and an unselected account cannot.
- Confirm an expired Story and its media are not readable, including by its author after expiry.
- Confirm an unrelated authenticated account cannot read or sign private media URLs.
- Confirm view records are visible to the author and the individual viewer only.
- Confirm reactions and Story replies work; replies arrive as private messages in the existing conversation.
- Confirm photo upload, text-only Story, 15-second video boundary, 20 MB video limit, 24-hour expiry, deletion and reconnect/error handling.
- Confirm block/unblock, sign-out/account switching and multiple simultaneous accounts do not leak state.
- Re-run all existing messaging, notification, media and call regression tests on Android Chrome and desktop.

## Known validation boundary

The 15-second video duration is checked by the browser before upload. Supabase Storage enforces the MIME type and 20 MB file-size ceiling, but does not inspect media duration. A server-side media probe/transcode step is still required if the 15-second duration must be treated as a hard anti-tampering security boundary.

The cleanup job runs every five minutes once the Edge Function and both secrets are configured. Until that configuration is completed, expired Stories are hidden by RLS but their storage objects are not automatically purged.

## Release process

1. Review and merge the feature PR only after CI passes.
2. Apply the migration and deploy the Edge Function to staging only.
3. Test with real separate staging accounts on the owner's Android phone and desktop.
4. Owner explicitly approves the exact release.
5. Only then prepare a separate production migration/deployment request and obtain explicit approval before applying it.
6. Keep a rollback plan; do not drop Story tables or delete stored objects as a rollback shortcut.
