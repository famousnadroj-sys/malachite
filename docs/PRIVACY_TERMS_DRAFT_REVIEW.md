# MALACHITE — dossier préalable de confidentialité et conditions

**Statut : BROUILLON INTERNE — NE PAS PUBLIER COMME TEXTE JURIDIQUE FINAL**  
**Version de travail : 24 novembre 2026**  
**Périmètre : site de rencontres MALACHITE, RDC / Lubumbashi**

Ce document prépare la rédaction des pages publiques. Il ne constitue ni un avis juridique ni une déclaration de conformité. Les champs non vérifiés doivent être confirmés avant publication et avant l'ouverture générale.

## 1. Faits techniques déjà établis dans l'audit du projet

- Le site public est hébergé via GitHub Pages.
- Le projet utilise Supabase pour l'authentification, la base de données et des fonctions serveur.
- Le projet Supabase de production a été vérifié en état actif ; sa région est `eu-west-1` (Irlande). Les données personnelles stockées dans Supabase sont donc hébergées hors RDC. La localisation des traitements et des métadonnées chez JaaS doit également être confirmée auprès du fournisseur.
- Blocage juridique potentiel à résoudre avant ouverture générale : l'article 186 du Code du numérique prévoit une déclaration préalable des traitements ; l'article 187(3) soumet à autorisation préalable certains traitements portant sur un identifiant de même nature qu'un numéro national, notamment les numéros de téléphone, et l'article 187(6) vise les transferts vers un pays tiers. L'article 201 pose le principe du stockage/hébergement en RDC et prévoit une exception liée à une constatation d'adéquation par l'Autorité de protection des données ; l'article 202 prévoit des cas dérogatoires pour les transferts vers un État sans niveau adéquat, dont le consentement exprès après information sur les risques. L'application de ces textes à Malachite, aux données de téléphone et aux prestataires doit être validée par un juriste congolais et l'autorité compétente : ne pas affirmer qu'une simple mention de consentement suffit, ni conclure sans avis qu'aucune dérogation n'est possible.
- Les appels audio/vidéo utilisent Jitsi as a Service (JaaS / 8x8), avec SDK Jitsi et jetons JWT signés côté serveur par la fonction Edge `malachite-jaas-token`. Le site ne charge pas `meet.jit.si` directement. Le code de l'intégration n'active ni enregistrement, ni transcription, ni webhook de contenu ; la barre d'outils Jitsi est désactivée. Selon la FAQ officielle JaaS, les salles sont éphémères et sont détruites lorsque le dernier participant quitte ; le contenu de réunion n'est pas conservé par JaaS, sauf mécanismes de contenu/recording configurés par le développeur. La même FAQ décrit une infrastructure distribuée (Tokyo, Mumbai, Sydney, Francfort, Londres, São Paulo, Ashburn) et un routage vers le centre le plus proche du premier participant ; le client ne peut pas imposer une région unique. Les journaux et métadonnées techniques exacts, le lieu du traitement de chaque appel et les garanties contractuelles applicables à l'offre Malachite restent à confirmer avec 8x8. Ne pas assimiler la destruction de la salle à l'absence de toute journalisation technique.
- Aucun prestataire de paiement automatisé n'est intégré. L'intake des paiements est actuellement désactivé : le client bloque la soumission, les droits INSERT sur `public.paiements` sont révoqués et l'upload des justificatifs est fermé. Si les paiements sont réactivés plus tard, les preuves seront soumises à une vérification humaine ; aucune somme ne doit être transférée tant que cette activation n'a pas été annoncée.
- Un bucket privé est prévu pour les justificatifs de paiement, mais le dépôt de nouveaux justificatifs est actuellement fermé avec l'intake des paiements.
- Les offres Premium, Boost et Pass Appels apparaissent dans le code, mais les paiements sont désactivés et ces offres ne peuvent pas être achetées actuellement. L'utilisateur a confirmé le Pass Appels à 1 USD par semaine et le principe selon lequel Premium inclut les appels (sans achat séparé du Pass Appels). Ne pas présenter ces offres comme disponibles tant que l'intake reste fermé.
- Les montants et durées exacts de Premium et Boost ne sont pas explicitement approuvés ; les valeurs 2 USD / 30 jours et 0,50 USD / 24 h présentes dans le code ne doivent pas être présentées comme définitives.
- Aucun déverrouillage payant de contact, publicité ou sponsoring n'est prévu au lancement.

