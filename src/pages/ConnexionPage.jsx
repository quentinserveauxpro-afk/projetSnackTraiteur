import { useState } from 'react';
import { api } from '../api.js';
import Entete from '../components/Entete.jsx';

// Maquettes M6 (mobile) et D8 (bureau).
export default function ConnexionPage({ onConnecte }) {
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState(null);
  const [envoiEnCours, setEnvoiEnCours] = useState(false);

  async function seConnecter(evenement) {
    evenement.preventDefault();
    setErreur(null);
    setEnvoiEnCours(true);
    try {
      await api.connexion(email, motDePasse);
      onConnecte();
    } catch {
      setErreur('Identifiants incorrects.');
      setEnvoiEnCours(false);
    }
  }

  return (
    <>
      <Entete titre="Espace gérant" centre />
      <main className="contenu contenu-centre">
        <form className="carte-connexion" onSubmit={seConnecter}>
          <h1 className="titre-xl titre-ocean">Connexion</h1>
          <p className="corps texte-doux">Réservé au gérant du snack.</p>
          <div className="champ">
            <label htmlFor="connexion-email" className="legende">
              E-mail
            </label>
            <input
              id="connexion-email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="champ">
            <label htmlFor="connexion-mot-de-passe" className="legende">
              Mot de passe
            </label>
            <input
              id="connexion-mot-de-passe"
              type="password"
              autoComplete="current-password"
              required
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
            />
          </div>
          {erreur && (
            <p className="bandeau bandeau-alerte" role="alert">
              {erreur}
            </p>
          )}
          <button type="submit" className="bouton bouton-volcan bouton-large" disabled={envoiEnCours}>
            Se connecter
          </button>
        </form>
      </main>
    </>
  );
}
