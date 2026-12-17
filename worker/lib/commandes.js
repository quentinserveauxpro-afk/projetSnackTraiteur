// Règles métier liées aux commandes. Fonctions pures : testables sans Cloudflare.

// Les créneaux sont partagés avec le site : voir shared/horaires.js.
export {
  CONTROLE_HORAIRES,
  CRENEAUX,
  FUSEAU,
  minutesLocales,
  priseDeCommandeOuverte,
} from '../../shared/horaires.js';
import { telephoneValide } from '../../shared/telephone.js';

const STATUTS = ['en_attente', 'prete', 'annulee', 'terminee'];
const ALPHABET_NUMERO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function texteRequis(valeur, max) {
  return typeof valeur === 'string' && valeur.trim().length > 0 && valeur.trim().length <= max;
}

export function validerCommande(corps) {
  if (!corps || typeof corps !== 'object') {
    return { erreurs: { corps: 'Requête invalide' } };
  }

  const erreurs = {};
  if (!texteRequis(corps.nom, 100)) erreurs.nom = 'Nom requis';
  if (!texteRequis(corps.prenom, 100)) erreurs.prenom = 'Prénom requis';
  if (!texteRequis(corps.telephone, 20) || !telephoneValide(corps.telephone)) {
    erreurs.telephone = 'Téléphone invalide';
  }

  const lignes = Array.isArray(corps.lignes) ? corps.lignes : [];
  if (lignes.length === 0 || lignes.length > 50) {
    erreurs.lignes = 'Le panier doit contenir entre 1 et 50 lignes';
  } else if (
    lignes.some(
      (l) =>
        !Number.isInteger(l?.plat_id) ||
        l.plat_id <= 0 ||
        !Number.isInteger(l?.quantite) ||
        l.quantite < 1 ||
        l.quantite > 20,
    )
  ) {
    erreurs.lignes = 'Ligne de panier invalide';
  }

  if (Object.keys(erreurs).length > 0) return { erreurs };

  return {
    valeur: {
      nom: corps.nom.trim(),
      prenom: corps.prenom.trim(),
      telephone: corps.telephone.trim(),
      lignes: lignes.map((l) => ({ plat_id: l.plat_id, quantite: l.quantite })),
    },
  };
}

export function genererNumero(aleatoire = crypto.getRandomValues.bind(crypto)) {
  const octets = aleatoire(new Uint8Array(6));
  const caracteres = Array.from(octets, (o) => ALPHABET_NUMERO[o % ALPHABET_NUMERO.length]);
  return `CMD-${caracteres.join('')}`;
}

export function validerStatut(statut) {
  return STATUTS.includes(statut);
}
