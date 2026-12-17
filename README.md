# Snack Tipayet — commande en ligne

Site mobile qui permet aux clients du snack de consulter les plats du jour et de commander sans créer de compte, et au gérant de gérer son menu et ses commandes depuis son téléphone.

La documentation du projet (cadrage, personas, user stories, cahier de recette, maquette) est dans [`docs/`](docs/).

## Stack

| Rôle | Technologie |
| --- | --- |
| Frontend | React + Vite (JavaScript), polices Pacifico / Baloo 2 / Poppins via `@fontsource` |
| API | Cloudflare Worker (`worker/`) |
| Base de données | Cloudflare D1 (SQLite), migrations dans `migrations/` |
| Photos des plats | Cloudflare R2 (bucket privé, servi par le Worker) |
| Hébergement du front | Cloudflare Pages (relaie `/api/*` vers le Worker, `functions/`) |
| Tests | Vitest + Testing Library (jsdom) |

## Prérequis

- Node.js 20 ou plus récent, et npm
- Un compte Cloudflare, uniquement pour déployer. Le développement local n'en a pas besoin.

## Démarrage rapide

```bash
# 1. Installer les dépendances
npm install

# 2. Créer les secrets locaux (identifiants du gérant, clé de session)
cp worker/.dev.vars.example worker/.dev.vars
#    puis modifier les valeurs dans worker/.dev.vars

# 3. Créer la base D1 locale et y mettre des plats de démonstration
npm run db:migrate:local
npm run db:seed:local

# 4. Lancer l'API (terminal 1) : http://127.0.0.1:8787 (D1 et R2 simulés en local)
npm run api

# 5. Lancer le front (terminal 2) : http://localhost:5173
npm run dev
```

Vite relaie les appels `/api/*` vers le Worker (voir `vite.config.js`).

- Espace client : `http://localhost:5173/`
- Espace gérant : `http://localhost:5173/#/gerant`, avec les identifiants de `worker/.dev.vars`.
  Les deux espaces sont volontairement séparés : le site client ne contient **aucun lien** vers l'espace gérant.
  En production : https://snack-traiteur.pages.dev/#/gerant (à mettre en favori sur le téléphone du gérant).

> Les commandes ne sont acceptées que de **9 h à 11 h** et de **17 h à 21 h**, heure de La Réunion. En dehors de ces créneaux, l'API répond `403`. C'est normal.

## Scripts

| Commande | Effet |
| --- | --- |
| `npm run dev` | Front en mode développement |
| `npm run api` | Worker + D1 en local (Wrangler) |
| `npx wrangler pages dev` | Site buildé + relais `/api` comme en production (avec `npm run api` lancé) |
| `npm test` | Tous les tests (front + règles métier du Worker) |
| `npm run test:watch` | Tests en continu |
| `npm run build` | Build de production du front dans `dist/` |
| `npm run db:migrate:local` | Applique les migrations sur la base D1 locale |
| `npm run db:seed:local` | Insère les plats de démonstration (local uniquement) |

## Structure

```
src/                  Frontend React
  App.jsx             État global (panier, session, plats) et choix de la page
  api.js              Seul module qui appelle l'API
  navigation.jsx      Navigation par hash (#/panier, #/plat/3…)
  pages/              Un composant par écran de la maquette
  components/         En-tête, badges, zone de dépôt de photo…
  photo.js            Contrôle et réduction des photos (WebP) avant l'envoi
  assets/             Vague, palmier et icônes exportés de la maquette Figma
shared/horaires.js    Créneaux de commande, communs au site et à l'API
functions/api/        Pages Function : relaie /api/* vers le Worker (service binding)
wrangler.jsonc        Configuration du site Cloudflare Pages
worker/               API Cloudflare Worker
  wrangler.jsonc      Configuration du Worker (D1, R2, pas d'URL publique)
  .dev.vars.example   Modèle des secrets locaux
  index.js            Routes HTTP et accès D1
  photos.js           Envoi, lecture et suppression des photos (R2 + D1)
  lib/commandes.js    Horaires, validation des commandes, numéros
  lib/plats.js        Validation des fiches repas
  lib/photos.js       Règles des photos : formats, taille, signature, clés
  lib/auth.js         Connexion du gérant (session signée, cookie HttpOnly)
migrations/           Schéma D1 versionné
seed/                 Données de démonstration (local)
tests/recette/        Tests du cahier de recette (un test par US)
tests/worker/         Tests des règles métier du Worker
docs/                 Documentation projet
```

## API

