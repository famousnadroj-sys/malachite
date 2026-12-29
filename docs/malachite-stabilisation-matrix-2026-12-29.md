# Malachite — matrice de stabilisation (29 décembre 2026)

Commit audité : `f1664941bf364a218b1febabe81893cc4d709ca0`  
Branche : `stabilisation-2027-safe-base`  
PR : #678  
Base Git réconciliée : `main` à `82afeb84e18598ffbde20582382ea363b1d0d35e`  
Comparaison : 1 049 commits en avance, 0 en retard.

## Légende
- **Validé dans le périmètre CI** : le test nommé a réellement réussi sur ce commit ou sur une fixture isolée exécutée par ce commit.
- **Présent, validation incomplète** : code ou schéma repéré, mais parcours complet sur appareil ou avec comptes authentifiés non exécuté.
- **Non confirmé / à inventorier** : les éléments actuels ne permettent pas de conclure que la fonction est absente. Ne pas supprimer ni remplacer.

## Matrice fonctionnelle

| Espace | État | Preuves / limite précise |
|---|---|---|
| JavaScript de l'application et ordre de chargement | Validé dans le périmètre CI | Job `validate` réussi; contrôle JavaScript et tests de contrats exécutés. |
| Fonctions Edge et types Deno | Validé dans le périmètre CI | Type-check Deno et smoke checks de sécurité Edge réussis; cela ne valide pas l'égalité des déploiements Edge entre les deux projets. |
| Connexion, reprise de session et navigation restaurée | Présent, validation incomplète | Contrats de flux de connexion et de navigation persistante présents dans le dépôt; pas de recette de fermeture/réouverture sur Android et iPhone pour ce commit. |
| Profils, confidentialité, âge et photos | Validé dans le périmètre CI pour les contrôles de sécurité | Jobs profil privé, projection, âge et visibilité photo réussis; persistance et rapidité des avatars à confirmer en parcours mobile réel. |
| Découvrir et localisation | Présent, validation incomplète | Code et migrations géographiques présents; tables et colonnes de localisation disponibles sur test, pas sur production. |
| Match, quotas et droits Premium | Présent, validation incomplète | Code et contrats présents; le workflow courant ne fournit pas de recette interactive complète de Match sur téléphone. |
| Messages individuels | Présent, validation incomplète | Sécurité média et Push message testées; parcours complet de rédaction, pièces jointes, reçus et Realtime sur appareil non exécuté dans cette recette. |
| Groupes et messages de groupe | Validé dans le périmètre CI pour le runtime SQL | Job PostgreSQL `group-chat-runtime` réussi avec fixtures et assertions; l'expérience mobile complète reste à tester. |
| Appels audio/vidéo individuels | Validé dans le périmètre CI pour les règles serveur | Expiration, accès, suspension et transitions de session réussis; caméra, micro, réseau mobile et Push en arrière-plan non validés sur appareils. |
| Appels de groupe | Présent, validation incomplète | Migrations, RPC et tables sont présentes sur test; le workflow courant parse les tests SQL mais ne comporte pas de job runtime dédié d'appel de groupe. Fonction Edge `malachite-jaas-group-token` absente de production. |
| Stories | Présent, validation incomplète | Code et migrations présents; tests de contrat et SQL parsés; publication, lecteur, vues, réactions et notifications doivent être recettés de bout en bout sur téléphone. |
| Fil social membre | Présent, validation incomplète | Module JS/CSS, posts, réactions, commentaires, partage et migrations présents sur test; aucune recette authentifiée complète ni validation de modération/performance média sur appareil. À garder distinct de Business. |
| Business | Présent, validation incomplète | Tables Business présentes dans les deux projets; migrations et fonctions de compte membre, droits et médias à rapprocher; empreintes Edge différentes entre projets. |
| Notifications et Push | Validé dans le périmètre CI pour le Push des messages | Job runtime Push message réussi; Push Stories, Groupes, appels et réception lorsque l'application est fermée à tester sur appareils. |
| Premium, durées et notifications d'expiration | Validé dans le périmètre CI pour les règles serveur | Tests d'expiration, visibilité et tarifs réussis; paiement réel volontairement maintenu en pause. |
| Administration propriétaire et délégués | Non confirmé / à inventorier | Des fonctions et tables d'administration existent; la matrice des permissions déléguées et leur révocation doivent être vérifiées par rôle, sans déduire leur absence de l'interface. |
| PWA, cache et avis de mise à jour volontaire | Présent, validation incomplète | Contrats de version/cache et avis de mise à jour présents; installation et reprise sur Android Chrome/PWA et iOS Safari non recettées sur ce commit. |
| Responsive et navigation basse | Présent, validation incomplète | CSS responsive social du commit `82afeb8` intégré; le CSS candidat conserve aussi les règles de lien profond et de publication privée. Pas de recette visuelle tactile sur appareil pour ce commit. |

## Réconciliation des schémas Supabase

Audit en lecture seule. Comparaison détaillée des colonnes : 344 colonnes publiques en production contre 455 en test; 111 colonnes existent uniquement en test, aucune colonne uniquement en production. Deux colonnes communes ont une nullabilité différente : `ai_manager_audit.admin_id` est NOT NULL en production mais nullable en test; `campagnes.cree_par` est nullable en production mais NOT NULL en test. Ces écarts doivent être résolus avant d'appliquer les migrations, sans modifier ni supprimer de données. Les deux projets sont distincts; aucune migration ni fonction Edge n'a été déployée en production.

