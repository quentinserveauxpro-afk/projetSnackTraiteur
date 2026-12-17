// Point d'entrée de l'API (Cloudflare Worker). Les handlers restent minces :
// validation dans lib/, accès D1 ici, règles métier dans lib/commandes.js.
import {
  cookieEffacement,
  cookieSession,
  creerSession,
  lireCookie,
  verifierIdentifiants,
  verifierSession,
} from './lib/auth.js';
import {
  CONTROLE_HORAIRES,
  genererNumero,
  priseDeCommandeOuverte,
  validerCommande,
  validerStatut,
} from './lib/commandes.js';
import { erreur, reponse } from './lib/http.js';
import { mapperPlat, validerPlat, validerVisibilite } from './lib/plats.js';
import { envoyerPhoto, lirePhoto, supprimerPhoto } from './photos.js';

async function lireJson(requete) {
  try {
    return await requete.json();
  } catch {
    return null;
  }
}

async function estGerant(requete, env) {
  return verifierSession(lireCookie(requete), env.SESSION_SECRET);
}

async function exigerGerant(requete, env, traitement) {
  if (!(await estGerant(requete, env))) return erreur(401, 'Connexion requise');
  return traitement();
}

// ----- Connexion -----

async function connexion(requete, env) {
  const corps = await lireJson(requete);
  if (!verifierIdentifiants(env, corps?.email, corps?.password)) {
    return erreur(401, 'Identifiants incorrects');
  }
  const jeton = await creerSession(env.SESSION_SECRET);
  return reponse({ ok: true }, 200, { 'Set-Cookie': cookieSession(jeton) });
}

// ----- Plats -----

async function listerPlats(env, gerant) {
  // Le client ne voit que les plats actifs ; le gérant voit aussi les plats désactivés (US-13).
  const sql = gerant
    ? 'SELECT * FROM plats ORDER BY id'
    : 'SELECT * FROM plats WHERE actif = 1 ORDER BY id';
  const { results } = await env.DB.prepare(sql).all();
  return reponse(results.map(mapperPlat));
}

async function creerPlat(requete, env) {
  const { valeur, erreurs } = validerPlat(await lireJson(requete));
  if (erreurs) return erreur(400, 'Données invalides', erreurs);

  const ligne = await env.DB.prepare(
    `INSERT INTO plats (nom, prix_cents, description, allergenes)
     VALUES (?, ?, ?, ?) RETURNING *`,
  )
    .bind(valeur.nom, valeur.prix_cents, valeur.description, valeur.allergenes)
    .first();
  return reponse(mapperPlat(ligne), 201);
}

async function modifierPlat(requete, env, id) {
  const { valeur, erreurs } = validerPlat(await lireJson(requete));
  if (erreurs) return erreur(400, 'Données invalides', erreurs);

  const ligne = await env.DB.prepare(
    `UPDATE plats SET nom = ?, prix_cents = ?, description = ?, allergenes = ?
     WHERE id = ? RETURNING *`,
  )
    .bind(valeur.nom, valeur.prix_cents, valeur.description, valeur.allergenes, id)
    .first();
  return ligne ? reponse(mapperPlat(ligne)) : erreur(404, 'Plat introuvable');
}

async function changerVisibilite(requete, env, id) {
  const { valeur, erreurs } = validerVisibilite(await lireJson(requete));
  if (erreurs) return erreur(400, 'Données invalides', erreurs);

  const ligne = await env.DB.prepare(
    `UPDATE plats
     SET disponible = COALESCE(?, disponible), actif = COALESCE(?, actif)
     WHERE id = ? RETURNING *`,
  )
    .bind(
      valeur.disponible === undefined ? null : Number(valeur.disponible),
      valeur.actif === undefined ? null : Number(valeur.actif),
      id,
    )
    .first();
  return ligne ? reponse(mapperPlat(ligne)) : erreur(404, 'Plat introuvable');
}

// ----- Commandes -----

