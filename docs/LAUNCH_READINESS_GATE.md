# MALACHITE — Conditions de déverrouillage du lancement

Ce document définit les contrôles humains obligatoires avant d'autoriser la publication publique. Les variables GitHub Actions suivantes doivent rester absentes ou à `false` tant que les preuves ci-dessous ne sont pas disponibles :

- `MALACHITE_DB_SECURITY_READY=true` : uniquement après application et vérification des migrations de sécurité de profil, de pause des paiements et de verrouillage des mutations de sessions d'appel sur la base de production.
- `MALACHITE_LAUNCH_APPROVED=true` : uniquement après validation de tous les points produit, juridique, opérationnels et de récupération ci-dessous.

## 1. Base de données et sécurité

- [ ] Migrations de profil appliquées : `save_my_profile` en SECURITY DEFINER, `search_path` vide, écritures directes retirées, RPC avatar/préférences vérifiées.
- [ ] Paiements fermés tant que le numéro dédié et les tarifs ne sont pas confirmés ; la table `config` n'est pas lisible par les rôles clients.
- [ ] Tests RLS et tests de non-régression passés sur un environnement de test représentatif.
- [ ] Sauvegarde de production vérifiée et restauration réelle testée avant changement.
- [ ] Plan de suppression de compte finalisé, testé et cohérent avec la conservation des messages, reçus, médias et signalements.

## 2. Inscription et sécurité des membres

- [ ] Confirmer le mode d'inscription définitif. Le code actuel implémente e-mail/mot de passe. Un parcours e-mail/mot de passe + Google avait été proposé, mais l'acceptation finale de Google n'est pas établie. Aucune exigence Malachite confirmée de téléphone + SMS n'a été retrouvée ; ne pas la déduire du projet RArs.
- [ ] Si Google est choisi : configurer OAuth, URL de redirection, consentement et tests réels. Si un autre mode est choisi, le spécifier et le tester avant lancement.
- [ ] Confirmer la règle 18+ et décider si l'auto-déclaration d'âge est suffisante ou si un contrôle supplémentaire est nécessaire.
- [ ] Tester récupération de compte, changement de téléphone/e-mail, sessions, déconnexion et révocation.

## 3. Juridique, modération et confidentialité

- [ ] Conditions d'utilisation et politique de confidentialité relues et approuvées pour les pays réellement ciblés, avec conseil juridique compétent.
- [ ] Règles de conservation et suppression des données documentées.
- [ ] Signalement, blocage, suspension, recours et accès administrateur testés.
- [ ] Les administrateurs n'ont pas d'accès général aux messages privés sans procédure autorisée et auditée.
- [ ] Procédure d'incident et contact de support opérationnel.

## 4. Paiements et appels

- [ ] Nouvelle SIM Airtel Money dédiée reçue et titulaire/récupération vérifiés ; aucun ancien numéro ne doit être réutilisé sans confirmation explicite.
- [ ] Prix Premium et Boost approuvés par le propriétaire, durée et avantages alignés sur le code.
- [ ] Procédure de vérification des paiements et des reçus testée de bout en bout.
- [ ] Backend JaaS présent en production : Edge Function `malachite-jaas-token` active (version 11 au 10 décembre 2026), avec validation du jeton utilisateur, contrôle d'appartenance à la session acceptée, contrôle d'éligibilité côté serveur et signature JWT RS256. La configuration `private.call_provider_config.enabled` est actuellement `true`. Cela ne prouve toutefois pas que les identifiants JaaS sont valides ni que la création de jeton et une conversation réelle fonctionnent : vérifier le statut authentifié du fournisseur et effectuer le protocole de test réel à deux téléphones décrit ci-dessous avant d'annoncer les appels comme opérationnels. Ne pas vendre le Pass Appels avant ces vérifications.

## 5. Publication et exploitation

- [ ] URL publique définitive approuvée : domaine personnalisé vérifié ou acceptation explicite de l'URL GitHub Pages.
- [ ] HTTPS, redirections, sitemap, robots.txt, page 404 et prévisualisation isolée vérifiés.
- [ ] Tests réels sur Android, navigateurs mobiles et ordinateur.
- [ ] Journalisation, alertes, quotas, coûts et procédure de retour arrière vérifiés.
- [ ] CI complète verte sur la branche destinée à `main`.
- [ ] Le smoke test de l'artefact de publication passe avant toute publication.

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
