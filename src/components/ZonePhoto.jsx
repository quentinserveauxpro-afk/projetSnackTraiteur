import { useEffect, useState } from 'react';
import iconePhoto from '../assets/icone-photo.svg';
import { preparerPhoto, TYPES_ACCEPTES, verifierFichier } from '../photo.js';

/*
 * Zone de glisser-déposer pour la photo d'un plat (maquettes M9 / D7, emplacement de la photo).
 * Un clic ou la touche Entrée ouvre aussi le sélecteur de fichiers.
 * valeur : { fichier: Blob | null, supprimer: boolean } — rien n'est envoyé avant « Enregistrer ».
 */
export default function ZonePhoto({ urlActuelle, valeur, onChange }) {
  const [survol, setSurvol] = useState(false);
  const [erreur, setErreur] = useState(null);
  const [preparation, setPreparation] = useState(false);
  const [apercu, setApercu] = useState(null);

  // URL temporaire d'aperçu, libérée quand le fichier change ou que la page se ferme.
  useEffect(() => {
    if (!valeur.fichier) {
      setApercu(null);
      return undefined;
    }
    const url = URL.createObjectURL(valeur.fichier);
    setApercu(url);
    return () => URL.revokeObjectURL(url);
  }, [valeur.fichier]);

  async function choisir(fichier) {
    const probleme = verifierFichier(fichier);
    setErreur(probleme);
    if (probleme) return;
    setPreparation(true);
    const prepare = await preparerPhoto(fichier);
    setPreparation(false);
    onChange({ fichier: prepare, supprimer: false });
  }

  function deposer(evenement) {
    evenement.preventDefault();
    setSurvol(false);
    choisir(evenement.dataTransfer.files[0]);
  }

  const image = apercu ?? (valeur.supprimer ? null : urlActuelle);

  return (
    <div className="zone-photo-bloc">
      <label
        htmlFor="plat-photo"
        className={`zone-photo${survol ? ' zone-photo-survol' : ''}${image ? ' zone-photo-remplie' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setSurvol(true);
        }}
        onDragLeave={() => setSurvol(false)}
        onDrop={deposer}
      >
        {image && <img src={image} alt="Photo du plat" className="zone-photo-image" />}
        <span className="zone-photo-consigne">
          <img src={iconePhoto} alt="" width="22" height="18" />
          <span className="corps-fort">
            {preparation ? 'Préparation…' : image ? 'Changer la photo' : 'Glissez une photo ici'}
          </span>
          <span className="legende">ou cliquez pour choisir · JPEG, PNG ou WebP, 5 Mo max</span>
        </span>
        <input
          id="plat-photo"
          type="file"
          accept={TYPES_ACCEPTES.join(',')}
          className="visuellement-cache"
          aria-describedby={erreur ? 'erreur-photo' : undefined}
          onChange={(e) => {
            choisir(e.target.files[0]);
            e.target.value = '';
          }}
        />
      </label>
      {erreur && (
        <p id="erreur-photo" className="erreur-champ" role="alert">
          {erreur}
        </p>
      )}
      {image && (
        <button
          type="button"
          className="bouton bouton-petit bouton-contour-volcan zone-photo-retirer"
          onClick={() => onChange({ fichier: null, supprimer: Boolean(urlActuelle) })}
        >
          Retirer la photo
        </button>
      )}
    </div>
  );
}
