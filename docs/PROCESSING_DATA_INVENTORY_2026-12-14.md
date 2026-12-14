# MALACHITE — inventaire technique des données et flux

**Date de vérification : 14 décembre 2026**  
**Statut : inventaire technique interne préparatoire, non approuvé juridiquement.**

## Méthode et limites

Inventaire construit à partir des noms de colonnes, contraintes, politiques RLS, buckets Storage et sources des Edge Functions de production. Les requêtes étaient en lecture seule et n'ont pas consulté les lignes de profils, messages, reçus, numéros ou comptes membres. Il décrit les catégories que le schéma peut traiter ; il ne prouve pas qu'une catégorie a été collectée pour chaque membre.

Projet Supabase de production : `tscsmemsvgacqioncash`, région `eu-west-1` (Irlande). Les six buckets Storage observés sont tous marqués privés.

## 1. Catégories de données observées

| Domaine | Données / champs présents dans le schéma | Finalité technique apparente | Sensibilité / remarque |
|---|---|---|---|
| Authentification | Adresse e-mail, téléphone, hash de mot de passe, confirmations et jetons de récupération, identités de fournisseurs, métadonnées de compte | Création, connexion, récupération et gestion du compte | Très sensible ; les mots de passe ne sont pas stockés en clair dans le schéma Auth |
| Sessions et sécurité | IP, agent utilisateur, horodatages, facteur MFA, secret TOTP, identifiants WebAuthn, niveaux AAL | Sécurité de session, MFA, détection d'abus | Données d'authentification et de sécurité à accès strict |
| Profil | Prénom, âge, genre, commune, quartier, profession, biographie, intérêts, photos, avatar, préférences, prompts, nom d'utilisateur, dernière présence, confidentialité | Profil et découverte de membres | Données personnelles ; photos et localisation demandent une attention particulière |
| Coordonnées privées | Nom complet, adresse, téléphone, préférences | Données privées séparées du profil public | Très sensible ; non destiné à l'affichage public |
| Relations et sûreté | Likes, blocages, referrals, suspensions, historique d'actions administrateur | Matching, prévention des abus, modération et audit | Peut révéler des relations et des décisions de modération |
| Messagerie | Identifiants expéditeur/destinataire, texte, type et chemin du média, date, reçus de livraison/lecture | Conversation et état de livraison | Contenu privé ; les pièces jointes sont stockées séparément |
| Rendez-vous | Participants, date/heure, lieu, message, lien de carte, statut | Organisation de rencontres | Peut révéler des déplacements et lieux de rendez-vous |
| Appels | Identifiants appelant/appelé, identifiant de salle, mode audio/vidéo, statut, création, expiration et fin | Gestion des sessions et accès aux appels | Métadonnées d'appel ; les flux audio/vidéo sont gérés par JaaS, pas par les colonnes SQL de MALACHITE |
| Paiements | Membre, offre, référence de transaction, opérateur, statut, motif de revue, horodatages, période d'avantage, chemin du reçu, cible éventuelle | Réception et revue manuelle de demandes de paiement | Référence et justificatif peuvent contenir des numéros, montants et données financières ; intake désactivé |
| Support et signalements | Catégorie, sujet, message, motif, statut, réponse administrative, personne qui traite et dates | Assistance, signalement et recours | Peut contenir des informations sensibles communiquées librement par un membre |
| Notifications push | Endpoint Web Push, clés `p256dh` et `auth`, appareil, dates de création/dernière activité/révocation | Alertes d'appel et notifications administrateur | Jetons techniques confidentiels ; l'hôte observé des abonnements actuels est FCM |
| Supervision et IA | Comptages agrégés, alertes, tâche/revue, modèle, statut, compteurs de caractères, durée, résumé et erreurs | Supervision de l'exploitation et aide à la revue humaine | Vérifier que les champs `details`, `summary` et `metrics` ne reçoivent jamais de texte membre non nécessaire |
| Tentatives de connexion | Hash d'IP, hash de nom d'utilisateur, horodatage | Limitation d'essais et prévention de brute force | Pseudonymisation, pas anonymisation ; rétention configurée à 24 h pour le nettoyage |
| Comptabilité interne | Montants brut/frais/commission/net, devise, pays, canal, référence, dates | Journal financier interne | À valider avec le conseil et la comptabilité |

## 2. Stockage de fichiers observé

Tous les buckets ci-dessous ont `public=false` lors de la vérification.

| Bucket | Limite observée | Types principaux | Usage apparent |
|---|---:|---|---|
| `profile-photos` | 5 Mio | JPEG, PNG, WebP, GIF | Photos de profil |
| `photos` | 5 Mio | JPEG, PNG, WebP, GIF | Bucket historique de photos |
| `chat-media` | 50 Mio | Images, audio, vidéo, documents et texte | Médias et documents de conversation |
| `payment-receipts` | 5 Mio | JPEG, PNG, WebP | Justificatifs de paiement |
| `malachite-campaigns` | 1,5 Mio | JPEG, PNG, WebP | Images de campagnes |
| `malachite-campaign-media` | 20 Mio | WebP, JPEG, PNG | Médias de campagnes |

La confidentialité des buckets ne fixe pas à elle seule les règles de conservation, de suppression ou d'accès aux fichiers. Les politiques Storage et les chemins d'objets doivent être revus avec le cycle de vie des comptes.

## 3. Destinataires et prestataires techniques observés

