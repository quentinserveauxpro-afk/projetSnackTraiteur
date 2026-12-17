import iconeMoins from '../assets/icone-moins.svg';
import iconePlus from '../assets/icone-plus.svg';

export default function SelecteurQuantite({ valeur, onChange, min = 1, max = 20, idLibelle }) {
  return (
    <div className="selecteur-quantite" role="group" aria-labelledby={idLibelle}>
      <button
        type="button"
        className="selecteur-moins"
        aria-label="Diminuer la quantité"
        disabled={valeur <= min}
        onClick={() => onChange(valeur - 1)}
      >
        <img src={iconeMoins} alt="" width="13.6667" height="2" />
      </button>
      <output className="selecteur-valeur" aria-live="polite">
        {valeur}
      </output>
      <button
        type="button"
        className="selecteur-plus"
        aria-label="Augmenter la quantité"
        disabled={valeur >= max}
        onClick={() => onChange(valeur + 1)}
      >
        <img src={iconePlus} alt="" width="13.6667" height="13.6667" />
      </button>
    </div>
  );
}
