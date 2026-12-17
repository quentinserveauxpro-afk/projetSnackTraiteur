import { useState } from 'react';
import { BadgeDisponibilite, PucesAllergenes } from '../components/Badges.jsx';
import Entete from '../components/Entete.jsx';
import PhotoPlat from '../components/PhotoPlat.jsx';
import SelecteurQuantite from '../components/SelecteurQuantite.jsx';
import { formatPrix } from '../format.js';
import { Lien } from '../navigation.jsx';

// Maquettes M2 (mobile) et D2 (bureau).
export default function PlatPage({ plat, chargement, nbArticles, onAjouter }) {
  const [quantite, setQuantite] = useState(1);
  const entete = (
    <Entete
      titre="Fiche plat"
      retour={{ vers: '#/', libelle: 'Carte du jour' }}
      action={<Lien vers="#/panier">Panier ({nbArticles})</Lien>}
    />
  );

  if (!plat) {
    return (
      <>
        {entete}
        <main className="contenu">
          <p className="corps">{chargement ? 'Chargement…' : "Ce plat n'est pas proposé aujourd'hui."}</p>
          <Lien vers="#/" className="bouton bouton-contour-ocean">
            Retour à la carte
          </Lien>
        </main>
      </>
    );
  }

  return (
    <>
      {entete}
      <main className="contenu fiche">
        <PhotoPlat plat={plat} className="fiche-photo" />
        <div className="fiche-infos">
          <h1 className="titre-xl">{plat.nom}</h1>
          <div className="ligne">
            <p className="prix">{formatPrix(plat.prix)}</p>
            <BadgeDisponibilite disponible={plat.disponible} />
          </div>
          {plat.description && <p className="corps">{plat.description}</p>}
          <h2 className="titre-m titre-ocean">Allergènes</h2>
          <PucesAllergenes liste={plat.allergenes} />
          {plat.disponible && (
            <div className="ligne quantite">
              <span id="libelle-quantite" className="corps-fort">
                Quantité
              </span>
              <SelecteurQuantite valeur={quantite} onChange={setQuantite} idLibelle="libelle-quantite" />
            </div>
          )}
          <button
            type="button"
            className="bouton bouton-volcan fiche-bouton"
            disabled={!plat.disponible}
            onClick={() => onAjouter(plat, quantite)}
          >
            Ajouter au panier
          </button>
        </div>
      </main>
    </>
  );
}
