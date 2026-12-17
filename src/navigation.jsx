// Navigation par hash (#/panier, #/plat/3...) : pas de dépendance de routage nécessaire.
import { createContext, useContext } from 'react';

export function lireRoute(hash) {
  const segments = (hash ?? '').replace(/^#/, '').split('/').filter(Boolean);
  const [premier, second, troisieme] = segments;

  if (segments.length === 0) return { nom: 'plats' };
  if (premier === 'plat' && second) return { nom: 'plat', id: second };
  if (premier === 'panier') return { nom: 'panier' };
  if (premier === 'confirmation') return { nom: 'confirmation' };
  // #/gerant est le lien à donner au gérant : connexion, ou commandes s'il est déjà connecté.
  if (premier === 'connexion' || (premier === 'gerant' && !second)) return { nom: 'connexion' };
  if (premier === 'gerant' && second === 'commandes') return { nom: 'gerant-commandes' };
  if (premier === 'gerant' && second === 'plats') return { nom: 'gerant-plats' };
  if (premier === 'gerant' && second === 'plat') return { nom: 'gerant-plat', id: troisieme ?? 'nouveau' };
  return { nom: 'introuvable' };
}

export const NavigationContext = createContext(() => {});

export function useNaviguer() {
  return useContext(NavigationContext);
}

export function Lien({ vers, children, ...props }) {
  const naviguer = useNaviguer();
  return (
    <a
      href={vers}
      onClick={(evenement) => {
        evenement.preventDefault();
        naviguer(vers);
      }}
      {...props}
    >
      {children}
    </a>
  );
}
