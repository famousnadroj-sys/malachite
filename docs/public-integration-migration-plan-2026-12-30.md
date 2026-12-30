# Malachite — plan de convergence publique (30 décembre 2026)

## Périmètre et garde-fous

Ce dossier prépare la convergence du schéma public vers les fonctionnalités membres intégrées dans `malachite-public-integration-2026-12`. Il ne constitue pas une autorisation d'exécuter les migrations sur la production.

- Projet Supabase de production : `tscsmemsvgacqioncash`.
- Projet Supabase de recette déjà disponible : `sbawknyxcjslvhknomkd`.
- Inventaire consulté : 128 migrations enregistrées en production et 212 en recette.
- La recette possède déjà les tables et fonctions de Groupes, appels de groupe, fil social, localisation RDC et notifications introduites par ce lot.
- Aucun SQL de migration n'a été exécuté sur la production pendant cette intégration.
- Les deux migrations de registre de session de prévisualisation propriétaire ne font pas partie de cette livraison.
- Les fonctions production-only `malachite-ad-creative` et `malachite-ai-worker` sont hors périmètre et doivent rester intactes.
- Les paiements restent désactivés.

## Séparation stricte des migrations

Les migrations de convergence de recette qui portent explicitement « align with production » ou « align ... existing migration » sont conservées dans `supabase/reconciliation/test-only/`. Elles ne doivent pas être rejouées en production :

1. `20261227214440_align_call_session_lifecycle_with_production.sql`
2. `20261227221551_align_realtime_publication_with_production.sql`
3. `20261227222556_align_entitlement_expiry_notifications_cron.sql`
4. `20261227231358_align_profile_city_field_from_existing_migration.sql`

Elles ont servi à réconcilier la recette avec des objets déjà présents en production; elles ne sont pas des migrations de livraison publique.

## Ordre de dépendances pour les migrations candidates

Les fichiers conservés sous `supabase/migrations/` sont ordonnés par timestamp et regroupés par dépendances :

1. **Business et sécurité de visibilité**
   - `20261227193324_business_public_visibility_requires_verification.sql`
   - `20261227234438_hide_suspended_and_expired_business_owners.sql`
   - `20261228133000_block_suspended_business_content_mutations.sql`
   - `20261228200337_malachite_business_member_self_signup.sql`

   Dépendent des tables Business déjà présentes et des helpers de suspension. La visibilité publique reste conditionnée à la vérification et à l'abonnement actif.

2. **Appels et fonctions de sécurité existantes**
   - `20261227214834_preserve_accepted_call_expiry_with_idempotent_transitions.sql`
   - `20261227215706_revoke_client_execute_on_private_trigger_functions.sql`
   - `20261228115000_harden_referrer_preview_suspended_actor.sql`
   - `20261227221133_story_media_reads_enforce_audience.sql`
   - `20261227235604_harden_direct_message_and_chat_media_access.sql`

   Ces fichiers remplacent des fonctions/policies ciblées. Ils doivent être vérifiés contre les définitions et policies réelles de production avant exécution. Ils ne suppriment aucune ligne métier.

3. **Droits Premium et notifications**
   - `20261227223239_align_premium_entitlement_inheritance.sql`
   - `20261227223752_entitlement_renewal_reminders.sql`
   - `20261227224200_member_notification_push_project_url_secret.sql`
   - `20261227224351_member_notification_push_queue.sql`
   - `20261227225115_story_reaction_notifications.sql`
   - `20261227225406_story_notification_deep_link.sql`

   Dépendent de `statuts`, `paiements`, `user_notifications`, `story_reactions`, `stories`, `message_push_subscriptions`, Vault, pg_net et pg_cron. Le contrôle de production a confirmé que les clés VAPID et `malachite_push_hook` existent, mais que `malachite_push_project_url` manquait. La migration `20261227224200` ajoute uniquement cette URL publique à Vault si elle n'existe pas déjà. Le code de l'Edge Function `malachite-message-push` a été étendu dans cette branche pour traiter `action=notification`; il doit être déployé avant que le déclencheur de file soit activé.

   Le cron d'expiration `malachite-entitlement-expiry-notifications` existe déjà en production. Le fichier de recette qui le recrée est donc classé test-only.

4. **Référentiel géographique RDC et compatibilité des anciens clients**
   - `20261227232112_drc_national_location_reference_and_profile_fields.sql`
   - `20261227233138_preserve_private_location_for_legacy_profile_clients.sql`
   - `20261228000100_preserve_profile_location_for_legacy_clients.sql`
   - `20261228000110_grant_public_location_column_reads.sql`

   La définition de `public.save_my_profile(jsonb,jsonb)` a été relue sur la production. Les ancres de remplacement utilisées par les migrations de compatibilité sont présentes; le champ public `ville` existe déjà, tandis que les colonnes structurées province/zone doivent être ajoutées. Les valeurs privées doivent rester dans `prives.prefs`; seules les colonnes publiques nécessaires reçoivent un droit SELECT.

