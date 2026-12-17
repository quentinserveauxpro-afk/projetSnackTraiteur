-- Schéma initial (Cloudflare D1 / SQLite)
-- Prix stockés en centimes pour éviter les erreurs d'arrondi.

CREATE TABLE plats (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL,
  prix_cents INTEGER NOT NULL CHECK (prix_cents >= 0),
  description TEXT NOT NULL DEFAULT '',
  allergenes TEXT NOT NULL DEFAULT '',
  photo_url TEXT,
  disponible INTEGER NOT NULL DEFAULT 1 CHECK (disponible IN (0, 1)),
  actif INTEGER NOT NULL DEFAULT 1 CHECK (actif IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE commandes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  numero TEXT NOT NULL UNIQUE,
  nom TEXT NOT NULL,
  prenom TEXT NOT NULL,
  telephone TEXT NOT NULL,
  total_cents INTEGER NOT NULL CHECK (total_cents >= 0),
  statut TEXT NOT NULL DEFAULT 'en_attente'
    CHECK (statut IN ('en_attente', 'prete', 'annulee', 'terminee')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_commandes_created_at ON commandes (created_at);

CREATE TABLE commande_lignes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  commande_id INTEGER NOT NULL REFERENCES commandes (id) ON DELETE CASCADE,
  plat_id INTEGER NOT NULL REFERENCES plats (id),
  nom_plat TEXT NOT NULL,
  prix_cents INTEGER NOT NULL CHECK (prix_cents >= 0),
  quantite INTEGER NOT NULL CHECK (quantite > 0)
);

CREATE INDEX idx_commande_lignes_commande ON commande_lignes (commande_id);
