/* The Closets app: service worker. Plain file, no build step.
 *   pages        network first (always the newest page: asks the server even if the browser kept an old copy for a year), then the copy kept on the phone, then /offline.html
 *   /static/*    kept on the phone (file names change with every release)
 *   pictures     shown from the phone, refreshed in the background
 *   shop data    network first: public product / site content only, so the shop opens without a connection
 * Never touched: anything that is not GET, accounts, orders, chat, video, 3D files, other websites. */
const V = 'tc-3';
const PAGES = V + '-pages', STATIC = V + '-static', IMG = V + '-img', DATA = V + '-data';
const LIMIT = { [PAGES]: 40, [STATIC]: 140, [IMG]: 160, [DATA]: 12 };
const DATA_HOST = 'api-new.the-closets.com';
const DATA_PATH = /^\/rest\/v1\/website_(products_public|banners|testimonials|configurator_settings|content)$/;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(PAGES).then(c => c.addAll([new Request('/offline.html', { cache: 'reload' }), new Request('/logo192.png', { cache: 'reload' })])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('tc-') && !k.startsWith(V + '-')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function keep(name, req, res) {
  if (!res || !res.ok || res.redirected) return;
  const c = await caches.open(name); await c.put(req, res);
  const ks = (await c.keys()).filter(k => !/\/(offline\.html|logo192\.png)$/.test(k.url));
  for (let i = 0; i < ks.length - LIMIT[name]; i += 1) await c.delete(ks[i]);   // oldest first
}
const pageKey = url => url.origin + url.pathname;   // ?p= ?room= ... are the same page

async function page(e, url) {
  const ctl = new AbortController(); const kept = await caches.match(pageKey(url));
  const t = kept ? setTimeout(() => ctl.abort(), 6000) : 0;   // very slow network: use the kept page
  try { const res = await fetch(e.request, { signal: ctl.signal, cache: 'no-cache' }); clearTimeout(t); if (res.ok && res.type === 'basic') e.waitUntil(keep(PAGES, pageKey(url), res.clone())); return res; }
  catch (err) { clearTimeout(t); return kept || (await caches.match('/offline.html')) || Response.error(); }
}
async function cacheFirst(e) {
  const hit = await caches.match(e.request); if (hit) return hit;
  let res = await fetch(e.request);
  if (!res.ok) res = await fetch(e.request.url, { cache: 'reload' });   // the browser may have remembered "not found" from the minute a release was uploading
  e.waitUntil(keep(STATIC, e.request, res.clone())); return res;
}
async function refresh(e) {
  const hit = await caches.match(e.request);
  const net = fetch(e.request).then(res => { e.waitUntil(keep(IMG, e.request, res.clone())); return res; });
  if (!hit) return net;
  e.waitUntil(net.catch(() => {})); return hit;
}
async function data(e) {
  try { const res = await fetch(e.request); if (res.ok) e.waitUntil(keep(DATA, e.request.url, res.clone())); return res; }
  catch (err) { const hit = await caches.match(e.request.url); if (hit) return hit; throw err; }
}

self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || r.headers.has('range')) return;
  const url = new URL(r.url);
  if (url.host === DATA_HOST) { if (DATA_PATH.test(url.pathname)) e.respondWith(data(e)); return; }
  if (url.origin !== self.location.origin) return;
  if (r.mode === 'navigate') { if (r.destination === 'document') e.respondWith(page(e, url)); return; }
  if (url.pathname.startsWith('/static/')) { e.respondWith(cacheFirst(e)); return; }
  if (r.destination === 'image' && /\.(webp|png|jpe?g|svg|avif)$/i.test(url.pathname)) e.respondWith(refresh(e));
});
