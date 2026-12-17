-- Données de démonstration pour le développement LOCAL uniquement.
-- Ne jamais exécuter sur la base de production.
INSERT INTO plats (nom, prix_cents, description, allergenes, disponible, actif) VALUES
  ('Carry poulet', 1000, 'Poulet mijoté dans une sauce parfumée aux épices réunionnaises, accompagné de riz blanc.', 'Céleri', 1, 1),
  ('Rougail saucisse', 850, 'Saucisses fumées, tomates et piment, servies avec riz et grains.', 'Moutarde', 1, 1),
  ('Civet porc', 900, 'Porc mijoté au vin rouge et aux épices.', 'Sulfites, Céleri', 0, 1),
  ('Samoussas (x5)', 400, 'Samoussas au thon.', 'Gluten, Poisson', 1, 0);
