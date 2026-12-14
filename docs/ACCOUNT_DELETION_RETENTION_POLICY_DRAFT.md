# Politique de conservation lors de la suppression d'un compte — projet à valider

**Statut :** document de conception interne, non publié comme engagement juridique et non validé par un avocat.  
**Périmètre :** demandes de suppression de compte MALACHITE.  
**Aucune suppression de données n'est autorisée par ce document.**

## 1. Principe retenu

Lorsqu'un compte est supprimé, MALACHITE doit supprimer ou anonymiser les données personnelles qui ne sont plus nécessaires. Une donnée ne peut être conservée après la suppression du compte que si une finalité précise et une base juridique valable justifient cette conservation, notamment une obligation comptable, fiscale, réglementaire ou la gestion d'un litige.

La conservation d'une pièce de paiement ne justifie pas de conserver automatiquement le profil, les messages, les photos, les identifiants de connexion ou l'ensemble du dossier utilisateur.

## 2. Règles par catégorie

| Catégorie | Traitement prévu après suppression | Condition / point à valider |
|---|---|---|
| Profil, bio, préférences, photos et médias personnels | Suppression, sous réserve des copies techniquement nécessaires à la sécurité de l'opération | Vérifier l'appartenance de chaque objet Storage avant suppression |
| Identifiants, sessions et jetons | Révocation puis suppression selon la procédure technique | Réauthentification récente et révocation avant suppression Auth |
| Messages et rendez-vous | Politique distincte à définir : suppression, anonymisation ou conservation limitée | Examiner les droits des autres participants, les signalements et les litiges ; ne pas effacer les données d'un autre utilisateur |
| Avis, likes et signalements | Supprimer ou anonymiser les identifiants de l'ancien compte lorsque possible | Préserver uniquement les éléments nécessaires à un dossier de sécurité ou de litige, avec accès restreint et durée définie |
| Paiements, remboursements, commissions et reçus | Conserver uniquement les enregistrements et justificatifs réellement nécessaires ; séparer ces archives du compte actif | Identifier le responsable comptable, la nature de chaque pièce, la base juridique, le délai et le point de départ |
| Journaux de sécurité et audit | Conserver un minimum d'informations non sensibles si nécessaire à la preuve et à la sécurité | Durée courte et documentée ; éviter les copies de contenu privé |
| Sauvegardes | Laisser expirer les sauvegardes selon un calendrier documenté ; empêcher la restauration de réintroduire un compte supprimé | Procédure de propagation des suppressions et registre des demandes |

## 3. Référence juridique à confirmer

- Le Code du numérique de la RDC, ordonnance-loi n° 23/010 du 13 mars 2023, prévoit à l'article 193 que les données personnelles identifiantes ne sont conservées que pendant la durée nécessaire aux finalités, sous réserve des exceptions légales prévues.
- L'article 194 impose des données adéquates, pertinentes et non excessives.
- L'article 205 précise que, lorsque les finalités du traitement n'exigent plus l'identification, le responsable n'est pas tenu de conserver, d'obtenir ou de traiter des informations supplémentaires permettant d'identifier la personne uniquement pour appliquer les dispositions du titre. Ce n'est pas, à lui seul, un article général imposant ou organisant l'effacement des données.
- L'Acte uniforme OHADA relatif au droit comptable et à l'information financière (AUDCIF), article 24, prévoit une conservation de dix ans pour les livres comptables et pièces justificatives. Cette durée ne doit pas être étendue automatiquement à tout document ou à tout fichier de paiement : il faut déterminer si la pièce concernée constitue effectivement une pièce justificative comptable et si MALACHITE/l'entité exploitante entre dans le champ applicable.

## 4. Mesures techniques obligatoires avant mise en production

