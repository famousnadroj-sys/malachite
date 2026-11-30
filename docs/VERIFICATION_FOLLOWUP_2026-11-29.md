# Malachite — verification follow-up (29 November 2026)

Scope: read-only checks of production Supabase, staging Supabase, and draft PR #158 at commit `cce20453169bb28a424ca12da13972490ce4278f`. This note records evidence and does not authorize deployment.

## GitHub candidate

- PR #158 remains open and draft, targeting `main`.
- Candidate commit checked: `cce20453169bb28a424ca12da13972490ce4278f`.
- Four GitHub Actions workflows completed successfully on this exact commit: validation (run 2516), release integration contract (975), live Pages verification (870), and isolated Match PostgreSQL runtime (1288).
- The candidate's `app-core.js` now removes the four admin-only scripts from the initial static HTML payload and loads them sequentially only after the authenticated admin path is entered. This reduces startup downloads for ordinary members; it is not a measured Android performance result.
- The Pages workflow is a verification workflow. It does not mean this draft branch has been deployed to the public production site.

## Production / staging call boundary

Read-only catalog and Vault checks returned:

| Item | Production | Staging |
|---|---|---|
| Migration ledger rows | 65 | 126 |
| Direct `authenticated` grants on `public.call_sessions` | SELECT, INSERT, UPDATE, DELETE | SELECT only |
| `public.update_my_call_session_status` exists | No | Present in candidate schema |
| JaaS token Edge Function | Not deployed | `malachite-jaas-token` deployed |
| JaaS Vault secrets (`JAAS_APP_ID`, `JAAS_API_KEY_ID`, `JAAS_PRIVATE_KEY`) | None found | None found |

The migration histories have no shared version at the observed boundary. Do not replay staging migrations wholesale into production. The production direct-DML grants on `call_sessions` and missing authenticated JaaS token path remain release blockers. The candidate deliberately fails closed until the provider is configured; calls must remain unavailable rather than falling back to public Jitsi rooms.

## Staging advisor findings

The staging Security Advisor snapshot on 29 November reported:
- 15 RLS-enabled tables without policies;
- 1 extension-in-public warning (`pg_net`);
- 1 anon-executable SECURITY DEFINER warning for `public.get_malachite_referrer_preview(uuid)`;
- 27 authenticated-executable SECURITY DEFINER function warnings.

These are advisor findings, not proof that each object is exploitable. Each function and table needs a grant/body/policy review; some no-policy tables are intentionally private and should remain inaccessible through API roles. Do not apply blanket revokes or create blanket policies to silence the advisor.

The staging Performance Advisor listed 21 unused-index findings. Do not drop indexes from a point-in-time advisor report: infrequent security, payment, or administrative paths may depend on them.

## Backup / restore gate

The existing backup runbook remains PREPARED, NOT EXECUTED. No complete production DB + Auth + Storage export, encrypted off-site copy, or isolated full restore has been evidenced. The logical CLI database dump alone is not a complete Malachite recovery set; Auth recovery and all six Storage buckets/object bytes require separate supported recovery procedures and verification.

## Required next actions

1. Obtain a complete recoverable production backup and prove an isolated restore, including Auth and Storage.
2. Prepare a production-specific forward-only migration after comparing the live schema and candidate dependencies. Do not replay staging migration history.
3. Apply the coordinated call ACL/RPC cutover only after backup and frontend compatibility checks; keep the provider switch OFF until JaaS secrets are securely configured and two-account token/room tests pass.
4. Re-review each externally executable SECURITY DEFINER function and no-policy table against effective grants, function bodies, RLS and actual call sites. Do not blanket-revoke.
5. Run two-device Android tests for sign-in, discovery, profile privacy, messages/media, notifications, calls, and payment submission/approval with test accounts and no real transfer.
6. Measure cold start, warm start and tab-switch timing on real devices before claiming a performance improvement.

## Change safety

No production SQL, data, Auth configuration, Storage configuration, payment settings, JaaS secrets, cron jobs, or public deployment were changed by this verification. No PR merge was performed.


## Production advisor recheck — 29 November 2026, 10:22 UTC

A fresh read-only production Supabase Advisor run returned:

- 12 RLS-enabled tables without policies (INFO).
- 1 anon-executable SECURITY DEFINER warning: `public.get_malachite_referrer_preview(uuid)`.
- 9 authenticated-executable SECURITY DEFINER warnings: admin referrals, founder business/finance summaries, referrer preview, Match wrappers, and `start_call_session`.
- Leaked-password protection disabled (WARN).
- 18 unused-index findings (INFO).

The no-policy objects include private/internal admin, finance, Match and AI tables, as well as admin push and campaign/AI tables in `public`. The advisor result alone does not establish exposure; effective grants and function/table access paths must be checked. The candidate includes specific restrictions for private function execution and admin RPC access, but production has not received them.

The 9 SECURITY DEFINER warnings must be reviewed against function bodies and authorization checks. Some are intentionally callable by authenticated members but return only the caller's permitted projection; the advisor does not inspect business-level authorization. In particular, do not remove EXECUTE from the member-facing Match functions without replacing their access path.

Leaked-password protection is an Auth configuration gate. No plan, billing, or Auth setting was changed. Confirm current plan support and enablement options with the owner before changing configuration.

The 18 unused-index findings are not a basis for index deletion. Keep them until representative traffic and query plans establish that removal is safe.

## Staging call switch — 29 November 2026

A read-only staging query confirms one row in `private.call_provider_config`, `enabled=false`, and the expected call-status and token-eligibility RPCs exist. The token Edge Function is deployed. This confirms the candidate is fail-closed in staging; it does not establish that JaaS credentials exist or that a real two-participant JaaS room has been tested.


## CI recheck — 29 November 2026, commit `c043702`

All four workflows have now completed successfully on the exact current candidate HEAD `c043702021a36cd3269704494651f30ac3143eb9`:

- Malachite validation run 2520: success (30/30 jobs, including profile privacy/age, calls, chat media, deletion references, ACLs, payment intake, and AI worker replay checks).
- Release integration contract run 979: success.
- Live Pages verification run 874: success; this checks the currently served Pages site and does not deploy the candidate branch.
- Match isolated PostgreSQL runtime run 1292: success.

These results establish passing automated repository checks for this candidate commit only. They do not prove a production database migration, a complete backup/restore, a working JaaS room, Android device performance, or public deployment. PR #158 remains draft and unmerged.


## Revue production ciblée et durcissements appliqués — 30 novembre 2026, 02:10 UTC

Les changements ci-dessous ont été appliqués au projet de production `tscsmemsvgacqioncash` via des migrations SQL enregistrées, après comparaison avec les définitions candidates et vérification de leurs effets. Ils ne modifient aucun numéro de paiement, secret, compte de réception, ligne de paiement, profil utilisateur ou statut Premium.

1. **Fonction Premium** — `public.est_premium(uuid)` utilise désormais `SECURITY DEFINER`, un `search_path` vide et une référence explicite à `public.statuts`. Comparaison des résultats avant/après sur les 10 comptes Auth : résultats identiques. Les droits EXECUTE restent refusés à anon et authenticated.
2. **Résumé financier historique** — EXECUTE révoqué pour PUBLIC, anon et authenticated; conservé pour `service_role`. Le tableau fondateur actuel appelle `founder_business_overview`, pas cette ancienne RPC. Vérification ACL : service_role=true, authenticated=false, anon=false.
3. **Campagnes sponsorisées retirées** — tous les privilèges API de `public.campagnes` révoqués. RLS reste activé sans policy; anon/authenticated n'ont plus SELECT/INSERT/UPDATE/DELETE. Les deux buckets de campagne sont privés et vides. Aucun objet ni bucket n'a été supprimé.
4. **Écritures de paiements** — UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER et les privilèges UPDATE par colonne ont été révoqués pour les rôles navigateur. SELECT et INSERT authentifiés sont conservés afin de ne pas interrompre les déclarations manuelles de paiement. Anon ne peut pas insérer. Un test transactionnel en rôle authenticated confirme qu'un non-admin est refusé par la RPC de revue et qu'une mise à jour directe est refusée. Aucun paiement n'a été modifié.

Les quatre migrations live sont enregistrées dans le ledger production sous les noms `harden_est_premium_search_path_live`, `restrict_legacy_founder_finance_summary_live`, `revoke_retired_campaign_table_access_live` et `restrict_direct_payment_updates_live`.

### Ce qui reste bloquant