| Domaine / objet | Test | Production | Décision |
|---|---|---|---|
| Tables publiques | 64, toutes avec RLS | 48, toutes avec RLS | Les 16 tables supplémentaires du test sont exactement : `chat_group_call_participants`, `chat_group_call_sessions`, `chat_group_members`, `chat_group_message_receipts`, `chat_group_messages`, `chat_groups`, `community_post_comments`, `community_post_reactions`, `community_posts`, `conversation_members`, `conversation_pair_index`, `conversation_threads`, `drc_local_areas`, `drc_provinces`, `malachite_ad_events`, `user_notification_push_queue`. Aucune table de production n'est absente du test. |
| Groupes | Tables, RPC, politiques et bucket `group-chat-media` présents | Tables et bucket absents | Migration additive à préparer; vérifier ACL, fonctions, notifications, Storage et Realtime avant application. |
| Appels de groupe | Tables et RPC présents; Edge `malachite-jaas-group-token` déployée sur test | Tables et Edge absentes | Déploiement séparé à planifier après tests de sécurité et de cycle de vie. |
| Fil social | `community_posts`, réactions, commentaires et bucket privé `community-media` présents | Tables et bucket absents | Migration additive à préparer; vérifier partage, RLS, Storage et modération. |
| Localisation RDC | `drc_provinces`, `drc_local_areas`, colonnes de profil présentes | Tables et colonnes absentes | Préparer migration de référence et contrôler les valeurs existantes avant ajout des contraintes. |
| Notifications Groupes/Stories | Contraintes de type et d'action étendues | Les contraintes production n'incluent pas encore `group_invitation`, `group_message_received`, `story_reaction` ni l'action `group`/`story` | Migration de contraintes à séquencer avec les triggers et fonctions concernés. |
| File Push de notifications | `user_notification_push_queue` présente | Absente | Vérifier les Edge Functions, triggers et cron avant toute activation. |
| Conversations de test | `conversation_threads`, `conversation_members`, `conversation_pair_index` présents | Absents | Origine et dépendances à confirmer; ne pas appliquer uniquement sur la base du nom. Les colonnes `messages.conversation_id`, `messages.sender_id` et `messages.sender_deleted_at` sont également propres au test. |
| Publicités/ledger de test | `malachite_ad_events` et structures de revenus présentes sur test | Absence constatée pour au moins `malachite_ad_events` | Ne pas fusionner ces objets avec les paiements; vérifier leur place dans la feuille de route et les migrations. |
| Buckets Storage | 10, tous privés pour les deux nouveaux buckets | 8 | Les deux buckets supplémentaires sont dédiés aux nouveaux espaces Groupes et Social. |
| Realtime | 12 tables | 5 tables | Les publications supplémentaires de Groupes et Social sont propres au test. |
| Fonctions Edge | Fonctions preview et token de groupe présentes; plusieurs empreintes différentes | `malachite-ai-worker` et `malachite-ad-creative` en plus; plusieurs empreintes différentes | Comparer source, configuration `verify_jwt`, secrets et contrats avant tout déploiement. |

### Ordre de réconciliation proposé (pas encore appliqué en production)

1. Exporter et comparer les définitions réelles de tables, colonnes, index, contraintes, triggers, fonctions, politiques RLS, publications Realtime, buckets et politiques Storage.
2. Faire correspondre les migrations par contenu et objets créés, pas uniquement par numéro de version ou nom de fichier. Les historiques affichent 128 entrées en production et 208 en test; seulement 29 noms d'entrées sont identiques.
3. Préparer d'abord les prérequis communs et les migrations additives : champs géographiques et référentiel, puis contraintes/notifications, Groupes et Storage, appels de groupe, Social et Storage, enfin files Push et Business self-signup selon les dépendances confirmées.
4. Appliquer uniquement sur une base de recette isolée représentative, exécuter les tests SQL/RLS/Realtime/Storage et vérifier les retours arrière. Ne jamais réinitialiser ni vider une base.
5. Avant production, exécuter un nouvel audit en lecture seule, produire un plan de migration idempotent et une sauvegarde vérifiée, puis appliquer une migration à la fois avec contrôles après chaque étape.

## Résultats de tests du commit f166494

- `Malachite validation` : 17/17 jobs réussis.
- JavaScript, type-check Deno, contrôles de sécurité Edge et analyse syntaxique des migrations/fixtures SQL : réussis.
- Tests PostgreSQL isolés profils, âge, accès privé, ACL, appels individuels, Push messages, Groupes, Premium/expiration, paiements en pause et relations de suppression : réussis.
- `MALACHITE isolated website call-test artifact` : réussi, mais ne publie pas le candidat complet.
- Run `MALACHITE live Pages verification` sur la PR : son job est en mode pull_request et vérifie des contrats du code candidat localement; il ne visite pas l'URL publique. Le run push `52324791650` sur `main` a, lui, exécuté le contrôle HTTPS réel du site officiel sur le commit `82afeb8`.
- Les captures Playwright mobile/desktop sont des captures statiques de la page d'accueil uniquement; les requêtes Supabase sont explicitement bloquées pendant ces captures. Elles ne prouvent pas le fonctionnement des écrans connectés.
- L'APK Debug QA généré est un wrapper Android qui ouvre explicitement l'URL de production `https://famousnadroj-sys.github.io/malachite/`; il n'est donc **pas** un APK de test du candidat. Il n'a pas été présenté comme tel ni publié en Release.
- Recette propriétaire authentifiée Android/iPhone du candidat complet : non effectuée.

