export function BadgeDisponibilite({ disponible }) {
  return (
    <span className={`badge ${disponible ? 'badge-disponible' : 'badge-epuise'}`}>
      {disponible ? 'Disponible' : 'Épuisé'}
    </span>
  );
}

const STATUTS = {
  en_attente: { libelle: 'À préparer', classe: 'badge-a-preparer' },
  prete: { libelle: 'Prête', classe: 'badge-prete' },
  annulee: { libelle: 'Annulée', classe: 'badge-annulee' },
  terminee: { libelle: 'Retirée', classe: 'badge-epuise' },
};

export function BadgeStatut({ statut }) {
  const { libelle, classe } = STATUTS[statut] ?? STATUTS.en_attente;
  return <span className={`badge ${classe}`}>{libelle}</span>;
}

// Ligne courte des cartes : « Allergènes : lait, céleri ».
export function texteAllergenes(liste) {
  if (!liste || liste.length === 0) return 'Aucun allergène signalé';
  return `Allergènes : ${liste.map((a) => a.toLowerCase()).join(', ')}`;
}

// Puces de la fiche plat.
export function PucesAllergenes({ liste }) {
  if (!liste || liste.length === 0) return <p className="corps texte-doux">Aucun allergène signalé.</p>;
  return (
    <ul className="puces" aria-label="Allergènes">
      {liste.map((allergene) => (
        <li key={allergene} className="puce">
          {allergene}
        </li>
      ))}
    </ul>
  );
}
