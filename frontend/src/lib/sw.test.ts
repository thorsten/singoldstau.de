import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

type Listener = (event: { request: Request; respondWith: (answer: Promise<Response>) => void }) => void;

/** Lädt public/sw.js mit einem Cache im Speicher und einem Netz, das sich abschalten lässt */
function worker() {
  const stored = new Map<string, Response>();
  const cache = {
    put: (request: Request, response: Response) => Promise.resolve(void stored.set(request.url, response)),
    match: (request: Request) => Promise.resolve(stored.get(request.url)?.clone()),
  };
  const listeners = new Map<string, Listener>();
  const scope = {
    location: { origin: 'https://singoldstau.test' },
    addEventListener: (type: string, listener: Listener) => listeners.set(type, listener),
  };
  const net = { online: true };
  const fetchMock = () => (net.online ? Promise.resolve(new Response('{"now":1}')) : Promise.reject(new TypeError('offline')));
  const source = readFileSync(join(__dirname, '..', '..', '..', 'public', 'sw.js'), 'utf8');
  new Function('self', 'caches', 'fetch', source)(scope, { open: () => Promise.resolve(cache) }, fetchMock);

  const get = (path: string): Promise<Response> =>
    new Promise((resolve, reject) => {
      const request = new Request(scope.location.origin + path);
      listeners.get('fetch')?.({ request, respondWith: (answer) => void answer.then(resolve, reject) });
    });
  return { get, net };
}

describe('public/sw.js', () => {
  it('marks an API answer from the cache, so the page does not read the time from it', async () => {
    const { get, net } = worker();
    const live = await get('/api/forecast');
    expect(live.headers.has('X-Singoldstau-Cached')).toBe(false);

    net.online = false;
    const cached = await get('/api/forecast');
    expect(cached.headers.get('X-Singoldstau-Cached')).toBe('1');
    expect(await cached.json()).toEqual({ now: 1 });
  });

  it('fails without network and without a stored answer', async () => {
    const { get, net } = worker();
    net.online = false;
    await expect(get('/api/forecast')).rejects.toThrow('offline');
  });
});
