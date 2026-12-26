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
- The username-login Edge Function was deployed as version 16. It now permits browser CORS only from the exact GitHub Pages production origin and the configured Vercel host, rejects other supplied origins, applies the rate limiter to both username-availability checks and password sign-in, and rejects request bodies over 8 KiB.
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

**Migration filename reconciliation:** the repository migration has been renamed to `20261214112745_malachite_user_app_settings_sync.sql`, matching the production ledger. The live functions and ACLs are verified above. The separate Match test project still records three earlier executions of the same settings migration under versions `20261214111110`, `20261214111124`, and `20261214112415`; do not run migration repair, reset, or replay there until that test history is reconciled deliberately.

The production deployment gate now uses source baseline `3b1c427719319a788575333485c8c23438be2988`. The only migration-path difference from the previous baseline was a filename-only rename of the already-applied app-settings migration from `20261214121500` to the production ledger version `20261214112745`; GitHub's comparison confirms zero SQL additions or deletions. A fresh read-only Supabase verification confirmed both settings RPC definitions, their `SECURITY INVOKER` mode, empty search paths, and authenticated-only execution on production and Match test. Any future SQL migration content change still requires another live database audit before publication.

This revalidation does not clear any owner, legal, backup-restore, account-deletion, or physical-device launch blocker. **Verdict remains NO-GO.**


## Revue ciblée des fonctions SECURITY DEFINER — 14 décembre 2026

Les 13 fonctions publiques signalées comme exécutables par `authenticated` ont été relues individuellement depuis `pg_get_functiondef`. Toutes les définitions examinées utilisent un `search_path` vide. Cette revue statique ne remplace pas les tests négatifs avec JWT synthétiques et ne justifie pas une révocation globale.

- `admin_malachite_referrals` et `founder_business_overview` : exigent un utilisateur authentifié et `private.is_admin()` avant de renvoyer des données administratives/financières.
- `est_match` : délègue à `private.est_match`, qui exige une identité Auth, un profil public, une compatibilité de relation et les deux likes réciproques.
- `match_like_quota` : exige `auth.uid()`, refuse les comptes suspendus et ne calcule que le quota du compte courant.
- `match_received_likes` : exige `auth.uid()`, refuse les comptes suspendus et filtre les profils privés, suspendus ou bloqués avant de renvoyer les identifiants visibles.
- `match_relation_compatible_ids` : exige `auth.uid()`, refuse les comptes suspendus et ne renvoie que des profils publics, non suspendus et non bloqués, compatibles avec les préférences de relation.
- `public_status_badges` : exige un utilisateur connecté et ne renvoie que les badges de profils publics (ou du compte courant), hors comptes suspendus/bloqués.
- `save_my_profile` : vérifie que l'identifiant fourni correspond à `auth.uid()`, valide l'âge privé entre 18 et 100 ans et contrôle les formats/champs du profil et de l'avatar.
- `update_my_avatar` : écrit uniquement sur le profil de `auth.uid()`, avec types/version et chemin de fichier strictement validés.
- `update_my_preferences` : écrit uniquement dans les préférences privées du compte courant, avec liste de clés autorisées, bornes d'âge et tailles de listes contrôlées.
- `start_call_session` : exige une identité Auth, vérifie l'éligibilité, les deux profils, le match réciproque, les blocages/suspensions, le fournisseur d'appel et les transitions de session ; l'expiration est calculée côté serveur.
- `update_my_call_session_status` : limite les modifications aux participants de la session, contrôle les statuts et transitions autorisés et revérifie blocages/suspensions.

La fonction publique `get_malachite_referrer_preview(uuid)` reste le seul `SECURITY DEFINER` accessible à `anon`. Sa définition ne renvoie que prénom et nom d'utilisateur pour un profil explicitement public, non suspendu ; les appelants connectés sont aussi filtrés par suspension/blocage. Cette exposition est intentionnelle pour l'aperçu de parrainage ; la conserver avec tests de confidentialité, ne pas la révoquer aveuglément.

