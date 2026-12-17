// Handlers des photos de plats : R2 (env.PHOTOS) pour les fichiers, D1 (env.DB) pour la clé.
import { erreur, reponse } from './lib/http.js';
import { cleValide, genererCle, TAILLE_MAX_PHOTO, validerPhoto } from './lib/photos.js';
import { mapperPlat } from './lib/plats.js';

async function supprimerObjet(env, cle) {
  if (!cle) return;
  try {
    await env.PHOTOS.delete(cle);
  } catch (err) {
    // Un objet orphelin ne casse rien : on le signale seulement dans les logs.
    console.error('Suppression R2 impossible', cle, err);
  }
}

// PUT /api/plats/:id/photo — corps = le fichier image brut, Content-Type = son type.
export async function envoyerPhoto(requete, env, id) {
  const longueur = Number(requete.headers.get('Content-Length'));
  if (longueur > TAILLE_MAX_PHOTO) return erreur(413, 'Photo trop lourde (5 Mo maximum).');

  const ancien = await env.DB.prepare('SELECT photo_cle FROM plats WHERE id = ?').bind(id).first();
  if (!ancien) return erreur(404, 'Plat introuvable');

  const octets = await requete.arrayBuffer();
  const photo = validerPhoto(requete.headers.get('Content-Type'), octets);
  if (photo.erreur) return erreur(photo.statut, photo.erreur);

  // 1. Le fichier dans R2, 2. la clé dans D1. Si D1 échoue, on retire le fichier pour ne rien laisser d'orphelin.
  const cle = genererCle(photo.extension);
  await env.PHOTOS.put(cle, octets, { httpMetadata: { contentType: photo.type } });

  let ligne;
  try {
    ligne = await env.DB.prepare('UPDATE plats SET photo_cle = ? WHERE id = ? RETURNING *')
      .bind(cle, id)
      .first();
  } catch (err) {
    await supprimerObjet(env, cle);
    throw err;
  }
  if (!ligne) {
    await supprimerObjet(env, cle);
    return erreur(404, 'Plat introuvable');
  }

  // L'ancienne photo n'est supprimée qu'une fois la nouvelle enregistrée.
  await supprimerObjet(env, ancien.photo_cle);
  return reponse(mapperPlat(ligne));
}

// DELETE /api/plats/:id/photo
export async function supprimerPhoto(env, id) {
  const ancien = await env.DB.prepare('SELECT photo_cle FROM plats WHERE id = ?').bind(id).first();
  if (!ancien) return erreur(404, 'Plat introuvable');

  const ligne = await env.DB.prepare('UPDATE plats SET photo_cle = NULL WHERE id = ? RETURNING *')
    .bind(id)
    .first();
  await supprimerObjet(env, ancien.photo_cle);
  return reponse(mapperPlat(ligne));
}

// GET /api/photos/plats/<uuid>.<ext> — public : les photos sont affichées aux clients.
export async function lirePhoto(requete, env, cle) {
  if (!cleValide(cle)) return erreur(404, 'Photo introuvable');

  const objet = await env.PHOTOS.get(cle, { onlyIf: requete.headers });
  if (!objet) return erreur(404, 'Photo introuvable');

  const entetes = new Headers();
  objet.writeHttpMetadata(entetes);
  entetes.set('ETag', objet.httpEtag);
  // Une clé ne sert qu'une fois (nouvelle clé à chaque envoi) : le cache peut être permanent.
  entetes.set('Cache-Control', 'public, max-age=31536000, immutable');
  entetes.set('X-Content-Type-Options', 'nosniff');

  // Requête conditionnelle satisfaite : R2 renvoie l'objet sans corps.
  if (!('body' in objet)) return new Response(null, { status: 304, headers: entetes });
  return new Response(objet.body, { headers: entetes });
}
