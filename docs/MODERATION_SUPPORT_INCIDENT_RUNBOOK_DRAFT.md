# MALACHITE — procédure de modération, support et incident

**Statut : BROUILLON OPÉRATIONNEL INTERNE — à approuver et tester avant lancement.**
**Périmètre :** signalements, blocages, suspensions, recours, support et incidents de sécurité.

Ce document ne constitue pas une politique publique ni une garantie de délai de réponse. Aucun contact de support, horaire de permanence ou délai contractuel n'est inventé ici. Le responsable du service doit les renseigner et les approuver avant ouverture.

## 1. Principes non négociables

- Traiter chaque signalement de manière impartiale, avec accès limité aux administrateurs autorisés.
- Ne pas consulter les conversations privées par curiosité. N'accéder au contenu que si cela est strictement nécessaire à un signalement précis, avec motif et journalisation autorisée.
- Ne jamais demander un mot de passe, un PIN Mobile Money, un OTP ou un jeton de session à un membre.
- Une capture d'écran n'est pas une preuve suffisante à elle seule : vérifier le contexte et éviter de republier des données personnelles.
- Une décision de suspension doit avoir un motif documenté, une portée proportionnée et une voie de contestation humaine.
- Ne jamais supprimer un compte, un message, un reçu ou un fichier comme mesure improvisée de modération.
- En cas de risque immédiat pour une personne, recommander de contacter les services d'urgence compétents localement ; Malachite ne remplace pas les autorités.

## 2. Qualification initiale d'un signalement

1. Enregistrer l'identifiant du signalement, l'heure, le motif fourni et le compte visé. Ne pas recopier inutilement des contenus privés dans une note d'administration.
2. Classer le dossier : sécurité physique/menace, harcèlement, usurpation/arnaque, contenu interdit, abus technique, ou autre.
3. Prioriser les menaces crédibles, le chantage, l'exploitation, les risques concernant un mineur et les compromissions de compte. Escalader immédiatement au responsable humain désigné.
4. Vérifier les signalements répétés et les mesures déjà prises sans présumer que le nombre de signalements prouve la culpabilité.
5. Consigner la décision, le motif, l'administrateur responsable et la date dans le mécanisme d'audit prévu.

## 3. Blocage par un membre

- Le blocage est une mesure de protection à la disposition du membre ; il ne constitue pas à lui seul une décision disciplinaire.
- Vérifier que le blocage empêche les interactions prévues par le produit : découverte, messages, appels et nouvelles invitations selon les règles applicables.
- Ne pas retirer un blocage au nom d'un membre sans demande authentifiée de ce membre ou procédure légale documentée.

## 4. Suspension administrative — procédure technique existante

L'Edge Function admin-user-moderation est déployée avec JWT obligatoire. Elle n'accepte que les actions suspend et unsuspend, refuse l'auto-modération et délègue la décision à la RPC moderate_user, qui vérifie la liste d'administrateurs, refuse la suspension d'un autre administrateur et écrit la trace d'audit. Après la décision DB, la fonction synchronise le bannissement Auth ; si cette synchronisation échoue, la base reste en mode fail-closed et la réponse signale auth_ban_sync_failed.

Avant toute suspension :
- vérifier le signalement et les éléments nécessaires ;
- vérifier que la cible n'est pas un administrateur ;
- rédiger un motif factuel, concis et proportionné ;
- obtenir une seconde revue humaine pour une suspension longue ou un cas contesté, si l'équipe le permet ;
- exécuter l'action uniquement depuis le panneau administrateur authentifié ;
- vérifier le résultat côté base et Auth ; si la synchronisation Auth échoue, ouvrir un incident et ne pas répéter aveuglément l'action.

Après la décision :
- consigner les faits utiles, la règle appliquée et la date de réexamen ;
- informer le membre de la décision et de la voie de recours lorsque cela ne compromet pas une enquête ou la sécurité d'une personne ;
- traiter toute contestation par un humain qui n'a pas pris seul la décision initiale lorsque cela est possible ;
- pour lever une suspension, vérifier la décision de recours et utiliser l'action unsuspend ; contrôler ensuite que l'accès est effectivement rétabli.

