import { useState } from 'react';
import { telephoneValide } from '../../shared/telephone.js';
import iconeFermer from '../assets/icone-fermer.svg';
import Entete from '../components/Entete.jsx';
import { formatPrix } from '../format.js';
import { Lien } from '../navigation.jsx';

const CHAMPS = [
  { nom: 'nom', libelle: 'Nom', autocomplete: 'family-name', type: 'text' },
  {
    nom: 'prenom',
    libelle: 'Prénom',
    autocomplete: 'given-name',
    type: 'text',
  },
  { nom: 'telephone', libelle: 'Téléphone', autocomplete: 'tel', type: 'tel' },
];

// Maquettes M3 (mobile) et D3 (bureau, avec le récapitulatif bleu à droite).
export default function PanierPage({ lignes, horaire, service, onEnlever, onCommander }) {
  const [client, setClient] = useState({ nom: '', prenom: '', telephone: '' });
  const [erreurs, setErreurs] = useState({});
  const [erreurEnvoi, setErreurEnvoi] = useState(null);
  const [envoiEnCours, setEnvoiEnCours] = useState(false);

  const total = lignes.reduce((somme, l) => somme + l.plat.prix * l.quantite, 0);

  async function valider(evenement) {
    evenement.preventDefault();
    const nouvellesErreurs = {};
    for (const champ of CHAMPS) {
      if (!client[champ.nom].trim()) nouvellesErreurs[champ.nom] = `${champ.libelle} obligatoire`;
    }
    if (!nouvellesErreurs.telephone && !telephoneValide(client.telephone)) {
      nouvellesErreurs.telephone = 'Numéro de téléphone invalide (ex. : 06 92 12 34 56)';
    }
    setErreurs(nouvellesErreurs);
    if (Object.keys(nouvellesErreurs).length > 0) return;

    setErreurEnvoi(null);
    setEnvoiEnCours(true);
    try {
      await onCommander(client);
    } catch (err) {
      setErreurEnvoi(err.message);
      setEnvoiEnCours(false);
    }
  }

  const entete = <Entete titre="Mon panier" retour={{ vers: '#/', libelle: 'Carte du jour' }} />;

  if (lignes.length === 0) {
    return (
      <>
        {entete}
        <main className="contenu">
          <section className="panier-vide" aria-label="Panier">
            <h1 className="titre-page">Mon panier</h1>
            <p className="corps">Votre panier est vide.</p>
            <Lien vers="#/" className="bouton bouton-contour-ocean">
              Retour à la carte
            </Lien>
          </section>
        </main>
      </>
    );
  }

  return (
    <>
      {entete}
      <main className="contenu contenu-panier">
        <section aria-label="Panier">
          <form className="panier" onSubmit={valider} noValidate>
            <h1 className="titre-page panier-titre">
              <span className="mobile-seulement">Mon panier</span>
              <span className="bureau-seulement">Votre commande</span>
            </h1>

            <ul className="carte panier-lignes">
              {lignes.map(({ plat, quantite }) => (
                <li key={plat.id} className="panier-ligne">
                  <span className="corps-fort">
                    {plat.nom}
                    {quantite > 1 && ` ×${quantite}`}
                  </span>
                  <span className="panier-ligne-prix">{formatPrix(plat.prix * quantite)}</span>
                  <button
                    type="button"
                    className="bouton-icone"
                    aria-label={`Enlever ${plat.nom}`}
                    onClick={() => onEnlever(plat.id)}
                  >
                    <img src={iconeFermer} alt="" width="14" height="14" />
                  </button>
                </li>
              ))}
            </ul>

            <h2 className="titre-m titre-ocean panier-service-titre">Service</h2>
            {horaire.ouvert ? (
              <p className="bandeau bandeau-info panier-service">{service.retrait}</p>
            ) : (
              <p className="bandeau bandeau-alerte panier-service">{horaire.texte}</p>
            )}

            <fieldset className="panier-coordonnees">
              <legend className="titre-m titre-ocean">Vos coordonnées</legend>
              <div className="champs">
                {CHAMPS.map((champ) => (
                  <div key={champ.nom} className="champ">
                    <label htmlFor={`client-${champ.nom}`} className="legende">
                      {champ.libelle}
                    </label>
                    <input
                      id={`client-${champ.nom}`}
                      type={champ.type}
                      autoComplete={champ.autocomplete}
                      value={client[champ.nom]}
                      aria-invalid={Boolean(erreurs[champ.nom])}
                      aria-describedby={erreurs[champ.nom] ? `erreur-${champ.nom}` : undefined}
                      onChange={(e) => setClient({ ...client, [champ.nom]: e.target.value })}
                    />
                    {erreurs[champ.nom] && (
                      <p id={`erreur-${champ.nom}`} className="erreur-champ">
                        {erreurs[champ.nom]}
                      </p>
                    )}
                  </div>
                ))}
              </div>
              <p className="mention">Vos coordonnées servent uniquement au traitement de votre commande.</p>
            </fieldset>

            <aside className="recapitulatif" aria-label="Récapitulatif">
              <h2 className="recapitulatif-titre bureau-seulement">Récapitulatif</h2>
              <ul className="recapitulatif-lignes bureau-seulement">
                {lignes.map(({ plat, quantite }) => (
                  <li key={plat.id}>{`${plat.nom} ×${quantite} · ${formatPrix(plat.prix * quantite)}`}</li>
                ))}
              </ul>
              <p className="panier-total">
                <span>Total</span>
                <strong>{formatPrix(total)}</strong>
              </p>
              <p className="recapitulatif-paiement bureau-seulement">Paiement en espèces au retrait.</p>
              {erreurEnvoi && (
                <p className="bandeau bandeau-alerte" role="alert">
                  {erreurEnvoi}
                </p>
              )}
              <button
                type="submit"
                className="bouton bouton-volcan"
                disabled={envoiEnCours || !horaire.ouvert}
              >
                {envoiEnCours ? 'Envoi…' : 'Valider la commande'}
              </button>
            </aside>
          </form>
        </section>
      </main>
    </>
  );
}
