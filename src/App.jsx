import { useCallback, useEffect, useState } from 'react';
import {
  BANDEAU_SANS_HORAIRES,
  CONTROLE_HORAIRES,
  SERVICE_SANS_HORAIRES,
  bandeauHoraire,
  serviceEnCours,
} from '../shared/horaires.js';
import { api } from './api.js';
import palmeBureau from './assets/palme-bureau.svg';
import palmeMobile from './assets/palme-mobile.svg';
import Entete from './components/Entete.jsx';
import { Lien, NavigationContext, lireRoute } from './navigation.jsx';
import CommandesPage from './pages/CommandesPage.jsx';
import ConfirmationPage from './pages/ConfirmationPage.jsx';
import ConnexionPage from './pages/ConnexionPage.jsx';
import MesPlatsPage from './pages/MesPlatsPage.jsx';
import PanierPage from './pages/PanierPage.jsx';
import PlatFormPage from './pages/PlatFormPage.jsx';
import PlatPage from './pages/PlatPage.jsx';
import PlatsPage from './pages/PlatsPage.jsx';

export default function App() {
  const [route, setRoute] = useState(() => lireRoute(window.location.hash));
  const [gerant, setGerant] = useState(false);
  const [sessionVerifiee, setSessionVerifiee] = useState(false);
  const [plats, setPlats] = useState([]);
  const [chargementPlats, setChargementPlats] = useState(true);
  const [erreurPlats, setErreurPlats] = useState(null);
  const [panier, setPanier] = useState([]);
  const [derniereCommande, setDerniereCommande] = useState(null);

  const naviguer = useCallback((cible) => {
    window.location.hash = cible;
    setRoute(lireRoute(cible));
    window.scrollTo?.(0, 0);
  }, []);

  useEffect(() => {
    const surChangement = () => setRoute(lireRoute(window.location.hash));
    window.addEventListener('hashchange', surChangement);
    return () => window.removeEventListener('hashchange', surChangement);
  }, []);

  const rechargerPlats = useCallback(async () => {
    try {
      setPlats(await api.lirePlats());
      setErreurPlats(null);
    } catch (err) {
      setErreurPlats(err.message);
    } finally {
      setChargementPlats(false);
    }
  }, []);

  useEffect(() => {
    api
      .session()
      .then((session) => setGerant(Boolean(session?.gerant)))
      .catch(() => setGerant(false))
      .finally(() => setSessionVerifiee(true));
  }, []);

  // Un gérant déjà connecté n'a rien à faire sur la page de connexion.
  useEffect(() => {
    if (route.nom === 'connexion' && gerant) naviguer('#/gerant/commandes');
  }, [route.nom, gerant, naviguer]);

  // Le gérant reçoit aussi les plats désactivés : on recharge quand la session change.
  useEffect(() => {
    rechargerPlats();
  }, [gerant, rechargerPlats]);

  // Recalculé à chaque affichage : le bandeau suit l'heure de La Réunion.
  const maintenant = new Date();
  // Contrôle des horaires désactivé (CONTROLE_HORAIRES) : commandes ouvertes à toute heure.
  const horaire = CONTROLE_HORAIRES ? bandeauHoraire(maintenant) : BANDEAU_SANS_HORAIRES;
  const service = serviceEnCours(maintenant) ?? (CONTROLE_HORAIRES ? null : SERVICE_SANS_HORAIRES);
  const nbArticles = panier.reduce((somme, l) => somme + l.quantite, 0);
  const totalPanier = panier.reduce((somme, l) => somme + l.plat.prix * l.quantite, 0);

  function ajouterAuPanier(plat, quantite) {
    setPanier((lignes) => {
      const existante = lignes.find((l) => l.plat.id === plat.id);
      if (existante) {
        return lignes.map((l) =>
          l.plat.id === plat.id ? { ...l, quantite: Math.min(20, l.quantite + quantite) } : l,
        );
      }
      return [...lignes, { plat, quantite }];
    });
    naviguer('#/');
  }

  function enleverDuPanier(platId) {
    setPanier((lignes) => lignes.filter((l) => l.plat.id !== platId));
  }

  async function commander(client) {
    const { numero, total } = await api.creerCommande({
      ...client,
      lignes: panier.map((l) => ({ plat_id: l.plat.id, quantite: l.quantite })),
    });
    setDerniereCommande({
      numero,
      total: total ?? totalPanier,
      service: service ?? { confirmation: 'Retrait au snack' },
      lignes: panier.map((l) => ({ nom: l.plat.nom, quantite: l.quantite })),
    });
    setPanier([]);
    naviguer('#/confirmation');
  }

  async function changerVisibilite(id, changements) {
    // Mise à jour optimiste : le gérant voit le résultat immédiatement.
    setPlats((liste) => liste.map((p) => (p.id === id ? { ...p, ...changements } : p)));
    try {
      await api.changerVisibilite(id, changements);
    } catch (err) {
      setErreurPlats(err.message);
      await rechargerPlats();
    }
  }

  // Le plat d'abord, la photo ensuite : si l'envoi de la photo échoue, le plat reste enregistré
  // et le gérant peut réessayer depuis « Modifier » (pas de doublon en renvoyant le formulaire).
  async function enregistrerPlat(id, donnees, photo) {
    const enregistre = id ? await api.modifierPlat(id, donnees) : await api.creerPlat(donnees);
    let erreurPhoto = null;
    try {
      if (photo?.fichier) await api.envoyerPhoto(enregistre.id, photo.fichier);
      else if (photo?.supprimer) await api.supprimerPhoto(enregistre.id);
    } catch (err) {
      erreurPhoto = `Plat enregistré, mais la photo n'a pas pu être enregistrée : ${err.message}`;
    }
    await rechargerPlats();
    setErreurPlats(erreurPhoto);
    naviguer('#/gerant/plats');
  }

  async function deconnecter() {
    await api.deconnexion().catch(() => {});
    setGerant(false);
    naviguer('#/');
  }

  function page() {
    if (route.nom.startsWith('gerant-') && !gerant) {
      return <ConnexionPage onConnecte={() => setGerant(true)} />;
    }

    switch (route.nom) {
      case 'plats':
        return (
          <PlatsPage
            plats={plats.filter((p) => p.actif)}
            chargement={chargementPlats}
            nbArticles={nbArticles}
            total={totalPanier}
            horaire={horaire}
          />
        );
      case 'plat':
        return (
          <PlatPage
            key={route.id}
            plat={plats.find((p) => String(p.id) === route.id && p.actif)}
            chargement={chargementPlats}
            nbArticles={nbArticles}
            onAjouter={ajouterAuPanier}
          />
        );
      case 'panier':
        return (
          <PanierPage
            lignes={panier}
            horaire={horaire}
            service={service}
            onEnlever={enleverDuPanier}
            onCommander={commander}
          />
        );
      case 'confirmation':
        return <ConfirmationPage commande={derniereCommande} />;
      case 'connexion':
        // Tant que la session n'est pas vérifiée, on n'affiche pas le formulaire pour rien.
        if (!sessionVerifiee || gerant) return <p className="corps">Chargement…</p>;
        return (
          <ConnexionPage
            onConnecte={() => {
              setGerant(true);
              naviguer('#/gerant/commandes');
            }}
          />
        );
      case 'gerant-commandes':
        return <CommandesPage onDeconnexion={deconnecter} />;
      case 'gerant-plats':
        return <MesPlatsPage plats={plats} erreur={erreurPlats} onChangerVisibilite={changerVisibilite} />;
      case 'gerant-plat': {
        const plat = route.id === 'nouveau' ? null : plats.find((p) => String(p.id) === route.id);
        if (route.id !== 'nouveau' && !plat) {
          return (
            <>
              <Entete titre="Modifier" retour={{ vers: '#/gerant/plats', libelle: 'Mes plats' }} />
              <main className="contenu">
                <p className="corps">{chargementPlats ? 'Chargement…' : 'Plat introuvable.'}</p>
              </main>
            </>
          );
        }
        return (
          <PlatFormPage
            key={route.id}
            plat={plat}
            onEnregistrer={(donnees, photo) => enregistrerPlat(plat?.id, donnees, photo)}
          />
        );
      }
      default:
        return (
          <>
            <Entete />
            <main className="contenu">
              <p className="corps">Page introuvable.</p>
              <Lien vers="#/" className="bouton bouton-contour-ocean">
                Retour à la carte
              </Lien>
            </main>
          </>
        );
    }
  }

  return (
    <NavigationContext.Provider value={naviguer}>
      <div className="application">
        {page()}
        <picture className="deco-palme" aria-hidden="true">
          <source media="(min-width: 768px)" srcSet={palmeBureau} width="120" height="120" />
          <img src={palmeMobile} alt="" width="72" height="72" />
        </picture>
      </div>
    </NavigationContext.Provider>
  );
}
