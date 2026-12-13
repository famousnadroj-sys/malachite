# MALACHITE — plan de migration vers un hébergement en RDC

**Statut : étude technique interne — aucune migration autorisée ou commencée.**  
**Date : 13 décembre 2026**

## 1. Objectif

Évaluer une architecture qui héberge effectivement en RDC toutes les données personnelles et copies de sauvegarde de Malachite : Auth, PostgreSQL, Storage, fonctions serveur, journaux, supervision, sauvegardes et reprise après sinistre.

Le projet Supabase de production actuel est dans la région `eu-west-1` (Irlande). Une migration partielle de PostgreSQL ne suffirait pas si Auth, fichiers, logs ou backups restent à l'étranger.

## 2. Piste locale identifiée

Global Broadband Solution (GBS) annonce exploiter des centres de données à Kinshasa et Lubumbashi et proposer des services managés, bases de données, cloud/serveurs virtuels, sauvegarde et monitoring. C'est un candidat à interroger, pas un fournisseur déjà sélectionné ni une offre validée.

Contact public GBS Lubumbashi : `sales@lub.gbs.cd`, `+243 828 502 700` / `+243 828 502 713`.

Avant tout choix, demander une offre écrite précisant :
- le site physique exact hébergeant les serveurs, stockage, journaux, snapshots et copies de sauvegarde ;
- si les sauvegardes de secours et les accès de support restent exclusivement en RDC ;
- la disponibilité de machines virtuelles ou dédiées avec Docker/Compose, réseau privé, IP publique fixe, pare-feu, TLS, monitoring et accès d'administration nominatif ;
- les engagements de disponibilité, RPO/RTO, support 24/7, intervention physique et procédure d'incident ;
- chiffrement au repos et en transit, gestion des clés, contrôle d'accès, journalisation et effacement en fin de contrat ;
- contrat de sous-traitance des données (DPA), sous-traitants ultérieurs, confidentialité, audit, réversibilité et preuve de localisation ;
- possibilité d'une pile Supabase auto-hébergée complète, et non seulement d'un PostgreSQL isolé.

## 3. Architecture technique à étudier

Supabase documente un déploiement auto-hébergé avec Docker Compose. La pile inclut notamment PostgreSQL, Auth, PostgREST, Realtime, Storage, Edge Runtime, API Gateway et Studio. Les prérequis publiés sont 4 Go RAM / 2 cœurs / 40 Go SSD au minimum et 8 Go+ / 4 cœurs+ / 80 Go+ SSD recommandés pour la pile complète ; le dimensionnement de production de Malachite devra être calculé à partir des usages réels et des charges prévues, et pourra être supérieur.

Points de vigilance :
- le Supabase auto-hébergé est un projet unique ; certaines fonctions de la plateforme managée ne sont pas disponibles ;
- les sauvegardes gérées et PITR de la plateforme managée ne sont pas fournies de la même façon ; l'exploitant devient responsable des sauvegardes, de la haute disponibilité, de la maintenance, de la sécurité et de la reprise ;
- le guide Supabase de restauration d'un projet managé vers une instance auto-hébergée ne transfère pas les objets Storage et ne redéploie pas les Edge Functions : ces éléments exigent des procédures distinctes ;
- les fonctions Edge, secrets, clés JWT, URLs de redirection Auth, Realtime, push, tâches planifiées et règles de stockage doivent être inventoriés et retestés.

## 4. Phases proposées — sans toucher à la production

### Phase A — validation juridique et contractuelle
1. Obtenir un avis écrit d'un juriste congolais sur les articles 186, 187(3), 187(6), 201 et 202 du Code du numérique.
2. Confirmer les formalités préalables, l'autorisation de traitement des numéros de téléphone et l'autorisation de transfert éventuelle.
3. Obtenir le DPA et la preuve de localisation de tous les traitements et copies auprès de chaque fournisseur, notamment GBS, GitHub et 8x8/JaaS.
4. Ne pas exporter de données de production vers un nouvel environnement avant d'avoir validé la base légale et les autorisations nécessaires.

