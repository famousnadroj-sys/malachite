# MALACHITE — dossier d'actions restantes pour le propriétaire

**Date : 14 décembre 2026**  
**Statut : document opérationnel interne, non juridique.**  
**But : transformer les points qui exigent un accès propriétaire, une décision métier ou un tiers en tâches courtes, vérifiables et traçables.**

Ce document ne vaut ni validation juridique, ni preuve de sauvegarde restaurable, ni approbation d'une politique utilisateur. Il ne faut pas cocher une tâche sans preuve datée.

## 1. Actions Supabase Auth — protection des mots de passe compromis

**État observé :** le Security Advisor signale encore `auth_leaked_password_protection`. Les outils techniques connectés à cette session ne donnent pas accès au réglage Auth du projet.

1. Ouvrir le projet Supabase de production `tscsmemsvgacqioncash`.
2. Aller dans **Authentication → Settings / Providers → Email** (le libellé exact peut évoluer).
3. Dans les paramètres de sécurité des mots de passe, activer **Prevent use of leaked passwords / Leaked password protection**.
4. Vérifier que le plan du projet donne accès à cette fonction : la documentation Supabase indique qu'elle est disponible à partir du plan Pro.
5. Enregistrer, relire le réglage après rechargement et refaire le Security Advisor.
6. Tester avec un compte synthétique et un mot de passe de test connu comme compromis ; ne jamais tester avec le mot de passe d'un membre ou du propriétaire.

**Preuve à conserver :** capture d'écran expurgée du réglage activé, date UTC, résultat du test synthétique et résultat Security Advisor. Ne pas déposer de mot de passe ni de capture contenant une donnée de membre dans Git.

Documentation : https://supabase.com/docs/guides/auth/password-security

## 2. Sauvegarde et restauration — exercice obligatoire, isolé

**Interdiction :** ne jamais restaurer une sauvegarde sur le projet de production actif pour tester. Ne jamais créer un projet payant sans vérifier le coût affiché et l'accord du propriétaire.

### Préparation
- Vérifier le plan Supabase, le type de sauvegardes inclus, leur rétention, l'heure du dernier point disponible et le RPO/RTO contractuel.
- Vérifier si le clonage/restauration vers un nouveau projet est disponible pour ce plan. La documentation Supabase indique que la restauration vers un nouveau projet dépend notamment des sauvegardes physiques et du plan.
- Préparer un projet de récupération isolé, dans la même région que la source pour l'exercice initial, sans trafic membre et sans URL publique.
- Avant d'ouvrir des données restaurées, désactiver ou neutraliser les tâches planifiées, webhooks, envois de notifications, traitements de paiement et appels externes afin que la copie ne déclenche aucune action réelle.
- Limiter l'accès au projet restauré aux personnes autorisées ; traiter la copie comme contenant toutes les données personnelles de production.

### Exercice
1. Choisir un point de restauration documenté et noter son horodatage.
2. Restaurer uniquement vers le projet isolé.
3. Vérifier les schémas, tables, extensions, contraintes, index, fonctions, triggers, politiques RLS, privilèges, Auth et volumes de lignes sans exporter de données personnelles.
4. Vérifier séparément les buckets, objets Storage, secrets, Edge Functions, paramètres Auth, SMTP, OAuth, Realtime, DNS et variables d'environnement : la copie de base seule ne garantit pas la restauration de ces éléments.
5. Exécuter les tests SQL/CI et les tests d'accès avec comptes synthétiques.
6. Mesurer le temps de restauration, noter les écarts, corriger le runbook, puis détruire la copie isolée selon la procédure de suppression approuvée.

**Preuve à conserver :** identifiant du projet isolé, point de restauration, heure de début/fin, contrôles réussis/échoués, écarts, responsable et décision de clôture. Aucune preuve n'est acquise tant que l'exercice réel n'a pas été fait.

Documentation :  
- https://supabase.com/docs/guides/platform/backups  
- https://supabase.com/docs/guides/platform/clone-project  
- https://supabase.com/docs/reference/cli/supabase-db-dump

## 3. Avis juridique RDC — dossier à transmettre au conseil

Demander un avis écrit d'un juriste congolais compétent en protection des données / droit numérique, et vérifier les formalités auprès de l'autorité compétente.

Le conseil doit répondre explicitement à ces questions, en tenant compte des textes et décisions en vigueur à la date de l'avis :

