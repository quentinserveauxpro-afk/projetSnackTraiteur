// Réponses JSON de l'API.

const enTeteJson = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };

export function reponse(corps, statut = 200, entetes = {}) {
  return new Response(JSON.stringify(corps), { status: statut, headers: { ...enTeteJson, ...entetes } });
}

export function erreur(statut, message, champs) {
  return reponse(champs ? { erreur: message, champs } : { erreur: message }, statut);
}
