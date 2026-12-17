import Entete from '../components/Entete.jsx';
import { formatPrix } from '../format.js';
import { Lien } from '../navigation.jsx';

// Maquettes M4 (mobile) et D4 (bureau).
export default function ConfirmationPage({ commande }) {
  return (
    <>
      <Entete
        titre="Confirmation"
        action={
          <Lien vers="#/panier" className="bureau-seulement">
            Panier (0)
          </Lien>
        }
      />
      <main className="contenu contenu-centre">
        <section className="confirmation">
          {commande ? (
            <>
              <div className="coche" aria-hidden="true" />
              <h1 className="titre-xl titre-ocean">Commande reçue !</h1>
              <p className="legende">Numéro de commande</p>
              <p className="carte numero-commande">{commande.numero}</p>
              <div className="carte confirmation-recap">
                <p className="corps-fort">{commande.service.confirmation}</p>
                <p className="corps texte-doux">
                  {commande.lignes.map((l) => `${l.nom} ×${l.quantite}`).join(' · ')}
                </p>
                <p className="corps texte-volcan">
                  Total à payer en espèces au retrait : {formatPrix(commande.total)}
                </p>
              </div>
              <p className="corps-petit texte-doux">Gardez ce numéro pour récupérer votre commande.</p>
            </>
          ) : (
            <p className="corps">Aucune commande récente.</p>
          )}
          <Lien vers="#/" className="bouton bouton-contour-ocean bouton-large">
            Retour à la carte
          </Lien>
        </section>
      </main>
    </>
  );
}
