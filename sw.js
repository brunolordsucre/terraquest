/* TerraQuest offline worker (generated at build time) */
const VERSION = '885f6ddfa8';
const SHELL = 'tq-shell-' + VERSION;
const AUDIO = 'tq-audio-v1';
const PRECACHE = ["./","assets/index-Bube5wGq.css","assets/index-v7u7JIoo.js","assets/inter-latin-wght-normal-Dx4kXJAl.woff2","assets/plus-jakarta-sans-latin-wght-normal-eXO_dkmS.woff2","data/countries-110m.json","favicon.svg","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","img/archive/alaska-warrant.jpg","img/archive/antofagasta-1879.jpg","img/archive/brazza.jpg","img/archive/lateran-1929.jpg","img/archive/porta-pia.jpg","img/archive/seward.jpg","img/archive/tordesillas.jpg","img/artifacts/alaska.webp","img/artifacts/brazil.webp","img/artifacts/chile.webp","img/artifacts/congos.webp","img/artifacts/vatican.webp","img/cover/ancient-egypt.webp","img/cover/brasilia.webp","img/cover/canals.webp","img/cover/climate.webp","img/cover/dubai.webp","img/cover/globalization.webp","img/cover/how-did-canadas-borders-take-shape.webp","img/cover/how-did-indonesia-become-one-country.webp","img/cover/independence-movements.webp","img/cover/industrialization.webp","img/cover/japan.webp","img/cover/las-vegas.webp","img/cover/mexico-city.webp","img/cover/mountains.webp","img/cover/natural-resources.webp","img/cover/norway.webp","img/cover/oceans.webp","img/cover/rivers.webp","img/cover/singapore.webp","img/cover/south-korea.webp","img/cover/switzerland.webp","img/cover/the-aztec-empire.webp","img/cover/the-british-empire.webp","img/cover/the-byzantine-empire.webp","img/cover/the-cold-war.webp","img/cover/the-inca-empire.webp","img/cover/the-mongol-empire.webp","img/cover/the-ottoman-empire.webp","img/cover/the-persian-empire.webp","img/cover/the-portuguese-empire.webp","img/cover/the-roman-empire.webp","img/cover/trade-routes.webp","img/cover/venice.webp","img/cover/why-does-africa-have-so-many-straight-borders.webp","img/cover/why-is-india-divided-from-pakistan.webp","img/cover/why-is-portugal-a-separate-country-from-spain.webp","img/cover-cities.webp","img/cover-countries.webp","img/cover-empires.webp","img/cover-geography.webp","img/cover-modern.webp","img/cover-rich.webp","img/hero.webp","img/lesson-alaska.jpg","img/lesson-brazil.jpg","img/lesson-chile.jpg","img/lesson-congos.jpg","img/lesson-vatican.jpg","img/owl.webp","img/scene-alaska.webp","img/scene-brazil.webp","img/scene-chile.webp","img/scene-congos.webp","img/scene-vatican.webp","img/story/ancient-egypt.webp","img/story/brasilia.webp","img/story/dubai.webp","img/story/how-did-canadas-borders-take-shape.webp","img/story/how-did-indonesia-become-one-country.webp","img/story/industrialization.webp","img/story/japan.webp","img/story/las-vegas.webp","img/story/mexico-city.webp","img/story/norway.webp","img/story/singapore.webp","img/story/south-korea.webp","img/story/switzerland.webp","img/story/the-aztec-empire.webp","img/story/the-byzantine-empire.webp","img/story/the-inca-empire.webp","img/story/the-mongol-empire.webp","img/story/the-ottoman-empire.webp","img/story/the-persian-empire.webp","img/story/the-portuguese-empire.webp","img/story/the-roman-empire.webp","img/story/trade-routes.webp","img/story/venice.webp","img/story/why-does-africa-have-so-many-straight-borders.webp","img/story/why-is-india-divided-from-pakistan.webp","img/story/why-is-portugal-a-separate-country-from-spain.webp","img/story/world.webp","img/story-alaska.webp","img/story-brazil.webp","img/story-chile.webp","img/story-congos.webp","img/story-vatican.webp","img/world-1024.webp","img/world-4096.webp","manifest.webmanifest"];
const scope = self.registration.scope;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE.map((u) => new URL(u, scope).href))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('tq-shell-') && k !== SHELL).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Audio elements ask for byte ranges; serve them from the full cached file.
async function rangeResponse(req, res) {
  const range = req.headers.get('range');
  if (!range) return res;
  const buf = await res.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  const start = m && m[1] ? Number(m[1]) : 0;
  const end = m && m[2] ? Math.min(Number(m[2]), buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': 'bytes ' + start + '-' + end + '/' + buf.byteLength,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

async function audio(req) {
  const cache = await caches.open(AUDIO);
  const url = req.url.split('#')[0];
  let res = await cache.match(url);
  if (!res) {
    const full = await fetch(url);
    if (!full.ok) return full;
    await cache.put(url, full.clone());
    res = full;
  }
  return rangeResponse(req, res.clone());
}

async function page(req) {
  try {
    const res = await fetch(req);
    // Let the browser follow server redirects (e.g. /review -> /review/) itself.
    if (res.ok || res.type === 'opaqueredirect' || (res.status >= 300 && res.status < 400)) return res;
    throw new Error('bad status');
  } catch {
    const cache = await caches.open(SHELL);
    const shell = await cache.match(new URL('./', scope).href);
    if (!shell) return Response.error();
    // Fresh response so the document is not tied to the cached entry's URL.
    return new Response(await shell.blob(), { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }
}

async function asset(req) {
  const cache = await caches.open(SHELL);
  const hit = await cache.match(req, { ignoreSearch: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok && res.type === 'basic') cache.put(req, res.clone());
  return res;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !req.url.startsWith(scope)) return;
  if (req.mode === 'navigate') e.respondWith(page(req));
  else if (url.pathname.includes('/audio/')) e.respondWith(audio(req));
  else e.respondWith(asset(req));
});
