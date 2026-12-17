// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { onRequest } from '../../functions/api/[[chemin]].js';

describe('Relais Pages → Worker', () => {
  it('transmet la requête telle quelle (méthode, URL, cookie) et renvoie la réponse du Worker', async () => {
    const reponseWorker = new Response('{"gerant":true}', {
      headers: { 'Set-Cookie': 'session=abc' },
    });
    const env = { API: { fetch: vi.fn().mockResolvedValue(reponseWorker) } };
    const requete = new Request('https://snack.example/api/session', {
      headers: { Cookie: 'session=abc' },
    });

    const reponse = await onRequest({ request: requete, env });

    expect(env.API.fetch).toHaveBeenCalledWith(requete);
    expect(reponse).toBe(reponseWorker);
  });
});