Le conseiller signale 15 tables RLS sans politique (niveau INFO). Ces tables internes/opérationnelles restent fermées aux rôles Data API par défaut ; aucune politique permissive n'a été ajoutée. Le conseiller Performance signale 21 index non utilisés (niveau INFO) ; aucun index n'a été supprimé, car plusieurs servent des opérations rares/sécurité et l'historique d'utilisation reste limité. Le conseiller Health ne renvoie aucun finding.

## Renforcement de l'identité anti-abus — Edge Function username-login

La fonction de connexion utilise désormais uniquement l'adresse IP transmise par Cloudflare dans `cf-connecting-ip`. Elle refuse le traitement avec HTTP 503 si cet en-tête manque ou dépasse la taille autorisée ; les en-têtes de transfert contrôlables par l'appelant (`x-real-ip`, `x-forwarded-for`) ne servent plus d'identité de limitation.

- Origine navigateur autorisée : `https://famousnadroj-sys.github.io`, sans wildcard CORS.
- Corps limité à 8 KiB avant parsing.
- Limitation atomique par IP et identifiant de compte via `consume_username_login_attempt(text,text)`.
- La migration `20261214081813_harden_username_login_edge_rate_limits` a été appliquée au projet Match de test ; la fonction de production utilise déjà cette signature.
- Déploiement relu dans Supabase : production `username-login` v16 et Match test `username-login` v4, même empreinte source `b8998f3e…`.
- Dans les deux bases, le RPC de limitation refuse `anon` et `authenticated`, et autorise uniquement `service_role`. Le projet de test conserve aussi l'ancienne surcharge historique, non accessible aux rôles publics.

Le test statique de sécurité vérifie désormais le refus des en-têtes IP non fiables. Le workflow GitHub doit encore terminer les validations de cette révision ; aucun test de connexion avec des identifiants de membre n'a été effectué.

**Aucun de ces contrôles ne clôt les obligations Auth propriétaire, légales, de sauvegarde/restauration, de conservation/suppression ou de test physique. Verdict reste NO-GO.**


## Revalidation — 16 December 2026

A fresh production catalog check found that the browser subscribed to `public.messages`, but that table was not included in the `supabase_realtime` publication. The similarly named `realtime.messages` entry belongs to Supabase's internal Broadcast machinery and does not satisfy the application's Postgres Changes subscription.

- Migration `20261216104208_enable_public_messages_realtime` was applied successfully to production.
- Live catalog read-back confirms `public.messages` is now included in `supabase_realtime`.
- The table still has RLS enabled and its existing two policies; the migration changes publication membership only. No table rows, grants, policies, or message data were changed.
- The bounded polling fallback remains in place (active conversation refresh and inbox polling) so temporary Realtime outages do not strand messages.

Storage was also rechecked. The production project has six buckets: five private buckets and one intentionally public bucket, `malachite-campaign-media`, containing only the three promotional MP4 files (`animation-accueil.mp4`, `presentation.mp4`, `romantique.mp4`). Its public-read setting is required for the public welcome media; its accepted MIME types remain MP4/WebM and its upload limit is 65 MiB. The earlier “zero public buckets” result above is the historical state at the time of that earlier audit, not the current state.

The 16 December Security Advisor recheck returned no Health findings. Remaining warnings are still tracked: 15 RLS-enabled internal tables have no policies (default-deny), 21 indexes have not yet been used in the small current dataset, the referral-preview SECURITY DEFINER is intentionally callable by anon and returns limited public profile fields, 13 authenticated SECURITY DEFINER RPCs require ongoing per-function authorization review, and leaked-password protection remains disabled pending an owner-controlled Auth setting change.

No member rows or credentials were read or modified during this revalidation. Production data volume remains too small to prove behavior under thousands of concurrent users; a synthetic load test and real-device regression test are still required. This revalidation does not clear the legal, backup-restore, account-deletion/retention, Auth-owner, or physical-device launch blockers. **Verdict remains NO-GO for general public launch.**


## Revalidation after owner-scoped settings RPC repair — 16 December 2026 13:20 UTC