## Sécurité et publication

- Contrôle Supabase production : aucun finding critique retourné; avertissements sécurité à examiner, dont fonctions SECURITY DEFINER exécutables par des rôles authentifiés et protection des mots de passe compromis désactivée.
- Le workflow de publication construit le site public depuis `main` et refuse les migrations modifiées depuis l'audit production `fc941f75cf345eda0e7f006ebe1277fa753109a1`. Le candidat contient des migrations postérieures.
- PR #678 reste en brouillon. Aucune fusion dans `main`, aucun déploiement du candidat, aucune migration ou Edge Function modifiée en production.
- Toutes les requêtes sur Supabase production pendant cet audit étaient en lecture seule.


## Revue statique des 39 migrations ajoutées à la PR

- Les 39 fichiers SQL modifiés/ajoutés dans la PR ont été parcourus pour rechercher les opérations de suppression de tables/colonnes, vidage ou suppression de lignes, conversions de types et remplacements de contraintes/politiques.
- Aucune instruction `DROP TABLE`, `DROP COLUMN`, `TRUNCATE` ou `DELETE FROM` n'a été relevée dans ces 39 migrations.
- Les instructions `DROP POLICY IF EXISTS` et `DROP CONSTRAINT IF EXISTS` repérées servent à remplacer explicitement des règles RLS/contraintes avant de les recréer. Elles peuvent néanmoins changer les droits d'accès pendant leur application : elles doivent être exécutées dans une transaction de migration et suivies de vérifications RLS immédiates.
- Cette revue est une analyse statique des migrations de la PR, pas une preuve que leur application en production est sans risque. Les migrations qui créent de nouvelles tables, fonctions, triggers, contraintes, buckets ou politiques doivent encore être rapprochées des objets déjà présents et testées sur une copie représentative.
- Aucun SQL de migration n'a été exécuté sur la production pendant cette revue.

## Dernière validation CI du commit candidat

- Commit de branche relevé après les mises à jour de documentation : `f3c5c05221db70708d860ccecdd7e0e34bb19516`.
- Comparaison GitHub actualisée : 1 052 commits en avance sur `main`, 0 en retard.
- Sur ce commit, le workflow `Malachite validation` a réussi ses 17/17 jobs, et le workflow `MALACHITE isolated website call-test artifact` a réussi.
- Cela confirme la validation technique couverte par CI, pas la recette complète sur téléphone ni l'intégration des migrations sur production.


## Audit des Security Advisors Supabase (29 décembre 2026)

Lecture seule des deux projets; aucun changement de configuration n'a été appliqué.

- Production : aucun niveau `ERROR`/critique retourné par le conseiller de sécurité. Avertissements : 17 fonctions `SECURITY DEFINER` accessibles au rôle `authenticated`, une fonction de prévisualisation de parrainage accessible à `anon`, protection contre les mots de passe compromis désactivée. Le conseiller signale aussi 17 tables avec RLS activé mais sans politique; elles comprennent des tables privées et des files internes. RLS sans policy signifie refus d'accès via les rôles API ordinaires, mais les accès service-role/administrateur restent à examiner.
- Test : mêmes catégories générales, 42 fonctions `SECURITY DEFINER` accessibles à `authenticated`, une prévisualisation de parrainage accessible à `anon`, et extension `pg_net` installée dans le schéma `public`. Le conseiller signale 20 tables RLS sans policy.
- La présence d'une fonction `SECURITY DEFINER` dans cet avertissement ne prouve pas à elle seule une faille : certaines RPC doivent être appelables par un membre connecté et contrôlent `auth.uid()`, les participants, la suspension ou `private.is_admin()` dans leur corps. Exemples inspectés : `admin_malachite_referrals` et `founder_business_overview` vérifient explicitement `private.is_admin()`; `create_story`, `start_call_session`, `save_my_profile` et `update_my_app_settings` appliquent des contrôles d'identité et de propriété.
- La fonction publique `get_malachite_referrer_preview` est intentionnellement disponible à `anon` pour afficher le nom/username d'un profil public; elle exclut les profils privés et suspendus. Son exposition doit rester limitée à ces champs et continuer d'appliquer les règles de blocage pour les membres connectés.
- Action requise avant publication : passer en revue chaque RPC de la liste complète, distinguer les fonctions de membre, les fonctions propriétaire/admin et les fonctions système; confirmer les privilèges SQL et les contrôles internes. Ne pas révoquer globalement EXECUTE, car cela casserait des parcours légitimes; corriger les éventuelles RPC admin qui n'imposent pas le contrôle propriétaire.
- La protection Supabase contre les mots de passe compromis reste à activer après vérification de l'impact sur les connexions existantes et les flux de récupération. Le déplacement de `pg_net` du schéma public est une opération séparée à planifier avec les dépendances cron/net inspectées.


## Rapprochement exact des 39 migrations de la PR avec l'historique Supabase

Comparaison effectuée en retirant le préfixe horodaté des noms de fichiers, car les projets de test et de production utilisent parfois un horodatage de version différent pour une même migration logique.

