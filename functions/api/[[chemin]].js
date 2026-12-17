// Pages Function : relaie toutes les requêtes /api/* vers le Worker de l'API
// (liaison de service API, déclarée dans wrangler.jsonc à la racine).
export function onRequest({ request, env }) {
  return env.API.fetch(request);
}
