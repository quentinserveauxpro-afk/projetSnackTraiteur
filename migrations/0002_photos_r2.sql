-- Photos des plats stockées dans R2 : D1 ne garde que la clé de l'objet.
-- L'ancienne colonne photo_url (lien https saisi à la main) n'est plus utilisée.

ALTER TABLE plats ADD COLUMN photo_cle TEXT;
ALTER TABLE plats DROP COLUMN photo_url;