Ces faits doivent être revalidés à chaque changement technique.

## 1 bis. Inventaire technique de données — vérifié en lecture seule le 13 décembre 2026

Inventaire établi à partir des noms de colonnes PostgreSQL, des définitions de buckets et des politiques Storage. Aucun contenu de compte, message, photo ou reçu n'a été consulté.

- **Compte et authentification (Supabase Auth)** : adresse e-mail, numéro de téléphone éventuel, identifiants internes, métadonnées de compte, dates de confirmation et de dernière connexion, sessions, adresse IP et agent utilisateur de session.
- **Profil public** (`public.profiles`) : prénom, nom d'utilisateur, âge, genre, commune/quartier, profession, biographie, centres d'intérêt, photos, avatar, réponses/prompts, préférences de visibilité et dernière activité.
- **Profil privé** (`public.prives`) : nom complet, adresse, téléphone et préférences privées au format JSON.
- **Interactions et contenus** : likes/matchs, blocages, messages texte, pièces jointes (images, audio, vidéo, documents), accusés de livraison/lecture, rendez-vous (date/heure, lieu, message et lien de carte), avis, notifications et signalements/modération.
- **Appels** (`public.call_sessions`) : identifiants des deux participants, nom de salle, mode audio/vidéo, état, horodatages et expiration. Le code JaaS n'active pas l'enregistrement ni la transcription.
- **Sécurité et exploitation** : hash d'IP et horodatage des tentatives de connexion par nom d'utilisateur, abonnements push et identifiants de terminaux, journaux d'actions administrateur, exécutions/audits IA et références de parrainage.
- **Paiements** : la structure conserve des références d'offres, statuts et chemins de reçus, mais l'intake et le dépôt de nouveaux reçus sont fermés ; aucune offre payante n'est achetable actuellement.
- **Stockage** : les six buckets observés (`chat-media`, `malachite-campaign-media`, `malachite-campaigns`, `payment-receipts`, `photos`, `profile-photos`) sont tous déclarés privés (`public=false`). Les règles Storage observées limitent la lecture aux propriétaires, participants de conversation ou administrateurs autorisés selon le bucket. Les médias de profil et de conversation sont servis via des URL signées temporaires.
- **Conservation** : aucune durée globale fiable n'a été établie pour ces catégories, les journaux, les sauvegardes ou les médias. Il faut définir et appliquer une durée par catégorie avant publication de la politique ; ne pas inventer une durée ni promettre une suppression complète tant que le flux de suppression et le traitement des sauvegardes ne sont pas testés.
- **Option locale à évaluer** : Global Broadband Solution (GBS) indique exploiter des centres de données à Kinshasa et Lubumbashi et proposer des services managés, bases de données, cloud/serveurs virtuels, sauvegarde et monitoring. C'est un candidat technique à interroger pour héberger toute la pile contenant des données personnelles en RDC, mais aucune offre Supabase managée, localisation contractuelle des sauvegardes/logs, SLA ni DPA n'a été vérifiée. Ne pas traiter cette piste comme une migration acquise.



## 2. Informations à confirmer avant la politique de confidentialité

Ne pas publier de promesses sur les durées, les lieux d'hébergement, les transferts ou les suppressions avant vérification.

