/* TerraQuest offline worker (generated at build time) */
const VERSION = 'dea0431db1';
const SHELL = 'tq-shell-' + VERSION;
const AUDIO = 'tq-audio-v1';
const MEDIA = 'tq-media-v1';
const PRECACHE = ["./","pt/","assets/App-BGHQyAco.js","assets/AppBar-BkDDZMz9.js","assets/ComingNext-CT_DU_FT.js","assets/Daily-kXyiN97Z.js","assets/DailyQuestion-RcC9FXPJ.js","assets/Explore-BUj0sr-4.js","assets/Landing-KArWbf9t.js","assets/LangSwitch-CsfM3Lww.js","assets/Lesson-D8vFreRD.js","assets/LessonPlayer-kHklsx0v.js","assets/Logo-DGQbzDTn.js","assets/Onboarding-rXYrWG2V.js","assets/Passport-qRMossqD.js","assets/QuestionStep-BwxRrltx.js","assets/RegionMap-CSPO7Efj.js","assets/Review-N7M0XXQZ.js","assets/Stamp-C7rBAPP9.js","assets/Steps-BljDkTi6.js","assets/TordesillasMap-Bq7lFyFP.js","assets/arrow-left-CmkIhg1h.js","assets/book-open-BU34vBQ6.js","assets/brain-DgsOb3pL.js","assets/clock-B7ZO0sao.js","assets/collections-Da3L7cf5.js","assets/compass-D3vn37uU.js","assets/crown-BrghGBhf.js","assets/download-BSJMCvWq.js","assets/fx-BdDJBwXB.js","assets/gamification-DZkOzBzA.js","assets/index-BoJLoPS-.css","assets/index-CRnmJmxP.js","assets/inter-latin-wght-normal-Dx4kXJAl.woff2","assets/lightbulb-Bj8r_PrJ.js","assets/lock-6Rj5daVo.js","assets/narration-DXlZdbT6.js","assets/passport-4HOKr910.js","assets/play-DYed43Xv.js","assets/plus-jakarta-sans-latin-wght-normal-eXO_dkmS.woff2","assets/pt-DyBZw8ks.js","assets/rotate-ccw-DE_TvXAx.js","assets/satellite-DNG3_EJD.js","assets/sfx-CZ7idAq3.js","assets/store-CHR0fu4Y.js","assets/use-spring-CXpJ0rql.js","assets/x-DTA06Ul3.js","assets/zap-CoQ2ED_2.js","content/en/daily.json","content/pt/daily.json","data/countries-110m.json","favicon.svg","icons/icon-192.png","img/owl.webp","img/world-1024.webp","manifest.webmanifest"];
const scope = self.registration.scope;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE.map((u) => new Request(new URL(u, scope).href, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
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
    const shell = await cache.match(new URL(req.url.startsWith(scope + 'pt/') ? 'pt/' : './', scope).href);
    if (!shell) return Response.error();
    // Fresh response so the document is not tied to the cached entry's URL.
    return new Response(await shell.blob(), { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }
}

// App files never change under the same name; anything stored up front is served from there.
async function asset(req) {
  const hit = await (await caches.open(SHELL)).match(req);
  if (hit) return hit;
  return fetch(req);
}
// Lesson texts: newest first, the stored copy when offline.
async function content(req) {
  const cache = await caches.open(MEDIA);
  try {
    const res = await fetch(req);
    if (res.ok) await cache.put(req, res.clone());
    return res;
  } catch (e) {
    const hit = (await cache.match(req)) || (await (await caches.open(SHELL)).match(req));
    if (hit) return hit;
    throw e;
  }
}
// Pictures: stored copy at once, refreshed in the background.
async function image(e) {
  const cache = await caches.open(MEDIA);
  const hit = (await cache.match(e.request)) || (await (await caches.open(SHELL)).match(e.request));
  const fresh = fetch(e.request).then((res) => {
    if (res.ok && res.type === 'basic') cache.put(e.request, res.clone());
    return res;
  });
  if (!hit) return fresh;
  e.waitUntil(fresh.catch(() => {}));
  return hit;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !req.url.startsWith(scope)) return;
  if (req.mode === 'navigate') e.respondWith(page(req));
  else if (url.pathname.includes('/audio/')) e.respondWith(audio(req));
  else if (url.pathname.includes('/content/')) e.respondWith(content(req));
  else if (url.pathname.includes('/img/')) e.respondWith(image(e));
  else e.respondWith(asset(req));
});