A production log review identified repeated HTTP 403 responses from `POST /rest/v1/rpc/update_my_app_settings`. The RPC's original `SECURITY INVOKER` mode attempted to update `public.prives.prefs`, while authenticated clients intentionally had no direct UPDATE grant on that table. Its owner-only RLS policy did not grant the SQL privilege, so the function failed despite the caller being authenticated.

Forward-only migration `20261216131600_secure_owner_app_settings_rpc` was applied to the isolated Match test database and production. It changes only `public.update_my_app_settings(jsonb)` to `SECURITY DEFINER`, retains an empty `search_path`, preserves the existing strict settings key/type/range allowlist, derives the target row exclusively from `auth.uid()`, revokes execution from `PUBLIC` and `anon`, and grants execution only to `authenticated` and `service_role`. Direct UPDATE privileges on `public.prives` remain revoked.

A transaction-scoped synthetic Auth user was used separately on staging and production. Under the `authenticated` role, allowed settings (`text_scale=100`, `data_saver=true`) were successfully persisted by the RPC; an unapproved `admin` key was rejected with the expected validation error. Both test transactions were rolled back. No real member rows or credentials were read or changed. Live catalog read-back confirmed the function owner is `postgres`, `prosecdef=true`, `search_path=""`, and the expected EXECUTE ACL. No matching endpoint calls appeared in the production Edge logs after the migration during the short observation window, so a real browser settings-save test remains outstanding.

The read-only production recheck returned: 30 public tables, all with RLS enabled; zero direct anon SELECT grants on public tables; zero anon/authenticated INSERT grants on `public.paiements`; six Storage buckets, five private and the intentionally public promotional-media bucket; and no Health Advisor findings. Performance Advisor still reports 21 unused-index INFO findings (none removed); Security Advisor reports 15 RLS-enabled/no-policy INFO findings (default-deny), the intentionally public limited referral-preview SECURITY DEFINER, and now 14 authenticated-executable SECURITY DEFINER RPCs (the previous 13 plus this newly hardened owner-scoped settings RPC). Leaked-password protection remains an owner-controlled Auth setting and is not enabled by this change.

The production security audit baseline is now commit `e4291245eeec39f096f96d44e61edc27a105d2d1`, which includes the already-applied settings RPC migration. Any further change under `supabase/migrations` requires another live read-only production audit before publication.

**Verdict remains NO-GO for general public launch.** Real-device settings verification, synthetic concurrency/load testing, backup restore evidence, account deletion/retention approval, legal review, Auth owner action and two-device call testing remain outstanding.


## Revalidation after the discovery-feed index — read-only, 2026-12-18

The only SQL migration added after the previous production audit baseline `e4291245eeec39f096f96d44e61edc27a105d2d1` is `20261218042000_profiles_discovery_order_index.sql`. It creates the B-tree index `public.profiles_created_at_desc_idx` on `profiles(created_at DESC)` to support the newest-profile discovery feed. The migration was applied to production; the Supabase migration ledger records the applied migration under generated version `20261218042416`. A live catalog read-back confirms the index definition.

Read-only production checks after application returned:
- 30 public tables; all 30 have RLS enabled.
- 0 direct `SELECT` grants to `anon` on public tables.
- 0 `INSERT` grants on `public.paiements` to `anon` or `authenticated`.
- Six Storage buckets: five private and the intentionally public `malachite-campaign-media` promotional-media bucket.
- The new discovery-feed index exists with the expected descending `created_at` key.
- Supabase Security Advisor: no critical findings. The warning-level findings remain the documented intentionally public, limited referral-preview SECURITY DEFINER; the reviewed authenticated SECURITY DEFINER RPCs; and leaked-password protection, which remains disabled pending owner-controlled Auth configuration.
- Supabase Performance and Health warning checks returned no findings. No indexes were dropped and no data or Auth settings were changed.

The last-24-hour production API log sample for `/rest/v1/profiles` contained 25 GET requests, all HTTP 200, with average origin time 323.8 ms, p95 781.2 ms, and maximum 918 ms. It also contained 190 HEAD requests (all HTTP 200), 11 OPTIONS (all HTTP 200), and 11 PATCH requests (all HTTP 204). No profile-list GET errors appeared in this sample. This is a small observational sample, not proof of behavior under high concurrency or a guarantee that intermittent client-side/session failures cannot occur.

