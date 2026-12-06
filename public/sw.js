const CACHE = 'feedgenio-offline-v1';
const ROOT = '/';
const localAsset = url => {
  const u = new URL(url, self.location.origin);
  return u.origin === self.location.origin && (u.pathname.startsWith('/_next/static/') || ['/manifest.webmanifest', '/icon.svg'].includes(u.pathname));
};
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
async function prepare(extra = []) {
  const cache = await caches.open(CACHE);
  const response = await fetch(ROOT, { cache: 'reload', headers: { Accept: 'text/html' } });
  if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) throw Error('HTML unavailable');
  const html = await response.clone().text();
  const assets = [...new Set([...Array.from(html.matchAll(/(?:src|href)=["']([^"']+)["']/g), m => m[1]), ...extra, '/manifest.webmanifest', '/icon.svg'].filter(localAsset).map(url => new URL(url, self.location.origin).href))];
  if (!assets.some(url => url.includes('/_next/static/') && url.includes('.js'))) throw Error('Application assets unavailable');
  await Promise.all(assets.map(async url => {
    if (await cache.match(url)) return;
    const asset = await fetch(url, { cache: 'reload' });
    if (!asset.ok) throw Error('Asset unavailable');
    await cache.put(url, asset);
  }));
  await cache.put(ROOT, response);
}
self.addEventListener('message', event => {
  if (event.data?.type !== 'FEEDGENIO_PREPARE') return;
  event.waitUntil((async () => {
    try { await prepare(Array.isArray(event.data.assets) ? event.data.assets : []); }
    catch { const cache = await caches.open(CACHE); if (!(await cache.match(ROOT))) { event.source?.postMessage({ type: 'FEEDGENIO_ERROR' }); return; } }
    event.source?.postMessage({ type: 'FEEDGENIO_READY' });
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate' && url.pathname === '/') {
    event.respondWith((async () => {
      try { const response = await fetch(request); if (response.ok) return response; } catch {}
      return (await caches.open(CACHE)).match(ROOT).then(response => response || new Response('Abre FeedGenio con Internet una vez para preparar el modo offline.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
    })());
  } else if (localAsset(request.url)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })());
  }
});
