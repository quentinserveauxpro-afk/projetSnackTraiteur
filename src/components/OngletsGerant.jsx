import { Lien } from '../navigation.jsx';

const ONGLETS = [
  { id: 'commandes', libelle: 'Commandes', vers: '#/gerant/commandes' },
  { id: 'plats', libelle: 'Mes plats', vers: '#/gerant/plats' },
];

export default function OngletsGerant({ actif }) {
  return (
    <nav className="onglets" aria-label="Espace gérant">
      {ONGLETS.map((onglet) => (
        <Lien
          key={onglet.id}
          vers={onglet.vers}
          className={`onglet${onglet.id === actif ? ' onglet-actif' : ''}`}
          aria-current={onglet.id === actif ? 'page' : undefined}
        >
          {onglet.libelle}
        </Lien>
      ))}
    </nav>
  );
}