The deployment audit baseline is advanced to commit `f9a93b5e0ec5466fefaa47ef2ff80f71bab9b780`, which contains the now-applied index migration. Any future change to `supabase/migrations` still blocks production publication until another read-only production audit verifies the live state.

This revalidation does not clear the outstanding owner, Auth, legal, backup-restore, account-deletion/retention, load-test, or physical-device launch blockers. **Verdict remains NO-GO for general public launch.**


## Revalidation après activation des notifications push de messages — 21 décembre 2026

La migration `20261221130000_member_message_push` a été appliquée à la base de production `tscsmemsvgacqioncash`. Le registre Supabase confirme son application sous la version `20261221114044`. L'Edge Function `malachite-message-push` est déployée et active en version 1 ; elle vérifie elle-même le JWT des membres pour l'inscription des appareils et utilise un secret Vault distinct pour les appels internes.

Vérifications de sécurité en lecture seule après migration :
- `message_push_subscriptions` et `message_push_queue` ont toutes deux RLS activé.
- Aucun accès SELECT direct n'est accordé à `anon` ou `authenticated` sur ces deux tables ; le rôle `service_role` conserve l'accès serveur requis.
- `claim_message_push(bigint)` refuse EXECUTE à `anon` et `authenticated`, et l'autorise uniquement à `service_role`.
- Le trigger d'enqueue des messages et le cron de reprise à intervalle d'une minute sont présents.
- Le secret interne est présent dans Vault ; sa valeur n'a pas été lue ni exposée.
- Security, performance et health advisors ont été réexécutés. Aucun finding critique n'a été signalé ; les avertissements déjà documentés restent inchangés.

Les tests CI PostgreSQL 17 du nouveau flux de notifications, les validations JavaScript/Edge Function et le parseur SQL ont réussi. Le flux est isolé des abonnements d'appels ; les messages personnels et événements d'appel ne sont pas envoyés comme notifications de message. Le contenu du message n'est jamais inclus dans la notification push.

La livraison réelle sur appareils n'a pas été simulée avec les appareils des membres : chaque membre doit autoriser les notifications et activer l'option de notification des messages sur son appareil. La vérification de l'inscription et de la réception sur plusieurs appareils reste donc un test terrain à effectuer. Aucun compte membre ni abonnement privé n'a été modifié pendant l'audit.

Cette vérification technique ne lève pas les blocages de lancement général déjà listés plus haut. **Verdict reste NO-GO pour le lancement public général.**


## Revalidation after private Stories rollout — read-only, 2026-12-22 20:41 UTC

Production project `tscsmemsvgacqioncash` was inspected read-only after the four Stories migrations appeared in the production migration ledger. No SQL was changed, no migration was applied, and no member data was modified.

- The production migration ledger contains all four Stories migrations: `create_private_stories_and_expiry_cleanup`, `harden_story_audience_column_privacy`, `harden_story_interaction_and_suspension`, and `harden_story_media_owner_path`.
- The three Stories tables have RLS enabled. Live policies restrict Story reads to the audience, creation/deletion to the owner, and view/reaction writes to the signed-in viewer/reactor when the Story is viewable. Suspended users are rejected by the live policy/function path.
- `private.can_view_story(uuid)` is SECURITY DEFINER with an empty search_path; EXECUTE is denied to anon and allowed to authenticated. `public.my_story_match_candidates()` is denied to anon and allowed to authenticated; `public.verify_story_cleanup_secret(text)` is denied to anon/authenticated and allowed only to service_role.
- The `story-media` bucket is private. Live storage policies scope uploads/deletes to the owner's folder, block suspended uploads, and authorize reads through the matching Story record. The three Story tables currently contain zero rows; no member Story content was inspected.
- All 35 public tables have RLS enabled. There are zero anon SELECT table grants and zero anon/authenticated INSERT grants on `public.paiements`. Payment records were not read or changed.
- Storage now has one public bucket, `malachite-campaign-media`, in addition to private buckets. Its live upload/update/read-metadata policies are admin-only. This is an existing public-media exception and supersedes the earlier 14 December statement that there were zero public buckets; it was not changed during this verification.
- Security Advisor reports no critical finding and health Advisor reports no findings. Existing targeted warnings remain: leaked-password protection is disabled; one anon-callable referral-preview SECURITY DEFINER function and authenticated-callable application SECURITY DEFINER RPCs remain for their documented per-function behavior. No blanket ACL changes were made.
- Performance Advisor identifies two informational unindexed foreign keys on the new Story interaction tables (`story_views.viewer_id`, `story_reactions.reactor_id`) and unused indexes. These are recorded for targeted optimization; no schema/index change was made during this read-only release check.

