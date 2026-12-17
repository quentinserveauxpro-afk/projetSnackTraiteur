import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { BadgeStatut } from '../components/Badges.jsx';
import Entete from '../components/Entete.jsx';
import OngletsGerant from '../components/OngletsGerant.jsx';

// Colonnes de la maquette D5. Sur mobile (M7), elles s'enchaînent en une seule liste.
const COLONNES = [
  {
    statut: 'en_attente',
    titre: 'À préparer',
    libelleListe: 'Commandes à préparer',
  },
  { statut: 'prete', titre: 'Prêtes', libelleListe: 'Commandes prêtes' },
  {
    statut: 'annulee',
    titre: 'Non retirées',
    libelleListe: 'Commandes non retirées',
  },
];

// « À préparer : Carry poulet 4 · Carry légine 2 » (maquette M7).
function resumeAPreparer(commandes) {
  const quantites = new Map();
  for (const commande of commandes.filter((c) => c.statut === 'en_attente')) {
    for (const ligne of commande.lignes) {
      quantites.set(ligne.nom_plat, (quantites.get(ligne.nom_plat) ?? 0) + ligne.quantite);
    }
  }
  if (quantites.size === 0) return null;
  return `À préparer : ${[...quantites].map(([nom, n]) => `${nom} ${n}`).join(' · ')}`;
}

export default function CommandesPage({ onDeconnexion }) {
  const [commandes, setCommandes] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    let actif = true;
    api
      .lireCommandes()
      .then((liste) => actif && setCommandes(liste))
      .catch((err) => actif && setErreur(err.message))
      .finally(() => actif && setChargement(false));
    return () => {
      actif = false;
    };
  }, []);

  async function changerStatut(commande, statut) {
    const precedent = commande.statut;
    setCommandes((liste) => liste.map((c) => (c.id === commande.id ? { ...c, statut } : c)));
    try {
      await api.changerStatutCommande(commande.id, statut);
    } catch (err) {
      setErreur(err.message);
      setCommandes((liste) => liste.map((c) => (c.id === commande.id ? { ...c, statut: precedent } : c)));
    }
  }

  const resume = resumeAPreparer(commandes);

  return (
    <>
      <Entete
        titre="Commandes du jour"
        titreAGauche
        action={
          <button type="button" className="lien-entete lien-entete-petit" onClick={onDeconnexion}>
            Déconnexion
          </button>
        }
      />
      <main className="contenu">
        <OngletsGerant actif="commandes" />
        <h1 className="titre-page bureau-seulement">Commandes du jour</h1>
        {erreur && (
          <p className="bandeau bandeau-alerte" role="alert">
            {erreur}
          </p>
        )}
        {chargement && <p className="corps">Chargement des commandes…</p>}
        {!chargement && commandes.length === 0 && <p className="corps">Aucune commande pour le moment.</p>}

        <div className="colonnes">
          {COLONNES.map((colonne) => {
            const liste = commandes.filter((c) => c.statut === colonne.statut);
            return (
              <section key={colonne.statut} className="colonne">
                <h2 className="titre-m titre-ocean bureau-seulement">
                  {colonne.titre} ({liste.length})
                </h2>
                <ul className="colonne-liste" aria-label={colonne.libelleListe}>
                  {liste.map((commande) => (
                    <li key={commande.id}>
                      <article className="carte carte-commande">
                        <div className="carte-commande-entete">
                          <h3 className="titre-m">
                            {commande.nom} {commande.prenom}
                          </h3>
                          <BadgeStatut statut={commande.statut} />
                        </div>
                        <p className="legende">{commande.telephone}</p>
                        <p className="corps">
                          {commande.lignes.map((l) => `${l.nom_plat} ×${l.quantite}`).join(', ')}
                        </p>
                        {commande.statut === 'en_attente' && (
                          <div className="actions-commande">
                            <button
                              type="button"
                              className="bouton bouton-petit bouton-lagon"
                              onClick={() => changerStatut(commande, 'prete')}
                            >
                              Prête
                            </button>
                          </div>
                        )}
                        {commande.statut === 'prete' && (
                          <div className="actions-commande">
                            <button
                              type="button"
                              className="bouton bouton-petit bouton-contour-ocean"
                              onClick={() => changerStatut(commande, 'terminee')}
                            >
                              Retirée
                            </button>
                            <button
                              type="button"
                              className="bouton bouton-petit bouton-contour-volcan"
                              onClick={() => changerStatut(commande, 'annulee')}
                            >
                              Annuler
                            </button>
                          </div>
                        )}
                      </article>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        {resume && <p className="bandeau bandeau-info corps-fort texte-ocean mobile-seulement">{resume}</p>}
      </main>
    </>
  );
}
