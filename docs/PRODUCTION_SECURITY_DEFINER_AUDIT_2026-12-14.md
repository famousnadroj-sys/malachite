# MALACHITE — audit des fonctions SECURITY DEFINER en production

**Date :** 14 décembre 2026  
**Projet :** `tscsmemsvgacqioncash`  
**Nature :** audit de catalogues et de code SQL, lecture seule. Aucun compte, message, profil ou paiement n'a été lu. Aucun privilège ni fonction n'a été modifié.

## Résultat du Security Advisor

Le contrôle Supabase complet est disponible et rapporte :
- 1 avertissement « anon can execute SECURITY DEFINER » ;
- 13 avertissements « authenticated can execute SECURITY DEFINER » ;
- l'avertissement anonyme concerne également une fonction comptée dans les 13 avertissements authentifiés ;
- 1 avertissement Auth distinct : protection des mots de passe compromis désactivée ;
- aucun finding de sévérité critique n'a été renvoyé par le contrôle de sécurité.

Un avertissement SECURITY DEFINER n'est pas automatiquement une vulnérabilité. Il faut vérifier l'identité, les contrôles d'autorisation, le chemin de recherche et les données retournées. Aucune révocation globale n'a été faite.

## Fonctions publiques signalées — revue de code

Toutes les fonctions SECURITY DEFINER publiques examinées utilisent `search_path = ''`, à l'exception du trigger technique `rls_auto_enable()` qui fixe `search_path = pg_catalog`. Les noms d'objets sont qualifiés par leur schéma.

| Fonction | Accès observé | Contrôle observé |
|---|---|---|
| `admin_malachite_referrals()` | authenticated | exige `auth.uid()` et `private.is_admin()` avant de retourner les références |
| `est_match(uuid)` | authenticated | délègue à `private.est_match`, qui exige une session, un profil public, une compatibilité, et un match réciproque |
| `founder_business_overview(timestamptz,timestamptz)` | authenticated | exige `auth.uid()` et `private.is_admin()`, valide l'intervalle |
| `get_malachite_referrer_preview(uuid)` | anon + authenticated | ne retourne que prénom et username d'un profil public non suspendu ; vérifie aussi les blocages pour un visiteur connecté |
| `match_like_quota()` | authenticated | délègue à une fonction privée qui exige une session et refuse les comptes suspendus |
| `match_received_likes()` | authenticated | calcule les likes reçus pour `auth.uid()`, filtre profils privés, blocages et suspensions |
| `match_relation_compatible_ids()` | authenticated | délègue à une fonction privée qui exige une session et calcule à partir des préférences du compte courant |
| `public_status_badges()` | authenticated | exige une session ; ne retourne que les profils publics ou le profil courant et filtre blocages/suspensions |
| `save_my_profile(jsonb,jsonb)` | authenticated | exige `auth.uid()`, impose l'identifiant de profil courant, valide l'âge 18–100 et les avatars |
| `start_call_session(...)` | authenticated | lie l'appelant à `auth.uid()`, contrôle l'autre profil, les blocages, suspensions, match réciproque, droit d'appel et expiration serveur |
| `update_my_avatar(jsonb)` | authenticated | exige `auth.uid()`, valide le type, la taille et le chemin de fichier appartenant au compte |
| `update_my_call_session_status(uuid,text)` | authenticated | vérifie que le compte courant participe à l'appel et contrôle les transitions d'état |
| `update_my_preferences(jsonb)` | authenticated | exige `auth.uid()`, limite les clés, types, tailles et tranches d'âge |

Les fonctions privées déléguées par ces RPC ont également été relues : les fonctions de matching/quota utilisent `auth.uid()` et ne prennent pas un identifiant utilisateur arbitraire comme identité du demandeur.

## Autres fonctions SECURITY DEFINER publiques

Les fonctions suivantes n'ont pas de droit EXECUTE pour `anon` ni `authenticated` dans le contrôle des privilèges effectifs :
- `admin_check(uuid)`
- `call_provider_is_enabled()`
- `call_session_token_eligible(uuid,uuid)`
- `consume_username_login_attempt(text,text)`
- `est_premium(uuid)`
- `founder_finance_summary(timestamptz,timestamptz)`
- `get_malachite_push_secrets()`
- `limite_messages()`
- `limite_rdv()`
- `rls_auto_enable()`
- `verify_malachite_ai_worker_signature(text,text,text)`

Les contrôles de privilèges ont été lus avec `has_function_privilege`; aucun privilège n'a été changé.

## Point à traiter explicitement : aperçu de parrainage public

`public.get_malachite_referrer_preview(uuid)` est la seule fonction observée exécutable par `anon`. Son code limite la réponse au prénom et au nom d'utilisateur d'un profil public, non suspendu. Cette ouverture semble correspondre à l'aperçu de parrainage public voulu par le produit.

