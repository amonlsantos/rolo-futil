/**
 * Porta de entrada do rolo futil na Cloudflare. Tudo sai do mesmo endereço (sem CORS):
 *   /api/*   -> backend no Render (proxy)
 *   /media/* -> pôsteres direto do bucket R2
 *   resto    -> arquivos do Angular (assets), com fallback para index.html
 */
export interface Env {
  ASSETS: Fetcher;
  MEDIA: R2Bucket;
  API_ORIGIN: string;
}

/** Mesma regra de chave do backend (storage/ImageKeys): só nomes gerados pelo sistema. */
const SAFE_KEY = /^[a-z0-9-]+(\/[a-z0-9-]+)*\.[a-z]+$/;
const MEDIA_CACHE = 'public, max-age=31536000, immutable';

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) return proxyApi(request, url, env);
    if (url.pathname.startsWith('/media/')) return serveMedia(request, url, env);
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;

async function proxyApi(request: Request, url: URL, env: Env): Promise<Response> {
  const target = new URL(url.pathname + url.search, env.API_ORIGIN);
  const headers = new Headers(request.headers);
  // o Spring (forward-headers-strategy=framework) usa estes para saber o endereço público
  headers.set('X-Forwarded-Host', url.host);
  headers.set('X-Forwarded-Proto', url.protocol.replace(':', ''));
  const ip = request.headers.get('CF-Connecting-IP');
  if (ip) headers.set('X-Forwarded-For', ip);

  try {
    return await fetch(target, {
      method: request.method,
      headers,
      body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
      redirect: 'manual',
    });
  } catch {
    return Response.json({ status: 502, message: 'O servidor do blog não respondeu. Tente de novo em instantes.' }, { status: 502 });
  }
}

async function serveMedia(request: Request, url: URL, env: Env): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
  }
  const key = url.pathname.slice('/media/'.length);
  if (!SAFE_KEY.test(key)) return new Response('Not Found', { status: 404 });

  const object = await env.MEDIA.get(key, { onlyIf: request.headers, range: request.headers });
  if (object === null) return new Response('Not Found', { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('ETag', object.httpEtag);
  if (!headers.has('Cache-Control')) headers.set('Cache-Control', MEDIA_CACHE);
  headers.set('X-Content-Type-Options', 'nosniff');

  // onlyIf não casou (ex.: If-None-Match igual): o navegador já tem o arquivo
  if (!('body' in object)) return new Response(null, { status: 304, headers });

  if (object.range && 'offset' in object.range && request.headers.has('Range')) {
    const { offset = 0, length = object.size - offset } = object.range as { offset?: number; length?: number };
    headers.set('Content-Range', `bytes ${offset}-${offset + length - 1}/${object.size}`);
    return new Response(request.method === 'HEAD' ? null : object.body, { status: 206, headers });
  }
  return new Response(request.method === 'HEAD' ? null : object.body, { headers });
}