1. Quelle personne morale ou physique exploite MALACHITE et qui est le responsable du traitement ? Quelles coordonnées officielles doivent être publiées ?
2. Quelles déclarations, autorisations ou formalités préalables sont requises pour les traitements envisagés, notamment les numéros de téléphone, données de profil, messages, signalements et données de paiement ?
3. Le stockage de production Supabase en `eu-west-1` (Irlande) est-il autorisable ? Quelle procédure exacte s'applique aux transferts internationaux et aux copies de sauvegarde ?
4. Quelles garanties contractuelles et informations doivent être obtenues de Supabase, GitHub Pages, FCM/Google et 8x8/JaaS (sous-traitance, lieux de traitement, transferts, sous-traitants ultérieurs, incidents, effacement, conservation) ? Si l'ancienne intégration Vercel reste connectée au dépôt, confirmer sa déconnexion et la suppression des artefacts de prévisualisation.
5. Les régions de routage JaaS et les métadonnées d'appel peuvent-elles être utilisées dans le périmètre choisi ? Quelles mesures et mentions sont nécessaires ?
6. Quelles durées de conservation s'appliquent séparément aux profils, messages, rendez-vous, médias, signalements, support, logs, reçus et pièces comptables ?
7. Quelles conditions doivent encadrer les droits d'accès, rectification, opposition, effacement, limitation et recours ?
8. Quelles règles spécifiques s'appliquent à un service de rencontres, à la protection des personnes vulnérables et à l'âge minimum de 18 ans ?
9. Quels textes doivent figurer dans les conditions d'utilisation, la politique de confidentialité, les consentements et les notices de transfert ?
10. Quelle procédure de notification d'incident et quels délais/contacts doivent être respectés ?

**Ne pas déduire** qu'un consentement générique régularise à lui seul un transfert international ou un traitement soumis à autorisation. Ne pas publier les brouillons avant avis écrit et correction.

Dossier technique de départ : `docs/PRIVACY_TERMS_DRAFT_REVIEW.md`, `docs/ACCOUNT_DELETION_RETENTION_POLICY_DRAFT.md`, `docs/LAUNCH_READINESS_GATE.md`.

## 4. Politique de suppression et conservation — décisions du responsable

Avant de coder ou d'activer une suppression de compte, faire approuver par écrit, avec le conseil juridique et comptable :

- Messages : suppression complète ou anonymisation de l'auteur en préservant le fil de conversation de l'autre participant ?
- Rendez-vous, likes, avis et blocages : suppression, anonymisation ou conservation limitée pour sécurité et prévention des abus ?
- Signalements et recours : quelles preuves minimales garder, qui peut y accéder, et pendant combien de temps ?
- Paiements et reçus : quelles pièces sont légalement comptables, quelle durée, quel point de départ, quel accès et quelle séparation des données actives ?
- Médias : traitement distinct des photos de profil, galeries, pièces jointes et reçus ; validation de propriété avant suppression Storage.
- Sessions et jetons : réauthentification, révocation et comportement des sessions existantes.
- Sauvegardes : délai d'expiration, propagation des suppressions et procédure empêchant la réapparition d'un compte supprimé lors d'une restauration.

**État technique constaté :** aucun RPC complet de suppression n'est présent en production. Les messages et plusieurs tables métier n'ont pas de FK vers `auth.users`. Supprimer uniquement l'utilisateur Auth laisserait des données orphelines ; ajouter des cascades aveugles pourrait détruire des preuves ou des données d'autres personnes.

Après approbation : construire une procédure transactionnelle idempotente, une file de traitement Storage, un journal minimal, des tests avec deux comptes synthétiques et un plan de reprise. Garder l'endpoint désactivé jusqu'à réussite de tous les tests.

## 5. Produit et exploitation — décisions à consigner