1. Créer un inventaire des données par table, bucket, fournisseur et finalité.
2. Définir pour chaque catégorie : responsable, base juridique, durée, point de départ, accès autorisés et méthode de fin de conservation.
3. Isoler les archives comptables des données de compte ; chiffrer les pièces et limiter l'accès au personnel autorisé.
4. Remplacer les identifiants directs par un identifiant d'archive ou une référence comptable lorsque cela suffit ; conserver une table de correspondance uniquement si elle est indispensable et autorisée.
5. Rendre la procédure idempotente et journaliser l'opération sans recopier de données sensibles.
6. Tester avec des comptes et fichiers synthétiques ; prouver qu'aucune donnée d'un autre utilisateur n'est supprimée.
7. Ne supprimer l'utilisateur Auth qu'après traitement des dépendances, des fichiers vérifiés et des archives nécessaires.
8. Prévoir les sauvegardes, les restaurations, les demandes de réexamen et les obligations légales de conservation.

## 5. Points bloquants à faire valider avant toute activation

- Statut juridique et comptable de l'exploitant de MALACHITE.
- Qualification des reçus, preuves Airtel Money, relevés de prestataires, remboursements et historiques de commissions.
- Durées applicables aux données de paiement, à la lutte contre la fraude, aux litiges et aux journaux de sécurité.
- Obligations de déclaration/autorisation et transferts internationaux de données.
- Sort des messages et contenus partagés avec d'autres utilisateurs.
- Durée et comportement des sauvegardes.

## 6. Interdictions explicites

- Ne pas conserver toutes les données « au cas où ».
- Ne pas supprimer aveuglément les tables de paiement ou les justificatifs comptables.
- Ne pas conserver un profil complet au seul motif qu'une transaction existe.
- Ne pas supprimer des fichiers Storage sans vérifier leur propriétaire.
- Ne pas exécuter de suppression de compte en production tant que les règles ci-dessus ne sont pas validées et que les tests de non-régression ne sont pas réussis.


## 7. Constat technique vérifié en base de production — 13 décembre 2026

Lecture seule des catalogues PostgreSQL, sans lecture ni modification de comptes membres :

- Aucun RPC de suppression de compte n'a été trouvé dans les schémas `public` et `private`.
- Les dépendances Auth observées utilisent majoritairement `ON DELETE CASCADE`, avec quelques références d'audit/modération en `SET NULL`. Cela ne constitue pas une procédure de suppression complète.
- La table `public.messages` contient les colonnes UUID `de` et `a`, mais aucune contrainte de clé étrangère vers `auth.users`. La suppression d'un utilisateur Auth ne supprimera donc pas automatiquement ces lignes de messages et ne les anonymisera pas.
- Les accusés de réception et notifications liés aux messages ont leurs propres cascades. Leur effet doit être pris en compte dans une transaction de suppression conçue et testée.
- Conséquence : ne pas appeler `auth.admin.deleteUser` comme solution isolée. Il faut définir d'abord le sort des messages, médias, signalements, reçus, notifications et sauvegardes, puis concevoir une procédure transactionnelle et idempotente.

Aucune donnée de membre n'a été lue, modifiée ou supprimée pendant cet audit.

## Sources de travail

- Code du numérique RDC, ordonnance-loi n° 23/010 du 13 mars 2023, notamment articles 193, 194 et 205 : https://res.cloudinary.com/dnrljxeuv/image/upload/v1794726522/Code_du_Numerique_RDC_MEN_vjtquy.pdf
- OHADA, Acte uniforme relatif au droit comptable et à l'information financière (AUDCIF), adopté le 26 janvier 2017 : https://www.ohada.org/actes-uniformes/
- Article 24 AUDCIF (texte consultable) : https://www.droit-afrique.com/uploads/OHADA-Acte-uniforme-2017-droit-comptable-information-financiere.pdf

**À faire relire par un juriste et un professionnel comptable en RDC avant publication de la politique utilisateur ou activation de la suppression de compte.**


## 8. Cartographie exacte des dépendances — contrôle PostgreSQL en lecture seule, 14 décembre 2026

