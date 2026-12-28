# Malachite — vision produit et feuille de route

**Statut :** document de cadrage produit  
**Branche :** `product/romantic-first-platform`  
**Principe directeur :** les rencontres amoureuses sont la raison d'être de Malachite. L'amitié, les communautés et les interactions sociales enrichissent cette expérience sans la diluer.

## 1. Promesse

Malachite est un espace de rencontres et de relations humaines où l'on peut découvrir des personnes, manifester un intérêt réciproque, échanger en confiance et construire une relation à son rythme.

**Signature de travail :** « Les rencontres qui ont du sens. »

La plateforme doit être chaleureuse, élégante, accessible sur mobile et ordinateur, rapide et respectueuse de la vie privée.

## 2. Hiérarchie des expériences

1. **Rencontres amoureuses — priorité produit.** Découverte de profils, préférences, intentions relationnelles, intérêt réciproque et Match.
2. **Conversations — cœur de l'engagement.** Messagerie fiable, partage maîtrisé, présence et notifications utiles.
3. **Appels audio/vidéo — priorité technique immédiate.** Microphone, permissions, routage audio, réponse aux appels et stabilité multi-appareils doivent être validés avant toute promesse de disponibilité générale.
4. **Amitié et relations humaines.** Des intentions distinctes et explicites, sans confondre recherche amoureuse et recherche amicale.
5. **Communautés et social.** Espaces thématiques, activités et publications, introduits progressivement et conçus pour soutenir les rencontres plutôt que transformer le produit en fil d'actualité bruyant.
6. **Confiance et sécurité transversales.** Contrôle des interactions, blocage, signalement, modération, confidentialité et protection des personnes.

## 3. Parcours membre

### Découvrir avant de s'inscrire
- Une page publique explique clairement la proposition de valeur.
- Les visiteurs peuvent comprendre les fonctionnalités sans accéder aux données privées des membres.
- Les actions « Créer un compte » et « Se connecter » sont visibles.
- L'inscription et les rencontres sont réservées aux adultes (18 ans et plus).

### Créer un profil
- Collecter uniquement les informations nécessaires.
- Permettre à chaque membre de choisir et modifier ses intentions relationnelles.
- Expliquer la visibilité des photos et des informations du profil.
- Prévoir des contrôles de confidentialité compréhensibles.

### Faire une rencontre
- Découverte de profils selon des préférences explicites et des critères autorisés.
- Aucune révélation de coordonnées privées sans action volontaire.
- Le Match repose sur un intérêt réciproque.
- Les membres gardent le contrôle : passer, bloquer ou signaler.

### Faire connaissance
- La messagerie doit être fiable, lisible et accessible.
- Les appels ne sont proposés que lorsque les permissions, l'état de session et le fournisseur d'appel sont correctement validés.
- Les notifications doivent être utiles, maîtrisées et ouvrir le bon écran.

## 4. Principes d'expérience et de design

- Identité visuelle Malachite : vert profond, nuances minérales et accents sobres ; éviter les effets décoratifs qui nuisent à la lisibilité.
- Mobile d'abord, avec une adaptation soignée aux grands écrans.
- Tailles de texte, densité et médias réglables.
- Navigation courte, cohérente et prévisible.
- États de chargement, erreurs, absence de résultats et reprise réseau clairement expliqués.
- Accessibilité : contraste, zones tactiles, libellés et navigation clavier.
- Pas de mécanismes trompeurs, de faux profils, de compteurs artificiels ou de pression émotionnelle.

## 5. Priorités techniques non négociables

1. **Préserver l'existant.** Toute évolution commence par l'inspection du code et des tests concernés ; travailler dans une branche dédiée et proposer une PR.
2. **Appels et microphone.** Diagnostiquer séparément permissions, cycle de vie, fournisseur, jetons, WebRTC, routage écouteur/haut-parleur/Bluetooth et comportement sur appareils réels.
3. **Confidentialité et sécurité.** Aucun secret dans le dépôt ou les journaux ; contrôle d'accès côté serveur ; données privées jamais exposées par simple masquage de l'interface.
4. **Qualité des données.** Pas de migration ni de modification de production sans sauvegarde vérifiée, analyse de dérive et plan de retour arrière.
5. **Android durable.** Conserver le même identifiant d'application et la même clé de signature pour les mises à jour ; vérifier versionCode/versionName, signature et installation de mise à niveau avant publication.
6. **Tests réels.** Les tests automatisés ne remplacent pas les essais sur deux comptes et deux appareils physiques.
7. **Performance.** Mesurer le temps de démarrage, la découverte, les messages et l'établissement des appels ; corriger les causes mesurées plutôt que promettre des délais non garantis.

## 6. Feuille de route proposée

### Étape A — Stabiliser la fondation
- Auditer l'état actuel de `main`, les PR ouvertes et les workflows.
- Vérifier la chaîne de signature Android sans afficher ni exposer de secret.
- Continuer les tests du parcours anonyme, des messages et des appels.
- Clarifier les fonctionnalités réellement actives, désactivées ou en attente de validation.

### Étape B — Renforcer le cœur rencontre
- Formaliser les intentions relationnelles et les préférences de découverte.
- Améliorer les cartes de profils et les détails utiles à une première conversation.
- Rendre le Match réciproque explicite et compréhensible.
- Ajouter des contrôles de sécurité directement accessibles depuis un profil et une conversation.

### Étape C — Fiabiliser les conversations
- Vérifier envoi, réception, accusés, médias, reprise réseau et notifications.
- Tester les appels audio/vidéo sur deux comptes et plusieurs appareils.
- N'activer les appels en production qu'après validation complète du fournisseur et des contrôles serveur.

### Étape D — Ajouter l'amitié et les communautés
- Distinguer les intentions amoureuses, amicales et sociales.
- Introduire des communautés thématiques modérées.
- Garder les rencontres et les Matchs au premier plan de la navigation.

### Étape E — Lancement maîtrisé
- Tests d'accessibilité, sécurité, confidentialité et performance.
- Vérification de la sauvegarde et de la restauration.
- Validation des mises à jour Android signées.
- Déploiement progressif avec surveillance et procédure de retour arrière.

## 7. Mesures de réussite

- Taux de profils complétés volontairement.
- Qualité et réciprocité des Matchs, plutôt que volume brut de likes.
- Conversations démarrées après un Match et retours des membres.
- Fiabilité de livraison des messages et stabilité des appels.
- Signalements traités, délais de modération et récidives.
- Temps de chargement et taux d'erreurs sur mobile.
- Taux de réussite des mises à jour Android sans désinstallation.

Aucune métrique ne doit encourager le harcèlement, les interactions non consenties ou la collecte excessive de données.

## 8. Décisions de gouvernance

- Cette feuille de route est un cadrage, pas une autorisation de déployer.
- Les changements de base de données, de paiements, d'authentification ou de production exigent une revue séparée.
- Les PR Android déjà ouvertes restent soumises à leurs propres tests et validations physiques.
- Toute fonctionnalité nouvelle doit préciser : valeur membre, données utilisées, risques, tests, plan de déploiement et retour arrière.

---

**Vision retenue :** une plateforme sociale de relations humaines dont le cœur, la première impression et le parcours principal restent les rencontres amoureuses.