- Les privilèges directs d'écriture sur `profiles` et `prives` restent trop larges en production; `save_my_profile` y est encore SECURITY INVOKER. Le candidat contient le RPC SECURITY DEFINER validé en staging, mais la bascule complète n'est pas appliquée en production.
- Le cutover global des profils/appels/paiements dépend d'une restauration complète et vérifiée de la base, Auth et des six buckets Storage. Aucun export complet ni exercice de restauration n'est disponible dans les outils connectés.
- Les historiques de migrations production et staging divergent; il faut une migration de production fondée sur un état restauré, pas un replay aveugle de staging.
- Les appels privés restent désactivés : JaaS token issuer absent en production, secrets JaaS absents, aucun test réel à deux comptes.
- La protection des mots de passe compromis reste désactivée dans Auth.
- Le flux de soumission manuelle des paiements reste ouvert. Ne pas changer les coordonnées de réception ni mettre en pause l'intake avant confirmation du compte/SIM de réception dédié.

**Décision au 30 novembre 2026 : NO-GO pour annoncer le site prêt au lancement public.** Le dernier candidat `016d4275c6c03b5e695cfb4965b929e9a7ff230a` a passé validation Malachite, Match PostgreSQL isolé, Pages live et contrat d'intégration. PR #158 reste draft/non fusionnée; le contrôle Pages vérifie le site actuellement servi et ne déploie pas la branche candidate. Aucune publication frontend ni fusion de PR n'a été effectuée.


### Appels payants — verrouillage de la vente en production, 30 novembre 2026

Le fournisseur privé reste désactivé (`public.call_provider_is_enabled() = false`) et le RPC de création d'appel est indisponible aux rôles navigateur. La politique de dépôt des paiements autorisait toutefois encore l'offre `Appels`, et la fonction d'administration pouvait valider un nouveau pass. Cela aurait permis d'accepter de nouveaux paiements pour une fonctionnalité temporairement indisponible.

Mesure appliquée : trigger serveur `private.guard_call_pass_activation()` sur INSERT et UPDATE des colonnes `offre`/`statut` de `public.paiements`. Tant que le fournisseur privé est désactivé, toute nouvelle déclaration `Appels` et toute validation d'un pass `Appels` sont rejetées avec SQLSTATE 55000 / `secure_call_provider_not_configured`. La fonction trigger n'est pas exécutable directement par les rôles navigateur.

Test transactionnel en rôle `authenticated` : tentative d'insertion d'une déclaration Appels rejetée avec le message attendu; transaction annulée. Les deux anciens paiements Appels déjà validés ont été comptés avant/après et sont restés inchangés. Aucun remboursement, statut historique, montant ou entitlement n'a été modifié. Les offres Premium et Boost et les déclarations manuelles correspondantes ne sont pas visées par ce trigger.


### Protection anti-rejeu du worker IA — activée en production, 30 novembre 2026

Le contrôle read-only du cron actif `malachite-ai-ops-worker` a confirmé qu'il signe déjà le corps exact avec `x-mal-timestamp`, `x-mal-signature` et le secret Vault HMAC; longueur du secret vérifiée (64 caractères, valeur jamais lue). La migration candidate existante `20261125170000_prevent_malachite_ai_worker_replay.sql` est conçue pour préserver ce cron sans changer son URL, son horaire ou son format de requête.

Migration appliquée en production : table de nonce privée avec RLS et aucun accès navigateur/service direct, vérification HMAC avec fenêtre de 5 minutes et consommation atomique d'une empreinte unique. EXECUTE est conservé uniquement pour `service_role`. Test transactionnel : une signature fraîche est acceptée une première fois puis refusée à la seconde utilisation; transaction annulée ensuite. Le cron reste actif toutes les 15 minutes et son contrat HMAC est inchangé. Aucun secret, horaire ou URL n'a été modifié.

La protection anti-rejeu est donc active sans interruption du worker planifié. Le contenu des rapports IA et les actions sensibles restent soumis aux limites et validations humaines déjà documentées.


### Correction après sécurisation du RPC de profil en production — 30 novembre 2026

