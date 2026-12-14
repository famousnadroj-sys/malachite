# MALACHITE — Conditions de déverrouillage du lancement

**Statut au 13 décembre 2026 : NO-GO pour l'ouverture générale.** Le site et l'aperçu isolé sont publiés et les tests automatisés de sécurité/non-régression passent. La mise en ligne technique ne vaut pas autorisation de lancement : les points juridiques, l'hébergement/transfert international, la suppression et la conservation des comptes, la restauration de sauvegarde, les essais réels d'appels et les tests sur appareils restent ouverts. Ne pas définir `MALACHITE_LAUNCH_APPROVED=true` avant la clôture documentée de ces points.

Ce document définit les contrôles humains obligatoires avant d'autoriser la publication publique. Les variables GitHub Actions suivantes doivent rester absentes ou à `false` tant que les preuves ci-dessous ne sont pas disponibles :

- `MALACHITE_DB_SECURITY_READY=true` : uniquement après application et vérification des migrations de sécurité de profil, de pause des paiements et de verrouillage des mutations de sessions d'appel sur la base de production.
- `MALACHITE_LAUNCH_APPROVED=true` : uniquement après validation de tous les points produit, juridique, opérationnels et de récupération ci-dessous.



## Mise à jour technique — 14 décembre 2026

- Les correctifs de profils, de récupération au démarrage et de messagerie mobile ont été fusionnés dans `main` (PR #323).
- La présentation de l'accueil et de l'inscription a été allégée, avec une hiérarchie typographique plus discrète et des images moins imposantes (PR #326).
- Le centre Réglages utilise désormais des préférences persistantes et synchronisées via `get_my_app_settings` et `update_my_app_settings`. Le fichier de migration `20261214121500_malachite_user_app_settings_sync.sql` a été appliqué en production (version enregistrée par Supabase : `20261214112745`) et vérifié : SECURITY INVOKER, exécution refusée à anon et accordée à authenticated (PR #325).
- La validation automatisée `node scripts/validate.mjs` du `main` courant `d08b0f9357709d9e75465f334f71a3cf644ef3c1` a réussi dans un environnement Node 22 isolé. Cette validation ne remplace pas le test réel sur deux téléphones.
- Le site principal et le sous-site Match de test sont publiés par GitHub Pages, avec projet Supabase de staging isolé par chemin dédié. Aucun déploiement Vercel n'est nécessaire. L'ancien projet Vercel de prévisualisation a été mis en pause ; le bot Vercel peut encore commenter certains PR depuis l'intégration GitHub. Ce statut externe n'est pas une dépendance de publication Pages. Pour un retrait total, le propriétaire devra déconnecter l'application Vercel du dépôt GitHub.
- Le statut global reste **NO-GO** tant que les contrôles juridiques, la restauration réelle, la protection contre les mots de passe compromis et les tests physiques requis ne sont pas documentés.

## 1. Base de données et sécurité

- [x] Migrations de profil et sécurité vérifiées en production : `save_my_profile` est SECURITY DEFINER avec `search_path` vide ; l'exécution anon est refusée et authenticated autorisée. Le contrôle CI et l'audit des ACL/RLS confirment les protections de profil et les écritures contrôlées.
- [x] Paiements fermés tant que le numéro dédié et les tarifs ne sont pas confirmés ; le code garde `MAL_PAYMENTS_ENABLED=false`, les rôles clients n'ont aucun droit INSERT sur `public.paiements`, et la table `config` n'est pas lisible par les rôles clients.
- [x] Tests RLS et non-régression passés : les 13 contrôles CI (ACL effectives, visibilité de profil, paiements, sessions d'appel, âge, suspension, etc.) sont verts. Audit SQL en lecture seule : 0 table publique sans RLS, 0 privilège direct anon sur les tables publiques, 0 droit INSERT authenticated/anon sur `paiements`, 0 bucket Storage public.
- [ ] Sauvegarde de production vérifiée et restauration réelle testée avant changement.
- [ ] Plan de suppression de compte finalisé, testé et cohérent avec la conservation des messages, reçus, médias et signalements. Aucun RPC de suppression n'a été trouvé en base ; la table `messages` ne possède pas de clés étrangères vers `auth.users`, donc une suppression Auth seule laisserait des messages orphelins.

## 2. Inscription et sécurité des membres

- [ ] Confirmer le mode d'inscription définitif. Le code actuel implémente e-mail/mot de passe. Un parcours e-mail/mot de passe + Google avait été proposé, mais l'acceptation finale de Google n'est pas établie. Aucune exigence Malachite confirmée de téléphone + SMS n'a été retrouvée ; ne pas la déduire du projet RArs.
- [ ] Si Google est choisi : configurer OAuth, URL de redirection, consentement et tests réels. Si un autre mode est choisi, le spécifier et le tester avant lancement.
- [ ] Confirmer la règle 18+ et décider si l'auto-déclaration d'âge est suffisante ou si un contrôle supplémentaire est nécessaire.
- [ ] Tester récupération de compte, changement de téléphone/e-mail, sessions, déconnexion et révocation.

## 3. Juridique, modération et confidentialité

- [ ] Conditions d'utilisation et politique de confidentialité relues et approuvées pour les pays réellement ciblés, avec conseil juridique compétent.
- [ ] Étudier une architecture de production entièrement hébergée en RDC (Auth, PostgreSQL, Storage, fonctions, logs, sauvegardes et reprise). GBS publie des centres de données à Kinshasa et Lubumbashi et des services managés/bases de données/cloud/serveurs virtuels ; demander une offre technique et contractuelle, confirmer la localisation effective de toutes les copies, la compatibilité d'une pile Supabase auto-hébergée, le DPA, les SLA, les sauvegardes hors site en RDC et le test de restauration. Cette piste n'est pas encore qualifiée et ne justifie aucun transfert de production sans plan de migration/retour validé.
- [ ] Blocage juridique important : la région du projet Supabase de production est `eu-west-1` (Irlande), donc les données personnelles sont hébergées hors RDC. L'article 201 du Code du numérique pose le principe du stockage/hébergement en RDC ; l'article 187(6) prévoit une autorisation préalable pour les transferts vers un pays tiers ; l'article 202 prévoit certaines dérogations pour les pays sans niveau adéquat, notamment un consentement exprès après information sur les risques. L'application combinée de ces articles doit être confirmée par écrit par un juriste congolais et l'autorité compétente avant ouverture générale.
- [ ] Les numéros de téléphone sont traités dans l'authentification et les données privées du profil. L'article 187(3) mentionne expressément les numéros de téléphone parmi les identifiants dont le traitement peut être soumis à autorisation préalable. Faire confirmer l'analyse de l'autorisation applicable à ce traitement avant lancement.
- [ ] Les appels JaaS peuvent utiliser des centres de données hors RDC (Tokyo, Mumbai, Sydney, Francfort, Londres, São Paulo, Ashburn) et la région ne peut pas être imposée par l'application selon la FAQ officielle JaaS ; le routage est effectué vers le centre le plus proche du premier participant. Obtenir l'analyse juridique et les garanties contractuelles de 8x8 pour ce flux de données avant d'activer les appels en production.
- [ ] Confirmer auprès d'un conseil congolais la procédure applicable et l'autorité compétente au regard de la décision n°039/ARPTC/CLG/2025 publiée au Journal officiel le 23 avril 2026, en tenant compte de l'analyse contradictoire publiée sur la légalité de cette décision. Ne pas prendre les commentaires secondaires pour une décision juridictionnelle définitive.
- [ ] Règles de conservation et suppression des données documentées.
- [ ] Signalement, blocage, suspension, recours et accès administrateur testés.
- [ ] Les administrateurs n'ont pas d'accès général aux messages privés sans procédure autorisée et auditée.
- [ ] Procédure d'incident et contact de support opérationnel.

## 4. Paiements et appels

- [x] Paiements volontairement fermés : `window.MAL_PAYMENTS_ENABLED=false`, INSERT sur `public.paiements` révoqué pour les rôles clients et politique d'upload des justificatifs supprimée. L'interface indique explicitement de ne transférer aucun argent. Conserver cette fermeture pour le lancement initial ; ne jamais présenter Premium, Boost ou Pass Appels comme achetables tant que l'intake reste désactivé.
- [ ] Activation future des paiements (hors périmètre du lancement initial) : nouvelle SIM Airtel Money dédiée, titulaire/récupération vérifiés ; aucun ancien numéro réutilisé sans confirmation explicite.
- [ ] Activation future des paiements : prix Premium et Boost approuvés par le propriétaire, durée et avantages alignés sur le code.
- [ ] Activation future des paiements : procédure de vérification des paiements et des reçus testée de bout en bout.
- [ ] Appels : backend JaaS présent en production via Edge Function `malachite-jaas-token`, qui contrôle l'identité utilisateur, l'appartenance à la session acceptée, l'éligibilité côté serveur et signe les JWT en RS256. La configuration `private.call_provider_config.enabled` a été observée à `true`. Cela ne prouve pas que la création de jeton et une conversation réelle fonctionnent : vérifier le statut du fournisseur sans exposer de secret et effectuer le protocole réel à deux téléphones avant d'annoncer les appels comme opérationnels. Ne pas vendre le Pass Appels ni activer une offre payante tant que les paiements restent fermés.

## 5. Publication et exploitation

- [ ] URL publique définitive approuvée : domaine personnalisé vérifié ou acceptation explicite de l'URL GitHub Pages.
- [x] HTTPS, sitemap, `robots.txt`, page 404 et séparation de la prévisualisation isolée vérifiés par le smoke test public. Les redirections et un domaine personnalisé restent à valider séparément.
- [ ] Tests réels sur Android, navigateurs mobiles et ordinateur.
- [ ] Journalisation, alertes, quotas, coûts et procédure de retour arrière vérifiés.
- [x] CI complète verte sur `main` pour les validations automatisées et le contrat d'intégration ; conserver ce contrôle à chaque publication.
- [x] Le smoke test de l'artefact passe avant publication et le smoke test post-publication a confirmé le site de production et l'aperçu Match isolé.

**Règle :** ne jamais définir les variables de déploiement pour faire passer un workflow. Elles attestent que les contrôles ont été effectués ; elles ne remplacent pas les contrôles.


### Protocole obligatoire de validation réelle sur deux téléphones (site web uniquement)

Effectuer le test sur deux téléphones distincts, avec deux comptes autorisés et deux navigateurs mobiles à jour. Ouvrir le site web Malachite en HTTPS sur les deux appareils ; ne pas utiliser l'application native Android pour ce protocole.

- [ ] Vérifier que les deux comptes sont éligibles et peuvent s'appeler.
- [ ] Téléphone A appelle B en audio ; B reçoit la sonnerie, accepte, et les deux voient l'état connecté.
- [ ] Parler à tour de rôle : confirmer le son A vers B puis B vers A, sans déduire le succès du seul statut connecté.
- [ ] Répéter en sens inverse (B appelle A), puis tester refus, annulation et expiration.
- [ ] Tester le micro : ouvert par défaut à l'entrée, coupure et réactivation manuelles ; vérifier que la reconnexion ne remplace pas le choix manuel.
- [ ] Tester l'appel vidéo dans les deux sens : image reçue et envoyée, caméra désactivée/réactivée.
- [ ] Tester haut-parleur, écouteur, casque filaire et Bluetooth seulement lorsque les options sont exposées par le navigateur.
- [ ] Couper puis rétablir le réseau sur un téléphone ; vérifier la reconnexion, l'absence de double commande et la possibilité de raccrocher.
- [ ] Noter navigateur/version, modèle, réseau, heure, résultat, délai Accept vers conference joined, état micro, audio RTP entrant/sortant, vidéo RTP et erreurs. Ne jamais copier de jeton ni de donnée privée.

**Critère de réussite :** conversation bidirectionnelle audible et stable, états micro/caméra cohérents, vidéo bidirectionnelle si testée, commandes récupérables après reconnexion. CI et HTTP 200 ne remplacent pas ce test. Toute étape non effectuée doit être marquée « non testée ».

## Addendum — contrôle technique du 14 décembre 2026

Ce complément actualise les preuves techniques sans modifier les critères humains, juridiques ou physiques ci-dessus. Il ne transforme pas le verdict NO-GO en GO.

### Preuves récentes vérifiées

- Commit 8dce1039ccc35922c6b262b66ae698bbab7234e9 sur main : correction de l'affichage des offres d'appels et ajout d'un test empêchant de présenter le Pass Appels comme achetable pendant la fermeture des paiements.
- Validation GitHub Actions du commit : les 13 jobs de contrôle ont terminé avec succès, y compris le contrôle d'âge 18+, l'ACL/RLS, l'accès aux profils privés, les sessions d'appel, les paiements et les suppressions de dépendances FK.
- Déploiement de production et vérification HTTPS du site public : succès pour ce commit.
- Supabase production : projet actif ; contrôle en lecture seule des 30 tables du schéma public : RLS activé partout ; aucun finding critique dans le Security Advisor.
- Les paiements restent fermés. Ne pas réactiver les offres ni demander de transfert d'argent.

### Avertissements Supabase encore visibles

- La protection contre les mots de passe compromis reste désactivée. Elle doit être activée dans les paramètres Auth du Dashboard par une personne disposant des droits de configuration ; le connecteur disponible ici ne permet pas de modifier ce réglage.
- Le conseiller de sécurité signale une fonction SECURITY DEFINER publique exécutable par anon : public.get_malachite_referrer_preview(uuid). La définition vérifiée renvoie uniquement prénom et nom d'utilisateur de profils explicitement publics (profile_private=false) et applique les contrôles de suspension/blocage. Ne pas révoquer arbitrairement cet accès qui est utilisé par l'aperçu public de parrainage ; conserver une revue ciblée et des tests de confidentialité.
- Le conseiller signale aussi des fonctions SECURITY DEFINER exécutables par authenticated. Plusieurs sont des RPC métier qui doivent agir avec des contrôles côté serveur. Ne pas les convertir globalement en SECURITY INVOKER ni révoquer leurs droits sans audit fonction par fonction et tests négatifs.

### Décisions et preuves toujours obligatoires

- Aucun test de restauration réelle d'une sauvegarde de production n'a été exécuté. Les outils disponibles permettent d'inspecter le projet et la base, mais ne fournissent pas une procédure vérifiée d'export/restauration de sauvegarde de production ; aucune opération de restauration sur la base active ne doit être tentée.
- La suppression de compte reste volontairement non activée : aucune procédure complète et validée ne couvre encore les messages sans FK Auth, les médias, signalements, rendez-vous, archives et sauvegardes. Le projet de politique de conservation reste non approuvé.
- L'hébergement de production Supabase est toujours en Irlande (eu-west-1). Aucune migration vers la RDC n'a été commandée, financée, autorisée ou testée ; aucune donnée de production ne doit être exportée vers un nouvel hébergeur avant avis juridique et plan de reprise.
- Les conditions d'utilisation et la politique de confidentialité restent des brouillons internes. Leur publication nécessite l'identité du responsable de traitement, les coordonnées de contact, les finalités/durées exactes, les sous-traitants et un avis juridique congolais.
- Les choix de parcours d'inscription (notamment Google ou non), de contrôle d'âge et de révocation/récupération des sessions doivent être confirmés et testés.
- Les procédures de signalement, modération, recours, suspension, incident et support doivent être approuvées et testées avec des comptes de test.
- L'URL GitHub Pages est déployée et vérifiée techniquement, mais l'acceptation de cette URL comme adresse publique définitive reste une décision du propriétaire ; aucun domaine personnalisé n'est confirmé.
- Les tests réels sur appareils, notamment l'appel audio bidirectionnel sur deux téléphones, restent à effectuer par le propriétaire. Les résultats CI ne les remplacent pas.

Verdict au 14 décembre 2026 : NO-GO pour l'ouverture générale. Les améliorations techniques sûres sont publiées ; les preuves externes, les décisions du responsable et les tests physiques restent indispensables. Ne pas définir MALACHITE_LAUNCH_APPROVED=true sur la base du seul succès CI/déploiement.


## Addendum — renforcement Auth et ACL internes du 14 décembre 2026

- Le point d'entrée Edge Function `username-login` a été renforcé à la source : origines CORS limitées aux hôtes Malachite connus, corps de requête plafonné en lecture streaming à 8 Kio, limitation atomique des tentatives par IP et identifiant de compte (40/IP et 20/nom d'utilisateur sur 15 minutes). La fonction est déployée en version 14. Les tests de non-régression correspondants sont ajoutés à la validation.
- La fonction SQL de limitation n'est exécutable que par `service_role`; privilèges relus en production : anon=false, authenticated=false, service_role=true.
- La revue profonde des fonctions internes a identifié un helper `private.is_suspended(uuid)` directement exécutable par authenticated, permettant de sonder l'état de suspension d'un identifiant arbitraire. La migration `20261214110000_restrict_direct_suspension_status_probe` retire ce droit à PUBLIC/anon/authenticated. Vérification en production : anon=false, authenticated=false, owner=true. Les wrappers applicatifs SECURITY DEFINER conservent l'accès nécessaire.
- Le contrôle SQL en lecture seule a aussi confirmé l'absence de droits directs anon/authenticated sur les 15 tables internes/administratives signalées par le linter ; les tables RLS sans politique restent fermées par défaut.
- Le Security Advisor conserve les avertissements non critiques documentés ci-dessus : protection des mots de passe compromis à activer dans Auth, aperçu public de parrainage volontairement public et RPC SECURITY DEFINER métier nécessitant une revue ciblée. Ne pas supprimer globalement ces RPC.
- Les alertes d'index inutilisés sont informatives : aucun index n'a été supprimé sans preuve de charge et d'usage suffisante.

Ces corrections techniques ne lèvent pas les blocages juridiques, de sauvegarde/restauration, de suppression/conservation, de configuration Auth ni les essais physiques. Verdict : NO-GO tant que ces preuves ne sont pas fournies.

- Les tentatives de connexion par nom d'utilisateur ont maintenant un index dédié au nettoyage temporel (24 h), vérifié dans le catalogue de production.
- Les fonctions Edge authentifiées et internes reçoivent désormais un plafond de corps HTTP lu en streaming ; la validation statique et le déploiement doivent rester verts après chaque changement.

- Vérification finale du 14 décembre : déploiement Pages et aperçu isolé réussis ; 13/13 jobs de validation réussis ; contrôle HTTPS du site et smoke test CORS/limites HTTP des Edge Functions réussis. Fonctions Edge relues après déploiement : JAAS v16, push appels v8, modération v10, push admin v11, gestionnaire IA v29, worker IA v19 et username-login v14.
- La protection contre les mots de passe compromis reste désactivée dans Supabase Auth et doit être activée par le propriétaire dans le tableau de bord ; les outils de déploiement disponibles ne permettent pas de modifier ce paramètre Auth.


## Addendum — actions propriétaires préparées le 14 décembre 2026

Le dossier `docs/LAUNCH_OWNER_ACTION_PACK.md` a été ajouté à `main`. Il transforme les points hors du périmètre technique direct en procédures vérifiables : activation de la protection contre les mots de passe compromis, exercice de restauration isolé, questions précises pour l'avis juridique RDC, décisions de conservation/suppression, et décisions opérationnelles restantes. Il contient des liens vers la documentation Supabase actuelle et n'affirme aucune validation externe.

### Cohérence du registre de migrations

Une comparaison étendue en lecture seule (détails dans `docs/PRODUCTION_MIGRATION_DRIFT_REVIEW_2026-11-24.md`) confirme désormais 100 entrées de production contre 98 fichiers SQL dans le dépôt, avec seulement 24 correspondances exactes version+nom, 38 noms normalisés présents uniquement dans le registre production, 34 noms présents uniquement dans le dépôt et deux noms dupliqués dans le dépôt sous des versions différentes. La nouvelle migration des réglages est incluse dans les deux côtés, mais son timestamp d'enregistrement Supabase diffère du préfixe du fichier. Plusieurs autres migrations ont un nom correspondant mais un timestamp différent. Les trois migrations de sécurité récentes ont été alignées sur leurs versions de production (20261214081813, 20261214082218 et 20261214090009), sans résoudre l'historique ancien. Cela ne prouve pas une divergence de schéma, mais interdit tout `db push`, reset, migration repair ou replay en masse à l'aveugle. Il faut reconstruire un manifeste de correspondance vérifié, ou une baseline de schéma approuvée, avant de considérer la reprise après sinistre et les environnements vierges reproductibles. Aucun changement de schéma n'a été effectué à la suite de ce constat.

### Dernier déploiement vérifié

Le dernier cycle complet confirmé est celui du commit `94566519a54f98cc4eecbbfb37b2f4e8848e738b` :

- Validation automatisée : **14/14 jobs réussis** (run `49283210353`).
- Publication GitHub Pages de la production et de l'aperçu Match isolé : **réussie** (run `49283210108`).
- Vérification HTTPS du site principal, des ressources, de l'aperçu Match, du bandeau de staging, de `noindex,nofollow`, de l'isolation Supabase et du garde de chemin : **réussie** (run `49283209990`).
- Vérification Edge Functions : origine GitHub Pages acceptée, ancienne origine Vercel refusée en 403, limites de taille et CORS vérifiés.
- Correctif de mise à jour manuelle fusionné dans la PR #337 : le bouton actualiser vérifie le Service Worker et l'APK Android ; l'APK Android debug QA a compilé avec succès (run PR `49282807883`). Le job de publication signée est volontairement désactivé sur les push et exige un lancement manuel avec confirmation.

Le code Kotlin du correctif anti-blocage est présent dans le dépôt et compilé dans l'APK debug QA, mais aucun nouvel APK signé n'a été publié. Une version signée ne doit être préparée qu'après validation physique et incrément de version approuvé.

Le propriétaire conserve les essais physiques entre deux téléphones Android.

- La base acceptait encore l'insertion de nouveaux anciens messages d'appel `meet.jit.si` via `messages.media_type='call'`, alors que l'application utilise désormais JaaS authentifié. Migration additive appliquée : les nouveaux messages de ce type sont refusés ; les deux lignes historiques restent conservées et le rendu actuel ne les rend pas cliquables. Un test PostgreSQL 17 isolé est ajouté dans CI.

- L'écran Offres n'affiche plus les prix Premium/Boost ni une promesse de souscription lorsque `MAL_PAYMENTS_ENABLED` est faux ; il indique la fermeture des souscriptions/renouvellements et rappelle de ne transférer aucun argent. Un contrôle statique est ajouté à la validation. Les prix ne réapparaissent que si le propriétaire réactive explicitement l'intake après validation.

- Revue des flux IA : l'OCR des reçus envoyait des images privées et des numéros de transaction à Gemini. L'appel automatique a été retiré et l'AI Manager de production est en version 31 avec verrou de code `RECEIPT_OCR_ENABLED=false` ; aucune variable d'environnement ne peut le réactiver. L'AI Manager/Worker ne transmettent à Gemini que des prompts administrateur et des métriques agrégées selon les flux actuels.
- Les abonnements Web Push sont maintenant limités aux hôtes FCM/Mozilla/Apple/Windows/Opera ; les endpoints non autorisés sont rejetés à l'inscription et filtrés avant envoi. Edge Functions de production relues : call-push v9 et admin-push v12.
- L'inventaire technique des données et prestataires est consigné dans `docs/PROCESSING_DATA_INVENTORY_2026-12-14.md` pour l'avis juridique RDC.


## Addendum — fermeture OCR et réduction des données — 14 décembre 2026

- L'AI Manager de production est maintenant en version 32. Le code qui téléchargeait les justificatifs privés et transmettait leurs images à Gemini a été retiré entièrement ; l'action historique renvoie un refus explicite. L'interface d'administration ne lance plus d'analyse automatique des reçus.
- Les destinations Airtel/Orange ne sont plus interrogées par le client tant que `MAL_PAYMENTS_ENABLED` n'est pas explicitement vrai. Cela réduit une requête de démarrage et évite d'exposer les numéros de réception aux membres pendant la fermeture des paiements.
- Le script d'administration des offres et les ressources statiques sont versionnés pour forcer la mise à jour des caches PWA : app-core v189, calls v191, UX offres v2, avatar UI v1, cache service worker v193. La validation et le smoke test vérifient ces marqueurs.
- Les corrections Push sont en production : call-push v9 et admin-push v12 utilisent une liste d'hôtes Web Push approuvés et suppriment les endpoints non conformes avant envoi.
- Le dossier d'inventaire technique `docs/PROCESSING_DATA_INVENTORY_2026-12-14.md` détaille les catégories de données, les buckets privés et les prestataires ; le dossier propriétaire renvoie vers cet inventaire.
- La validation CI du commit `7b43ac14ff5dbc9ba6bb13111e15872e12879b7a` a terminé avec succès : 14/14 jobs, dont le test PostgreSQL isolé qui rejette les nouvelles lignes de messages d'appel Jitsi publics. Les changements ultérieurs (OCR retiré complètement, versions cache v193 et filtrage des destinations de paiement) doivent encore obtenir leur propre validation et smoke test avant d'être considérés comme finalement publiés.

Ces mesures ne changent pas les blocages externes : avis juridique RDC, restauration réelle d'une sauvegarde, politique de suppression/conservation approuvée, protection des mots de passe compromis dans Auth, coordonnées/support et essais physiques entre deux téléphones. Verdict reste NO-GO.


## Addendum — blocage CI de publication identifié — 14 décembre 2026

- Le commit `b7bf48e0c5d77821fbbed2fc4700b4172998a14b` a passé la validation JavaScript, le typage des Edge Functions et l'analyse syntaxique des migrations SQL.
- Le workflow de publication s'est arrêté au contrôle `Require verified production database security readiness` : le diff détectait des migrations ajoutées après l'ancien point d'audit, même si elles étaient déjà enregistrées en production.
- Une vérification SQL en lecture seule a confirmé les fonctions de réglages, leurs privilèges, la protection de `private.is_suspended`, les 30 tables publiques avec RLS et l'absence de bucket public. La preuve détaillée et le nouvel ancrage d'audit sont dans `docs/production-db-security-verification-2026-12-14.md`.
- Aucun contournement du contrôle de lancement complet n'est autorisé. `MALACHITE_LAUNCH_APPROVED` reste absent/faux ; les paiements restent fermés.
- Le statut global reste **NO-GO** jusqu'à la réussite du déploiement contrôlé et la clôture des points externes, juridiques, de restauration, de suppression et d'essais physiques.


## Addendum — travaux techniques poursuivis le 14 décembre 2026

- PR #331 fusionnée : référence d'audit de sécurité de production actualisée après vérification SQL en lecture seule ; le contrôle de détection des nouvelles migrations est conservé. Validation automatisée et publication GitHub Pages confirmées vertes sur le commit `f2d52e3cc8d2b563f87e2f8548726fa16fb58cd8`.
- PR #332 fusionnée : cartographie des dépendances de suppression de compte et des six buckets Storage privés ajoutée au dossier de conservation. Aucun endpoint de suppression ni changement de base n'a été activé.
- PR #333 fusionnée : correction du smoke test HTTPS de l'aperçu Match pour utiliser les capacités réelles de GitHub Pages. La balise noindex et le bandeau sont contrôlés dans le HTML ; le garde d'hôte et le projet Supabase de staging restent contrôlés dans `app-core.js`.
- La suppression de compte reste bloquée jusqu'à validation juridique/comptable des durées et du sort des messages partagés, reçus, signalements et sauvegardes.
- Le statut global demeure **NO-GO** : protection des mots de passe compromis, restauration isolée réelle, avis juridique RDC/transferts, règles de conservation approuvées, support/modération, choix final du domaine et essais physiques restent ouverts.


## Addendum — confirmation finale du cycle Pages et CORS — 14 décembre 2026

Le commit `ea8b7b921b04c30150451d0517f445927021e2e4` est le dernier commit pour lequel les trois workflows suivants sont tous terminés avec succès : `Malachite validation`, `MALACHITE production and isolated Match preview`, et `MALACHITE live Pages verification`. L'Edge Function `username-login` en version 15 a été relue après déploiement et le smoke test live confirme l'allowlist CORS resserrée.

Le site est publié et techniquement vérifié sur GitHub Pages. Le verdict de préparation globale reste **NO-GO** tant que les tâches propriétaire, juridiques, de restauration, de conservation/suppression et d'essais physiques ne sont pas closes avec preuves.


## Addendum — mise à jour manuelle et anti-blocage Android — 14 décembre 2026

La PR #337 est fusionnée. Le bouton d'actualisation déclenche désormais une vérification de mise à jour du Service Worker et, dans le conteneur Android, une vérification native de l'APK. Le cache applicatif a été versionné pour forcer la livraison du nouveau code.

Le téléchargeur Android offre maintenant une annulation explicite, explique les pauses réseau/Wi-Fi, interrompt un téléchargement sans progression pendant 120 secondes et limite les APK aux assets GitHub Releases du dépôt officiel. Le build debug QA a réussi. Le workflow de publication signée est manuel et requiert `publish_release=true` ; aucune version de production n'a été publiée dans ce cycle.

Le site principal et le sous-site Match restent entièrement vérifiés et publiés sur GitHub Pages. Le verdict global reste **NO-GO** tant que les tâches propriétaire, juridiques, de restauration, de conservation/suppression et d'essais physiques ne sont pas closes avec preuves.


## Addendum — revue des avertissements SECURITY DEFINER — 14 décembre 2026

Un contrôle Supabase complet en lecture seule a été refait. Il relève un avertissement anonyme pour `public.get_malachite_referrer_preview(uuid)`, 13 avertissements pour des RPC accessibles à `authenticated` (dont cette même fonction), ainsi que l'avertissement Auth distinct pour la protection des mots de passe compromis désactivée. Aucun finding critique n'a été renvoyé par le contrôle de sécurité.

Les corps des RPC signalées ont été relus : les opérations de profil, matching, quota et appels sont liées à `auth.uid()` ; les RPC administratives vérifient `private.is_admin()`. La fonction d'aperçu de parrainage ne retourne que le prénom et le username d'un profil public non suspendu. Aucune révocation globale n'a été faite.

**Vérification propriétaire encore nécessaire :** confirmer dans Data API → Exposed schemas que `private` n'est pas exposé. La lecture SQL a montré USAGE `authenticated` sur ce schéma mais n'a pas permis de lire le paramètre PostgREST d'exposition. Ne pas modifier les privilèges sans test de non-régression.

Rapport : `docs/PRODUCTION_SECURITY_DEFINER_AUDIT_2026-12-14.md`.

La protection des mots de passe compromis reste désactivée et empêche la clôture du gate Auth. Verdict global : **NO-GO**.


## Addendum — revalidation du cycle de suppression des comptes — 14 décembre 2026

PR #338 fusionnée après validation : les catalogues de production ont été relus sans consulter de lignes membres. La cartographie confirme 23 clés étrangères publiques vers `auth.users` (17 CASCADE, 6 SET NULL), les colonnes UUID métier, 11 triggers publics non internes et les six buckets Storage privés. Aucun endpoint de suppression ni DDL/DML de production n'a été activé.

Le rapport technique est dans `docs/ACCOUNT_DELETION_RETENTION_POLICY_DRAFT.md`. Le statut du parcours de suppression reste **non implémenté / NO-GO** jusqu'à approbation des durées de conservation et du sort des conversations, rendez-vous, signalements, pièces comptables et sauvegardes.


## Addendum — correctifs de publication et démarrage — 14 décembre 2026

- PR #340 fusionnée : le nettoyage des déploiements GitHub Pages ignore désormais le commit actuellement publié. Le défaut précédent annulait le déploiement courant après sa création ; seuls les déploiements plus anciens peuvent être annulés.
- PR #341 fusionnée : le contrôle initial de session Supabase est borné à deux tentatives courtes et le délai de démarrage conserve un écran explicite de nouvelle tentative. Le contrôle ne bascule plus vers un faux état déconnecté tout en ignorant une session tardive.
- Les workflows de PR #341 sont tous verts : validation Malachite, runtime Match PostgreSQL isolé, contrat d'intégration de publication, vérification HTTPS du site public et régression du micro par défaut.
- La vérification HTTPS confirme que le site public et les ressources attendues sont accessibles. La publication post-fusion du commit de production contenant le correctif du workflow Pages doit encore être confirmée séparément ; le succès des tests de PR ne vaut pas preuve de ce déploiement.
- Les captures de référence WhatsApp restent la référence UX : en-tête compact, conversation dégagée, informations Match/rendez-vous/contact dans le menu, compositeur inférieur avec pièces jointes/photos/vidéos/documents/emoji/vocal, actions de message et affichage adapté au clavier Android. Le code contient déjà ces éléments ; les essais visuels finaux sur les captures et appareils réels restent à confirmer.

Le verdict de lancement demeure **NO-GO** tant que les exigences propriétaire et juridiques, la restauration réelle, la politique de conservation/suppression approuvée, la protection Auth contre les mots de passe compromis, l'exposition du schéma privé, la modération/support et les essais physiques requis ne sont pas documentés comme réussis.


## Addendum — synchronisation des réglages et publication vérifiées — 14 décembre 2026

- PR #343 fusionnée dans `main` (commit `b2cfd65af817ca61f376f133b161d134fad82bdf`) : le chargement des préférences du compte ne peut plus écraser un réglage modifié localement pendant la lecture distante. Les changements locaux sont synchronisés après la lecture, seulement si le même compte est toujours actif.
- Les 18 contrôles CI du candidat PR sont verts, y compris `validate`, les contrôles d'accès profil/appels/paiements et la vérification du site en ligne.
- Après fusion, les workflows de validation, de publication production/aperçu Match, de vérification Pages et le build/déploiement Pages sont tous terminés avec succès sur le commit de fusion.
- Vérification SQL de production en lecture seule : `get_my_app_settings` et `update_my_app_settings` sont SECURITY INVOKER, avec `search_path` vide ; exécution refusée à `anon` et autorisée à `authenticated`. La table `public.prives` a RLS activé et ses politiques INSERT/SELECT/UPDATE sont limitées à `auth.uid()`.
- Aucun changement de schéma, de privilège, d'Edge Function, de secret ou de paiement n'a été effectué pour ce correctif. Les paiements restent désactivés.

Le correctif améliore la fiabilité des réglages, mais ne clôt pas les actions du propriétaire, les exigences juridiques RDC, la restauration isolée, la politique de conservation/suppression, le contrôle des mots de passe compromis ni les essais physiques. Le verdict global reste **NO-GO**.


## Addendum — refonte professionnelle et découverte — 14 décembre 2026

- PR #345 fusionnée : refonte visuelle globale avec palette Malachite vert profond, surfaces neutres, typographie cohérente, composants sobres, suppression des animations flottantes et des éléments décoratifs enfantins.
- Navigation principale réduite à cinq destinations claires (Découvrir, Recherche, Messages, Appels, Profil). Match, Rendez-vous et Offres restent accessibles depuis le hub Découvrir.
- L'accueil n'utilise plus de bandeau de photos d'illustration pour simuler une communauté. Il affiche les profils réellement disponibles et un état explicite lorsqu'il n'y en a pas.
- Les écrans publics, connexion et inscription partagent désormais la même direction visuelle. Les raccourcis et la navigation sont adaptés aux petits écrans.
- PR #347 fusionnée : action d'invitation discrète depuis l'accueil, qui utilise la feuille de partage native existante ou la copie du lien. Aucun accès au carnet d'adresses n'est demandé et aucun profil fictif n'est créé.
- Les contrôles automatisés du candidat sont verts : validation, navigation, vérification Pages, contrat d'intégration, sécurité des profils, appels, paiements et environnement Match isolé.
- Après fusion, le build et le déploiement GitHub Pages sont réussis ; la vérification du site publié sur HTTPS et le smoke test de sécurité Edge en production sont réussis.
- Les paiements restent désactivés. Aucun schéma de base de données, privilège RLS ou Edge Function n'a été modifié dans ces deux PR.

**Limite de validation :** les contrôles CI confirment les fichiers et le site publié, mais ne remplacent pas la revue visuelle sur appareils Android réels (tailles d'écran, clavier, navigation tactile, performances) ni les essais audio/vidéo sur deux téléphones. Le verdict global de lancement reste **NO-GO** jusqu'à clôture de toutes les actions propriétaire, juridiques, sauvegarde/restauration et essais physiques listées dans ce document.