### Phase B — environnement local de test
1. Obtenir un contrat et une machine de test hébergée en RDC.
2. Installer une version épinglée de Supabase Docker Compose avec secrets neufs, HTTPS, réseau privé, accès Studio restreint et firewall.
3. Utiliser uniquement des comptes et données synthétiques.
4. Rejouer les migrations SQL, politiques RLS, fonctions et tests d'intégration.
5. Construire les sauvegardes chiffrées et les copies de secours en RDC ; réaliser plusieurs restaurations complètes avant toute mise en production.

### Phase C — migration contrôlée après autorisation
1. Préparer un export cohérent du schéma, des rôles et données, avec fenêtre de maintenance et procédure de retour arrière.
2. Migrer séparément les utilisateurs Auth et vérifier la compatibilité des hash de mots de passe, clés de signature, sessions et liens de récupération.
3. Exporter, vérifier et réimporter chaque objet Storage ; contrôler les chemins et politiques d'accès.
4. Redéployer toutes les Edge Functions, secrets et tâches planifiées sans exposer de secret dans Git.
5. Vérifier l'authentification, profils, recherche, messages/Realtime, médias, rendez-vous, modération, administration, notifications push et appels.
6. Réaliser une période de validation sans double écriture non maîtrisée, puis basculer les URLs et secrets de production avec une procédure de rollback testée.
7. Garder l'ancien projet en lecture seule pendant la période de validation, puis le supprimer seulement après accord du responsable et preuve de restauration.

## 5. Tests d'acceptation obligatoires

- [ ] Inscription, connexion, confirmation e-mail, réinitialisation et fermeture de session.
- [ ] RLS anonyme/authentifié, contrôle admin côté serveur et suspension.
- [ ] Création/modification du profil et visibilité privée/publique.
- [ ] Realtime messages, accusés de lecture, blocage et signalement.
- [ ] Upload, URL signée, téléchargement et suppression de chaque type de média.
- [ ] Sessions d'appel et jetons JaaS, ou appels désactivés jusqu'à validation du transfert international.
- [ ] Notifications push et tâches planifiées.
- [ ] Export et suppression d'un compte de test selon la politique approuvée.
- [ ] Sauvegarde chiffrée, restauration complète, RPO/RTO mesurés et procédure de reprise.
- [ ] Revue de sécurité, journaux, alertes, patching et accès support.

## 6. Décisions qui restent ouvertes

- Identité légale du responsable de traitement et adresse de contact.
- Avis juridique et autorisations de l'autorité compétente.
- Fournisseur retenu, site exact et contrat de traitement.
- Politique de conservation/suppression, notamment messages, signalements et sauvegardes.
- Traitement international JaaS et GitHub Pages : le site statique est servi par GitHub et le site de prévisualisation utilise Vercel ; déterminer les données de connexion (notamment IP), lieux de traitement, journaux, durées et garanties contractuelles, ou remplacer ces services par un hébergement local lorsque nécessaire.
- Confirmer que l'environnement Vercel de prévisualisation n'utilise que le projet Supabase de test et ne reçoit aucune donnée réelle de production.
- Budget, capacité, SLA, RPO/RTO et responsable d'exploitation 24/7.

## Sources techniques

- GBS — hébergement et centres de données de Kinshasa/Lubumbashi : https://www.gbs.cd/fr/services/hebergement
- Supabase — self-hosting : https://supabase.com/docs/guides/self-hosting
- Supabase — Docker Compose : https://supabase.com/docs/guides/self-hosting/docker
- Supabase — restauration d'un projet managé vers une instance auto-hébergée (ne couvre pas Storage ni Edge Functions) : https://supabase.com/docs/guides/self-hosting/restore-from-platform
- Code du numérique RDC, Ordonnance-loi n° 23/010, articles 186–202 : https://res.cloudinary.com/dnrljxeuv/image/upload/v1794726522/Code_du_Numerique_RDC_MEN_vjtquy.pdf

**Règle de sécurité :** aucune donnée membre, aucun secret, aucun rôle, aucune configuration de production et aucune URL de production ne doivent être modifiés pendant l'étude.