Cette cartographie a été obtenue depuis `pg_constraint`, `information_schema.triggers`, `pg_policies` et `storage.buckets`. Aucune ligne membre ni aucun nom de fichier individuel n'a été consulté.

### Références Auth avec cascade

Les clés étrangères suivantes suppriment automatiquement les lignes dépendantes lors d'une suppression Auth. Cette cascade ne constitue pas une politique de conservation et ne doit être activée qu'après décision sur les contenus partagés :

- `public.profiles.id`, `public.prives.id`.
- `public.blocages.user_id` et `public.blocages.cible`.
- `public.call_push_subscriptions.user_id`, `public.call_sessions.caller_id` et `public.call_sessions.callee_id`.
- `public.demandes_support.user_id`, `public.login_names.user_id`.
- `public.malachite_referrals.referred_user_id` et `referrer_id`.
- `public.message_receipts.sender_id` et `recipient_id`.
- `public.statuts.user_id`, `public.suspensions.user_id`, `public.user_notifications.user_id`.
- `public.admin_push_subscriptions.admin_user_id`.
- `private.admins.user_id`, `private.match_daily_like_events.user_id` et `target_id`.
- Les tables internes Auth (`identities`, `sessions`, facteurs MFA, jetons et identifiants associés) ont leurs propres cascades.

### Références Auth avec mise à NULL

Les références suivantes conservent la ligne métier en effaçant uniquement l'identifiant du compte supprimé :

- `public.admin_actions.admin_id`.
- `public.campagnes.cree_par`.
- `public.demandes_support.traite_par`.
- `public.signalements.traite_par`.
- `public.suspensions.par`.
- `public.user_notifications.related_user_id`.
- `auth.scim_users.user_id`.

### Données métier sans clé étrangère vers Auth — traitement explicite obligatoire

Le schéma ne protège pas automatiquement ces relations par une FK Auth. Elles doivent être prises en charge par la future procédure :

- `public.messages.de` et `public.messages.a` : les deux participants et les pièces jointes doivent être traités selon la règle approuvée pour les conversations partagées. Ne jamais supprimer la conversation entière uniquement parce qu'un seul participant demande l'effacement.
- `public.rendez_vous.de` et `public.rendez_vous.a` : données de rencontre, date/heure, lieu, message et lien de carte ; décision spécifique requise pour ne pas effacer l'historique de l'autre participant sans base valable.
- `public.signalements.de` et `public.signalements.profil` : séparer le compte supprimé, le compte signalé, les preuves et les recours ; conservation restreinte éventuelle à faire approuver.
- `public.paiements.user_id` : aucun FK Auth ; isoler les éventuelles pièces comptables et leur durée de conservation avant suppression du compte actif.
- `public.avis_match.user_id` et `autre`, ainsi que `public.deblocages.user_id` et `cible`.
- Toute colonne UUID métier non protégée par une contrainte doit rester dans la revue avant implémentation.

### Dépendances secondaires à respecter

- `public.message_receipts.message_id` cascade depuis `messages.id`.
- `public.user_notifications.related_message_id` cascade depuis `messages.id`.
- `public.user_notifications.related_payment_id` est mis à NULL quand le paiement référencé est supprimé.
- `public.admin_push_queue.payment_id` cascade depuis `paiements.id`.
- Les 11 triggers publics observés comprennent des contrôles de messages, sessions d'appel, paiements, rendez-vous, signalements et notifications. Une procédure de suppression doit être testée contre leurs effets ; ne pas désactiver globalement les triggers pour contourner les protections.

### Storage — six buckets privés, sans cascade Auth sur les objets

Les six buckets observés sont privés : `profile-photos`, `photos`, `chat-media`, `payment-receipts`, `malachite-campaigns`, `malachite-campaign-media`. Les objets Storage ne sont pas supprimés par une FK Auth.

