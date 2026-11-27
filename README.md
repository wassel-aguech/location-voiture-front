# Driveo · Frontend

Application Angular 20 avec rendu serveur pour la plateforme de location de voitures Driveo.

## Prérequis

- Node.js 20 ou plus
- Le backend Driveo démarré sur `http://localhost:8080` (voir `../locationVoiture back/README.md`)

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
export const API_URL = 'http://localhost:8080/api';
```

Toutes les requêtes passent par la gateway. Le jeton JWT est ajouté automatiquement par `src/app/auth/auth.interceptor.ts`.

## Organisation

| Dossier | Contenu |
| --- | --- |
| `src/app/home` | Page d'accueil publique |
| `src/app/search` | Recherche et filtres de véhicules |
| `src/app/reservation` | Tunnel de réservation |
| `src/app/auth` | Connexion, inscription, guards, interceptor |
| `src/app/client-dashboard` | Espace client et notifications |
| `src/app/agency-dashboard` | Espace agence, flotte, réservations, notifications |
| `src/app/notifications` | Service et modèles de notifications |
| `src/app/vehicle`, `src/app/agency` | Modèles et services métier |
