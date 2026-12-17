// Client de l'API (Worker). Toutes les requêtes réseau passent par ce module.

// corps : objet envoyé en JSON. fichier : Blob envoyé tel quel (photos).
async function requete(chemin, { methode = 'GET', corps, fichier } = {}) {
  let entetes;
  let contenu;
  if (fichier) {
    entetes = { 'Content-Type': fichier.type };
    contenu = fichier;
  } else if (corps) {
    entetes = { 'Content-Type': 'application/json' };
    contenu = JSON.stringify(corps);
  }
  const reponse = await fetch(`/api${chemin}`, {
    method: methode,
    credentials: 'same-origin',
    headers: entetes,
    body: contenu,
  });
  const donnees = await reponse.json().catch(() => null);
  if (!reponse.ok) throw new Error(donnees?.erreur ?? 'Une erreur est survenue. Réessayez.');
  return donnees;
}

export const api = {
  session: () => requete('/session'),
  connexion: (email, password) => requete('/connexion', { methode: 'POST', corps: { email, password } }),
  deconnexion: () => requete('/deconnexion', { methode: 'POST' }),

  lirePlats: () => requete('/plats'),
  creerPlat: (plat) => requete('/plats', { methode: 'POST', corps: plat }),
  modifierPlat: (id, plat) => requete(`/plats/${id}`, { methode: 'PUT', corps: plat }),
  changerVisibilite: (id, changements) => requete(`/plats/${id}`, { methode: 'PATCH', corps: changements }),
  envoyerPhoto: (id, fichier) => requete(`/plats/${id}/photo`, { methode: 'PUT', fichier }),
  supprimerPhoto: (id) => requete(`/plats/${id}/photo`, { methode: 'DELETE' }),

  creerCommande: (commande) => requete('/commandes', { methode: 'POST', corps: commande }),
  lireCommandes: () => requete('/commandes'),
  changerStatutCommande: (id, statut) => requete(`/commandes/${id}`, { methode: 'PATCH', corps: { statut } }),
};
