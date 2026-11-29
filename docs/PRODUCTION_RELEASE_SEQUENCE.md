# Malachite — ordre de sortie en production

**Statut : PRÉPARÉ — aucune sortie production autorisée tant que les portes obligatoires ne sont pas validées.**  
Référence : PR #158, branche `fix/profile-rpc-cutover-main-sync-20261126`.

## Règle absolue

Ne pas fusionner ni appliquer une migration en production sur la seule base de CI vert. Les tests actuels valident le candidat et le staging isolé; ils ne remplacent ni une sauvegarde complète, ni une restauration représentative, ni les tests sur deux téléphones.

## Porte 1 — sauvegarde et restauration

1. Depuis un environnement de confiance avec Supabase CLI et Docker installés, exporter séparément rôles, schéma et données avec les trois commandes officielles ci-dessous. Remplacer `[CONNECTION_STRING]` localement; ne jamais coller cette chaîne dans GitHub, le chat ou un journal partagé. Vérifier les trois fichiers, leurs tailles et les erreurs de commande, puis noter la version du CLI :

   ```bash
   supabase db dump --db-url "[CONNECTION_STRING]" -f roles.sql --role-only
   supabase db dump --db-url "[CONNECTION_STRING]" -f schema.sql
   supabase db dump --db-url "[CONNECTION_STRING]" -f data.sql --use-copy --data-only -x "storage.buckets_vectors" -x "storage.vector_indexes"
   ```
2. **Ne pas considérer `supabase db dump` comme une sauvegarde Auth.** La documentation CLI actuelle confirme que le dump exclut les schémas gérés `auth` et `storage`; il ne contient donc pas `auth.users` ni les autres données de ces schémas. Prévoir une méthode de sauvegarde/restauration Auth officiellement prise en charge et la tester séparément avant de certifier la restauration. Sauvegarder aussi la configuration Auth hors base (fournisseurs OAuth/OTP, URLs de redirection, SMTP, paramètres du projet, clés/JWT) par inventaire sécurisé; ne jamais placer les secrets dans Git. Un dump DB ne restaure pas à lui seul ces paramètres externes ni les clés de signature.
3. Exporter les objets des six buckets Storage via le Dashboard ou l'API Storage, préserver leurs chemins et calculer les SHA-256. Les backups de base Supabase ne contiennent pas les fichiers Storage eux-mêmes.
4. Sauvegarder les sources des Edge Functions et inventorier les noms de secrets par environnement; ne jamais mettre les valeurs secrètes dans Git.
5. Conserver une copie chiffrée hors du projet Supabase.
6. Restaurer l'ensemble sur une cible isolée et vérifier comptes Auth, schéma, lignes, politiques, fonctions, triggers, migrations, objets et checksums.

