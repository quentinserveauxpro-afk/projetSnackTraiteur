import losange from '../assets/vague-losange.svg';
import { Lien } from '../navigation.jsx';

/*
 * En-tête bleu « océan » avec la vague, commun à tous les écrans de la maquette.
 * Mobile  : [retour | titre (si titreAGauche) | marque]  …  [action | titre]
 * Bureau  : [marque]  [titre centré]  [action | retour]
 * centre  : un seul élément centré (écran de connexion).
 */
export default function Entete({ titre, retour, action, titreAGauche = false, centre = false }) {
  const titreMobile = centre || titreAGauche || (retour && !action);

  return (
    <header className={`entete${centre ? ' entete-centre' : ''}`}>
      <div className="entete-barre">
        <Lien
          vers="#/"
          className={`entete-marque${retour || titreAGauche || centre ? ' bureau-seulement' : ''}`}
        >
          Snack TiPayet
        </Lien>
        {retour && (
          <Lien vers={retour.vers} className={`entete-retour${action ? ' mobile-seulement' : ''}`}>
            ← {retour.libelle}
          </Lien>
        )}
        {titre && (
          <p
            className={[
              'entete-titre',
              titreAGauche ? 'entete-titre-gauche' : '',
              centre ? 'mobile-seulement' : titreMobile ? '' : 'bureau-seulement',
            ].join(' ')}
          >
            {titre}
          </p>
        )}
        {action && <div className="entete-action">{action}</div>}
      </div>
      <div className="vague" aria-hidden="true">
        <img src={losange} alt="" width="14" height="14" className="vague-losange" />
      </div>
    </header>
  );
}