- `profile-photos` : le premier segment du chemin correspond au compte propriétaire ; la suppression authentifiée est limitée à son propre préfixe. Le chemin doit être vérifié avant toute suppression.
- `chat-media` : les chemins utilisent un premier segment propriétaire et un second participant. La politique de lecture autorise les participants ; la suppression côté membre est limitée au préfixe du propriétaire. Ne pas supprimer les médias de l'autre participant.
- `photos` : bucket historique ; la politique observée est une lecture conditionnée par les messages participants. Ne pas supposer que les anciens chemins sont supprimables par la politique utilisateur courante.
- `payment-receipts` : lecture par propriétaire ou administrateur ; suppression membre uniquement si le fichier n'est lié à aucune ligne `paiements`. Une pièce liée doit suivre la politique d'archive approuvée.
- `malachite-campaigns` et `malachite-campaign-media` : contenus de campagne, pas des fichiers personnels à effacer en fonction d'un UUID membre sans preuve de propriété.

### Architecture de suppression à préparer après validation de la politique

1. Demande authentifiée avec réauthentification récente, confirmation explicite et identifiant d'opération idempotent.
2. Mise en attente et gel des nouvelles sessions/écritures du compte ; révocation des sessions Auth selon le comportement vérifié des jetons existants.
3. Inventaire ciblé des lignes et chemins appartenant au compte, sans lire le contenu des conversations ni des reçus.
4. Traitement transactionnel des références métier non-FK ; séparation des éléments soumis à conservation légale, avec accès restreint et identifiant pseudonymisé.
5. Suppression Storage par liste d'objets vérifiés, en lots rejouables ; aucune suppression par préfixe non vérifié.
6. Suppression/anonymisation des messages selon la décision concernant le fil partagé, puis des reçus/notifications dépendants.
7. Suppression Auth en dernier, après contrôle des dépendances et révocation.
8. Registre minimal de fin d'opération, sans contenu privé ; propagation des demandes aux sauvegardes selon le délai approuvé.
9. État d'échec/reprise explicite : une relance ne doit ni supprimer les données d'un tiers, ni restaurer un accès, ni répéter une action irréversible non idempotente.

### Tests obligatoires avant d'exposer le parcours

- Deux comptes synthétiques A et B, conversation bilatérale avec médias, reçus et notifications.
- A demande l'effacement : vérifier précisément ce qui disparaît, ce qui reste visible à B et ce qui est anonymisé selon la politique signée.
- Vérifier rendez-vous, likes, blocages, signalements, demandes support, paiements et abonnements push.
- Vérifier les six buckets, notamment chemins historiques `photos`, fichiers de chat partagés et reçus liés/non liés.
- Tester les reprises après échec à chaque étape, double clic, jeton déjà révoqué et demande répétée.
- Vérifier qu'aucun enregistrement ou objet de B n'est supprimé et que les archives soumises à conservation restent séparées.
- Tester restauration de sauvegarde et propagation des suppressions avant ouverture générale.

**État :** cartographie technique réalisée ; aucune politique juridique/comptable n'a été choisie à la place du propriétaire ; aucun endpoint de suppression n'est ajouté ou activé. Les tests doivent rester synthétiques jusqu'à approbation écrite des règles de conservation.


## 9. Revalidation des catalogues de production — 14 décembre 2026 (lecture seule)

Contrôle complémentaire effectué directement sur les catalogues PostgreSQL du projet de production `tscsmemsvgacqioncash`. Aucun enregistrement de membre n'a été lu. Aucun DDL/DML n'a été exécuté.

### Résultat des contraintes Auth

- 23 clés étrangères des tables publiques référencent directement `auth.users`.
- 17 de ces références sont en `ON DELETE CASCADE`.
- 6 références sont en `ON DELETE SET NULL`.
- Aucune de ces règles ne décide à elle seule du sort des données partagées ou des durées de conservation.

**CASCADE (17 références)**