5. **Groupes et appels de groupe**
   - `20261228001000_malachite_group_chat_foundation.sql`
   - `20261228003000_harden_group_chat_media_for_suspended_members.sql`
   - `20261228004000_expand_group_media_mobile_mime_support.sql`
   - `20261228006000_add_group_members_to_realtime_publication.sql`
   - `20261228008000_scope_group_membership_helpers_to_current_user.sql`
   - `20261228120000_harden_suspended_group_mutations.sql`
   - `20261228150000_group_call_sessions_isolated_from_direct_calls.sql`
   - `20261228153000_harden_group_call_invitation_and_owner_exit.sql`
   - `20261228154500_harden_group_call_entitlement_and_session_rules.sql`
   - `20261228160000_notify_group_call_invites.sql`
   - `20261228170000_add_missing_fk_supporting_indexes.sql`

   Les appels de groupe utilisent des tables séparées des appels privés et réutilisent les contrôles d'éligibilité existants. Ils ne créent pas de ventes ni n'activent les paiements.

6. **Fil social et ACL**
   - `20261228180000_community_social_feed_v1.sql`
   - `20261228190000_community_feed_realtime.sql`
   - `20261228200000_add_community_comment_author_index.sql`
   - `20261229193441_revoke_unsafe_client_table_privileges.sql`

   Les trois tables du fil social sont protégées par RLS. Les privilèges clients sont limités aux opérations réellement utilisées; les droits de service ne sont pas remplacés par des droits anon.

## Vérifications déjà faites

- La recette Supabase contient les tables de groupes, appels de groupe, posts, commentaires, réactions et référentiel RDC.
- La production contient les fondations existantes pour profils, messages, Stories, Business, notifications, paiements et abonnements.
- Les clés VAPID et le hook Push sont présents dans Vault production; aucun contenu secret n'a été lu.
- Le cron d'expiration Premium existe déjà.
- La fonction `save_my_profile(jsonb,jsonb)` a été examinée pour confirmer les ancres des migrations de compatibilité.
- Le code de livraison ne redirige plus les membres vers l'URL Supabase de recette.
- L'Edge Function Push conserve son chemin `action=message` et ajoute un chemin séparé `action=notification`.

## Edge Functions nécessaires à la livraison

Les sources membres/admin suivantes sont intégrées de façon additive dans la branche, sans déploiement en production à ce stade :

- `username-login`, `malachite-jaas-token`, `malachite-jaas-group-token`
- `malachite-call-push`, `malachite-message-push`, `malachite-admin-push`
- `malachite-ai-manager`, `admin-user-moderation`

`malachite-jaas-group-token` est le fournisseur de jetons pour les appels de groupe et dépend des tables/RPC ajoutées par les migrations Groupes. `malachite-message-push` conserve le chemin historique `action=message` et ajoute `action=notification` pour la file des notifications générales. Les origines de prévisualisation restent autorisées uniquement quand l'Edge Function s'exécute sur le projet Supabase de recette.

La fonction `malachite-ad-creative` n'est pas remplacée par la version de recette; `malachite-ai-worker` reste également intacte. Le workflow Pages vérifie désormais que le JavaScript public utilise exclusivement l'URL et la clé publishable de production, tandis que les prévisualisations isolées continuent d'utiliser leur source séparée.

## Tests et conditions avant application en production

Le workflow `.github/workflows/validate.yml` lance les tests JavaScript, les contrôles de sécurité et les fixtures PostgreSQL. Les tests SQL Groupes, appels de groupe, profils suspendus, ACL Social et Push sont versionnés dans `supabase/tests/`.

Avant toute application en production, il reste obligatoire de :
- exécuter le workflow complet sur le commit de livraison;
- vérifier les migrations sur une base PostgreSQL fraîche via les services PostgreSQL du workflow, et sur la recette existante sans toucher aux données de production;
- déployer d'abord l'Edge Function Push compatible;
- obtenir une sauvegarde de production vérifiée et un exercice de restauration;
- comparer les définitions réelles de fonctions, policies, buckets et publications à la fin du test;
- exécuter les migrations candidates dans l'ordre, sans les migrations test-only;
- vérifier les comptes, sessions, messages, médias, Stories et données Business après migration.

À cette étape, aucune sauvegarde/restauration de production n'est déclarée comme effectuée et aucune migration de ce lot n'est déclarée appliquée à la production. La publication publique reste donc bloquée jusqu'à la réussite de ces contrôles.