- [ ] Identité juridique exacte de l'éditeur/responsable du traitement : nom légal, adresse de contact professionnelle et pays d'établissement.
- [ ] Adresse e-mail dédiée aux demandes de confidentialité et à l'assistance.
- [ ] Données effectivement collectées à l'inscription : numéro de téléphone, nom de compte, identifiants, âge/date de naissance, etc.
- [ ] Données de profil : photos, biographie, préférences, localisation et champs facultatifs réellement présents.
- [ ] Données générées : likes, matchs, messages, appels, signalements, blocages, journaux techniques et données anti-fraude.
- [ ] Données de paiement : preuve, montant, référence, numéro ou identifiant de transaction, personne chargée de la vérification.
- [ ] Finalités et base juridique de chaque catégorie de données.
- [ ] Durée de conservation de chaque catégorie et procédure de suppression des sauvegardes.
- [ ] Localisation des projets Supabase, sauvegardes et sous-traitants ; transferts éventuels hors RDC.
- [ ] Données transmises à JaaS pendant les appels, sous-traitants éventuels, localisation et métadonnées conservées par le fournisseur.
- [ ] Fonctionnement réel des cookies, analytics, journaux et service workers.
- [ ] Procédure de demande d'accès, rectification, opposition, effacement et réclamation.
- [ ] Procédure de réponse à une violation de données.
- [ ] Vérification des formalités applicables auprès de l'autorité compétente en RDC.
- [ ] Vérifier le transfert international : la région Supabase de production est `eu-west-1` (Irlande). Obtenir un avis écrit d'un juriste congolais sur les articles 186 à 191 et 201 à 202 du Code du numérique, les formalités préalables et l'autorisation éventuellement requise pour l'hébergement/transfert hors RDC.
- [ ] Vérifier la procédure applicable auprès de l'autorité compétente : la décision n°039/ARPTC/CLG/2025 du 11 septembre 2025, publiée au Journal officiel le 23 avril 2026, détaille des formalités de déclaration/autorisation ; son applicabilité et l'autorité compétente doivent être confirmées par conseil local, compte tenu des débats juridiques publiés sur sa base de compétence.
- Le parcours d'inscription bloque les âges hors de 18 à 100 ans. La fonction de production `public.save_my_profile` vérifiée en base exige également un `p_private.profile_age` entier obligatoire compris entre 18 et 100 ; elle refuse l'absence d'âge et les incohérences avec l'âge public. Pour un profil privé, `profiles.age` peut rester `NULL` volontairement, car l'âge demeure dans l'enregistrement privé réservé au propriétaire. Ce contrôle reste une auto-déclaration : il ne constitue pas une vérification d'identité ou de date de naissance. Conserver ce point comme risque produit/juridique à évaluer avant le lancement.
- [ ] Faire confirmer juridiquement l'âge minimum de 18 ans et vérifier les mesures de prévention adaptées.

## 3. Plan de rédaction de la politique de confidentialité

La version publique devra expliquer en langage clair :

1. Qui exploite MALACHITE et comment le contacter.
2. Quelles données sont collectées, lesquelles sont facultatives et lesquelles sont nécessaires.
3. Pourquoi chaque donnée est utilisée : compte, profils, mise en relation, messagerie, appels, sécurité, assistance et gestion des offres.
4. Avec quels prestataires les données sont partagées et dans quels pays, après vérification.
5. Comment sont protégés les messages, photos, profils, appels et justificatifs ; ne jamais promettre le chiffrement de bout en bout si ce n'est pas implémenté et audité.
6. Combien de temps les données sont conservées.
7. Comment exercer ses droits et fermer son compte.
8. Comment les signalements, blocages et demandes légales sont traités.
9. Comment les changements de politique sont annoncés.

## 4. Plan des conditions d'utilisation

La version publique devra couvrir :

