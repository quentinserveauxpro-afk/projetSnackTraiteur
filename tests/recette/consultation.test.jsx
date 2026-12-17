import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../../src/App.jsx';

// Recette : US-01, US-02, US-03 — Consulter les fiches repas
// Recette : US-13 (côté client) — un plat désactivé n'apparaît pas

describe('Consulter les fiches repas', () => {
  it("US-01 : tous les repas s'affichent sur l'accueil avec nom, prix", async () => {
    render(<App />);

    expect(await screen.findByText('Poulet rôti')).toBeInTheDocument();
    expect(screen.getByText('Lasagnes')).toBeInTheDocument();
    expect(screen.getByText(/9[.,]50\s?€/)).toBeInTheDocument();
    expect(screen.getByText(/8[.,]00\s?€/)).toBeInTheDocument();
  });

  it('US-01 : cliquer sur une fiche affiche le détail du plat', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByText('Poulet rôti'));

    expect(screen.getByRole('heading', { name: 'Poulet rôti' })).toBeInTheDocument();
    expect(screen.getByText(/9[.,]50\s?€/)).toBeInTheDocument();
  });

  it("US-02 : les allergènes sont affichés sur l'accueil", async () => {
    render(<App />);

    const fiche = (await screen.findByText('Poulet rôti')).closest('article');
    expect(within(fiche).getByText('Allergènes : gluten')).toBeInTheDocument();
  });

  it('US-02 : les allergènes sont affichés sur la fiche détail', async () => {
    window.location.hash = '#/plat/2';
    render(<App />);

    const allergenes = await screen.findByRole('list', { name: 'Allergènes' });
    expect(within(allergenes).getByText('Gluten')).toBeInTheDocument();
    expect(within(allergenes).getByText('Lait')).toBeInTheDocument();
  });

  it('US-03 : la disponibilité est affichée (Disponible / Épuisé)', async () => {
    render(<App />);

    expect(await screen.findByText('Disponible')).toBeInTheDocument();
    expect(screen.getByText('Épuisé')).toBeInTheDocument();
  });

  it('US-03 : un plat épuisé ne peut pas être ajouté au panier', async () => {
    render(<App />);

    // Maquette : la carte d'un plat épuisé n'ouvre pas la fiche, donc pas d'ajout possible.
    const fiche = (await screen.findByText('Lasagnes')).closest('article');
    expect(fiche.closest('a')).toBeNull();
    expect(within(fiche).queryByRole('button', { name: /ajouter/i })).not.toBeInTheDocument();
  });

  it("US-03 : la fiche d'un plat disponible permet de choisir la quantité", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByText('Poulet rôti'));
    await user.click(screen.getByRole('button', { name: /augmenter/i }));

    expect(screen.getByRole('group', { name: 'Quantité' })).toHaveTextContent('2');
    expect(screen.getByRole('button', { name: 'Ajouter au panier' })).toBeEnabled();
  });

  it("US-13 : un plat désactivé n'est pas affiché côté client", async () => {
    render(<App />);

    await screen.findByText('Poulet rôti');
    expect(screen.queryByText('Tarte coco')).not.toBeInTheDocument();
  });
});
