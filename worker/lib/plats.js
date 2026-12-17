// Validation et mise en forme des fiches repas.
import { urlPhoto } from './photos.js';

export function validerPlat(corps) {
  if (!corps || typeof corps !== 'object') {
    return { erreurs: { corps: 'Requête invalide' } };
  }

  const erreurs = {};
  const nom = typeof corps.nom === 'string' ? corps.nom.trim() : '';
  if (nom.length === 0 || nom.length > 100) erreurs.nom = 'Nom requis (100 caractères max)';

  const prix = Number(corps.prix);
  if (corps.prix === '' || corps.prix === null || !Number.isFinite(prix) || prix < 0 || prix >= 1000) {
    erreurs.prix = 'Prix invalide';
  }

  const description = typeof corps.description === 'string' ? corps.description.trim() : '';
  if (description.length > 500) erreurs.description = 'Description trop longue (500 caractères max)';

  let allergenes = [];
  if (Array.isArray(corps.allergenes)) {
    allergenes = corps.allergenes;
  } else if (typeof corps.allergenes === 'string') {
    allergenes = corps.allergenes.split(',');
  } else if (corps.allergenes !== undefined && corps.allergenes !== null) {
    erreurs.allergenes = 'Allergènes invalides';
  }
  allergenes = allergenes.map((a) => String(a).trim()).filter(Boolean);
  if (allergenes.some((a) => a.length > 50)) erreurs.allergenes = 'Allergène trop long';

  if (Object.keys(erreurs).length > 0) return { erreurs };

  return {
    valeur: {
      nom,
      prix_cents: Math.round(prix * 100),
      description,
      allergenes: allergenes.join(', '),
    },
  };
}

export function validerVisibilite(corps) {
  const valeur = {};
  for (const champ of ['disponible', 'actif']) {
    if (corps && typeof corps[champ] === 'boolean') valeur[champ] = corps[champ];
  }
  if (Object.keys(valeur).length === 0) {
    return { erreurs: { corps: 'Indiquer disponible ou actif' } };
  }
  return { valeur };
}

export function mapperPlat(ligne) {
  return {
    id: ligne.id,
    nom: ligne.nom,
    prix: ligne.prix_cents / 100,
    description: ligne.description,
    allergenes: ligne.allergenes ? ligne.allergenes.split(', ') : [],
    // La photo est servie par le Worker depuis R2 (bucket privé).
    photo_url: urlPhoto(ligne.photo_cle),
    disponible: Boolean(ligne.disponible),
    actif: Boolean(ligne.actif),
  };
}
