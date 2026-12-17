import { BadgeDisponibilite, texteAllergenes } from '../components/Badges.jsx';
import Entete from '../components/Entete.jsx';
import PhotoPlat from '../components/PhotoPlat.jsx';
import { formatPrix } from '../format.js';
import { Lien } from '../navigation.jsx';

// Maquettes M1 / M5 (mobile) et D1 (bureau).
export default function PlatsPage({ plats, chargement, nbArticles, total, horaire }) {
  return (
    <>
      <Entete titre="Plats du jour" action={<Lien vers="#/panier">Panier ({nbArticles})</Lien>} />
      <main className="contenu">
        <h1 className="titre-page">Plats du jour</h1>
        <p className={`bandeau ${horaire.ouvert ? 'bandeau-info' : 'bandeau-alerte'}`}>{horaire.texte}</p>

        {chargement && <p className="corps">Chargement du menu…</p>}
        {!chargement && plats.length === 0 && <p className="corps">Aucun plat proposé pour le moment.</p>}

        <ul className="grille-plats" aria-label="Plats du jour">
          {plats.map((plat) => {
            const carte = (
              <article className="carte carte-plat">
                <PhotoPlat plat={plat} className="carte-plat-photo" />
                <div className="carte-plat-infos">
                  <h2 className="titre-m">{plat.nom}</h2>
                  <p className="prix">{formatPrix(plat.prix)}</p>
                  <p className="legende">{texteAllergenes(plat.allergenes)}</p>
                  <BadgeDisponibilite disponible={plat.disponible} />
                </div>
              </article>
            );
            // Un plat épuisé n'ouvre pas sa fiche (maquette : carte non cliquable).
            return (
              <li key={plat.id}>
                {plat.disponible ? (
                  <Lien vers={`#/plat/${plat.id}`} className="lien-carte">
                    {carte}
                  </Lien>
                ) : (
                  carte
                )}
              </li>
            );
          })}
        </ul>

        <div className="pied-action">
          <Lien vers="#/panier" className={`bouton ${horaire.ouvert ? 'bouton-volcan' : 'bouton-ocean'}`}>
            Voir mon panier
            {horaire.ouvert && nbArticles > 0 ? ` · ${formatPrix(total)}` : ''}
          </Lien>
        </div>
      </main>
    </>
  );
}