- **39/39 migrations candidates** ont une entrée correspondante dans l'historique du projet de test. Aucune des 39 migrations de la PR ne manque dans cet historique.
- Plusieurs versions de l'historique de test portent un horodatage différent du nom de fichier candidat, notamment les migrations de localisation, Groupes, appels de groupe et Social. Il faut donc rapprocher par contenu et objets, pas uniquement copier les numéros de version.
- Aucune des 39 migrations n'apparaît sous le même nom logique dans l'historique de production. Cela ne signifie pas que tous les objets sont absents : plusieurs fonctions et protections équivalentes existent déjà en production via des migrations antérieures ou renommées. Les écarts de schéma mesurés restent la source de vérité pour décider de chaque migration.
- Conclusion opérationnelle : les migrations candidates ont été enregistrées comme appliquées sur le projet de test; ne pas les rejouer sur ce projet. En production, ne pas lancer les 39 en bloc. Préparer des migrations de convergence ciblées, idempotentes et vérifiées objet par objet, en tenant compte des protections déjà présentes.


## Écart réel des fonctions Edge entre projets

Inventaire Supabase lu en lecture seule : 10 fonctions actives en production et 12 en test. Les deux fonctions supplémentaires du test sont `malachite-match-preview` et `malachite-jaas-group-token`; la production possède `malachite-ad-creative` et `malachite-ai-worker`, absentes de la liste du test.

Les fonctions homonymes ne sont pas identiques : les empreintes SHA-256 diffèrent pour `malachite-call-push`, `malachite-jaas-token`, `malachite-message-push`, `malachite-admin-push`, `username-login` et `malachite-story-cleanup`. Les versions diffèrent aussi. Certaines sources du projet de test contiennent explicitement l'URL de staging Render dans les origines CORS; elles ne doivent pas être copiées telles quelles en production.

Différences de configuration particulièrement importantes :
- `malachite-jaas-token` : `verify_jwt=false` en production, `true` en test.
- `malachite-ai-manager` : `verify_jwt=true` en production, `false` en test.
- `admin-user-moderation` : `verify_jwt=true` en production, `false` en test.
- `malachite-ad-creative` et `malachite-ai-worker` sont présentes en production mais absentes du projet de test.

Décision : ne pas déployer en bloc les Edge Functions du test vers la production. Il faut comparer chaque source et chaque secret attendu, corriger les origines CORS pour l'environnement cible, préserver les paramètres JWT de production et tester les appels signés/non signés avec les rôles appropriés. Aucun déploiement Edge n'a été effectué.


## CI du commit documentaire courant `77394b4`

- GitHub retourne 46 checks pour ce commit : 45 réussis, 1 ignoré, 0 échec et 0 en attente.
- Les checks couvrent notamment la validation, ACL authentifiée, profils privés, âge, visibilité des photos, Push message, Groupes, expiration des appels, suspension, expiration Premium et prix d'expiration.
- Les checks réussis ne remplacent pas la recette interactive authentifiée sur téléphone; ils prouvent seulement les scénarios automatisés du workflow.

## Diagnostic des anciens aperçus Render

- `malachite-staging-preview-v3` : service suspendu par l'utilisateur, déploiement auto désactivé, branche `stabilisation-2027-safe-base`, ancienne publication marquée LIVE dans l'historique mais service actuellement suspendu. Sa liste IP est `0.0.0.0/0` : il n'est pas privé.
- `malachite-staging-preview-v4` : service actif, branche de stabilisation, build de préparation remplaçant les références Supabase production par celles du projet test et générant un dossier statique `render-site`; accès IP également ouvert à `0.0.0.0/0`. La bannière et `noindex` ne constituent pas une authentification.
- `malachite-pr678-owner-preview-2027` : malgré son nom, l'aperçu accepte aussi `0.0.0.0/0`; il ne faut pas le présenter comme privé.
- Aucun de ces services n'a été repris, réactivé ou modifié pendant le diagnostic. Le v3 reste suspendu conformément à son état actuel.

Décision : ne pas renvoyer ces URL comme aperçu propriétaire. Avant de les utiliser, il faut ajouter une vraie barrière d'accès côté serveur ou une authentification propriétaire vérifiée contre le projet de test, puis confirmer que le site complet se charge avec ses ressources et ses routes profondes.


Précision supplémentaire sur la cause des liens obsolètes : le dernier déploiement Render v4 visible est le commit `aa8f516ef4b4f2914db50f9f6a69bfb9d1a1cef2` du 29 décembre à 09:49, alors que la branche candidate a continué d'avancer jusqu'au commit documentaire `dad4349`. Le service a `autoDeploy=no`; il ne suit donc pas les nouveaux commits automatiquement. Le v3 est lui aussi en `autoDeploy=no` et son dernier déploiement est le commit `0749fab27cae953a21abf6ad06a9712a5b17e426`, avant sa suspension. Le nom du domaine ne garantit donc pas qu'il sert la dernière version.


## Comparaison Storage et Realtime (lecture seule)