- Éligibilité et âge minimum, à déterminer après revue juridique et vérification du produit.
- Exactitude des informations de compte et responsabilité de l'utilisateur.
- Respect, consentement, interdiction du harcèlement, menaces, fraude, usurpation et contenus illégaux.
- Règles sur les photos, profils, messages et contenus publiés.
- Fonctionnement des likes, matchs, messages, appels, blocages et signalements, sans garantir une rencontre ou la conduite d'un autre membre.
- Modération : motifs possibles, mesures graduées, suspension, fermeture et mécanisme de contestation.
- Offres commerciales exactes : Premium, Boost et Pass Appels, tarifs, durée, renouvellement ou absence de renouvellement automatique, conditions de remboursement et procédure de contestation. Ces derniers éléments restent à confirmer.
- Limites et dépendances techniques des appels via JaaS.
- Disponibilité du service, maintenance, suspension et résiliation.
- Propriété intellectuelle et licence limitée nécessaire au fonctionnement du service.
- Limitation de responsabilité rédigée conformément au droit applicable, sans exclure les droits impératifs des consommateurs.
- Droit applicable, règlement des litiges et date d'entrée en vigueur.

## 5. Points bloquants avant publication des pages juridiques

- [ ] Revue par un juriste connaissant le Code du numérique congolais, Ordonnance-loi n° 23/010 du 13 mars 2023.
- [ ] Vérifier le texte officiel et les décisions réglementaires les plus récentes au Journal officiel.
- [ ] Confirmer l'identité de l'éditeur et une adresse de contact réelle.
- [ ] Vérifier les données et flux réels dans Supabase, JaaS et les autres services.
- [ ] Décider et implémenter la règle d'âge ; ne pas laisser des mineurs accéder à une plateforme de rencontres par simple déclaration non vérifiée sans analyse de risque.
- [ ] Fixer les règles de conservation/suppression et tester la suppression de compte.
- [ ] Vérifier les procédures de signalement, blocage et modération.
- [ ] Confirmer les règles de renouvellement, remboursement et activation des trois offres.
- [ ] Publier les pages seulement après validation et ajouter leur date/version.

## 6. Sources juridiques de départ — à faire vérifier

- Ordonnance-loi n° 23/010 du 13 mars 2023 portant Code du numérique, publiée au Journal officiel (numéro spécial du 10 avril 2023).
- Le texte prévoit notamment un cadre de protection des données personnelles et des obligations applicables aux fournisseurs de services en ligne.
- Les formalités et décisions d'application doivent être vérifiées dans leur version en vigueur à la date de lancement.

Références de travail :
- Journal officiel de la RDC : https://journalofficiel.cd/publication/019ee246-3f63-7028-93fc-377fae3275a5/apercu
- Ministère de l'Économie numérique : https://economienumerique.gouv.cd/mediatheque/documents

---
**Décision opérationnelle :** conserver ce dossier en interne. Ne pas créer de faux contact, ne pas inventer de délais de conservation, ne pas annoncer le chiffrement de bout en bout, et ne pas présenter MALACHITE comme juridiquement conforme avant les vérifications.


## 1 ter. Contrôles techniques complémentaires — 14 décembre 2026

- Les tentatives de connexion par nom d'utilisateur conservent désormais un hash SHA-256 de l'identifiant normalisé et un hash d'IP, avec horodatage. Les limites sont de 40 tentatives par IP et 20 par nom d'utilisateur sur 15 minutes ; les entrées de plus de 24 heures sont nettoyées. Ces valeurs sont des identifiants pseudonymisés et restent à traiter comme des données de sécurité, pas comme des données anonymes.
- Le nettoyage temporel dispose d'un index dédié ; le schéma de production a été vérifié après migration.
- Les fonctions Edge qui reçoivent des requêtes JSON ou le corps signé du worker utilisent désormais une lecture streaming avec taille maximale explicite (4 à 64 Kio selon le type d'action). Les limites ne changent pas les finalités de traitement ; elles réduisent les risques d'épuisement mémoire.
- Les points d'entrée navigateur concernés n'autorisent que l'origine GitHub Pages de production ; les origines non approuvées sont rejetées. Un contrôle HTTPS automatisé vérifie les prévols CORS et les refus de corps trop volumineux.
- Ces mesures ne déterminent ni une base juridique, ni une durée légale de conservation, ni la conformité du transfert vers l'Irlande ou les régions de JaaS. Les formalités et l'avis juridique local restent indispensables.
