# Compte rendu de réunion

**Date :** 14 décembre 2026  
**Projet :** Site de consultation des repas et de prise de commandes pour un snack  
**Objet :** Préciser les besoins fonctionnels, les contraintes et le calendrier du projet.

## 1. Contexte et besoin

Le gérant travaille seul. Il doit à la fois préparer les repas et traiter les commandes. Le projet vise à faciliter la prise de commandes en ligne et leur suivi, afin de limiter les interruptions pendant la préparation.

Les clients accéderont au site depuis un **QR code diffusé sur Instagram**. Ils pourront consulter les plats disponibles et transmettre une commande. Le gérant devra pouvoir gérer son menu et traiter chaque commande.

## 2. Organisation et horaires

- **Service du matin :** prise de commandes de 9 h à 11 h.
- **Service du soir :** de 17 h à 21 h, uniquement s’il reste des plats invendus du service du matin. Les commandes du soir dépendent donc des stocks disponibles.
- **Point à clarifier :** la commande est-elle autorisée exactement à 11 h ou doit-elle être envoyée avant 11 h ?

## 3. Gestion des fiches repas

Chaque fiche repas devra comporter :

| Champ | Obligation |
| --- | --- |
| Nom du plat | Obligatoire |
| Prix | Obligatoire |
| Allergènes | À renseigner |
| Photo | Obligatoire |
| Description | Facultative |

Le gérant devra pouvoir :
- Créer et modifier les fiches repas.
- **Désactiver un plat** pour le rendre indisponible à la commande, notamment en cas de rupture de stock.
- Réactiver un plat lorsqu'il redevient disponible.

## 4. Parcours de commande côté client

1. Le client scanne le QR code publié sur Instagram.
2. Il accède au site et consulte les plats proposés, leurs prix, leurs photos et leurs allergènes.
3. Il sélectionne les plats souhaités et prépare sa commande.
4. Il renseigne les informations demandées : **nom, prénom et numéro de téléphone**.
5. Il transmet sa commande entre 9 h et 11 h, ou entre 17 h et 21 h si des invendus sont proposés.
6. Il attend le traitement de sa commande par le gérant.

**Règle métier :** le site doit empêcher l'envoi d'une commande en dehors des horaires de prise de commande définis.

## 5. Traitement des commandes côté gérant

- Chaque commande reçue doit pouvoir être consultée par le gérant.
- Le gérant doit effectuer une **validation individuelle** de chaque commande.
- Pour chaque commande, il doit pouvoir indiquer :
  - **Prête :** le repas est préparé.
  - **Annulée :** la commande ne peut pas être honorée, notamment en cas de rupture de stock.
- L'interface doit rester simple et rapide à utiliser, car le gérant travaille seul.

**Point à clarifier :** le moyen utilisé pour informer le client de l'état de sa commande (affichage sur le site, SMS, appel, etc.) n'a pas été défini.

## 6. Budget et délai

| Contrainte | Valeur |
| --- | --- |
| Budget maximal annoncé | **400 €** |
| Délai de réalisation | **1 semaine** |

Compte tenu du budget et du délai, la priorité doit être donnée aux fonctions indispensables : consultation des repas, prise de commande, gestion des disponibilités et traitement des commandes par le gérant.

## 7. Points de vigilance

- **Protection des données :** la collecte des noms, prénoms et numéros de téléphone nécessite de prévoir les informations et mesures adaptées au RGPD.
- **Ruptures de stock :** un plat désactivé ne doit plus pouvoir être commandé.
- **Horaires :** le service du soir est conditionné à la présence d’invendus ; le site doit refléter les disponibilités réelles.
- **Simplicité d'utilisation :** les interfaces client et gérant doivent être adaptées au smartphone.
- **Coûts :** vérifier que les frais d'hébergement et d'éventuels services tiers restent compatibles avec le budget annoncé.

## 8. Décisions retenues et questions ouvertes

### Besoins confirmés dans les notes
- Un accès au site via un QR code publié sur Instagram.
- Des fiches repas avec nom, prix, allergènes, photo et description facultative.
- La possibilité de désactiver un plat.
- La collecte du nom, du prénom et du téléphone lors d'une commande.
- Un traitement individuel de chaque commande par le gérant.
- Des commandes de 9 h à 11 h le matin et un service de 17 h à 21 h réservé aux invendus disponibles.
- Un budget de 400 € et une échéance d'une semaine.

### Questions à valider avec le gérant
1. Le service du soir s’ouvre-t-il automatiquement dès qu’il reste des invendus, ou le gérant doit-il l’activer ?
2. La commande est-elle autorisée exactement à 11 h et à 21 h ?
3. Comment le client est-il informé qu’une commande est prête ou annulée ?
4. Comment les clients récupèrent-ils leurs commandes et à quels horaires ?
5. Le budget de 400 € inclut-il l’hébergement et les éventuels coûts récurrents ?

---