| Prestataire | Flux constaté | Points à faire confirmer |
|---|---|---|
| Supabase | Auth, base de données, Storage, Edge Functions, Realtime ; projet principal en Irlande | DPA, sous-traitants, sauvegardes, transferts, lieux secondaires, suppression et délais |
| 8x8 / JaaS | Jetons d'accès et métadonnées de sessions ; flux audio/vidéo entre participants | Régions effectives, routage média, logs, rétention, sous-traitants, traitement des incidents |
| Google Firebase Cloud Messaging (FCM) | Livraison de notifications Web Push ; les notifications d'appel contiennent le prénom de l'appelant, le mode et l'identifiant de session | Région, durée de conservation, contenu des notifications, DPA |
| Google Gemini | L'AI Manager envoie des prompts administrateur et des indicateurs opérationnels agrégés ; l'AI Worker envoie des métriques agrégées | Région, rétention des requêtes, utilisation pour entraînement, DPA, paramètres de confidentialité |
| GitHub Pages / GitHub | Hébergement des fichiers statiques et pipeline de publication | Région/logs, contrôle d'accès, disponibilité, conservation |
| Vercel | Ancienne intégration de prévisualisation ; l'hébergement de production et l'aperçu Match utilisent maintenant GitHub Pages | Le runtime MALACHITE n'envoie pas de données de membres à Vercel. Le bot Vercel GitHub peut encore tenter un déploiement de prévisualisation et publier des commentaires ; confirmer la déconnexion du projet legacy si le retrait doit être total |
| jsDelivr et unpkg | Distribution du SDK Supabase JavaScript chargé par le navigateur | Logs IP/agent utilisateur, cache, sous-traitants |
| Google Fonts | Chargement facultatif de polices depuis le navigateur | Logs IP/agent utilisateur et possibilité de servir les polices localement |
| Airtel Money / Orange Money | Opérateurs indiqués dans les formulaires et références de paiement | Les paiements sont actuellement désactivés ; confirmer les contrats et responsabilités avant réouverture |

### Transfert d'images de justificatifs vers Google Gemini

Le code contenait une fonction OCR qui téléchargeait un justificatif privé du bucket `payment-receipts` puis envoyait l'image à Gemini avec l'offre, l'opérateur et la référence attendue. Le prompt demandait notamment d'extraire le montant, la référence, le numéro expéditeur et le numéro destinataire.

**Mesure de réduction du risque appliquée le 14 décembre :**
- la fonction Edge `malachite-ai-manager` est en version 32 : le code d'extraction d'image et de transfert OCR vers Gemini a été retiré ; l'action `analyze_payment_receipt` renvoie un refus explicite ;
- l'appel automatique OCR a été retiré de l'écran d'administration ;
- le réglage reste désactivé par défaut en attendant l'avis juridique et l'information adéquate des membres.

L'AI Manager et l'AI Worker peuvent encore envoyer à Gemini des prompts d'administration et des métriques agrégées. Ne pas saisir de données nominatives de membres dans ces prompts. L'OCR de reçus ne doit pas être réactivé sans validation des transferts et de la notice de confidentialité.

## 4. Mesures techniques vérifiées

- RLS activé sur les 30 tables publiques vérifiées ; les permissions effectives et les politiques sont également couvertes par des tests SQL.
- Tous les buckets Storage listés ci-dessus sont privés.
- Les endpoints Web Push acceptent maintenant uniquement des hôtes de fournisseurs connus (FCM, Mozilla, Apple, Windows, Opera), rejettent les URLs locales/non HTTPS/non autorisées et suppriment les anciens endpoints non autorisés avant envoi.
- Les tentatives de connexion utilisent des hashes IP/identifiant et un index de nettoyage temporel.
- Les fonctions Edge sensibles ont des plafonds de corps HTTP lus en streaming.
- Les nouveaux messages de type ancien appel Jitsi public sont rejetés en base ; les deux lignes historiques sont conservées et rendues non cliquables.
- Les paiements restent fermés et aucun prix payant n'est affiché dans l'assistant d'offres lorsque le flag de paiement est faux.
- Le code OCR des reçus est désactivé par défaut comme décrit ci-dessus.

## 5. Décisions encore nécessaires avant publication juridique

1. Définir le responsable de traitement, ses coordonnées, les finalités et bases juridiques.
2. Obtenir l'avis juridique RDC sur le stockage en Irlande et les transferts vers JaaS, Google, GitHub Pages, FCM et les CDN ; traiter Vercel séparément uniquement si l'ancienne intégration de prévisualisation reste connectée.
3. Obtenir et examiner les DPA, clauses de transfert et listes de sous-traitants de chaque fournisseur.
4. Fixer les durées de conservation par catégorie : profil, message, média, rendez-vous, appel, support, signalement, journal de sécurité, justificatif et sauvegarde.
5. Décider les règles de suppression/anonymisation et leur propagation aux médias et sauvegardes.
6. Confirmer les fournisseurs de messagerie électronique, les méthodes d'inscription et les paramètres Auth.
7. Décider si l'OCR Gemini doit rester désactivé ou peut être réactivé après notice, base légale et paramétrage contractuel.
8. Faire approuver les conditions d'utilisation, la politique de confidentialité, les notices de transfert et les procédures d'exercice des droits.

**Conclusion :** cet inventaire prépare le travail du conseil ; il ne constitue ni une base légale, ni une autorisation de transfert, ni une certification de conformité.
