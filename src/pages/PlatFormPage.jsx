import { useState } from 'react';
import Entete from '../components/Entete.jsx';
import ZonePhoto from '../components/ZonePhoto.jsx';

function etatInitial(plat) {
  return {
    nom: plat?.nom ?? '',
    prix: plat ? Number(plat.prix).toFixed(2).replace('.', ',') : '',
    description: plat?.description ?? '',
  };
}

function nettoyer(liste) {
  return [...new Set(liste.map((a) => a.trim()).filter(Boolean))];
}

// Maquettes M9 (mobile) et D7 (bureau). La photo se dépose dans la zone prévue par la maquette.
export default function PlatFormPage({ plat, onEnregistrer }) {
  const [valeurs, setValeurs] = useState(() => etatInitial(plat));
  const [allergenes, setAllergenes] = useState(() => plat?.allergenes ?? []);
  const [photo, setPhoto] = useState({ fichier: null, supprimer: false });
  const [saisieAllergene, setSaisieAllergene] = useState('');
  const [erreurs, setErreurs] = useState({});
  const [erreurEnvoi, setErreurEnvoi] = useState(null);
  const [envoiEnCours, setEnvoiEnCours] = useState(false);

  const modifier = (champ) => (e) => setValeurs({ ...valeurs, [champ]: e.target.value });

  // Une virgule ou Entrée transforme la saisie en puce.
  function saisirAllergene(texte) {
    const morceaux = texte.split(',');
    if (morceaux.length > 1) {
      setAllergenes((liste) => nettoyer([...liste, ...morceaux.slice(0, -1)]));
    }
    setSaisieAllergene(morceaux.at(-1));
  }

  async function enregistrer(evenement) {
    evenement.preventDefault();
    const nouvellesErreurs = {};
    const prix = Number(valeurs.prix.replace(',', '.'));
    if (!valeurs.nom.trim()) nouvellesErreurs.nom = 'Nom obligatoire';
    if (valeurs.prix.trim() === '' || !Number.isFinite(prix) || prix < 0)
      nouvellesErreurs.prix = 'Prix invalide';
    setErreurs(nouvellesErreurs);
    if (Object.keys(nouvellesErreurs).length > 0) return;

    setErreurEnvoi(null);
    setEnvoiEnCours(true);
    try {
      await onEnregistrer(
        {
          nom: valeurs.nom.trim(),
          prix,
          description: valeurs.description.trim(),
          allergenes: nettoyer([...allergenes, saisieAllergene]),
        },
        photo,
      );
    } catch (err) {
      setErreurEnvoi(err.message);
      setEnvoiEnCours(false);
    }
  }

  return (
    <>
      <Entete
        titre={
          plat ? (
            <>
              Modifier<span className="bureau-seulement"> un plat</span>
            </>
          ) : (
            'Nouveau plat'
          )
        }
        retour={{ vers: '#/gerant/plats', libelle: 'Mes plats' }}
      />
      <main className="contenu fiche">
        <ZonePhoto urlActuelle={plat?.photo_url} valeur={photo} onChange={setPhoto} />
        <form className="formulaire-plat" onSubmit={enregistrer} noValidate>
          <h1 className="visuellement-cache">{plat ? `Modifier ${plat.nom}` : 'Ajouter un plat'}</h1>
          <div className="champ">
            <label htmlFor="plat-nom" className="legende">
              Nom
            </label>
            <input
              id="plat-nom"
              value={valeurs.nom}
              onChange={modifier('nom')}
              aria-invalid={Boolean(erreurs.nom)}
            />
            {erreurs.nom && <p className="erreur-champ">{erreurs.nom}</p>}
          </div>
          <div className="champ">
            <label htmlFor="plat-prix" className="legende">
              Prix (€)
            </label>
            <input
              id="plat-prix"
              inputMode="decimal"
              value={valeurs.prix}
              onChange={modifier('prix')}
              aria-invalid={Boolean(erreurs.prix)}
            />
            {erreurs.prix && <p className="erreur-champ">{erreurs.prix}</p>}
          </div>
          <div className="champ">
            <label htmlFor="plat-description" className="legende">
              Description
            </label>
            <textarea
              id="plat-description"
              rows={3}
              value={valeurs.description}
              onChange={modifier('description')}
            />
          </div>
          <div className="champ">
            <label htmlFor="plat-allergenes" className="legende">
              Allergènes
            </label>
            <div className="puces">
              {allergenes.map((allergene) => (
                <button
                  key={allergene}
                  type="button"
                  className="puce puce-retirable"
                  aria-label={`Retirer ${allergene}`}
                  onClick={() => setAllergenes((liste) => liste.filter((a) => a !== allergene))}
                >
                  {allergene} ×
                </button>
              ))}
              <input
                id="plat-allergenes"
                className="puce puce-saisie"
                placeholder="+ Ajouter"
                value={saisieAllergene}
                onChange={(e) => saisirAllergene(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    saisirAllergene(`${saisieAllergene},`);
                  }
                }}
              />
            </div>
          </div>
          {erreurEnvoi && (
            <p className="bandeau bandeau-alerte" role="alert">
              {erreurEnvoi}
            </p>
          )}
          <button type="submit" className="bouton bouton-volcan formulaire-bouton" disabled={envoiEnCours}>
            Enregistrer
          </button>
        </form>
      </main>
    </>
  );
}
