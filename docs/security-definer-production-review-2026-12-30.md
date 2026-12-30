# Malachite — revue ciblée des fonctions SECURITY DEFINER en production

Date : 30 décembre 2026  
Projet : `tscsmemsvgacqioncash`  
Nature : inspection SQL en lecture seule ; aucune modification de fonction, ACL, donnée ou configuration.

## Résultat synthétique

Le linter Supabase signale 17 fonctions `SECURITY DEFINER` exécutables par `authenticated`, et une fonction également exécutable par `anon`. Une alerte distincte concerne la protection Auth contre les mots de passe compromis, désactivée.

L'inspection du catalogue PostgreSQL confirme que les 18 fonctions de l'API exposée contrôlées dans ce périmètre ont toutes `search_path = ''`. Les droits observés sont limités à `authenticated` et `service_role` pour les 17 fonctions réservées aux membres ou à l'administration. La seule exception publique est `get_malachite_referrer_preview(uuid)`, également accordée à `anon`.

**Conclusion importante :** l'alerte du linter décrit une surface d'exécution privilégiée ; elle ne prouve pas à elle seule une vulnérabilité. Il serait dangereux de révoquer en bloc les droits `EXECUTE`, car cela casserait des parcours membres. Il faut auditer chaque contrat fonctionnel et tester les refus d'accès avant toute modification.

## Fonctions examinées et contrôle d'accès observé

| Fonction | ACL / contrôle principal constaté |
|---|---|
| `admin_malachite_referrals()` | `authenticated`; vérifie une session et `private.is_admin()` avant lecture. |
| `create_story(...)` | `authenticated`; exige `auth.uid()`, refuse les comptes suspendus, valide le média, le chemin propriétaire et l'audience Match. |
| `est_match(uuid)` | `authenticated`; délègue à `private.est_match`, qui exige un utilisateur connecté, un profil public, une relation réciproque et compatible. |
| `founder_business_overview(timestamptz,timestamptz)` | `authenticated`; exige `private.is_admin()`, valide l'intervalle ; données financières confirmées séparées des déclarations. |
| `get_malachite_referrer_preview(uuid)` | `anon`, `authenticated`; retourne seulement prénom et nom d'utilisateur d'un profil public non suspendu, et applique les contrôles de blocage pour un utilisateur connecté. |
| `mal_business_create_founder_account(...)` | `authenticated`; vérifie l'identité dans `private.admins` avant toute création/mise à jour. |
| `match_like_quota()` | `authenticated`; délègue à une fonction privée qui exige une session et refuse les comptes suspendus. |
| `match_received_likes()` | `authenticated`; exige une session ; filtre profils privés, blocages et suspensions ; limite les identifiants visibles selon Premium. |
| `match_relation_compatible_ids()` | `authenticated`; exige une session et refuse les comptes suspendus ; renvoie les profils publics compatibles. |
| `my_story_match_candidates()` | `authenticated`; limite aux Matchs de l'utilisateur courant, en filtrant blocages et suspensions. |
| `public_status_badges()` | `authenticated`; exige une session ; masque les profils privés aux autres membres et filtre blocages/suspensions. |
| `save_my_profile(jsonb,jsonb)` | `authenticated`; lie l'identifiant de profil à `auth.uid()`, valide âge 18–100, nom d'utilisateur, avatar et données privées. |
| `start_call_session(...)` | `authenticated`; exige une session, un fournisseur d'appel actif, des participants valides, et vérifie suspension/blocage et expiration. |
| `update_my_app_settings(jsonb)` | `authenticated`; exige une session et limite les clés JSON aux réglages autorisés. |
| `update_my_avatar(jsonb)` | `authenticated`; exige une session, contrôle le type, la taille et la configuration d'avatar. |
| `update_my_call_session_status(uuid,text)` | `authenticated`; exige une session, limite les participants à l'appel, contrôle suspension/blocage et transitions d'état. |
| `update_my_preferences(jsonb)` | `authenticated`; exige une session, limite les clés et valide les tranches d'âge et les listes. |

## Points à traiter séparément

1. **Prévisualisation de parrainage publique.** L'accès `anon` semble intentionnel pour l'écran de parrainage. Le limiter à `authenticated` sans alternative casserait les liens de parrainage pour les visiteurs. Il faut conserver ce parcours et tester explicitement qu'aucun champ privé n'est retourné, qu'un profil privé/suspendu est masqué et qu'un blocage est respecté pour les membres connectés.
2. **Fonctions Match.** Les wrappers publics délèguent à des fonctions du schéma `private` qui vérifient `auth.uid()`. La sécurité dépend donc aussi des ACL du schéma privé et de ces fonctions internes ; la simple alerte sur le wrapper ne suffit pas pour conclure à un défaut.
3. **Fonctions d'administration.** Les deux rapports fondateur contrôlent `private.is_admin()`. La création du compte Business fondateur vérifie directement `private.admins`. Préserver les tests négatifs d'accès non-admin.
4. **Protection des mots de passe compromis.** Alerte Auth distincte. Le réglage n'est pas modifiable par les outils projet disponibles ici ; aucune modification n'a été tentée.

## Prochaine validation technique

Avant toute correction ACL en production :
- vérifier les privilèges du schéma `private` et les droits `EXECUTE` sur chaque fonction privée appelée ;
- exécuter les tests négatifs avec rôles anon/authenticated, utilisateur A/B, compte suspendu, profil privé, utilisateur bloqué et non-admin ;
- conserver les contrats UI/API et les tests de parcours Stories, Match, profil, Business, appels et administration ;
- proposer des migrations ciblées seulement après comparaison avec le code et les tests d'intégration.

## Périmètre de sûreté

Cette revue est en lecture seule. Aucun `REVOKE`, `GRANT`, `ALTER FUNCTION`, migration, déploiement Edge Function, mise à jour Auth ou changement de données n'a été exécuté en production. Les paiements restent désactivés.


## Vérification complémentaire du schéma privé

Le contrôle catalogue complémentaire confirme :

- Le schéma `private` n'accorde pas `USAGE` à `anon`; `authenticated` et `service_role` ont `USAGE`.
- Les fonctions privées internes `private.est_match`, `private.match_like_quota`, `private.match_received_likes` et `private.match_relation_compatible_ids` ont un droit `EXECUTE` réservé à `postgres` dans leurs ACL explicites. Les wrappers `SECURITY DEFINER` les appellent sous le propriétaire de fonction.
- Les helpers `private.is_admin()`, `private.is_blocked_with(uuid)` et `private.is_suspended(uuid)` sont exécutables par `authenticated`, mais sont eux-mêmes `SECURITY DEFINER`, fixent `search_path = ''` et sont consultés par les contrôles d'accès des fonctions métier.

Cette vérification réduit le risque d'exposition directe des fonctions Match internes aux rôles API. Elle ne remplace pas les tests négatifs par rôle et par scénario ; aucune ACL n'a été modifiée.