async function creerCommande(requete, env) {
  if (CONTROLE_HORAIRES && !priseDeCommandeOuverte()) {
    return erreur(403, 'La prise de commande est fermée (9 h–11 h, 17 h–21 h).');
  }

  const { valeur, erreurs } = validerCommande(await lireJson(requete));
  if (erreurs) return erreur(400, 'Données invalides', erreurs);

  const ids = [...new Set(valeur.lignes.map((l) => l.plat_id))];
  const { results: plats } = await env.DB.prepare(
    `SELECT * FROM plats WHERE id IN (${ids.map(() => '?').join(', ')})`,
  )
    .bind(...ids)
    .all();
  const parId = new Map(plats.map((p) => [p.id, p]));

  // Le total est recalculé côté serveur : le prix envoyé par le client n'est jamais utilisé.
  let totalCents = 0;
  for (const ligne of valeur.lignes) {
    const plat = parId.get(ligne.plat_id);
    if (!plat || !plat.actif || !plat.disponible) {
      return erreur(409, "Un plat de votre panier n'est plus disponible. Merci de le retirer.");
    }
    totalCents += plat.prix_cents * ligne.quantite;
  }

  const numero = genererNumero();
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO commandes (numero, nom, prenom, telephone, total_cents) VALUES (?, ?, ?, ?, ?)`,
    ).bind(numero, valeur.nom, valeur.prenom, valeur.telephone, totalCents),
    ...valeur.lignes.map((ligne) => {
      const plat = parId.get(ligne.plat_id);
      return env.DB.prepare(
        `INSERT INTO commande_lignes (commande_id, plat_id, nom_plat, prix_cents, quantite)
         VALUES ((SELECT id FROM commandes WHERE numero = ?), ?, ?, ?, ?)`,
      ).bind(numero, plat.id, plat.nom, plat.prix_cents, ligne.quantite);
    }),
  ]);

  return reponse({ numero, total: totalCents / 100 }, 201);
}

async function listerCommandes(env) {
  // Pagination à prévoir au-delà de 200 commandes.
  const { results: commandes } = await env.DB.prepare(
    'SELECT * FROM commandes ORDER BY created_at DESC, id DESC LIMIT 200',
  ).all();
  if (commandes.length === 0) return reponse([]);

  const ids = commandes.map((c) => c.id);
  const { results: lignes } = await env.DB.prepare(
    `SELECT * FROM commande_lignes WHERE commande_id IN (${ids.map(() => '?').join(', ')}) ORDER BY id`,
  )
    .bind(...ids)
    .all();

  return reponse(
    commandes.map((c) => ({
      id: c.id,
      numero: c.numero,
      nom: c.nom,
      prenom: c.prenom,
      telephone: c.telephone,
      total: c.total_cents / 100,
      statut: c.statut,
      created_at: c.created_at,
      lignes: lignes
        .filter((l) => l.commande_id === c.id)
        .map((l) => ({ nom_plat: l.nom_plat, quantite: l.quantite, prix: l.prix_cents / 100 })),
    })),
  );
}

async function changerStatut(requete, env, id) {
  const corps = await lireJson(requete);
  if (!validerStatut(corps?.statut)) return erreur(400, 'Statut invalide');

  const ligne = await env.DB.prepare('UPDATE commandes SET statut = ? WHERE id = ? RETURNING id, statut')
    .bind(corps.statut, id)
    .first();
  return ligne ? reponse(ligne) : erreur(404, 'Commande introuvable');
}

// ----- Routage -----

async function routerRequete(requete, env) {
  const { pathname } = new URL(requete.url);
  const methode = requete.method;

  if (pathname === '/api/session' && methode === 'GET') {
    return reponse({ gerant: await estGerant(requete, env) });
  }
  if (pathname === '/api/connexion' && methode === 'POST') return connexion(requete, env);
  if (pathname === '/api/deconnexion' && methode === 'POST') {
    return reponse({ ok: true }, 200, { 'Set-Cookie': cookieEffacement() });
  }

  if (pathname === '/api/plats') {
    if (methode === 'GET') return listerPlats(env, await estGerant(requete, env));
    if (methode === 'POST') return exigerGerant(requete, env, () => creerPlat(requete, env));
  }

  const plat = pathname.match(/^\/api\/plats\/(\d+)$/);
  if (plat) {
    const id = Number(plat[1]);
    if (methode === 'PUT') return exigerGerant(requete, env, () => modifierPlat(requete, env, id));
    if (methode === 'PATCH') return exigerGerant(requete, env, () => changerVisibilite(requete, env, id));
  }

  const photoPlat = pathname.match(/^\/api\/plats\/(\d+)\/photo$/);
  if (photoPlat) {
    const id = Number(photoPlat[1]);
    if (methode === 'PUT') return exigerGerant(requete, env, () => envoyerPhoto(requete, env, id));
    if (methode === 'DELETE') return exigerGerant(requete, env, () => supprimerPhoto(env, id));
  }

  // Lecture publique des photos (le bucket R2 reste privé).
  if (pathname.startsWith('/api/photos/') && methode === 'GET') {
    return lirePhoto(requete, env, decodeURIComponent(pathname.slice('/api/photos/'.length)));
  }

  if (pathname === '/api/commandes') {
    if (methode === 'POST') return creerCommande(requete, env);
    if (methode === 'GET') return exigerGerant(requete, env, () => listerCommandes(env));
  }

  const commande = pathname.match(/^\/api\/commandes\/(\d+)$/);
  if (commande && methode === 'PATCH') {
    const id = Number(commande[1]);
    return exigerGerant(requete, env, () => changerStatut(requete, env, id));
  }

  return erreur(404, 'Introuvable');
}

export default {
  async fetch(requete, env) {
    try {
      return await routerRequete(requete, env);
    } catch (err) {
      // Détails uniquement dans les logs serveur, jamais dans la réponse.
      console.error(err);
      return erreur(500, 'Erreur interne');
    }
  },
};
