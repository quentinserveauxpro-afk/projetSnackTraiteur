import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../../src/App.jsx';

// Recette : US-04, US-05 — Gérer le panier
// US-06 (annulation, priorité Could) a été retirée du cahier de recette.

// Parcours de la maquette : carte du jour → fiche plat → « Ajouter au panier ».
async function ajouterPoulet(user, quantite = 1) {
  await user.click(await screen.findByText('Poulet rôti'));
  for (let i = 1; i < quantite; i += 1) {
    await user.click(screen.getByRole('button', { name: /augmenter/i }));
  }
  await user.click(screen.getByRole('button', { name: 'Ajouter au panier' }));
}

async function ajouterPouletEtOuvrirPanier(user) {
  await ajouterPoulet(user);
  await user.click(screen.getByRole('link', { name: /panier \(1\)/i }));
  return screen.getByRole('region', { name: /panier/i });
}

function total(panier) {
  return within(panier).getByText('Total').closest('p');
}

describe('Gérer le panier', () => {
  it('US-04 : ajouter un repas au panier puis ouvrir le panier', async () => {
    const user = userEvent.setup();
    render(<App />);

    const panier = await ajouterPouletEtOuvrirPanier(user);

    expect(within(panier).getByText('Poulet rôti')).toBeInTheDocument();
    expect(total(panier)).toHaveTextContent(/9[.,]50\s?€/);
  });

  it('US-04 : le total additionne les quantités', async () => {
    const user = userEvent.setup();
    render(<App />);

    await ajouterPoulet(user, 2);
    expect(screen.getByRole('link', { name: /voir mon panier · 19[.,]00\s?€/i })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /panier \(2\)/i }));

    const panier = screen.getByRole('region', { name: /panier/i });
    expect(within(panier).getByText('Poulet rôti ×2')).toBeInTheDocument();
    expect(total(panier)).toHaveTextContent(/19[.,]00\s?€/);
  });

  it('US-04 : enlever un repas du panier', async () => {
    const user = userEvent.setup();
    render(<App />);

    const panier = await ajouterPouletEtOuvrirPanier(user);
    await user.click(within(panier).getByRole('button', { name: /enlever|supprimer/i }));

    const panierVide = screen.getByRole('region', { name: /panier/i });
    expect(within(panierVide).queryByText('Poulet rôti')).not.toBeInTheDocument();
    expect(within(panierVide).getByText(/panier est vide/i)).toBeInTheDocument();
  });

  it('US-05 : valider le panier affiche une confirmation avec le numéro de commande', async () => {
    const user = userEvent.setup();
    render(<App />);

    await ajouterPouletEtOuvrirPanier(user);
    await user.type(screen.getByLabelText('Nom'), 'Dupont');
    await user.type(screen.getByLabelText('Prénom'), 'Jean');
    await user.type(screen.getByLabelText('Téléphone'), '0600000000');
    await user.click(screen.getByRole('button', { name: /valider/i }));

    expect(await screen.findByRole('heading', { name: /commande reçue/i })).toBeInTheDocument();
    expect(screen.getByText('CMD-0001')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(
      '/api/commandes',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          nom: 'Dupont',
          prenom: 'Jean',
          telephone: '0600000000',
          lignes: [{ plat_id: 1, quantite: 1 }],
        }),
      }),
    );
  });
});