- Les deux projets partagent 8 buckets : `business-media`, `chat-media`, `malachite-campaign-media`, `malachite-campaigns`, `payment-receipts`, `photos`, `profile-photos`, `story-media`.
- Test seulement : `community-media` et `group-chat-media`. Ils sont privés, avec types MIME étendus pour les médias sociaux et de groupes. Il faut migrer leurs politiques Storage en même temps que les tables et contrôles RLS correspondants; ne pas rendre ces buckets publics.
- Différence critique de configuration : `malachite-campaign-media` est public en production mais privé sur test. Ne pas recopier la configuration du test ni celle de production sans examiner si le bucket public est encore utilisé; les migrations antérieures indiquent une volonté de désactiver l'exposition publique des campagnes.
- Realtime production : `call_sessions`, `message_receipts`, `messages`, `paiements`, `user_notifications`.
- Realtime test ajoute les tables d'appels de groupe (`chat_group_call_participants`, `chat_group_call_sessions`), groupes (`chat_group_members`, `chat_group_messages`) et fil social (`community_post_comments`, `community_post_reactions`, `community_posts`).
- Le déploiement de ces publications doit être coordonné avec les tables, index, triggers, RLS et abonnements clients. Aucun bucket ni publication Realtime n'a été modifié en production.


## Revue ciblée des politiques RLS et colonnes de parcours critiques

Nouvelle comparaison SQL en lecture seule des catalogues réels production/test :

- `profiles` : production 18 colonnes, test 20. Le test possède `province_id` et `location_area_id`, absentes de production.
- `messages` : production 7 colonnes, test 10. Le test ajoute `conversation_id`, `sender_id` et `sender_deleted_at`. L'interface candidate qui exploite ces champs ne doit pas être branchée sur la base de production avant une stratégie de compatibilité/convergence.
- `campagnes` : mêmes 16 colonnes, mais `cree_par` est nullable en production et NOT NULL en test. Les 4 politiques de campagne existent sur test; la production n'en expose aucune dans `pg_policies`. Les campagnes ne doivent donc pas être présumées compatibles entre les environnements.
- `call_sessions` : mêmes 12 colonnes et publication Realtime. Production a deux politiques (lecture participants + insertion payante après match mutuel). Test a une seule politique de lecture qui ajoute les contrôles suspension/blocage; l'insertion passe par la RPC SECURITY DEFINER `start_call_session`, qui vérifie explicitement identité, suspension, blocage, entitlement Premium/Appels, match mutuel, fournisseur actif et absence d'appel concurrent. Le contrôle d'insertion n'est donc pas à recréer aveuglément; la compatibilité de la RPC et des ACL doit être vérifiée.
- `login_names` : production a trois politiques owner-only, test aucune. Le code Edge `username-login` lit cette table via la clé service-role, applique un contrôle de débit via `consume_username_login_attempt` et ne dépend donc pas des policies PostgREST pour son propre flux. Le client ne lit pas directement la table. Cette différence n'est pas en elle-même un défaut fonctionnel.
- `config` : production a une policy SELECT limitée aux clés historiques `airtel`/`orange`; test n'en a aucune. Le client ne lit cette configuration que si `window.MAL_PAYMENTS_ENABLED === true`; les paiements restent désactivés dans la recette, donc aucune ouverture de lecture supplémentaire n'est justifiée.
- Tables de groupes, appels de groupe et fil communautaire : présentes uniquement sur test avec RLS activé et politiques d'appartenance/auteur. Leur absence en production est un écart de capacité, pas une preuve qu'il faut appliquer toutes les migrations sans séquencement.
- Le catalogue montre des différences de policies supplémentaires sur `campagnes`, `config`, `login_names` et `call_sessions`; les écarts ont été classés par dépendance réelle du client et de la RPC, pas uniquement par nombre de policies.

Décisions de sécurité :
1. Ne pas ajouter de policies permissives pour égaliser artificiellement les comptes.
2. Ne pas activer les paiements pour faire disparaître l'écart `config`.
3. Préserver le flux Edge `username-login` (clé service-role, contrôle de débit et authentification Supabase) ; ne pas exposer `login_names` directement au client.
4. Pour les appels, garder la RPC comme point de contrôle d'autorisation et valider le parcours accepté/refusé/expiré sur le projet test avec deux comptes dédiés avant tout changement de production.
5. Les colonnes de profil et de messages doivent être ajoutées ou rendues compatibles par migration ciblée avant toute utilisation par le site officiel. Aucun changement de schéma n'a été appliqué.


## Audit Storage approfondi — buckets et accès (lecture seule)

Comparaison du catalogue `storage.buckets` et du nombre de policies de `storage.objects` qui référencent chaque bucket :

- Production : 8 buckets. Test : 10 buckets.
- Les deux buckets supplémentaires de test sont `community-media` (privé, limite 50 MiB, 2 policies) et `group-chat-media` (privé, limite 20 MiB, 2 policies). Ils sont requis par le fil social et les conversations de groupe; leurs migrations doivent être liées aux tables/RLS correspondantes.
- `malachite-campaign-media` est **public en production** (limite 65 MiB) mais **privé en test** (limite 20 MiB). Les listes MIME diffèrent également. Ce bucket sert les créations de campagnes; modifier son exposition sans examiner les URL déjà stockées pourrait casser les visuels existants ou exposer des médias. Aucune modification n'a été effectuée.
- `chat-media` a 2 policies référencées en production contre 4 en test; la liste MIME est identique. Les nouvelles policies test doivent être vérifiées pour les accès membre, suspension et suppression logique avant convergence.
- `malachite-campaigns` : 0 policy Storage référencée en production contre 2 en test. Le bucket reste privé dans les deux environnements.
- `business-media`, `payment-receipts`, `photos`, `profile-photos` et `story-media` restent privés dans les deux projets; les tailles et MIME observés sont identiques.
- Ne pas copier les paramètres de bucket du test en bloc : ils incluent une restriction d'accès différente pour les campagnes et des capacités MIME plus larges pour les médias de groupe. Les policies doivent être lues en détail et testées avec les identités autorisées et non autorisées.
- Aucun objet Storage, bucket, accès public, fichier ou policy n'a été modifié en production.


