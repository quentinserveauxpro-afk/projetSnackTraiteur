// Authentification du gérant : session signée (HMAC-SHA256) dans un cookie HttpOnly.
// Un seul compte gérant, dont les identifiants viennent des secrets Cloudflare.

export const DUREE_SESSION_S = 8 * 60 * 60;
const NOM_COOKIE = 'session';
const encodeur = new TextEncoder();

function base64url(octets) {
  let texte = '';
  for (const octet of octets) texte += String.fromCharCode(octet);
  return btoa(texte).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function signer(secret, message) {
  const cle = await crypto.subtle.importKey(
    'raw',
    encodeur.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', cle, encodeur.encode(message));
  return base64url(new Uint8Array(signature));
}

// Comparaison à temps constant pour éviter les attaques par timing.
export function egalConstante(a, b) {
  const octetsA = encodeur.encode(a);
  const octetsB = encodeur.encode(b);
  if (octetsA.length !== octetsB.length) return false;
  let difference = 0;
  for (let i = 0; i < octetsA.length; i += 1) difference |= octetsA[i] ^ octetsB[i];
  return difference === 0;
}

export function verifierIdentifiants(env, email, motDePasse) {
  // Secrets absents : personne ne peut se connecter (évite un accès avec des champs vides).
  if (!env.GERANT_EMAIL || !env.GERANT_PASSWORD || !env.SESSION_SECRET) return false;
  const emailOk = egalConstante(String(email ?? ''), env.GERANT_EMAIL ?? '');
  const motDePasseOk = egalConstante(String(motDePasse ?? ''), env.GERANT_PASSWORD ?? '');
  return emailOk && motDePasseOk;
}

export async function creerSession(secret, maintenant = Date.now()) {
  const expiration = Math.floor(maintenant / 1000) + DUREE_SESSION_S;
  const charge = String(expiration);
  return `${charge}.${await signer(secret, `gerant:${charge}`)}`;
}

export async function verifierSession(jeton, secret, maintenant = Date.now()) {
  if (typeof jeton !== 'string' || !secret) return false;
  const [charge, signature] = jeton.split('.');
  if (!charge || !signature) return false;
  if (Number(charge) * 1000 <= maintenant) return false;
  return egalConstante(await signer(secret, `gerant:${charge}`), signature);
}

export function lireCookie(request, nom = NOM_COOKIE) {
  const entete = request.headers.get('Cookie') ?? '';
  for (const morceau of entete.split(';')) {
    const [cle, ...valeur] = morceau.trim().split('=');
    if (cle === nom) return valeur.join('=');
  }
  return null;
}

export function cookieSession(jeton) {
  return `${NOM_COOKIE}=${jeton}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${DUREE_SESSION_S}`;
}

export function cookieEffacement() {
  return `${NOM_COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;
}
