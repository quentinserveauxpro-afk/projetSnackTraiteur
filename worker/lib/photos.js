// Règles des photos de plats. Fonctions pures : testables sans Cloudflare.

export const TAILLE_MAX_PHOTO = 5 * 1024 * 1024; // 5 Mo

// Type accepté → extension de la clé R2 et signature du fichier (premiers octets).
const TYPES = {
  'image/jpeg': { extension: 'jpg', estDuType: (o) => o[0] === 0xff && o[1] === 0xd8 && o[2] === 0xff },
  'image/png': {
    extension: 'png',
    estDuType: (o) => [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => o[i] === v),
  },
  'image/webp': {
    extension: 'webp',
    // « RIFF » ???? « WEBP »
    estDuType: (o) =>
      String.fromCharCode(...o.subarray(0, 4)) === 'RIFF' &&
      String.fromCharCode(...o.subarray(8, 12)) === 'WEBP',
  },
};

export const TYPES_PHOTO = Object.keys(TYPES);

const FORMAT_CLE = /^plats\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

// Vérifie le type déclaré, la taille et la signature réelle du fichier.
// On ne fait confiance ni au nom ni au type envoyés par le navigateur.
export function validerPhoto(typeDeclare, octets) {
  const type = String(typeDeclare ?? '')
    .split(';')[0]
    .trim()
    .toLowerCase();
  const regle = TYPES[type];
  if (!regle) return { erreur: 'Format accepté : JPEG, PNG ou WebP.', statut: 415 };
  if (octets.byteLength === 0) return { erreur: 'Fichier vide.', statut: 400 };
  if (octets.byteLength > TAILLE_MAX_PHOTO)
    return { erreur: 'Photo trop lourde (5 Mo maximum).', statut: 413 };
  if (!regle.estDuType(new Uint8Array(octets))) {
    return { erreur: "Le fichier n'est pas une image valide.", statut: 415 };
  }
  return { type, extension: regle.extension };
}

// Clé unique et sans rapport avec le nom du fichier d'origine.
export function genererCle(extension, uuid = crypto.randomUUID()) {
  return `plats/${uuid}.${extension}`;
}

export function cleValide(cle) {
  return typeof cle === 'string' && FORMAT_CLE.test(cle);
}

export function urlPhoto(cle) {
  return cle ? `/api/photos/${cle}` : null;
}