### Revue des policies Storage — différences de confidentialité

Lecture des expressions RLS réelles sur `storage.objects` :

- **Stories** : production autorise la lecture si un enregistrement `stories` référence le chemin; test ajoute explicitement `private.can_view_story(s.id)`. La règle test correspond mieux au contrôle d'audience annoncé (abonnés/visibilité/blocage/expiration). Il faut vérifier les anciennes stories et l'accès depuis le lecteur avant de porter cette restriction en production.
- **Photos de profil** : production expose le chemin `avatar.imagePath` si le profil est public; test n'autorise le chemin avatar que lorsque `avatar.type = 'humanforge-3d'`, en plus des photos publiées. Cette différence peut casser des avatars existants si la migration est copiée sans audit des valeurs JSON déjà stockées.
- **Messages privés** : test ajoute une policy de lecture liée au message exact et vérifie suspension/blocage des deux participants. Production conserve une policy plus ancienne basée sur les deux identifiants dans le chemin, plus une règle de compatibilité pour les anciens médias `photos`. Il faut garder la lecture des anciens chemins tout en empêchant les accès hors conversation.
- **Business** : production autorise la lecture des médias liés à des comptes actifs avec abonnement actif et non expiré; test utilise `private.business_is_publicly_verified(b.id)`. Cette divergence doit être résolue avec la règle produit (visibilité publique seulement après vérification) et non en assouplissant la policy.
- **Groupes et Social** : les policies de test lient la lecture aux membres actifs, à l'auteur, à la visibilité publique, au profil public et aux contrôles de suspension/blocage. Elles sont cohérentes avec les nouvelles tables et doivent être testées avec comptes non membres et membres retirés.
- Les règles de suppression restent majoritairement limitées au propriétaire; ne pas élargir les suppressions de médias à tous les membres d'une conversation.

Ces divergences sont fonctionnelles et liées à la confidentialité. Aucun remplacement automatique de policy n'a été effectué.


## Audit des RPC sensibles et wrappers SECURITY DEFINER

Lecture des définitions SQL et ACL sur le projet de test, en comparaison avec la production :

- Plusieurs wrappers publics sont `SECURITY DEFINER` sur test alors que leurs équivalents production sont `SECURITY INVOKER` : `moderate_user`, `publish_user_announcement`, `traiter_paiement` et `traiter_lot_paiements`. Les corps publics délèguent aux helpers du schéma privé; ceux-ci vérifient `auth.uid()` et `private.is_admin()` avant toute action privilégiée. Le contrôle existe dans les helpers inspectés, mais la différence de contexte d'exécution doit rester couverte par des tests non-admin.
- `founder_create_sponsored_campaign`, `founder_record_campaign_revenue`, `founder_set_sponsored_campaign_status` et `founder_monetization_overview` délèguent à des helpers privés SECURITY DEFINER qui vérifient également une identité authentifiée et `private.is_admin()`.
- `admin_duplicate_pending_payment_ids` vérifie `private.is_admin()` dans sa requête, même si son wrapper test est SECURITY DEFINER.
- `mal_business_create_test_account` est un outil de recette uniquement : il vérifie un secret Vault contenant l'identifiant exact du projet test et échoue sinon (`business_trial_staging_only`). Il ne doit jamais être déployé ou activé en production.
- Les fonctions privées de traitement de paiement et de modération ne donnent pas EXECUTE à `authenticated`; seuls les wrappers publics exposés sont appelables, et les contrôles admin sont exécutés dans les helpers.
- Le rôle `authenticated` peut exécuter les wrappers concernés sur test, mais les helpers contrôlent l'autorisation. Il reste nécessaire de lancer des tests négatifs avec un membre ordinaire pour confirmer le refus, sans utiliser de vraies transactions ni modifier de données de production.

Aucun privilège SQL, ACL, RPC ou donnée n'a été modifié pendant cette revue.


## Vérification de l'intégration du fil social dans l'interface

Inspection du chargement réel des scripts et du rendu de la page :

- `index.html` charge d'abord `app-core.js`, puis charge dynamiquement `malachite-social.js` après le chargement du cœur. En cas d'échec du module social, le chargement du runtime d'appel continue : le module social ne bloque donc pas le reste du site.
- `app-core.js` expose `window.malSocialBridge` avec le client Supabase et l'utilisateur courant, et sa fonction `home()` crée bien le conteneur `#malSocialFeedMount`.
- `malachite-social.js` monte le fil dans ce conteneur, ajoute sa feuille CSS, charge les publications, génère des URL signées pour les médias privés, et gère publication, réactions, commentaires, partage natif, partage en groupe et préparation d'une Story.
- Le fil est présenté dans l'espace Découvrir, sous les profils et avant les explications de Match; il reste distinct des publications commerciales Business. Il ne constitue pas un nouvel onglet inférieur, ce qui évite d'ajouter un neuvième onglet mobile.
- Ce contrôle confirme l'intégration statique et l'ordre de chargement, mais ne remplace pas un parcours utilisateur connecté de bout en bout sur le téléphone.


