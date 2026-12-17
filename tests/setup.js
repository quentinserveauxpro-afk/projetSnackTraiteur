import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

// Données de test, alignées sur le cahier de recette.
function creerDonnees() {
  return {
    gerant: false,
    plats: [
      {
        id: 1,
        nom: 'Poulet rôti',
        prix: 9.5,
        allergenes: ['Gluten'],
        photo_url: null,
        description: 'Poulet et frites',
        disponible: true,
        actif: true,
      },
      {
        id: 2,
        nom: 'Lasagnes',
        prix: 8,
        allergenes: ['Gluten', 'Lait'],
        photo_url: null,
        description: '',
        disponible: false,
        actif: true,
      },
      {
        id: 3,
        nom: 'Tarte coco',
        prix: 4,
        allergenes: [],
        photo_url: null,
        description: '',
        disponible: true,
        actif: false,
      },
    ],
    commandes: [
      {
        id: 1,
        numero: 'CMD-AAAAAA',
        nom: 'Dupont',
        prenom: 'Jean',
        telephone: '0600000000',
        total: 9.5,
        statut: 'en_attente',
        lignes: [{ nom_plat: 'Poulet rôti', quantite: 1, prix: 9.5 }],
      },
    ],
  };
}

function json(corps, status = 200) {
  return new Response(JSON.stringify(corps), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

// Faux serveur : reproduit le contrat de l'API du Worker (worker/index.js).
beforeEach(() => {
  // Les tests du Worker tournent sous Node, sans DOM : rien à simuler pour eux.
  if (typeof window === 'undefined') return;

  // Horloge figée à 10 h, heure de La Réunion (06:00 UTC) : prise de commande ouverte.
  // Seule Date est simulée, pour ne pas bloquer les minuteries de user-event.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-17T06:00:00Z'));

  // jsdom ne fournit pas les URL d'aperçu des fichiers.
  URL.createObjectURL = vi.fn(() => 'blob:apercu');
  URL.revokeObjectURL = vi.fn();

  // jsdom n'implémente pas le défilement : la navigation appelle scrollTo à chaque page.
  window.scrollTo = vi.fn();

  const donnees = creerDonnees();
  window.location.hash = '';

  globalThis.fetch = vi.fn(async (url, options = {}) => {
    const methode = options.method ?? 'GET';
    const corps = options.body ? JSON.parse(options.body) : {};

    if (url === '/api/session') return json({ gerant: donnees.gerant });
    if (url === '/api/connexion' && methode === 'POST') {
      donnees.gerant = true;
      return json({ ok: true });
    }
    if (url === '/api/deconnexion' && methode === 'POST') {
      donnees.gerant = false;
      return json({ ok: true });
    }
    if (url === '/api/plats' && methode === 'GET') {
      return json(donnees.gerant ? donnees.plats : donnees.plats.filter((p) => p.actif));
    }
    if (url === '/api/plats' && methode === 'POST') {
      const plat = {
        ...corps,
        id: donnees.plats.length + 1,
        disponible: true,
        actif: true,
      };
      donnees.plats.push(plat);
      return json(plat, 201);
    }
    const photo = url.match(/^\/api\/plats\/(\d+)\/photo$/);
    if (photo && methode === 'PUT') {
      const cible = donnees.plats.find((p) => p.id === Number(photo[1]));
      cible.photo_url = `/api/photos/plats/${photo[1]}.webp`;
      return json(cible);
    }
    const plat = url.match(/^\/api\/plats\/(\d+)$/);
    if (plat && (methode === 'PATCH' || methode === 'PUT')) {
      const cible = donnees.plats.find((p) => p.id === Number(plat[1]));
      Object.assign(cible, corps);
      return json(cible);
    }
    if (url === '/api/commandes' && methode === 'POST') return json({ numero: 'CMD-0001', total: 9.5 }, 201);
    if (url === '/api/commandes' && methode === 'GET') return json(donnees.commandes);

    return json({ erreur: 'Introuvable' }, 404);
  });
});

afterEach(() => {
  if (typeof window === 'undefined') return;
  cleanup();
  vi.useRealTimers();
});