**Limite actuelle :** la fonction technique suspend/unsuspend ne constitue pas à elle seule une procédure complète de signalement, de notification, d'appel, de délai de traitement ou de conservation. Ces éléments doivent être implémentés et testés avant d'annoncer un processus de recours opérationnel.

## 5. Support membre

Les demandes de support sont stockées dans public.demandes_support avec catégorie, sujet, message, statut, réponse, responsable et horodatage de traitement.

Procédure proposée :
1. Vérifier que le demandeur est le propriétaire de la demande via le panneau autorisé.
2. Catégoriser : compte/connexion, sécurité, confidentialité/suppression, bug, paiement (actuellement fermé), ou autre.
3. Ne jamais demander de secret d'authentification ni un transfert d'argent pour « débloquer » le support.
4. Répondre avec des faits vérifiés ; pour une demande de suppression, ne pas promettre une suppression complète tant que la procédure validée n'existe pas.
5. Escalader les incidents de sécurité et les questions de droits personnels au responsable désigné.
6. Mettre à jour le statut et la réponse sans copier de données privées superflues.

## 6. Gestion d'incident

### Niveau critique
Compromission probable d'un compte administrateur, accès non autorisé à des données privées, fuite de secrets, exposition de fichiers, attaque active ou risque crédible pour une personne.
- Alerter immédiatement le responsable technique et le responsable légal désignés.
- Contenir uniquement par des actions réversibles et ciblées : révoquer le secret compromis, restreindre l'endpoint concerné, suspendre l'accès compromis ou désactiver la fonction touchée.
- Préserver les journaux et horodatages utiles ; ne pas publier les détails techniques sensibles.
- Évaluer les personnes et catégories de données concernées avec le conseil juridique ; déterminer les notifications requises et délais applicables.
- Ne pas effacer les preuves ni restaurer une sauvegarde sur la production en réaction à chaud.

### Niveau élevé
Défaillance d'authentification, abus répété, contournement de blocage/suspension, erreur d'accès ou indisponibilité majeure.
- Ouvrir un dossier d'incident, reproduire avec des comptes de test et déterminer le périmètre.
- Désactiver temporairement la fonctionnalité affectée si le risque d'accès non autorisé est plausible.
- Corriger, tester en environnement isolé, déployer de façon contrôlée et vérifier le résultat public.

### Niveau normal
Bug d'interface, demande de compte, question d'utilisation ou problème non sensible.
- Enregistrer, reproduire sans données réelles lorsque possible, corriger et clôturer avec une réponse au membre.

## 7. Informations minimales à consigner

- identifiant interne du dossier ;
- date/heure UTC et personne responsable ;
- catégorie et gravité ;
- description factuelle et périmètre connu ;
- mesures prises, validation obtenue et résultat ;
- communications effectuées ;
- date de réexamen et décision de clôture.

Éviter les copies de messages privés, pièces d'identité, numéros de téléphone complets, mots de passe, jetons, reçus ou médias lorsqu'ils ne sont pas indispensables. Ne jamais inscrire de secret dans GitHub Issues, les journaux ou ce registre.

## 8. Éléments à approuver avant lancement

- identité et coordonnées du responsable du support et du responsable d'incident ;
- horaires et délai de première réponse réellement soutenables ;
- règles publiques de signalement, blocage, suspension, recours et fermeture de compte ;
- motifs de suspension et critères de proportionnalité ;
- procédure de consultation des preuves et contrôle d'accès administrateur ;
- durée de conservation des signalements et journaux, validée juridiquement ;
- procédure de notification d'une violation de données et contacts d'autorité compétente ;
- tests de bout en bout avec deux comptes synthétiques : signalement, décision, suspension, accès refusé, recours, levée et journal d'audit.

**Statut final :** procédure préparée, non approuvée et non testée de bout en bout. Ne pas la présenter aux membres comme une politique en vigueur avant validation et publication.