## PWA et mise à jour sans rechargement forcé — vérification statique

- `index.html` enregistre `./sw.js` avec `updateViaCache: 'none'`, appelle `registration.update()` et surveille `updatefound`.
- Lorsqu'un worker attend, le cœur affiche un avis `Nouvelle actualisation du site Malachite` avec le bouton explicite `Actualiser maintenant`.
- Le code ne fait pas `skipWaiting()` de lui-même : le message `SKIP_WAITING` est envoyé uniquement par l'action du bouton. Si un appel ou une saisie est en cours, le bouton refuse l'activation et invite à terminer l'action.
- Le service worker ne navigue pas les onglets existants lors de son activation. Le rechargement est déclenché dans l'onglet qui a accepté l'actualisation après `controllerchange`; le premier contrôle d'un onglet non contrôlé est ignoré.
- Le cache de la version en attente est préparé avant activation; si le téléchargement de l'app-shell échoue, le nouveau cache est supprimé et l'ancienne version reste en place.
- Cette vérification confirme le mécanisme dans le code; le test réel d'une mise à jour PWA installée sur Android et iPhone reste à effectuer sur un appareil.


## Écart fonctionnel confirmé — durée des appels acceptés

Comparaison directe de `public.update_my_call_session_status(uuid,text)` sur les deux bases :

- Production met à jour `status` mais ne prolonge pas `expires_at` lors de l'acceptation.
- Test met `expires_at = clock_timestamp() + interval '60 minutes'` lorsque l'appel passe à `accepted`.
- La création de session utilise une expiration initiale courte; sans prolongation à l'acceptation, la session peut expirer pendant un appel en cours et rendre le jeton JaaS/session invalide.
- La migration candidate `20261227214834_preserve_accepted_call_expiry_with_idempotent_transitions.sql` corrige précisément cet écart, tout en conservant les contrôles participant, suspension, blocage et transitions idempotentes.
- C'est une correction fonctionnelle à intégrer dans la future convergence production, après test de deux comptes et vérification du nettoyage/fin d'appel. Elle n'a pas été exécutée en production.


### Contrôle du jeton JaaS pendant un appel accepté

- Production `call_session_token_eligible` recontrôle à chaque émission de jeton le Match mutuel et l'entitlement Premium/Appels, en plus de l'identité, du statut accepté, de l'expiration, du fournisseur, des suspensions et des blocages.
- Test conserve les contrôles d'identité, statut accepté, expiration, fournisseur, suspension et blocage, mais ne recontrôle plus le Match ni l'entitlement après acceptation.
- Avec l'expiration portée à 60 minutes à l'acceptation, le comportement test permet à un appel déjà autorisé de se poursuivre sans être coupé si l'abonnement expire ou si le Match change pendant la conversation, tout en conservant les contrôles de sécurité sur les participants.
- Ce changement est cohérent avec la continuité d'un appel déjà accepté; il doit être validé par tests de cycle de vie (avant acceptation, après acceptation, après expiration Premium, après blocage/suspension, fin et expiration) avant convergence production.


## Audit des RPC Groupes et appels de groupe (projet test)

Les définitions SQL ont été lues pour les RPC de création, invitation, gestion des membres, messages, accusés de lecture et appels :

- Les RPC membres (`create_chat_group`, `add_chat_group_members`, `respond_chat_group_invitation`, `remove_chat_group_member`, `leave_chat_group`, `send_chat_group_message`, `mark_chat_group_messages_read`) exigent une session authentifiée et rejettent les comptes suspendus.
- Les mutations vérifient les rôles owner/admin, l'appartenance active, les invitations en attente, les profils privés, les blocages, la taille maximale du groupe et les limites de débit.
- Les médias de groupe sont limités au chemin `group_id/user_id/...`; la RPC vérifie que le chemin correspond au groupe et à l'expéditeur avant insertion.
- Les appels de groupe exigent un membre actif, un fournisseur d'appel activé et un entitlement Premium/Appels; un seul appel actif par groupe est autorisé. Les participants invités sont inscrits en base et reçoivent une notification avec clé anti-doublon.
- `join_chat_group_call` vérifie invitation, appartenance active, groupe non archivé, session active/non expirée et suspension. `leave_chat_group_call` met à jour le participant; si le créateur quitte, la session et les autres participants sont clôturés. `end_chat_group_call` est réservé au créateur.
- `group_call_token_eligible` est SECURITY DEFINER mais son ACL est limitée à `service_role`; elle n'est pas directement exécutable par `authenticated`. Elle vérifie session active, expiration, participant joint, appartenance active, groupe non archivé, fournisseur actif et suspension.
- Les fonctions RPC mutantes ne sont pas exposées via des policies INSERT/UPDATE génériques sur les tables de groupe; les tables restent RLS protégées et les changements passent par les fonctions contrôlées.

Cette revue de code SQL confirme les garde-fous déclarés, mais les parcours à deux comptes et les cas de refus doivent rester dans les tests runtime avant publication. Aucune donnée de groupe ou de test n'a été modifiée pendant cet audit.


## Reprise de session et restauration du dernier espace