- `admin_push_subscriptions.admin_user_id`
- `blocages.user_id`, `blocages.cible`
- `call_push_subscriptions.user_id`
- `call_sessions.caller_id`, `call_sessions.callee_id`
- `demandes_support.user_id`
- `login_names.user_id`
- `malachite_referrals.referred_user_id`, `malachite_referrals.referrer_id`
- `message_receipts.sender_id`, `message_receipts.recipient_id`
- `prives.id`, `profiles.id`
- `statuts.user_id`
- `suspensions.user_id`
- `user_notifications.user_id`

**SET NULL (6 références)**

- `admin_actions.admin_id`
- `campagnes.cree_par`
- `demandes_support.traite_par`
- `signalements.traite_par`
- `suspensions.par`
- `user_notifications.related_user_id`

### Colonnes UUID métier à traiter explicitement

L'inventaire complet des colonnes UUID du schéma public comprend les relations suivantes. Les colonnes `id` de tables sont des clés propres à ces lignes, et ne sont pas toutes des identifiants de membre.

- `admin_actions`: `admin_id`, `cible`
- `admin_push_subscriptions`: `id`, `admin_user_id`
- `ai_manager_audit`: `admin_id`
- `avis_match`: `user_id`, `autre`
- `avis_site`: `user_id`
- `blocages`: `user_id`, `cible`
- `call_push_subscriptions`: `id`, `user_id`
- `call_sessions`: `id`, `caller_id`, `callee_id`
- `campagnes`: `id`, `cree_par`
- `deblocages`: `user_id`, `cible`
- `demandes_support`: `user_id`, `traite_par`
- `login_names`: `user_id`
- `malachite_referrals`: `referred_user_id`, `referrer_id`
- `message_receipts`: `sender_id`, `recipient_id`
- `messages`: `de`, `a`
- `paiements`: `user_id`, `cible`
- `prives`: `id`
- `profiles`: `id`
- `rendez_vous`: `de`, `a`
- `signalements`: `de`, `profil`, `traite_par`
- `statuts`: `user_id`
- `suspensions`: `user_id`, `par`
- `user_notifications`: `user_id`, `related_user_id`

La présence d'un UUID ne prouve pas qu'il référence un utilisateur Auth. Chaque colonne doit être qualifiée par ses contraintes, son code d'écriture et son sens métier avant toute suppression.

### Triggers métier actuellement observés

11 triggers non internes sont attachés aux tables publiques :
`avis_match.enforce_match_daily_like_limit`,
`call_sessions.guard_call_session_update`,
`messages.reject_legacy_public_call_message`,
`messages.trg_limite`,
`messages.trg_notify_new_member_message`,
`paiements.guard_call_pass_activation`,
`paiements.trg_admin_new_payment_push`,
`paiements.trg_notify_payment_status_change`,
`rendez_vous.trg_limite_rdv`,
`signalements.trg_signalement_guard`,
`signalements.trg_signalement_log`.

Toute procédure future doit préserver les gardes de sécurité et tester explicitement les effets secondaires des notifications et journaux. Ne pas désactiver globalement les triggers.

### Stockage

Les six buckets observés sont toujours privés : `chat-media`, `malachite-campaign-media`, `malachite-campaigns`, `payment-receipts`, `photos`, `profile-photos`. Les objets Storage ne disposent pas d'une cascade Auth équivalente aux clés étrangères PostgreSQL. La future procédure devra lister, vérifier et traiter les objets par propriétaire et par catégorie, et non supprimer un préfixe approximatif.

### Décision d'architecture maintenue

Aucune procédure de suppression n'est implémentée ou activée. Les lignes de messages, rendez-vous, avis, paiements et signalements restent soumises à des décisions métier et juridiques sur les contenus partagés, les preuves et la conservation. L'absence de clé étrangère n'autorise pas une suppression arbitraire.

**Prochaine étape technique autorisée :** concevoir et tester en environnement isolé un orchestrateur idempotent de suppression avec données synthétiques, après approbation de la matrice de conservation. Pas d'appel à `auth.admin.deleteUser` isolé et pas de changement de schéma de production dans cette phase.
