// Numéro de téléphone, partagé par le site (formulaire du panier) et l'API (contrôle).
//
// Accepte un numéro français, métropole ou La Réunion :
//   - format national : 10 chiffres commençant par 0 (06 92 12 34 56, 0262123456) ;
//   - format international : +33 / +262 (ou 0033 / 00262) suivi des 9 chiffres sans le 0
//     (+262 692 12 34 56, +33 6 12 34 56 78).
// Les chiffres peuvent être séparés par des espaces, des points ou des tirets.
export const TELEPHONE = /^(?:0|(?:\+|00)(?:33|262) ?)[1-9](?:[ .-]?\d{2}){4}$/;

export function telephoneValide(valeur) {
  return typeof valeur === 'string' && TELEPHONE.test(valeur.trim());
}