| Méthode | Route | Accès | Rôle |
| --- | --- | --- | --- |
| GET | `/api/session` | public | Indique si le gérant est connecté |
| POST | `/api/connexion` | public | Connexion du gérant (`email`, `password`) |
| POST | `/api/deconnexion` | public | Déconnexion |
| GET | `/api/plats` | public | Plats actifs. Le gérant reçoit aussi les plats désactivés |
| POST | `/api/plats` | gérant | Créer un plat |
| PUT | `/api/plats/:id` | gérant | Modifier un plat |
| PATCH | `/api/plats/:id` | gérant | `{ disponible }` (Épuisé) et/ou `{ actif }` (masqué côté client) |
| PUT | `/api/plats/:id/photo` | gérant | Corps = image brute (JPEG, PNG ou WebP, 5 Mo max), `Content-Type` = son type |
| DELETE | `/api/plats/:id/photo` | gérant | Retire la photo du plat |
| GET | `/api/photos/plats/<uuid>.<ext>` | public | Sert une photo depuis R2 (cache permanent, clé unique par envoi) |
| POST | `/api/commandes` | public | Passer commande. Le total est recalculé côté serveur |
| GET | `/api/commandes` | gérant | Commandes avec coordonnées et lignes |
| PATCH | `/api/commandes/:id` | gérant | `{ statut }` : `en_attente`, `prete`, `annulee`, `terminee` |

## Règles métier

- **Horaires** : commande possible de 9 h à 11 h (11 h 00 refusé) et de 17 h à 21 h, fuseau `Indian/Reunion`. Contrôle fait par l'API.
- **Épuisé** (US-09) : le plat reste visible, mais on ne peut pas l'ajouter au panier. L'API refuse aussi une commande qui le contient.
- **Désactivé** (US-13) : le plat disparaît de la carte client sans être supprimé. Le gérant le voit avec le tag « Désactivé ».
- **Photos** : le gérant glisse-dépose une photo (ou la choisit) ; le navigateur la réduit en WebP (1600 px max) avant l'envoi. Le Worker revérifie le format, la taille et la signature du fichier, la range dans R2 sous une clé aléatoire, puis enregistre la clé dans D1. Si D1 échoue, le fichier est retiré de R2 ; l'ancienne photo n'est supprimée qu'une fois la nouvelle enregistrée.
- **Prix** : stockés en centimes en base. Le prix envoyé par le navigateur n'est jamais utilisé.
- **Données personnelles** : seuls nom, prénom et téléphone sont collectés (RGPD : voir « Points ouverts »).

## État d'avancement

| US | Fonction | État |
| --- | --- | --- |
| US-01 → US-03 | Consulter les plats, allergènes, disponibilité | Fait |
| US-04, US-05 | Panier, confirmation avec numéro | Fait |
| US-06 | Annuler sa commande (Could) | À faire |
| US-07 | Coordonnées sans compte | Fait |
| US-08 | Créer / modifier une fiche plat | Fait, photo par glisser-déposer (R2) |
| US-09 | Disponible / Épuisé | Fait |
| US-10 | Connexion du gérant | Fait |
| US-11 | Consulter les commandes | Fait |
| US-12 | Statut d'une commande (Should) | Fait : À préparer → Prête / Annulée → Retirée |
| US-13 | Activer / désactiver un plat | Fait |

## Déploiement

| Élément | Ressource Cloudflare |
| --- | --- |
| Site | Pages `snack-traiteur` → https://snack-traiteur.pages.dev |
| API | Worker `snack-traiteur-api`, sans URL publique, joignable seulement via le site |
| Base | D1 `snack-traiteur` (région WEUR) |
| Photos | R2 `snack-traiteur-photos` (privé) — **à créer** : R2 doit d'abord être activé dans le tableau de bord Cloudflare |

Pages relaie `/api/*` vers le Worker par une liaison de service : site et API partagent le même domaine, donc le cookie de session du gérant reste first-party.

**Mettre en ligne une nouvelle version**

```bash
npm test && npm run build
npx wrangler r2 bucket create snack-traiteur-photos                                  # une seule fois, après activation de R2
npx wrangler d1 migrations apply snack-traiteur --remote -c worker/wrangler.jsonc   # si nouvelle migration
npx wrangler deploy -c worker/wrangler.jsonc                                         # API
npx wrangler pages deploy --branch main                                              # site
```

**Secrets de production** (une fois, puis à chaque changement de mot de passe) :

```bash
npx wrangler secret put GERANT_EMAIL -c worker/wrangler.jsonc
npx wrangler secret put GERANT_PASSWORD -c worker/wrangler.jsonc
npx wrangler secret put SESSION_SECRET -c worker/wrangler.jsonc    # ex. openssl rand -base64 32
```

Tant que ces secrets ne sont pas définis, la connexion du gérant est refusée.

## Points ouverts

- **Mot de passe oublié** : non prévu pour l'instant (le gérant change ses identifiants via `wrangler secret put`).
- **Service du soir** : l'API ouvre 17 h–21 h sans vérifier qu'il reste des invendus. C'est au gérant de marquer les plats épuisés.
- **Information du client** sur l'état de sa commande (SMS, page de suivi…) : non défini dans les specs.
- **RGPD** : mention d'information, durée de conservation et purge des commandes à définir.
- **Limitation d'abus** sur `/api/connexion` et `/api/commandes` (règle de rate limiting Cloudflare à configurer).

## Conventions

Les consignes pour les agents de code et les contributeurs sont dans `AGENTS.md`. Les messages de commit suivent les Conventional Commits (`feat:`, `fix:`, `docs:`…).
