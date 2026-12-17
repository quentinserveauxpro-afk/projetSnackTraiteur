export function formatPrix(montant) {
  return `${Number(montant).toFixed(2).replace('.', ',')} €`;
}
