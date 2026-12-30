# Malachite — recontrôle production en lecture seule (30 décembre 2026)

## Périmètre

Contrôle réalisé sur le projet Supabase de production `tscsmemsvgacqioncash`, sans exécuter de DDL/DML, sans modifier de fonction, de privilège, de configuration Auth, de compte, de session ou de donnée membre.

- État projet : `ACTIVE_HEALTHY`.
- PostgreSQL : 17.12.
- Région : `eu-west-1`.
- Registre de migrations production : 128 entrées. Les cinq dernières sont comprises entre `20261226123109` et `20261227205828`.
- Les contrôles Supabase sécurité, performance et santé ont tous répondu `complete`.

## Alertes du contrôle de sécurité

Le contrôle avec seuil warning a retourné :

- 1 alerte `anon_security_definer_function_executable`, portant sur `public.get_malachite_referrer_preview(uuid)`.
- 17 alertes `authenticated_security_definer_function_executable`.
- 1 alerte Auth : la protection contre les mots de passe compromis est désactivée.

La fonction de prévisualisation de parrainage a été lue directement dans le catalogue PostgreSQL. Elle est `SECURITY DEFINER`, avec `search_path = ''`, et retourne uniquement `prenom` et `username` d'un profil public non suspendu. Pour un appelant authentifié, elle exclut aussi les cas de suspension/blocage. Les droits observés autorisent `anon`, `authenticated` et `service_role`. Cette exposition sert le parcours public de parrainage documenté dans l'audit antérieur : ne pas la révoquer sans remplacer et tester ce parcours.

Les 17 alertes authentifiées ne doivent pas être traitées par une révocation globale. Chaque RPC doit être examiné avec ses conditions `auth.uid()`, ses contrôles d'administration et ses tests négatifs avant toute modification.

La protection contre les mots de passe compromis est un réglage Auth qui n'est pas exposé par les outils de projet disponibles dans cette session. Aucun changement Auth n'a été tenté.

## Edge Functions production — versions relues

| Fonction | Version production |
|---|---:|
| `username-login` | 17 |
| `malachite-story-cleanup` | 1 |
| `malachite-jaas-token` | 16 |
| `malachite-call-push` | 10 |
| `malachite-ai-manager` | 32 |
| `malachite-ai-worker` | 19 |
| `malachite-message-push` | 1 |
| `malachite-ad-creative` | 10 |
| `admin-user-moderation` | 10 |
| `malachite-admin-push` | 12 |

Les fonctions réservées à la production `malachite-ad-creative` et `malachite-ai-worker` restent intactes dans le périmètre de l'intégration. La version production de `malachite-message-push` reste antérieure au code intégré qui ajoute le traitement des notifications générales : ce déploiement doit être coordonné avec la migration de la file de notifications et ne doit pas être fait isolément.

## Décision de livraison

- Aucun des 35 fichiers de migration candidats de la branche d'intégration n'a été appliqué à la production.
- Aucune Edge Function n'a été déployée à partir de la branche d'intégration.
- Les paiements restent désactivés.
- Aucun membre, compte, message ou média n'a été modifié.
- La sauvegarde complète et l'exercice de restauration de la base de production ne sont toujours pas vérifiés par les outils disponibles.
- Le workflow de publication refuse correctement de publier si des migrations ont changé depuis la base de l'audit live. Ne pas contourner ce garde-fou.
- Les previews Vercel signalées par le bot GitHub ont atteint la limite gratuite de déploiements quotidiens. Les validations CI GitHub Actions de la branche restent distinctes et réussies; aucun surclassement payant n'est requis ni autorisé par ce rapport.

**Verdict : intégration et validations automatisées réussies, mais pas de feu vert pour fusionner/publier les migrations membres en production tant que sauvegarde/restauration, audit final et séquencement SQL/Edge Functions ne sont pas prouvés.**