- [ ] Confirmer que l'URL GitHub Pages actuelle est l'URL publique voulue ou fournir le domaine final ; aucun domaine personnalisé n'est présumé.
- [ ] Confirmer le parcours d'inscription définitif : e-mail/mot de passe actuellement présent ; Google n'est pas considéré comme approuvé ni configuré.
- [ ] Confirmer le modèle d'assurance d'âge 18+ et son niveau de preuve.
- [ ] Confirmer les procédures de récupération de compte, changement d'e-mail/téléphone et révocation de sessions.
- [ ] Nommer le responsable support, le responsable incident et le suppléant ; fournir des coordonnées réelles et des horaires soutenables.
- [ ] Approuver les règles de signalement, blocage, suspension, recours et accès administrateur.
- [ ] Fixer des plafonds de coûts et quotas pour Supabase, GitHub Pages et JaaS ; définir les alertes et le seuil de désactivation. Vérifier que l'ancien projet Vercel de prévisualisation, mis en pause le 14 décembre 2026, ne génère plus de déploiements ni de facturation ; déconnecter l'application Vercel du dépôt GitHub si le retrait doit être total.
- [ ] Documenter le retour arrière du frontend, des Edge Functions et des migrations.
- [ ] Garder les paiements fermés tant que le numéro marchand, les prix, les remboursements et la vérification réelle ne sont pas approuvés. Aucun paiement ne doit être demandé aux membres pendant cette phase.
- [ ] Garder les fonctions publicitaires désactivées ; aucun revenu publicitaire ou sponsoring n'est proposé.

## 6. Ce qui ne doit pas être coché par simple déclaration

- « Sauvegarde prête » sans restauration isolée réellement réussie.
- « Suppression conforme » sans politique signée et tests démontrant que les données des autres membres sont intactes.
- « Conforme RDC » sans avis juridique écrit et formalités accomplies.
- « Mot de passe compromis protégé » sans réglage Auth relu et test réussi.
- « Support opérationnel » sans responsable et contact réels.
- « Appels validés » sans test réel entre deux appareils.
- « Prêt au lancement » sans preuve datée pour chaque ligne du gate.

## 7. Sources officielles de référence

- Supabase — sécurité des mots de passe : https://supabase.com/docs/guides/auth/password-security
- Supabase — sauvegardes : https://supabase.com/docs/guides/platform/backups
- Supabase — restaurer/cloner un projet : https://supabase.com/docs/guides/platform/clone-project
- Supabase CLI — dump de base : https://supabase.com/docs/reference/cli/supabase-db-dump
- Code du numérique RDC : voir les références et copies de travail consignées dans `docs/PRIVACY_TERMS_DRAFT_REVIEW.md` et `docs/ACCOUNT_DELETION_RETENTION_POLICY_DRAFT.md`.

**Décision :** ce dossier prépare les actions du propriétaire et des tiers. Il ne transforme aucun point externe en validation acquise.


## 8. Inventaire vérifié des données et flux

Consulter `docs/PROCESSING_DATA_INVENTORY_2026-12-14.md` avant tout avis juridique. Il liste les catégories réellement présentes dans le schéma (Auth, profils, coordonnées privées, conversations, rendez-vous, appels, paiements, support, modération, notifications, logs et comptabilité), les six buckets privés, ainsi que les prestataires techniques.

Point important : Google Gemini reçoit encore des prompts d'administration et des métriques agrégées via l'AI Manager/Worker. Le transfert d'images de reçus de paiement vers Gemini est désormais hard-désactivé dans la fonction Edge `malachite-ai-manager` v32 ; le code OCR lui-même et l'appel automatique ont été retirés de l'interface d'administration. Ne pas réactiver l'OCR sans avis juridique écrit, DPA/garanties de transfert, notice claire et décision expresse du responsable du traitement. Ne pas saisir de données nominatives de membres dans les prompts administrateur.


## 7. Publication Android signée après essais

- [ ] Ne pas publier un APK signé avant les essais physiques sur deux appareils Android et l'approbation explicite du propriétaire.
- [ ] Lorsqu'une version est approuvée, incrémenter ensemble `versionCode` et `versionName` dans `app/build.gradle.kts` et `android/latest.json`.
- [ ] Vérifier que l'URL `apkUrl` cible bien `https://github.com/famousnadroj-sys/malachite/releases/.../Malachite.apk` et que le tag de version n'existe pas déjà.
- [ ] Déclencher manuellement le workflow `Malachite Android builds and updates` sur `main` avec `publish_release=true`, après validation des secrets de signature.
- [ ] Vérifier l'APK signé, sa signature, son installation par-dessus la version précédente et le parcours de mise à jour ; ne jamais utiliser l'APK debug QA comme mise à jour de production.

Le workflow ne publie plus automatiquement un APK à chaque push Android. Le dernier build debug QA est un artefact temporaire de test, pas une release publique.
