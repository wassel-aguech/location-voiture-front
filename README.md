# Driveo · Frontend

Application Angular 17 avec rendu serveur pour la plateforme de location de voitures Driveo.

## Prérequis

- Node.js 20 ou plus
- Le backend Driveo démarré sur `http://localhost:8090` (voir `../locationVoiture back/README.md`)

## Démarrage

```powershell
npm install
npm start
```

L'application est disponible sur `http://localhost:4200`.

## Build

```powershell
npm run build
```

Les artefacts sont générés dans `dist/location-voiture`.

## Configuration

L'URL de l'API est centralisée dans `src/app/core/api.config.ts` :

```ts
export const API_URL = 'http://localhost:8090/api';
```

Toutes les requêtes passent par la gateway. Le jeton JWT est ajouté automatiquement par `src/app/auth/auth.interceptor.ts`.

## Pages

| Route | Accès | Contenu |
| --- | --- | --- |
| `/` | public | Accueil, recherche rapide, vitrine de la flotte et meilleures agences notées |
| `/recherche` | public | Recherche, filtres (ville, catégorie, boîte, carburant, budget), tri et disponibilité par dates |
| `/vehicule/:id` | public | Fiche véhicule, vérification de disponibilité par dates, favoris et avis |
| `/agences` | public | Annuaire des agences, notes, flotte et tri par note, prix ou taille de flotte |
| `/agences/:id` | public | Fiche agence, flotte avec vérification des disponibilités et avis clients |
| `/connexion`, `/inscription` | public | Authentification |
| `/confidentialite`, `/conditions` | public | Politique de confidentialité et conditions générales d'utilisation |
| `/reservation` | authentifié | Tunnel de réservation avec informations du conducteur, dates conservées depuis la recherche ou la fiche véhicule |
| `/client` | client | Espace client: réservations, favoris, notifications |
| `/agence` | agence | Espace agence: flotte, indisponibilités planifiées, réservations, notifications et maintenance |
| `/admin` | admin | Espace administrateur: comptes, agences, réservations en lecture seule, maintenance et avis |
| `/profil` | authentifié | Profil et mot de passe |

La recherche de l'accueil transmet `city`, `startDate` et `endDate` à `/recherche`, qui préremplit ses filtres et synchronise ces paramètres dans l'URL.

Les résultats peuvent être triés par pertinence, prix croissant, prix décroissant ou meilleure note. Le tri est conservé dans le paramètre `sort` de l'URL. Pour la note, les véhicules sans avis apparaissent en dernier.

Les filtres ville, catégorie, boîte de vitesses, carburant, budget et dates sont appliqués côté API et synchronisés dans l'URL (`city`, `category`, `transmission`, `fuel`, `maxPrice`, `startDate`, `endDate`).

Les dates choisies dans la recherche, sur la fiche d'une agence ou sur la fiche d'un véhicule sont conservées dans l'URL et reprises dans le tunnel de réservation. Un visiteur non connecté est redirigé vers la connexion, puis revient directement sur sa réservation avec les dates choisies.

Sur la fiche d'un véhicule, le visiteur peut choisir ses dates et vérifier la disponibilité sans repasser par la recherche. Le contrôle s'appuie sur les réservations existantes. Si le véhicule est déjà pris, un lien propose les véhicules libres dans la même ville sur la même période. Les dates vérifiées sont ajoutées à l'URL et reprises par le bouton de réservation.

Un calendrier de disponibilité complète ce contrôle. Il s'ouvre depuis le panneau de réservation, affiche les jours déjà réservés et permet de sélectionner une date de départ puis une date de retour. La sélection lance automatiquement la vérification et affiche le nombre de jours et le prix estimé. Le calendrier couvre les douze prochains mois, charge un mois à la fois et conserve les mois déjà consultés en mémoire. Seules les périodes occupées sont exposées, jamais les informations des clients. Le jour de retour reste libre, car une réservation se termine le matin du dernier jour.

Depuis son espace, une agence peut planifier des indisponibilités pour un véhicule, par exemple pour une révision ou une réparation. La période bloquée est retirée de la recherche et apparaît comme réservée sur le calendrier public, sans révéler le motif. Les chevauchements entre indisponibilités sont refusés.

Le tunnel de réservation demande le prénom, le nom, l'âge, la CIN, le téléphone et l'email du conducteur. Le prénom, le nom, le téléphone et l'email sont préremplis depuis le profil du client, qui reste libre de les modifier. La demande apparaît ensuite dans l'espace de l'agence et dans la vue administrateur avec l'âge et le téléphone du conducteur.

L'agence traite les demandes depuis son espace: confirmer ou refuser une demande en attente, démarrer une location confirmée, la terminer ou l'annuler avec un motif obligatoire. Le motif d'annulation est communiqué au client et reste visible dans les espaces client, agence et administrateur. L'administrateur consulte toutes les réservations et leurs statuts en lecture seule.

Une agence renseigne les prochaines échéances de maintenance de chaque véhicule (vidange, révision, assurance, contrôle technique). Des rappels sont envoyés dans ses notifications 10 jours avant l'échéance, le jour prévu et en cas de retard.

L'annuaire des agences peut être trié par nom, meilleure note, prix minimum de la flotte ou taille de flotte. Le tri est conservé dans le paramètre `sort` de l'URL. Pour la note, les agences sans avis apparaissent en dernier.

## Organisation

| Dossier | Contenu |
| --- | --- |
| `src/app/home` | Page d'accueil publique |
| `src/app/search` | Recherche et filtres de véhicules |
| `src/app/agencies` | Annuaire public des agences et fiche détaillée |
| `src/app/vehicle-detail` | Fiche véhicule, favoris et avis |
| `src/app/reservation` | Tunnel de réservation |
| `src/app/auth` | Connexion, inscription, guards, interceptor |
| `src/app/profile` | Profil et changement de mot de passe |
| `src/app/client-dashboard` | Espace client, favoris et notifications |
| `src/app/agency-dashboard` | Espace agence, flotte, réservations, notifications |
| `src/app/admin` | Espace administrateur: comptes, agences, réservations, avis véhicules et agences |
| `src/app/users` | Service d'administration des comptes |
| `src/app/favorites` | Service et modèles de favoris |
| `src/app/reviews` | Services et modèles d'avis véhicules et agences |
| `src/app/notifications` | Service et modèles de notifications |
| `src/app/vehicle`, `src/app/agency` | Modèles et services métier |