La migration candidate `20261127150000_secure_profile_save_rpc_after_acl_cutover.sql` a maintenant été appliquée à la production sous le nom `secure_profile_save_rpc_live`. Vérification live : `save_my_profile(jsonb,jsonb)` est désormais SECURITY DEFINER, `search_path` vide, EXECUTE autorisé à authenticated et refusé à anon. Les cinq profils existants ont tous une ligne privée; deux n'ont pas encore d'âge privé enregistré, mais le formulaire actuel transmet l'âge public dans `p_private.profile_age` à la prochaine sauvegarde. Les avatars actuels sont quatre sans type et un `humanforge-3d`; aucun ancien `pro-photo` n'a été trouvé.

**La révocation directe des écritures n'a volontairement pas été appliquée.** Le frontend actuellement publié sur `main` utilise encore `sb.from('prives').upsert(...)` pour enregistrer les préférences. La branche candidate remplace ce chemin par `update_my_preferences`. Révoquer INSERT/UPDATE sur `prives` avant le déploiement coordonné du client casserait cette fonction. Les privilèges directs sur `profiles` et `prives` restent donc en place pour le moment; la migration de cutover doit être appliquée avec le client candidat après sauvegarde/restauration et test complet.


### ACL profils production — fermeture des écritures directes, lecture publique par colonnes, 30 novembre 2026

Après avoir sécurisé et testé `save_my_profile`, la migration `restrict_direct_profile_writes_keep_presence_live` a été appliquée. Le client authentifié ne peut plus INSERT/UPDATE/DELETE directement dans `profiles`; seule la mise à jour de `derniere_vue` reste autorisée. La lecture reste limitée aux 16 colonnes publiques effectivement utilisées par le frontend; `profiles.prefs` reste non lisible. Le SELECT table-wide est refusé.

Test transactionnel en rôle authenticated : mise à jour de `derniere_vue` autorisée, mise à jour directe de `bio` refusée, et appel du RPC `save_my_profile` réussi; transaction annulée. Le RPC a donc été vérifié après la fermeture des écritures directes.

**`prives` reste en écriture directe pour le moment** : le frontend actuellement publié utilise encore `sb.from('prives').upsert(...)` dans `savePrefs()`. La branche candidate remplace ce chemin par `update_my_preferences`; ne pas révoquer les droits de `prives` avant déploiement coordonné de ce client. Le mapping `login_names`, lui, est déjà réservé au serveur.


### Préférences privées — migration frontend/RPC terminée en production, 30 novembre 2026

Le frontend publié sur `main` a été modifié dans `d86fa73a32af9fd47573733562b540d9af8223c0` : `savePrefs()` appelle désormais `public.update_my_preferences(jsonb)` au lieu d'un UPSERT direct sur `prives`. Le build Pages et la vérification live Pages ont réussi sur ce commit; le smoke déployé confirme la présence de `rpc('update_my_preferences')`.

La RPC SECURITY DEFINER, `search_path` vide, est maintenant installée en production. Test transactionnel sous le rôle authenticated : mise à jour de préférence acceptée puis rollback. Après publication du client, les privilèges INSERT/UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER directs sur `public.prives` ont été révoqués; SELECT reste disponible sous RLS propriétaire. Test transactionnel : INSERT et UPDATE directs refusés, RPC de préférences autorisée; transaction annulée.

Les contrôles ACL de production sont désormais :
- `profiles` : aucun INSERT/UPDATE/DELETE direct; seul UPDATE(`derniere_vue`) reste autorisé; SELECT limité aux colonnes publiques, sans `prefs`.
- `prives` : SELECT propriétaire uniquement; aucune écriture directe navigateur; écriture via `save_my_profile` et `update_my_preferences`.
- `login_names` : aucun privilège navigateur; service_role conserve les droits nécessaires au login et au RPC de profil.
- `paiements` : INSERT authentifié conservé pour déclarations manuelles; UPDATE/DELETE direct refusés.

La validation et le workflow de déploiement ont d'abord échoué parce que `scripts/validate.mjs` cherchait encore l'ancien UPSERT direct. Le contrôle statique a été corrigé sur `main` dans `1ba8f06880af6b3a087619399c830748b8565fbd` pour exiger la nouvelle RPC. Ce dernier commit ne modifie pas le frontend; les workflows de validation sont relancés.


### Vérification finale des RPC après révocation des écritures directes — 30 novembre 2026