- `app-core.js` enregistre le dernier onglet et, si nécessaire, l'identifiant de la conversation dans `localStorage` et `sessionStorage` à la navigation, à la fermeture de page et au passage en arrière-plan.
- Le stockage ne contient pas le contenu des messages : seulement l'identifiant utilisateur, le nom de l'espace, l'identifiant de conversation et l'horodatage.
- À `INITIAL_SESSION`, le code récupère l'utilisateur déjà authentifié, diffère les requêtes jusqu'à la fin du callback Supabase pour éviter le verrou Auth, restaure le dernier onglet puis recharge les données.
- La restauration est liée au même identifiant utilisateur; un changement de compte ne réutilise pas la conversation de l'ancien membre.
- Les liens profonds `open_chat` depuis une notification sont validés comme UUID, restaurés après authentification puis retirés de l'URL.
- Ce contrôle confirme la persistance/navigation côté code. Il reste à valider le comportement réel après fermeture forcée et réouverture de Chrome et de l'application PWA Android/iOS avec un compte de test.


## Validation complète du HEAD documentaire actuel — 29 décembre 2026

HEAD : `0e1a8544d230e5e6391a1b63935541f4816eb46c`.

Le run GitHub Actions `Malachite validation` numéro `52583158287` s'est terminé avec **17/17 jobs réussis**. Les jobs ont notamment validé le JavaScript, l'ACL authentifiée, l'accès aux profils privés, la visibilité des photos, l'âge, la suppression de compte, les droits et expirations Premium, les appels (suspension, expiration et participants), le Push messages, les Groupes, la prévisualisation parrainage et la pause des paiements.

Les runs additionnels du même HEAD ont réussi pour la vérification du site Pages actuel, le runtime PostgreSQL Match isolé, l'isolation des uploads médias, le contrat d'intégration, les diagnostics de clé JaaS, la régression microphone, les aperçus visuels et le build Android QA.

Une exécution concurrente du workflow de validation a été annulée, mais un run complet séparé a fini avec 17/17 succès. Aucune défaillance n'a été retournée dans le run complet.

Limites importantes :
- Le build Android est QA et ouvre le domaine de production; ce n'est pas une application candidate pointant vers la branche de stabilisation.
- Les tests visuels automatisés et captures ne remplacent pas les parcours authentifiés interactifs sur appareils réels.
- Le run de vérification Pages confirme l'état du site actuellement publié, pas la publication du candidat.
- Aucun déploiement de candidat ni changement Supabase production n'a eu lieu.


## Vérification ciblée de la reprise de session et des mises à jour PWA

Revue du code candidat `app-core.js` sur la branche de stabilisation :

- Supabase Auth est configuré avec `persistSession: true`, `autoRefreshToken: true` et `localStorage`.
- Le démarrage attend l'événement `INITIAL_SESSION`, puis diffère le rendu et les requêtes après le callback Auth pour éviter de conserver le verrou interne Supabase.
- Une session valide restaure l'utilisateur, recharge son profil et reprend l'espace enregistré.
- `persistMalView()` enregistre dans localStorage/sessionStorage uniquement l'identifiant de l'espace et, le cas échéant, l'UUID de conversation; aucun contenu de message n'est stocké dans cet état de navigation.
- `restoreMalView()` vérifie que l'identifiant utilisateur enregistré correspond au membre actuellement authentifié avant de restaurer l'espace; elle prend aussi en charge le lien profond `open_chat` d'une notification.
- L'état est sauvegardé à la navigation, à `pagehide` et lorsque l'application passe en arrière-plan.
- Le service worker affiche un avis « Nouvelle actualisation du site Malachite » et attend le clic du membre sur « Actualiser maintenant ». La vérification périodique des mises à jour n'installe pas automatiquement une version en attente.
- Si un appel ou une édition est en cours, l'actualisation est différée et un contrôle explicite est proposé avant le redémarrage.

Statut : **présent dans le code et cohérent à la revue statique**. La persistance et la reprise sur appareil réel restent à confirmer par un parcours manuel authentifié Android et iPhone; aucune affirmation de test mobile réel n'est faite ici.


## Revue statique des modules Stories, Groupes, Social et Business

Modules présents dans la branche candidate et inspectés :

- `malachite-stories.js` : bucket `story-media`; publication via RPC `create_story` après vérification `auth.getUser()` et upload; état utilisateur séparé; lecteur avec navigation par auteur/index, minuterie, compteurs de vues et réactions; gestion des vues et réactions.
- `malachite-groups.js` : médias envoyés vers `group-chat-media`; messages créés via RPC `send_chat_group_message`; contrôles asynchrones bornés afin qu'une erreur réseau ne bloque pas indéfiniment l'écran.
- `malachite-social.js` : fil distinct `community_posts`; médias dans `community-media`; publications publiques et privées; réactions/commentaires; actions de partage, partage vers un groupe et conversion en Story; rafraîchissement Realtime.
- `malachite-business.js` : espace Business distinct, catalogue, publications, médias, Stories, réactions, commentaires, partage, suppression et statut de suspension/expiration.

Cette revue confirme la présence des modules et des appels de données correspondants dans la branche; elle ne prouve pas à elle seule que tous les parcours sont opérationnels en conditions réelles. La validation d'autorisation dépend des policies et RPC du projet de test; la compatibilité production reste bloquée par les écarts de tables, colonnes, Storage et Edge déjà recensés.