This revalidation is limited to live database exposure, Story RLS/storage/function ACLs, and Advisor checks. It does not clear the previously documented legal, backup-restore, account-deletion, Auth, or full-launch owner signoffs. **Verdict remains NO-GO for general public launch.**


## Follow-up read-only production security verification — 2026-12-23

A fresh read-only inspection was completed after the Stories RPC migration was applied to production (migration ledger version `20261223090301`, name `create_story_authenticated_rpc`).

- All 35 tables in the exposed `public` schema have Row Level Security enabled.
- No `SELECT` table grants on `public` are assigned to `anon`.
- No `INSERT` grant on `public.paiements` is assigned to `anon` or `authenticated`.
- The seven Storage buckets consist of six private buckets and one intentionally public campaign-media bucket (`malachite-campaign-media)); the story-media bucket is private.
- The deployed `public.create_story` RPC is `SECURITY DEFINER`, has a fixed empty search path, checks `auth.uid()` and suspension, validates audience membership and media ownership, and is executable by `authenticated` but not `anon`. The live function signature and grants were read back directly.
- Supabase security checks completed. Existing warnings remain: leaked-password protection is disabled; one public anonymous referrer-preview SECURITY DEFINER function remains under its previously reviewed narrow behavior; authenticated SECURITY DEFINER RPCs remain subject to per-function review (16 flagged, including the new authenticated-only Stories RPC). These warnings are not treated as a blanket reason to revoke application RPCs.
- Payment intake remains closed. No payment activation or public product launch was performed.

This is a read-only schema, privilege, Storage, migration-ledger and advisor verification. It is not legal, recovery, Auth-configuration, or physical-device signoff. The full-launch verdict remains **NO-GO** until the outstanding owner actions listed above are completed.

Audit baseline: commit `6278ec62917551ee076ff9b9cb3a4581072580e2`. No production SQL migration has changed since this fresh audit.


## Live database re-verification — 23 December 2026

A fresh read-only verification was performed against production project `tscsmemsvgacqioncash` after migration `20261223210704_add_story_actor_foreign_key_indexes` was applied.

- 35 public tables were found; all 35 have RLS enabled.
- No public table grants direct SELECT to `anon`.
- Neither `anon` nor `authenticated` has INSERT on `public.paiements`; payment intake remains closed.
- The only public Storage bucket is `malachite-campaign-media`, which is the intentionally public bucket for public campaign creative. The other six buckets, including profile photos, chat media, payment receipts and Stories media, are private.
- All 17 tables flagged by the no-policy informational lint are deny-by-default: RLS is enabled, there are no policies, and neither `anon` nor `authenticated` has direct SELECT. They are private/internal queues, audit, worker, referral or provider-configuration tables; do not add broad policies.
- All 16 authenticated-executable `SECURITY DEFINER` RPCs inspected have an empty `search_path`; direct EXECUTE is denied to `anon`. They are member/admin application entry points with per-function identity, ownership, match, suspension or admin checks. The advisor warning is not a reason to revoke their authenticated grants.
- `get_malachite_referrer_preview(uuid)` remains intentionally callable by `anon` for the public referral preview. It returns only `prenom` and `username` for non-private, non-suspended profiles; signed-in callers are additionally checked for suspension and blocks. Do not revoke without replacing the public referral preview flow.
- The two new Story actor indexes are present in the live catalog.

The Security Advisor still reports leaked-password protection disabled. The connected Supabase project tools available for this maintenance session do not expose the Auth password-security configuration control. An authorized project owner must enable leaked-password protection in Supabase Dashboard → Authentication → Settings → Password Security. This setting remains an owner action; no password or authentication policy was changed here.

The two Story actor indexes are new and currently appear as unused in the short-term index-usage report. This is expected before traffic exercises the new viewer/reactor lookups; do not remove them based on a zero-usage snapshot.

**Verdict: routine maintenance remains technically gated until the Auth leaked-password protection setting is enabled and the updated verification is reviewed. This does not approve a general public launch.**


## Revalidation ciblée après la séparation ville/commune — 25 décembre 2026

Une vérification en lecture seule du projet de production `tscsmemsvgacqioncash` a été effectuée après l'intégration de la migration de découverte `20261225120000_discover_city_commune_and_locality_index.sql`. Aucun enregistrement, droit, paramètre Auth ou objet n'a été modifié pendant cette vérification.

- La colonne `public.profiles.ville` existe et le RPC `public.save_my_profile(jsonb,jsonb)` enregistre `ville` tout en conservant les validations d'identité et d'âge (18–100 ans), avec `search_path` vide et `SECURITY DEFINER`.
- L'index partiel `profiles_ville_commune_created_at_idx` existe exactement sur `(ville, commune, created_at DESC, id DESC)` pour les profils publics.
- Le contrôle agrégé des profils confirme 7 profils publics avec la ville Lubumbashi, 0 valeur historique « Lubumbashi » encore stockée dans `commune`, et aucune ligne de profil privé dans l'échantillon de production à cette date.
- RLS est activé sur `public.profiles`. La politique de lecture autorise le compte propriétaire ou les profils publics qui ne sont ni bloqués ni suspendus. Les politiques d'écriture restent limitées à l'identifiant Auth courant.
- Le RPC de sauvegarde refuse l'exécution à `anon` et l'autorise à `authenticated`; `public_status_badges()` refuse aussi `anon` et reste réservé aux utilisateurs authentifiés.
- Le registre `supabase_migrations.schema_migrations` ne contient pas de version `20261225120000` dans l'état relu. Le schéma et le code du RPC sont présents et correspondent aux effets attendus, mais ne pas rejouer cette migration automatiquement avant réconciliation de l'historique de migrations.

Cette revalidation couvre les changements SQL de découverte introduits après la base auditée précédente. Elle ne modifie pas le verdict de lancement général du 14 décembre : les validations légales, récupération/restauration, suppression de compte, Auth propriétaire et tests physiques d'appels restent des prérequis distincts. Aucun lancement commercial complet ni activation des paiements n'est autorisé par cette note.


## Read-only revalidation after Business schema rollout — 26 December 2026

This section supersedes the earlier table/bucket counts above where the Business migrations added new public-facing resources. It was prepared from live read-only catalog queries and the Supabase Security, Performance and Health checks. No SQL migration, Auth setting, table row, Storage object, or payment configuration was changed during this revalidation.

### Production schema and API exposure

- The production migration ledger contains the Business schema and hardening migrations through `20261226122443_malachite_business_founder_full_access`; the repository SQL migrations parsed successfully in CI.
- 48 public tables were checked: all 48 have RLS enabled; none has RLS disabled.
- Four Business tables intentionally permit anonymous SELECT for public Business discovery: `business_profiles`, `business_catalog_items`, `business_posts`, and `business_stories`. Their anon grants are column-scoped to public-facing profile/catalog/post/story fields. RLS restricts rows to active, in-term Business accounts; catalog rows must be available, posts published, and stories unexpired.
- No anonymous INSERT, UPDATE, or DELETE table grants were found. The `paiements` table has no INSERT grant for anon or authenticated users; payment intake remains closed.
- Eight Storage buckets exist: seven private and one public. `business-media` is private and has owner-scoped upload/delete/update plus authenticated reads for published Business media and public profile assets. The pre-existing `malachite-campaign-media` bucket remains marked public and contains three objects; its Storage object policies restrict metadata reads, uploads and updates to authenticated admins, but public-bucket downloads are inherently public by object path. It was left unchanged to avoid disrupting existing media; owner review of those three legacy campaign assets remains outstanding.

### Business founder RPC and new SECURITY DEFINER review

- `public.mal_business_create_founder_account(text,text,text)` is SECURITY DEFINER with an explicit restricted search path. EXECUTE is denied to `anon` and granted to `authenticated`; its body requires `auth.uid()` to exist in `private.admins`, validates business type/name/category, and creates or returns only the caller's own founder Business account. It does not accept an arbitrary owner ID.
- The other Business-related SECURITY DEFINER functions introduced/reviewed in this period were checked: `create_story` binds creation and media paths to `auth.uid()` and validates audience membership; `my_story_match_candidates` returns only the signed-in member's reciprocal Matches after block/suspension filtering; `founder_business_overview` requires an authenticated admin.
- The live Supabase linter reports 30 public SECURITY DEFINER functions in total: one anon-executable referral-preview RPC and 17 authenticated-executable application RPCs. The founder RPC is not anon-executable. The existing referral preview and authenticated RPC warnings are retained for per-function review; no blanket revocation was applied.
- The founder admin allowlist contains one row. Production currently has zero Business accounts and zero Business profiles; no account was created during this audit.

### Current advisor results and retained findings

- Security check completed with no critical findings. Warnings remain for disabled leaked-password protection, the intentionally limited anon referral-preview RPC, and authenticated application SECURITY DEFINER RPCs described in the earlier review and above.
- Health check completed with no findings.
- Informational findings include 17 RLS-enabled tables without policies (internal/operational tables intentionally closed by default) and 41 currently unused indexes. No policy or index was changed as part of this audit.
- The public campaign-media bucket with three existing objects is an explicit follow-up item; it is not represented as a private bucket or as anonymous-RLS access.

### Deployment scope

This revalidation supports routine website maintenance only. It does not approve a full public launch, enable payments, alter member data, or clear legal, Auth leaked-password, backup-restore, account-deletion/retention, domain, moderation, or physical-device test requirements. **Verdict remains NO-GO for general public launch.**


## Revalidation ciblée après durcissement du RPC fondateur et indexation Business — 26 décembre 2026

Une vérification en lecture seule a été répétée après la migration de production `20261226123109_malachite_business_founder_search_path_and_fk_indexes`.

- Le RPC `public.mal_business_create_founder_account(text,text,text)` a désormais un `search_path` explicitement vide. Les références aux tables et au schéma Auth sont qualifiées ; `EXECUTE` reste refusé à `anon` et accordé à `authenticated`, avec contrôle obligatoire de `auth.uid()` dans `private.admins`.
- Les sept index couvrant les clés étrangères Business sont présents dans le catalogue. Le contrôle Performance ne signale plus de clé étrangère Business non indexée. Les index récemment créés peuvent apparaître comme inutilisés tant que les tables Business ne reçoivent pas de trafic ; ils ne doivent pas être supprimés sur cette seule base.
- Les contrôles de sécurité précédents restent inchangés : 48/48 tables publiques avec RLS, quatre droits SELECT anon limités aux contenus Business publics et filtrés par leurs politiques RLS, aucun INSERT anon/authenticated sur `public.paiements), huit buckets Storage dont `business-media` privé, et zéro compte/profil Business créé.
- Security Advisor : aucun finding critique ; les avertissements déjà documentés (prévisualisation publique limitée, RPC authentifiés examinés individuellement, protection des mots de passe compromis en attente du propriétaire Auth, tables internes fermées par défaut) restent suivis. Health Advisor : aucun finding.

Aucune ligne de membre, donnée de paiement ou configuration Auth n'a été modifiée. Cette revalidation ne vaut pas test de parcours authentifié sur appareil réel ni approbation du lancement public général.

Base d'audit de déploiement mise à jour : commit `fc941f75cf345eda0e7f006ebe1277fa753109a1`, qui contient la migration d'indexation et le durcissement du RPC vérifiés. Toute modification ultérieure de `supabase/migrations` bloquera de nouveau la publication jusqu'à une nouvelle vérification en lecture seule.
