// Préparation d'une photo avant l'envoi : contrôle du format et de la taille,
// puis réduction en WebP pour des pages légères côté client.
// Le serveur refait tous les contrôles : ceci n'est qu'un confort pour le gérant.

export const TYPES_ACCEPTES = ['image/jpeg', 'image/png', 'image/webp'];
export const TAILLE_MAX = 5 * 1024 * 1024; // 5 Mo
const COTE_MAX = 1600; // px

export function verifierFichier(fichier) {
  if (!fichier) return 'Aucun fichier.';
  if (!TYPES_ACCEPTES.includes(fichier.type)) return 'Format accepté : JPEG, PNG ou WebP.';
  if (fichier.size > TAILLE_MAX) return 'Photo trop lourde (5 Mo maximum).';
  return null;
}

// Renvoie un Blob WebP redimensionné, ou le fichier d'origine si le navigateur ne sait pas le faire.
export async function preparerPhoto(fichier) {
  try {
    const image = await createImageBitmap(fichier);
    const echelle = Math.min(1, COTE_MAX / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * echelle);
    canvas.height = Math.round(image.height * echelle);
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close?.();
    const blob = await new Promise((resoudre) => canvas.toBlob(resoudre, 'image/webp', 0.85));
    // Certains navigateurs ignorent le WebP et renvoient du PNG, parfois plus lourd.
    if (blob && blob.type === 'image/webp' && blob.size < fichier.size) return blob;
  } catch {
    // Pas de createImageBitmap / canvas : on envoie l'original, déjà contrôlé.
  }
  return fichier;
}
