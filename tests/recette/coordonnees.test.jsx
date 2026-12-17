import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../../src/App.jsx';

// Recette : US-07 — Renseigner ses coordonnées

async function ouvrirPanierAvecUnPlat(user) {
  await user.click(await screen.findByText('Poulet rôti'));
  await user.click(screen.getByRole('button', { name: 'Ajouter au panier' }));
  await user.click(screen.getByRole('link', { name: /panier \(1\)/i }));
}

describe('Renseigner ses coordonnées', () => {
  it('US-07 : les champs nom, prénom et téléphone sont présents dans le panier', async () => {
    const user = userEvent.setup();
    render(<App />);

    await ouvrirPanierAvecUnPlat(user);

    expect(screen.getByLabelText('Nom')).toBeInTheDocument();
    expect(screen.getByLabelText('Prénom')).toBeInTheDocument();
    expect(screen.getByLabelText('Téléphone')).toBeInTheDocument();
  });

  it('US-07 : la commande ne peut pas être validée si les coordonnées sont vides', async () => {
    const user = userEvent.setup();
    render(<App />);

    await ouvrirPanierAvecUnPlat(user);
    await user.click(screen.getByRole('button', { name: /valider/i }));

    expect(screen.getByText('Nom obligatoire')).toBeInTheDocument();
    expect(screen.getByText('Prénom obligatoire')).toBeInTheDocument();
    expect(screen.getByText('Téléphone obligatoire')).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalledWith('/api/commandes', expect.anything());
  });
});