Un dernier test transactionnel en rôle `authenticated`, après les migrations ACL `profiles`, `prives` et `login_names`, a exécuté successivement `save_my_profile(jsonb,jsonb)` puis `update_my_preferences(jsonb)`. Les deux RPC ont réussi; la transaction a été annulée. Les écritures directes sur `profiles` et `prives` sont refusées, tandis que la présence et les lectures publiques/privées autorisées restent accessibles selon leurs droits respectifs.

Le contrôle statique `scripts/validate.mjs` a été mis à jour sur `main` et sur la branche candidate pour exiger le RPC `update_my_preferences`, et non l'ancien UPSERT direct. Le run principal `Malachite validation` sur le commit main `1ba8f06880af6b3a087619399c830748b8565fbd` est vert; le workflow de publication Supabase reste volontairement bloqué par les deux drapeaux de sécurité/lancement non approuvés.


### Avatar — correction du dernier chemin d'écriture direct, 30 novembre 2026

La recherche sur tous les fichiers JavaScript et HTML publiés a révélé trois derniers appels directs à `profiles.update({avatar})` dans `malachite-avatar-ui.js`. Ils auraient échoué après le verrouillage des écritures directes sur `profiles`. La RPC serveur `update_my_avatar(jsonb)` a été déployée en production : SECURITY DEFINER, `search_path` vide, authenticated-only EXECUTE. Les tests transactionnels ont validé les deux formats `pro-vector` et `humanforge-3d`, avec rollback.

Le frontend publié a été corrigé dans `7de3d109613cbba99bd8ec10ea53bf8a570cdbd9` pour appeler cette RPC dans les trois parcours avatar. Recherche complète des 15 fichiers JS et des 4 pages HTML du site : aucun UPDATE/INSERT/UPSERT/DELETE direct restant sur `profiles`, hormis `beat()` qui met à jour uniquement `derniere_vue`. La validation statique vérifie maintenant l'usage de `update_my_avatar`.

Sur ce commit main, Pages build/deployment, vérification live Pages et Malachite validation ont réussi. Le workflow Supabase production/preview reste bloqué volontairement par les variables de sécurité et d'approbation de lancement non définies.


### État des appels — retrait des écritures directes côté client, 30 novembre 2026

Un scan des scripts client a aussi révélé cinq transitions directes sur `call_sessions` dans `calls.js` (accepter, refuser, expiration, fin d'appel). Elles ont été remplacées sur `main` par la RPC participant-scoped `update_my_call_session_status`, déjà présente en production et exécutable par authenticated seulement. La validation statique exige maintenant cette RPC et interdit tout `call_sessions.update` direct.

Pages build/deployment, live Pages verification et Malachite validation ont réussi sur le commit main `f9bd1a98e16f67cdabb36b4df611caa63897a3f5`. Les appels restent désactivés; aucun appel réel n'a été lancé. Le workflow Supabase production/Match-preview est toujours bloqué par le garde-fou d'approbation non défini.


### Worker IA — exécution réelle après activation anti-rejeu

Après la migration anti-rejeu, deux cycles cron supplémentaires (02:30 et 02:45 UTC) ont terminé avec `cron.job_run_details.status=succeeded`; les exécutions correspondantes `ai_ops_runs` 886 et 887 ont terminé `status=success`, sans `error_code`. Le worker planifié fonctionne donc après le nouveau contrôle anti-rejeu, et le cron de 15 minutes est préservé.


### PWA — invalidation du cache mobile

Le service worker de `main` a été incrémenté de `malachite-static-v110` à `malachite-static-v111` pour forcer la détection des nouveaux scripts profil/avatar/appels sur les installations Android. Le worker conserve la demande d'action utilisateur « Actualiser » avant `skipWaiting`; il ne coupe donc pas une session en cours. Le smoke live a été ajusté pour exiger v111. Build Pages, validation statique et vérification live ont tous réussi sur le commit main `10b1461526377f91479b794eb6e81726de69f7b1`.


### Vérification finale de la branche candidate — 30 novembre 2026

Sur le HEAD exact `555b8ad455db3302562b234e329b8fa561264d45`, les trois workflows de la branche candidate sont terminés avec succès : Malachite validation (**30/30 jobs**), Match isolated PostgreSQL runtime et release integration contract. La branche reste toutefois draft/non fusionnée et non déployée; son PR a 252 commits et 151 fichiers modifiés et n'est pas mergeable actuellement. Ces tests valident le candidat, pas une restauration complète de production ni l'ouverture publique.
