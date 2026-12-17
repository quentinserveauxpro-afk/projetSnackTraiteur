import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../../src/App.jsx';

// Recette : US-08, US-09, US-13 (fiches repas), US-10 (connexion), US-11 (commandes)

// L'espace gérant est séparé du site client : on y accède par son adresse.
async function connecterGerant(user) {
  window.location.hash = '#/gerant/commandes';
  render(<App />);
  await user.type(screen.getByLabelText(/e-mail/i), 'gerant@snack.re');
  await user.type(screen.getByLabelText(/mot de passe/i), 'motdepasse');
  await user.click(screen.getByRole('button', { name: /se connecter/i }));
}

async function ouvrirMesPlats(user) {
  await connecterGerant(user);
  await user.click(await screen.findByRole('link', { name: /mes plats/i }));
  return screen.findByRole('list', { name: /plats/i });
}

describe('Gérer une fiche repas', () => {
  it('US-08 : créer un plat via "+ Ajouter un plat" et le voir dans la liste', async () => {
    const user = userEvent.setup();

    await ouvrirMesPlats(user);
    await user.click(screen.getByRole('button', { name: /ajouter un plat/i }));

    await user.type(screen.getByLabelText('Nom'), 'Quiche');
    await user.type(screen.getByLabelText(/prix/i), '7');
    await user.type(screen.getByLabelText(/description/i), 'Quiche lorraine');
    await user.type(screen.getByLabelText(/allergènes/i), 'Gluten, Œufs');
    await user.click(screen.getByRole('button', { name: /enregistrer/i }));

    const liste = await screen.findByRole('list', { name: /plats/i });
    expect(within(liste).getByText('Quiche')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(
      '/api/plats',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          nom: 'Quiche',
          prix: 7,
          description: 'Quiche lorraine',
          allergenes: ['Gluten', 'Œufs'],
        }),
      }),
    );
  });

  it('US-08 : modifier un plat existant', async () => {
    const user = userEvent.setup();

    const liste = await ouvrirMesPlats(user);
    // Maquette M8 : toucher le nom du plat ouvre l'écran « Modifier ».
    await user.click(within(liste).getByRole('link', { name: 'Poulet rôti' }));

    const nom = screen.getByLabelText('Nom');
    expect(nom).toHaveValue('Poulet rôti');
    await user.clear(nom);
    await user.type(nom, 'Poulet coco');
    await user.click(screen.getByRole('button', { name: /enregistrer/i }));

    const listeMaj = await screen.findByRole('list', { name: /plats/i });
    expect(within(listeMaj).getByText('Poulet coco')).toBeInTheDocument();
  });

  it('US-08 : déposer une photo dans la zone puis enregistrer envoie la photo', async () => {
    const user = userEvent.setup();

    const liste = await ouvrirMesPlats(user);
    await user.click(within(liste).getByRole('link', { name: 'Poulet rôti' }));

    const photo = new File(['photo'], 'carry.jpg', { type: 'image/jpeg' });
    fireEvent.drop(screen.getByLabelText(/glissez une photo/i).closest('label'), {
      dataTransfer: { files: [photo] },
    });
    expect(await screen.findByRole('img', { name: 'Photo du plat' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /enregistrer/i }));

    await screen.findByRole('list', { name: /plats/i });
    expect(fetch).toHaveBeenCalledWith(
      '/api/plats/1/photo',
      expect.objectContaining({ method: 'PUT', body: photo, headers: { 'Content-Type': 'image/jpeg' } }),
    );
  });

  it('US-08 : une photo au mauvais format ou trop lourde est refusée', async () => {
    const user = userEvent.setup({ applyAccept: false });

    const liste = await ouvrirMesPlats(user);
    await user.click(within(liste).getByRole('link', { name: 'Poulet rôti' }));

    const champ = screen.getByLabelText(/glissez une photo/i);
    await user.upload(champ, new File(['%PDF'], 'menu.pdf', { type: 'application/pdf' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Format accepté : JPEG, PNG ou WebP.');

    const lourde = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'grande.jpg', { type: 'image/jpeg' });
    await user.upload(champ, lourde);
    expect(screen.getByRole('alert')).toHaveTextContent('Photo trop lourde (5 Mo maximum).');
  });

  it('US-09 : basculer un plat entre "Disponible" et "Épuisé"', async () => {
    const user = userEvent.setup();

    const liste = await ouvrirMesPlats(user);
    const fiche = within(liste).getByText('Poulet rôti').closest('article');

    await user.click(within(fiche).getByRole('button', { name: 'Épuisé' }));
    expect(within(fiche).getByText('Épuisé')).toBeInTheDocument();

    await user.click(within(fiche).getByRole('button', { name: 'Disponible' }));
    expect(within(fiche).getByText('Disponible')).toBeInTheDocument();
  });

  it('US-13 : un plat désactivé est affiché avec le tag "Désactivé" côté gérant', async () => {
    const user = userEvent.setup();

    const liste = await ouvrirMesPlats(user);
    const tarte = within(liste).getByText('Tarte coco').closest('article');
    expect(within(tarte).getByText('Désactivé')).toBeInTheDocument();

    const poulet = within(liste).getByText('Poulet rôti').closest('article');
    await user.click(within(poulet).getByRole('button', { name: 'Désactiver' }));
    expect(within(poulet).getByText('Désactivé')).toBeInTheDocument();

    await user.click(within(poulet).getByRole('button', { name: 'Activer' }));
    expect(within(poulet).queryByText('Désactivé')).not.toBeInTheDocument();
  });
});

describe('Connexion au compte', () => {
  it('US-10 : les identifiants du gérant ouvrent la page des commandes du jour', async () => {
    const user = userEvent.setup();

    await connecterGerant(user);

    expect(await screen.findByRole('heading', { name: /commandes du jour/i })).toBeInTheDocument();
  });

  it("US-10 : l'espace gérant demande une connexion", async () => {
    window.location.hash = '#/gerant/plats';
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: /plats/i })).not.toBeInTheDocument();
  });

  it("US-10 : l'adresse #/gerant ouvre la page de connexion", async () => {
    window.location.hash = '#/gerant';
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
    expect(screen.getByLabelText(/e-mail/i)).toBeInTheDocument();
  });

  it("US-10 : l'adresse #/gerant mène aux commandes si le gérant est déjà connecté", async () => {
    // Session déjà ouverte (cookie encore valide) : /api/session répond gerant: true.
    const fetchParDefaut = fetch.getMockImplementation();
    fetch.mockImplementation((url, options) =>
      url === '/api/session'
        ? Promise.resolve(new Response(JSON.stringify({ gerant: true })))
        : fetchParDefaut(url, options),
    );
    window.location.hash = '#/gerant';
    render(<App />);

    expect(await screen.findByRole('heading', { name: /commandes du jour/i })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/gerant/commandes');
    expect(screen.queryByLabelText(/mot de passe/i)).not.toBeInTheDocument();
  });
});

describe('Gérer les commandes', () => {
  it('US-11 : la page Commandes affiche nom, prénom et téléphone des clients', async () => {
    const user = userEvent.setup();

    await connecterGerant(user);
    await user.click(await screen.findByRole('link', { name: /commandes/i }));

    const liste = await screen.findByRole('list', {
      name: /commandes à préparer/i,
    });
    expect(await within(liste).findByText(/Dupont/)).toBeInTheDocument();
    expect(within(liste).getByText(/Jean/)).toBeInTheDocument();
    expect(within(liste).getByText('0600000000')).toBeInTheDocument();
  });
});
