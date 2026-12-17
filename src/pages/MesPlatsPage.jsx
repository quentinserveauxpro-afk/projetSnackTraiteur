import { BadgeDisponibilite } from '../components/Badges.jsx';
import Entete from '../components/Entete.jsx';
import OngletsGerant from '../components/OngletsGerant.jsx';
import PhotoPlat from '../components/PhotoPlat.jsx';
import { formatPrix } from '../format.js';
import { Lien, useNaviguer } from '../navigation.jsx';

// Maquettes M8 (mobile) et D6 (bureau). Le bouton Désactiver/Activer (US-13)
// est postérieur à la maquette : il reprend le style des boutons « contour ».
export default function MesPlatsPage({ plats, erreur, onChangerVisibilite }) {
  const naviguer = useNaviguer();

  return (
    <>
      <Entete
        titre="Mes plats"
        titreAGauche
        action={
          <button
            type="button"
            className="lien-entete lien-entete-ajout"
            aria-label="Ajouter un plat"
            onClick={() => naviguer('#/gerant/plat/nouveau')}
          >
            + Ajouter<span className="bureau-seulement"> un plat</span>
          </button>
        }
      />
      <main className="contenu contenu-mes-plats">
        <OngletsGerant actif="plats" />
        <h1 className="titre-page bureau-seulement">Mes plats</h1>
        <p className="corps-petit texte-doux mes-plats-aide">
          Touchez « Épuisé » pour arrêter les commandes de ce plat en un geste.
        </p>
        {erreur && (
          <p className="bandeau bandeau-alerte" role="alert">
            {erreur}
          </p>
        )}

        <ul className="liste-plats" aria-label="Liste des plats">
          {plats.map((plat) => (
            <li key={plat.id}>
              <article className={`carte carte-gerant${plat.actif ? '' : ' carte-inactive'}`}>
                <PhotoPlat plat={plat} className="carte-gerant-photo" />
                <div className="carte-gerant-infos">
                  <h2 className="titre-m">
                    <Lien vers={`#/gerant/plat/${plat.id}`} className="lien-discret">
                      {plat.nom}
                    </Lien>
                  </h2>
                  <p className="prix">{formatPrix(plat.prix)}</p>
                  <div className="ligne ligne-serree">
                    <BadgeDisponibilite disponible={plat.disponible} />
                    {!plat.actif && <span className="badge badge-inactif">Désactivé</span>}
                  </div>
                </div>
                <div className="carte-gerant-actions">
                  <button
                    type="button"
                    className={`bouton-dispo ${plat.disponible ? 'bouton-dispo-epuiser' : 'bouton-dispo-retablir'}`}
                    onClick={() =>
                      onChangerVisibilite(plat.id, {
                        disponible: !plat.disponible,
                      })
                    }
                  >
                    {plat.disponible ? 'Épuisé' : 'Disponible'}
                  </button>
                  <button
                    type="button"
                    className="bouton bouton-petit bouton-contour-ocean"
                    onClick={() => onChangerVisibilite(plat.id, { actif: !plat.actif })}
                  >
                    {plat.actif ? 'Désactiver' : 'Activer'}
                  </button>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
