// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import worker from '../../worker/index.js';
import { creerSession } from '../../worker/lib/auth.js';
import { cleValide, genererCle, TAILLE_MAX_PHOTO, validerPhoto } from '../../worker/lib/photos.js';

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]).buffer;
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]).buffer;
const WEBP = new TextEncoder().encode('RIFF\0\0\0\0WEBPVP8 ').buffer;
const PDF = new TextEncoder().encode('%PDF-1.7').buffer;

describe('Validation des photos', () => {
  it.each([
    ['image/jpeg', JPEG, 'jpg'],
    ['image/png', PNG, 'png'],
    ['image/webp', WEBP, 'webp'],
  ])('accepte %s', (type, octets, extension) => {
    expect(validerPhoto(type, octets)).toEqual({ type, extension });
  });

  it('refuse un format non autorisé (415)', () => {
    expect(validerPhoto('application/pdf', PDF).statut).toBe(415);
  });

  it('refuse un fichier dont le contenu ne correspond pas au type annoncé', () => {
    expect(validerPhoto('image/jpeg', PDF).statut).toBe(415);
  });

  it('refuse une photo de plus de 5 Mo (413)', () => {
    const lourd = new Uint8Array(TAILLE_MAX_PHOTO + 1);
    lourd.set([0xff, 0xd8, 0xff]);
    expect(validerPhoto('image/jpeg', lourd.buffer).statut).toBe(413);
  });

  it('génère des clés uniques et refuse toute autre forme de clé', () => {
    const cle = genererCle('webp');
    expect(cleValide(cle)).toBe(true);
    expect(genererCle('webp')).not.toBe(cle);
    expect(cleValide('../secrets.txt')).toBe(false);
    expect(cleValide('plats/../../x.webp')).toBe(false);
  });
});

// Faux D1 / R2 minimalistes pour vérifier l'enchaînement des appels des handlers.
function creerEnv({ echecUpdate = false } = {}) {
  const ligne = {
    id: 1,
    nom: 'Carry',
    prix_cents: 1000,
    description: '',
    allergenes: '',
    disponible: 1,
    actif: 1,
  };
  let photoCle = 'plats/11111111-1111-4111-8111-111111111111.jpg';
  const DB = {
    prepare: (sql) => ({
      bind: (...valeurs) => ({
        first: async () => {
          if (sql.startsWith('SELECT photo_cle')) return valeurs[0] === 1 ? { photo_cle: photoCle } : null;
          if (sql.startsWith('UPDATE plats SET photo_cle')) {
            if (echecUpdate) throw new Error('D1 indisponible');
            photoCle = sql.includes('NULL') ? null : valeurs[0];
            return { ...ligne, photo_cle: photoCle };
          }
          throw new Error(`SQL inattendu : ${sql}`);
        },
      }),
    }),
  };
  const PHOTOS = {
    put: vi.fn(async () => ({})),
    delete: vi.fn(async () => {}),
    get: vi.fn(async () => null),
  };
  return { DB, PHOTOS, SESSION_SECRET: 'secret-de-test-suffisamment-long' };
}

async function requeteGerant(env, url, options = {}) {
  const jeton = await creerSession(env.SESSION_SECRET);
  return new Request(`https://snack.example${url}`, {
    ...options,
    headers: { Cookie: `session=${jeton}`, ...options.headers },
  });
}

describe('Envoi de photo (Worker + R2)', () => {
  it('refuse un envoi sans connexion gérant', async () => {
    const env = creerEnv();
    const requete = new Request('https://snack.example/api/plats/1/photo', {
      method: 'PUT',
      headers: { 'Content-Type': 'image/jpeg' },
      body: JPEG,
    });
    expect((await worker.fetch(requete, env)).status).toBe(401);
    expect(env.PHOTOS.put).not.toHaveBeenCalled();
  });

  it("stocke la photo dans R2, enregistre la clé dans D1 puis supprime l'ancienne", async () => {
    const env = creerEnv();
    const requete = await requeteGerant(env, '/api/plats/1/photo', {
      method: 'PUT',
      headers: { 'Content-Type': 'image/jpeg' },
      body: JPEG,
    });

    const reponse = await worker.fetch(requete, env);
    const plat = await reponse.json();

    expect(reponse.status).toBe(200);
    const [cle, , options] = env.PHOTOS.put.mock.calls[0];
    expect(cleValide(cle)).toBe(true);
    expect(options.httpMetadata.contentType).toBe('image/jpeg');
    expect(plat.photo_url).toBe(`/api/photos/${cle}`);
    expect(env.PHOTOS.delete).toHaveBeenCalledWith('plats/11111111-1111-4111-8111-111111111111.jpg');
  });

  it('retire le fichier de R2 si la mise à jour D1 échoue (pas de fichier orphelin)', async () => {
    const env = creerEnv({ echecUpdate: true });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const requete = await requeteGerant(env, '/api/plats/1/photo', {
      method: 'PUT',
      headers: { 'Content-Type': 'image/png' },
      body: PNG,
    });

    const reponse = await worker.fetch(requete, env);

    expect(reponse.status).toBe(500);
    const [cle] = env.PHOTOS.put.mock.calls[0];
    expect(env.PHOTOS.delete).toHaveBeenCalledWith(cle);
    // L'ancienne photo, toujours référencée en base, est conservée.
    expect(env.PHOTOS.delete).not.toHaveBeenCalledWith('plats/11111111-1111-4111-8111-111111111111.jpg');
  });

  it("refuse un fichier qui n'est pas une image, sans rien écrire", async () => {
    const env = creerEnv();
    const requete = await requeteGerant(env, '/api/plats/1/photo', {
      method: 'PUT',
      headers: { 'Content-Type': 'image/jpeg' },
      body: PDF,
    });
    expect((await worker.fetch(requete, env)).status).toBe(415);
    expect(env.PHOTOS.put).not.toHaveBeenCalled();
  });

  it('renvoie 404 pour un plat inconnu', async () => {
    const env = creerEnv();
    const requete = await requeteGerant(env, '/api/plats/99/photo', {
      method: 'PUT',
      headers: { 'Content-Type': 'image/jpeg' },
      body: JPEG,
    });
    expect((await worker.fetch(requete, env)).status).toBe(404);
    expect(env.PHOTOS.put).not.toHaveBeenCalled();
  });

  it('supprime la photo : clé effacée en base puis fichier retiré de R2', async () => {
    const env = creerEnv();
    const requete = await requeteGerant(env, '/api/plats/1/photo', { method: 'DELETE' });

    const plat = await (await worker.fetch(requete, env)).json();

    expect(plat.photo_url).toBeNull();
    expect(env.PHOTOS.delete).toHaveBeenCalledWith('plats/11111111-1111-4111-8111-111111111111.jpg');
  });

  it("ne lit dans R2 qu'une clé au bon format", async () => {
    const env = creerEnv();
    const reponse = await worker.fetch(new Request('https://snack.example/api/photos/..%2F..%2Fsecret'), env);
    expect(reponse.status).toBe(404);
    expect(env.PHOTOS.get).not.toHaveBeenCalled();
  });
});