**État connu (contrôle lecture seule du 28/11/2026) :** organisation Supabase sur Free. La documentation Supabase indique que les backups DB téléchargeables du Dashboard ne sont pas disponibles sur Free; elle recommande `supabase db dump` et des copies hors site. Les objets Storage ne sont pas inclus dans les backups DB. Aucun export complet ni restore drill n'a été prouvé. La production contient 6 buckets Storage privés et 66 objets (dont 31 dans `chat-media`, 24 dans `profile-photos`, 9 dans `photos`, 2 reçus de paiement; les deux buckets campagne sont vides), environ 70,3 MB (67,1 MiB) selon les métadonnées de taille. Cette mesure est un inventaire, pas une sauvegarde. Les objets, comptes Auth et données PostgreSQL n'ont pas été exportés. Porte non franchie. Références officielles : [Database Backups](https://supabase.com/docs/guides/platform/backups) · [Backup and Restore](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore).

## Porte 2 — réconciliation des migrations

- Production : le dernier contrôle direct du 29/11/2026 à 22:xx (heure de Lubumbashi) relève 66 migrations, dernière `20261129195209 fail_closed_calls_until_jaas_auth`. Le snapshot antérieur à 65 migrations ci-dessous est historique et ne décrit plus le ledger courant.
- Staging : historique de test plus long, avec migrations de baseline et replays; ne pas rejouer son ledger en production.
- Ne pas soustraire les timestamps de fichiers aux versions du ledger pour calculer les migrations en attente.
- Sur la restauration de production, établir un état de départ, identifier l'effet réel de chaque migration candidate, produire une séquence forward-only, l'exécuter intégralement sur la cible isolée et comparer les ACL/RLS/fonctions attendues.

**Porte non franchie.**

## Porte 3 — configuration propriétaire

À faire dans les consoles sécurisées, jamais dans le dépôt :
- Worker IA : la migration anti-rejeu candidate a été corrigée après lecture du cron live. Elle utilise l'HMAC déjà configuré, dérive un nonce de `timestamp + signature`, refuse les replays et préserve la commande et la cadence du cron existant. Elle ne requiert pas `malachite_ai_worker_url` ni `malachite_ai_worker_project_ref` lorsque ces secrets optionnels sont absents. Le préflight production a été vérifié en lecture seule : cron signé actif et HMAC valide. Ne pas remplacer ni reprogrammer le cron en production.
- Configurer le tenant JaaS, l'AppID, le suffixe API key et la clé privée PKCS#8 dans les secrets Edge Function. Ne jamais transmettre la clé privée dans le chat ou Git.
- Le cron de notifications utilise l'URL publique du projet déjà présente dans sa commande SQL; la migration candidate n'exige pas de secret `malachite_push_project_url`. Le hook et les clés VAPID sont présents; un abonnement admin actif existe, mais la réception réelle n'est pas testée.
- Confirmer le compte de réception Airtel Money dédié et les coordonnées Orange avant de reprendre l'intake des paiements. Ne pas modifier les destinations sans validation explicite.
- Confirmer les coordonnées de support, l'identité de l'éditeur et la politique de confidentialité/conditions après revue juridique RDC.

## Porte 4 — appliquer les protections de base de données

Après la restauration et le diff structurel, intégrer également les durcissements préparés dans les migrations candidates :
- retirer EXECUTE aux rôles API sur toutes les fonctions d'implémentation du schéma `private`, puis réaccorder uniquement les helpers requis par les policies RLS de la base cible (4 en production actuelle; vérifier le diff au moment du déploiement);
- fermer les EXECUTE par défaut des futures fonctions privées sans casser les grants de fonctions API dans `public` et `storage`;
- durcir `get_malachite_referrer_preview` contre les profils suspendus et les blocages des visiteurs authentifiés.
- remplacer `public.est_premium(uuid)` par la version `search_path = ''` qui qualifie `public.statuts`.

Uniquement après portes 1 et 2 et approbation de la séquence :
1. Corriger la visibilité des profils privés et les chemins de photos.
2. Imposer l'âge minimum côté serveur sur chaque chemin d'écriture.
3. Retirer les mutations directes non nécessaires des profils, messages, appels, paiements, notifications et tables historiques; conserver uniquement les colonnes utilisées par le client.
4. Durcir la lecture des pièces jointes chat et les règles blocage/suspension.
5. Installer le throttle atomique du login et vérifier les prérequis RPC avant de déployer `username-login`.
6. Installer le vérificateur anti-rejeu du worker après la porte backup/restore et la réconciliation; vérifier le cron signé existant, le secret HMAC et les tests d'acceptation/rejeu. La migration candidate doit conserver le cron existant et ne pas exiger de nouveaux secrets URL/project-ref.
7. Installer le chemin JaaS privé. Le switch fournisseur doit rester OFF tant que les tests réels ne sont pas réussis.
8. Garder l'intake de paiements et les ventes de Pass Appels fermés tant que les coordonnées de réception et le fournisseur d'appel ne sont pas confirmés.

## Porte 5 — déployer les Edge Functions

Déployer uniquement les versions correspondant au commit validé et vérifier pour chacune :
- nom, version et `verify_jwt`;
- secrets présents par nom (sans les afficher);
- tests d'accès anonyme, membre, admin et service_role;
- logs sans erreurs de démarrage ni secrets exposés.

Ordre recommandé : `username-login` après sa migration atomique; worker après migration anti-rejeu (HMAC existant et cron signé prévalidés); token JaaS après configuration; admin-push après URL cible et test. Garder les autres fonctions sur leurs versions vérifiées.

## Porte 6 — publier le frontend

Publier Pages depuis le commit approuvé seulement après compatibilité DB/Edge :
- le frontend candidat ferme les appels par défaut (`CALL_PROVIDER_ENABLED=false`);
- le frontend `main` actuellement publié utilise encore `meet.jit.si`, sans jeton JaaS;
- publier le frontend candidat avant toute activation des appels; ne jamais laisser l'ancien client continuer à ouvrir des salles publiques après la migration fail-closed.

Vérifier l'URL publique, le cache PWA, le service worker et les assets réellement servis, pas seulement le résultat du workflow Pages.

## Porte 7 — recette réelle

Sur deux téléphones Android et deux comptes distincts :
- inscription 18+, connexion et récupération;
- création/modification profil, profil privé et photos;
- Découvrir, Match réciproque, blocage, signalement et suspension;
- messages, accusés de réception, fichiers image/audio/vidéo/document;
- notifications générales et push admin sur chaque appareil;
- paiement de test contrôlé (aucune activation sans vérification humaine du reçu et de l'argent reçu);
- appels audio/vidéo JaaS, participant incorrect, session expirée, membre bloqué/suspendu, refus, raccrochage et perte réseau.

Ne pas utiliser de vrais transferts pour un test technique.

## Porte 8 — décision de lancement

Fusionner et annoncer le lancement seulement si :
- sauvegarde/restauration certifiée;
- migrations reconciliées et tests post-déploiement réussis;
- aucun profil privé accessible par un autre compte;
- aucun accès direct non prévu aux tables sensibles;
- appels privés testés ou clairement maintenus désactivés;
- paiements correctement configurés et validés manuellement;
- notifications réellement reçues;
- pages légales et support validés;
- recette Android acceptée.

## Retour arrière

- Ne jamais tenter un `DROP`, un replay global ou un rollback destructif en production.
- Si une migration échoue, arrêter le déploiement et diagnostiquer à partir du snapshot/restauration isolée.
- Si le frontend casse, revenir au commit Pages précédent seulement si celui-ci reste compatible avec le schéma déjà migré; sinon publier un correctif forward.
- Garder les appels OFF et l'intake paiement fermé jusqu'à résolution.
- Journaliser commit, versions Edge, versions migrations, heure, tests et décision de l'opérateur.

**Décision actuelle : NO-GO.** PR #158 reste draft/non fusionnée. La production n'a reçu aucune migration, fonction Edge, secret, changement de destination de paiement ni publication frontend dans cette session.


## Recontrôle runtime — 29 novembre 2026

Lecture seule de `cron.job` en production :
- `malachite-admin-payment-push-batch` est actif avec le calendrier `* * * * *` (chaque minute).
- Sa commande appelle `malachite-admin-push` sans garde SQL sur l'existence d'une file non livrée ni sur l'existence d'un abonnement actif.
- Le candidat `20261127020000_reduce_idle_payment_push_dispatch.sql` remplace ce secours par `*/5 * * * *` et ajoute les deux gardes. Le déclenchement immédiat à l'insertion d'un paiement reste distinct; le cron devient un mécanisme de rattrapage.
- La suite isolée `admin_payment_push_reconciliation_checks.sql` vérifie le calendrier cinq minutes, l'unicité du job, les deux gardes, l'envoi immédiat signé, l'absence d'appel si l'URL manque et l'absence de queue si aucun appareil n'est abonné.

Télémétrie Edge des dernières 24 heures (lecture seule) :
- `malachite-admin-push` : 1 390 requêtes, durée moyenne 2 109,7 ms, p95 3 865,4 ms, aucune réponse HTTP >= 400 dans cet échantillon.
- `malachite-ai-worker` : 88 requêtes, durée moyenne 6 162,8 ms, p95 9 132,7 ms, aucune réponse HTTP >= 400 dans cet échantillon.
- Les entrées PgBouncer qualifiées de « error-like » correspondent à deux fermetures de connexions du pool de stockage pour inactivité (608 s et 619 s), pas à des erreurs de requête applicative. L'entrée Realtime observée est une initialisation de connexion de réplication au niveau INFO.
- Les métriques d'exécution Edge ne mesurent pas le rendu des onglets Android; elles ne permettent donc pas de conclure que ces délais expliquent à eux seuls la lenteur ressentie sur téléphone.

**Décision :** correction candidate pertinente et testée en isolation, mais non appliquée en production. Ne pas modifier le cron live avant la sauvegarde/restauration certifiée et la séquence de cutover approuvée. Ne pas déployer de nouvelle fonction Edge sur la base de la seule télémétrie.


### Corrélation du worker IA avec ses propres durées métier

Le relevé de `public.ai_ops_runs` sur les sept derniers jours complète les durées de la passerelle Edge : 671 exécutions cron, 664 réussies, 7 partielles, 0 échec; durée métier moyenne 1 051 ms et p95 2 505,5 ms; 27 briefings IA produits. Les p95 Edge (environ 9,1 s sur 24 h) incluent le temps observé au niveau passerelle et ne doivent pas être assimilés au temps métier enregistré par le worker. Le worker n'est donc pas démontré comme cause principale de lenteur des onglets; aucun changement de modèle ou de fréquence IA n'est justifié par ces seules mesures.


## Recontrôle Supabase — 29 novembre 2026, 21:xx (lecture seule)

- Le projet de production répond `ACTIVE_HEALTHY` sur PostgreSQL 17.12.
- Le ledger live confirme 65 migrations et s'arrête toujours à `20261124122733_account_deletion_fk_cleanup`. Les migrations de durcissement de fin novembre de la branche candidate ne sont pas appliquées.
- Le Security Advisor live signale 12 tables RLS sans policy, 1 fonction SECURITY DEFINER exécutable par anon, 9 exécutables par authenticated et la protection contre les mots de passe compromis désactivée. Ces alertes doivent être qualifiées par les grants effectifs : plusieurs tables sans policy sont dans `private` et ne sont pas exposées aux rôles API; le RPC de prévisualisation de parrainage est volontairement public pour l'attribution d'inscription et ne retourne que prénom/username. Son corps live ne filtre toutefois pas encore les suspensions et blocages; la migration candidate ajoute ces gardes tout en conservant le contrat d'inscription.
- Les fonctions SECURITY DEFINER authentifiées listées par l'advisor incluent des RPC admin/finance, Match et appels. Ne pas révoquer globalement leurs EXECUTE sans matrice d'accès et test de compatibilité; les migrations candidates doivent garder les RPC réellement nécessaires et protéger leurs corps.
- Le Performance Advisor signale 18 index non utilisés dans son échantillon. Aucun n'est supprimé : l'absence d'utilisation observée n'est pas une preuve qu'un index est inutile, notamment pour les chemins rares (paiements, modération, support, notifications).
- L'Health Advisor ne retourne aucune alerte dans ce contrôle.
- Inventaire Edge Functions live : six fonctions actives; aucune fonction `malachite-jaas-token` n'est déployée. Les secrets JaaS restent absents du Vault d'après le contrôle précédent. Les appels privés ne sont donc pas validés et ne doivent pas être réactivés.

**Décision inchangée : NO-GO production.** Aucun SQL, migration, secret, cron, Edge Function ou déploiement frontend n'a été modifié pendant ce contrôle. Les alertes advisor ne justifient pas un patch global automatique : la suite doit être appliquée comme cutover ordonné après export/restauration et validation des grants effectifs.


## Recontrôle direct Supabase — 29 novembre 2026, 22:xx (lecture seule)

- Production et staging répondent tous deux `ACTIVE_HEALTHY` sur PostgreSQL 17.12.
- Le ledger production contient maintenant **66 migrations**; la dernière est `20261129195209 fail_closed_calls_until_jaas_auth`. Cela corrige le snapshot antérieur à 65 migrations; il ne faut toujours pas déduire une liste de migrations à appliquer par simple différence de compte ou de timestamp.
- Vérification SQL read-only du verrouillage des appels : `authenticated` conserve SELECT sur `public.call_sessions`, mais INSERT/UPDATE/DELETE sont refusés; `start_call_session(uuid,uuid,text,text,timestamptz)` n'est pas exécutable par `authenticated`; le RPC de statut existe et la table de configuration fournisseur existe. Les appels restent donc fermés côté production, ce qui est cohérent avec le mode fail-closed.
- Inventaire Edge Functions production : six fonctions actives (`malachite-ai-manager`, `malachite-admin-push`, `username-login`, `admin-user-moderation`, `malachite-ai-worker`, `malachite-ad-creative`). `malachite-jaas-token` est absente; aucun appel JaaS privé ne peut être déclaré opérationnel.
- Agrégat des paiements : 5 enregistrements `valide`, 3 `rejete`, aucun en attente. Ce comptage ne valide ni un transfert réel, ni la réception d'argent, ni les destinataires. Les valeurs Airtel/Orange n'ont pas été lues ni modifiées pendant ce contrôle.
- Security Advisor relancé à 22:22 environ : 13 tables RLS sans policy (INFO), 1 fonction SECURITY DEFINER accessible à anon, 9 à authenticated, et protection contre les mots de passe compromis désactivée. Les avertissements doivent être traités individuellement selon les grants réels; aucune révocation globale n'est sûre.
- Aucun backup DB/Auth/Storage complet ni restore drill n'a été effectué par cette vérification. La réconciliation complète des migrations, la protection Auth, l'absence de l'issuer JaaS, la suppression de compte et la recette Android restent des portes non franchies.

**Décision : NO-GO inchangé.** Ce contrôle n'a effectué aucun changement de schéma, de données, de secret, de bénéficiaire, de cron, d'Edge Function ou de publication frontend. La seule migration nouvellement visible dans le ledger est une observation du runtime; son origine et son mode d'application doivent être confirmés dans le journal d'exploitation avant d'inférer quoi que ce soit.