Mesure prudente : vérifier que l'interface ne permet pas de parcourir une liste d'identifiants, qu'aucun champ privé n'est ajouté à la réponse, et envisager une limitation de débit adaptée. Ne pas supprimer cette fonction sans vérifier le parcours d'inscription/parrainage.

## Point de configuration à confirmer : schéma privé

Le contrôle SQL indique :
- `anon` n'a pas USAGE sur le schéma `private` ;
- `authenticated` possède USAGE sur `private` ;
- le paramètre SQL `pgrst.db_schemas` n'a pas renvoyé de valeur lisible dans cette session.

Cela ne prouve pas que `private` est exposé par l'API REST. Il faut confirmer dans les réglages Data API de Supabase que le schéma `private` n'est pas dans la liste des schémas exposés. Ne pas révoquer USAGE avant un test complet : certaines fonctions SECURITY DEFINER et certains appels internes peuvent dépendre des droits du propriétaire, mais il faut confirmer le modèle réel.

## Blocage Auth

La protection Supabase contre les mots de passe compromis reste désactivée. Le contrôle Supabase la signale séparément. La documentation officielle indique que cette protection vérifie les mots de passe divulgués via Pwned Passwords et qu'elle est disponible sur les plans Pro et supérieurs :
https://supabase.com/docs/guides/auth/password-security

Aucun outil connecté disponible dans cette session ne permet de modifier ce paramètre Auth. L'action reste donc à faire dans Authentication → Attack Protection / Password Security du Dashboard, puis à vérifier par un test de mot de passe connu compromis (sans utiliser le mot de passe d'un membre).

## Conclusion

Aucun correctif de privilège n'a été appliqué à l'aveugle. Les avertissements des RPC authentifiés ont des contrôles `auth.uid()` ou `private.is_admin()` observés dans leur code ; la fonction de prévisualisation publique est limitée aux champs d'un profil public. Le schéma privé et le risque d'énumération de la prévisualisation restent à confirmer côté configuration et parcours.

La protection des mots de passe compromis demeure un blocage de lancement. Le verdict global reste **NO-GO**.


## Revue complémentaire des Edge Functions sans vérification JWT native

La liste des neuf fonctions actives a été consultée. Cinq ont `verify_jwt=false` et doivent donc authentifier ou signer elles-mêmes les requêtes. Les sources déployées ont été relues (versions ci-dessous) :

| Fonction | Version | Protection observée |
|---|---:|---|
| `username-login` | 15 | endpoint public de connexion ; CORS GitHub Pages, POST uniquement, corps limité à 8 Kio, username normalisé, limitation atomique via `consume_username_login_attempt`, authentification par mot de passe Supabase avant émission de session |
| `malachite-call-push` | 9 | vérifie le bearer via `auth.getUser`, lie l'appel au caller authentifié, session pending non expirée, destinataire depuis la session, hôtes Web Push allowlistés, corps limité à 8 Kio |
| `malachite-ai-worker` | 19 | corps limité à 8 Kio, timestamp court, HMAC SHA-256 vérifié en base, nonce anti-rejeu persistant |
| `malachite-jaas-token` | 16 | vérifie le bearer via `auth.getUser`, exige que l'utilisateur soit participant d'une session acceptée et non expirée, puis appelle l'éligibilité en base avant de signer un jeton JaaS à expiration bornée |
| `malachite-admin-push` | 12 | webhook interne protégé par secret partagé comparé en temps constant ; actions d'administration sur appareil protégées par session vérifiée et contrôle admin ; corps limité à 8 Kio |

Les quatre autres fonctions actives ont `verify_jwt=true` : `malachite-ad-creative` v10, `malachite-ai-manager` v32 et `admin-user-moderation` v10 (ainsi que les autres entrées JWT vérifiées dans la liste déployée). Leur code n'a pas été modifié dans cette revue.

### Amélioration défense-en-profondeur à programmer

Le webhook `malachite-admin-push` utilise encore un secret statique dans `x-malachite-hook`, sans timestamp ni nonce anti-rejeu. D'après le code déployé, les actions autorisées par ce chemin déclenchent des notifications aux administrateurs et ne valident ni n'activent un paiement. Le risque observé est donc principalement le rejeu/spam de notifications ou la consommation de la file de notification en cas de fuite du secret, pas l'approbation directe d'un paiement.

Amélioration recommandée : remplacer le secret statique par une signature HMAC du corps exact + timestamp court + nonce à usage unique, avec vérification atomique et migration coordonnée du trigger SQL et de l'Edge Function. Ne pas faire un changement unilatéral : il faut déployer le vérificateur compatible, basculer le trigger, tester, puis retirer l'ancien header. Cette modification n'a pas été appliquée dans ce cycle.

### Limite de la revue

La revue des cinq fonctions ci-dessus est ciblée sur l'authentification et les garde-fous d'entrée. Elle ne remplace pas un audit complet de chaque flux métier, des quotas fournisseur, ni des tests d'intrusion externes.
