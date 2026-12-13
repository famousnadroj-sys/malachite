# Options d'hébergement local pour Malachite — RDC

**Statut :** note de recherche interne, pas une décision d'achat ni un avis juridique.  
**Date :** 13 décembre 2026.  
**Aucun changement d'infrastructure ou transfert de données n'a été effectué.**

## 1. Situation vérifiée

- Le projet Supabase de production `tscsmemsvgacqioncash` est actif et hébergé dans la région `eu-west-1` (Irlande).
- Malachite stocke dans Supabase des profils, identifiants, conversations, données privées, sessions d'appel, notifications et fichiers associés.
- Les appels utilisent JaaS ; la localisation exacte des traitements, métadonnées, journaux et sous-traitants JaaS reste à obtenir auprès du fournisseur.
- Le Code du numérique de la RDC (ordonnance-loi n° 23/010) traite l'hébergement local et les transferts internationaux aux articles 201 et 202. Les formalités préalables de traitement sont notamment traitées aux articles 186 à 191.
- Avant toute migration, un juriste congolais doit confirmer si l'architecture actuelle peut continuer sous autorisation de transfert, quelles formalités s'appliquent et si un hébergement local est requis. Un fournisseur local ne règle pas automatiquement les flux secondaires (support, sauvegardes, e-mail, appels, analytics, CDN).

## 2. Fournisseurs locaux à examiner

| Fournisseur | Ce que les sources publiques indiquent | Ce qu'il faut confirmer avant de le retenir |
|---|---|---|
| **Global Broadband Solution (GBS)** | Présente deux data centers à Kinshasa et Lubumbashi ; publie des services d'hébergement, serveurs virtuels, cloud, bases de données, sauvegarde, supervision et services managés. | Disponibilité réelle d'un PostgreSQL managé dans le site de Lubumbashi ou Kinshasa ; lieu physique primaire et de chaque sauvegarde ; réplication hors RDC ; SLA contractuel ; chiffrement, accès administrateur, journaux, restauration, DPA et sous-traitants. |
| **Raxio DRC1** | Centre de données Tier III, carrier-neutral, situé à Limete (Kinshasa), avec colocation, connectivité fibre, redondance électrique et opérations 24/7. | Il s'agit publiquement d'une offre de colocation, pas d'une preuve de Supabase/PostgreSQL managé. Demander si un partenaire local peut exploiter les serveurs, les bases et les sauvegardes sans transfert hors RDC. |
| **OADC Texaf — Kinshasa** | Site officiel présentant un centre Tier III, ISO 27001/22301 et PCI DSS, orienté colocation et interconnexion. | Vérifier l'offre concrète de serveurs/DB managés, les lieux de sauvegarde, le contrôle des accès, les sous-traitants et la possibilité d'une exploitation entièrement locale. |
| **Hodi** | Son site commercial annonce une présence cloud en RDC et des services PostgreSQL managés. | La localisation physique de chaque composant et sauvegarde, l'entité contractante, les certifications, le SLA, les sous-traitants et la preuve contractuelle de résidence en RDC doivent être vérifiés indépendamment. Ne pas confondre présence commerciale ou edge avec stockage primaire local. |

## 3. Première piste de devis

GBS est la première piste à interroger techniquement, car son site annonce explicitement des installations à Lubumbashi et Kinshasa ainsi que des services de bases de données, cloud, serveurs virtuels, sauvegarde et services managés. Cela ne constitue pas une recommandation d'achat : aucune offre PostgreSQL/Supabase managée avec résidence garantie n'a été confirmée.

Raxio et OADC sont des options de colocation à étudier si Malachite choisit de posséder ou faire administrer ses propres serveurs. Cela implique davantage d'exploitation technique et de responsabilité opérationnelle.

## 4. Questions obligatoires à poser à chaque fournisseur

1. Dans quelle ville et quel bâtiment se trouvent le serveur primaire, les réplicas, les sauvegardes, les journaux et le stockage objet ?
2. Les sauvegardes et la reprise après sinistre restent-elles physiquement en RDC ? Si non, dans quels pays et sur quelle base contractuelle ?
3. Proposez-vous PostgreSQL managé (version 17), sauvegardes PITR, restauration testée, réplication, TLS, chiffrement au repos, RLS et accès administrateur nominatif ?
4. Pouvez-vous héberger Supabase auto-hébergé (Auth, Postgres, Storage, Realtime, Edge Functions, API gateway) ou seulement PostgreSQL/VM ?
5. Où sont traités le support technique, la télémétrie, les tickets et les accès d'urgence ? Des employés ou sous-traitants hors RDC peuvent-ils accéder aux données ?
6. Quel SLA de disponibilité, quelle alimentation de secours, quelle connectivité internationale, quelle protection DDoS et quelle procédure d'incident sont contractuellement garantis ?
7. Pouvez-vous fournir un DPA, la liste des sous-traitants, les clauses de confidentialité, les lieux de traitement et une attestation de résidence des données ?
8. Pouvez-vous effectuer une restauration complète à partir d'une sauvegarde et fournir un rapport de test ?
9. Quels sont les frais de mise en service, mensuels, de sauvegarde, de trafic, de support et de sortie/récupération des données ?

## 5. Conséquences techniques d'une migration Supabase

Déplacer uniquement PostgreSQL ne suffit pas. Malachite dépend aussi de Supabase Auth, Storage, Realtime, Edge Functions, politiques RLS, cron/queues, secrets et URLs d'API. Une migration vers une instance auto-hébergée exigerait au minimum :

- inventaire et export vérifié des schémas, fonctions, triggers, policies et rôles ;
- migration Auth et vérification des mots de passe, sessions, identités et flux de récupération ;
- migration Storage avec contrôle des propriétaires, chemins, métadonnées et URLs signées ;
- réinstallation et test des Edge Functions, tâches planifiées, secrets, SMTP et webhooks ;
- tests RLS/ACL, appels, notifications, uploads, sauvegardes et restauration ;
- bascule DNS/configuration avec période de double contrôle, plan de retour arrière et vérification d'intégrité.

**Interdiction :** ne pas changer la région, exporter les comptes, migrer la base ou couper Supabase de production sans décision explicite, sauvegarde vérifiée, répétition sur environnement isolé et plan de retour arrière.

## 6. Sources publiques

- GBS — hébergement et data centers à Kinshasa/Lubumbashi : https://www.gbs.cd/en/services/hebergement
- Raxio — DRC1, Limete/Kinshasa, Tier III et colocation : https://www.raxiogroup.com/data-centres/dr-congo/
- OADC Texaf — Kinshasa : https://www.openaccessdc.net/fr/kinshasa
- Hodi — offres annoncées en RDC : https://hodi.host/cd-en/
- Code du numérique RDC, ordonnance-loi n° 23/010 du 13 mars 2023 : https://res.cloudinary.com/dnrljxeuv/image/upload/v1794726522/Code_du_Numerique_RDC_MEN_vjtquy.pdf

Les descriptions des fournisseurs sont des déclarations publiques de leurs sites. Elles ne remplacent ni un devis, ni une visite/audit, ni un contrat de résidence des données.
