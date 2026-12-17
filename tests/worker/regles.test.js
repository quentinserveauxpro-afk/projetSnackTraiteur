// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { creerSession, egalConstante, verifierIdentifiants, verifierSession } from '../../worker/lib/auth.js';
import {
  genererNumero,
  priseDeCommandeOuverte,
  validerCommande,
  validerStatut,
} from '../../worker/lib/commandes.js';
import { mapperPlat, validerPlat, validerVisibilite } from '../../worker/lib/plats.js';

// La Réunion est en UTC+4 toute l'année : 05:00 UTC = 09:00 locale.
const aLaReunion = (heure) => new Date(`2026-12-17T${heure}:00+04:00`);

describe('Horaires de prise de commande', () => {
  it.each([
    ['08:59', false],
    ['09:00', true],
    ['10:59', true],
    ['11:00', false],
    ['16:59', false],
    ['17:00', true],
    ['20:59', true],
    ['21:00', false],
  ])('à %s heure locale, ouverte = %s', (heure, attendu) => {
    expect(priseDeCommandeOuverte(aLaReunion(heure))).toBe(attendu);
  });
});

describe('Validation des commandes', () => {
  const valide = {
    nom: ' Dupont ',
    prenom: 'Jean',
    telephone: '06 92 00 00 00',
    lignes: [{ plat_id: 1, quantite: 2 }],
  };

  it('accepte une commande complète et nettoie les espaces', () => {
    expect(validerCommande(valide).valeur).toEqual({
      nom: 'Dupont',
      prenom: 'Jean',
      telephone: '06 92 00 00 00',
      lignes: [{ plat_id: 1, quantite: 2 }],
    });
  });

  it('refuse des coordonnées vides (US-07)', () => {
    const { erreurs } = validerCommande({
      ...valide,
      nom: '',
      prenom: '  ',
      telephone: '',
    });
    expect(Object.keys(erreurs)).toEqual(['nom', 'prenom', 'telephone']);
  });

  it('refuse un panier vide ou des quantités invalides', () => {
    expect(validerCommande({ ...valide, lignes: [] }).erreurs.lignes).toBeDefined();
    expect(
      validerCommande({ ...valide, lignes: [{ plat_id: 1, quantite: 0 }] }).erreurs.lignes,
    ).toBeDefined();
    expect(
      validerCommande({ ...valide, lignes: [{ plat_id: '1', quantite: 1 }] }).erreurs.lignes,
    ).toBeDefined();
  });

  it('refuse un corps absent', () => {
    expect(validerCommande(null).erreurs).toBeDefined();
  });

  it('génère un numéro au format CMD-XXXXXX', () => {
    expect(genererNumero()).toMatch(/^CMD-[A-Z2-9]{6}$/);
  });

  it('ne connaît que les statuts prévus', () => {
    expect(validerStatut('prete')).toBe(true);
    expect(validerStatut('livree')).toBe(false);
  });
});

describe('Validation des plats', () => {
  it('convertit le prix en centimes et les allergènes en texte', () => {
    expect(validerPlat({ nom: 'Carry', prix: '10.5', allergenes: 'Lait, Céleri' }).valeur).toEqual({
      nom: 'Carry',
      prix_cents: 1050,
      description: '',
      allergenes: 'Lait, Céleri',
    });
  });

  it('refuse un plat sans nom ou avec un prix invalide (US-08)', () => {
    const { erreurs } = validerPlat({ nom: '', prix: -1 });
    expect(Object.keys(erreurs)).toEqual(['nom', 'prix']);
  });

  it('ignore une adresse de photo envoyée avec le plat (les photos passent par R2)', () => {
    expect(
      validerPlat({ nom: 'Carry', prix: 10, photo_url: 'javascript:alert(1)' }).valeur,
    ).not.toHaveProperty('photo_url');
  });

  it('accepte disponible et actif séparément (US-09, US-13)', () => {
    expect(validerVisibilite({ actif: false }).valeur).toEqual({
      actif: false,
    });
    expect(validerVisibilite({ disponible: true }).valeur).toEqual({
      disponible: true,
    });
    expect(validerVisibilite({ actif: 'non' }).erreurs).toBeDefined();
  });

  it('remet le plat au format de l’API', () => {
    expect(
      mapperPlat({
        id: 1,
        nom: 'Carry',
        prix_cents: 1050,
        description: '',
        allergenes: 'Lait, Céleri',
        photo_cle: 'plats/0b1c2d3e-4f50-4617-8899-aabbccddeeff.webp',
        disponible: 1,
        actif: 0,
      }),
    ).toEqual({
      id: 1,
      nom: 'Carry',
      prix: 10.5,
      description: '',
      allergenes: ['Lait', 'Céleri'],
      photo_url: '/api/photos/plats/0b1c2d3e-4f50-4617-8899-aabbccddeeff.webp',
      disponible: true,
      actif: false,
    });
  });
});

describe('Session du gérant', () => {
  const env = {
    GERANT_EMAIL: 'gerant@snack.re',
    GERANT_PASSWORD: 'secret',
    SESSION_SECRET: 'cle',
  };

  it('vérifie les identifiants', () => {
    expect(verifierIdentifiants(env, 'gerant@snack.re', 'secret')).toBe(true);
    expect(verifierIdentifiants(env, 'gerant@snack.re', 'faux')).toBe(false);
    // Sans secrets configurés, même des champs vides sont refusés.
    expect(verifierIdentifiants({}, '', '')).toBe(false);
  });

  it('accepte une session valide et refuse une session falsifiée ou expirée', async () => {
    const maintenant = Date.now();
    const jeton = await creerSession(env.SESSION_SECRET, maintenant);

    expect(await verifierSession(jeton, env.SESSION_SECRET, maintenant)).toBe(true);
    expect(await verifierSession(jeton, 'autre-cle', maintenant)).toBe(false);
    expect(await verifierSession(`${jeton}x`, env.SESSION_SECRET, maintenant)).toBe(false);
    expect(await verifierSession(jeton, env.SESSION_SECRET, maintenant + 9 * 3600 * 1000)).toBe(false);
    expect(await verifierSession(null, env.SESSION_SECRET)).toBe(false);
  });

  it('compare les chaînes à temps constant', () => {
    expect(egalConstante('abc', 'abc')).toBe(true);
    expect(egalConstante('abc', 'abd')).toBe(false);
    expect(egalConstante('abc', 'abcd')).toBe(false);
  });
});
