/* TerraQuest offline worker (generated at build time) */
const VERSION = '3154b84b5e';
const SHELL = 'tq-shell-' + VERSION;
const AUDIO = 'tq-audio-v1';
const MEDIA = 'tq-media-v1';
const PRECACHE = ["./","pt/","assets/App-DhFS2Nwr.js","assets/AppBar-DTGtU5r_.js","assets/ComingNext-O5baYK2d.js","assets/Daily-BHUytj1Q.js","assets/DailyQuestion-B6L7TE4V.js","assets/Explore-DTiw_t8Z.js","assets/Landing-BS13y-7D.js","assets/LangSwitch-BYr8LLQJ.js","assets/Legal-Bw5H73TZ.js","assets/Lesson-D6B9IdoO.js","assets/LessonPlayer--_bTPDdT.js","assets/Logo-0MIht421.js","assets/Onboarding-UnumWoLd.js","assets/Passport-DXhh3O-8.js","assets/QuestionStep-CfGoVMGZ.js","assets/RegionMap-D4CEiCKS.js","assets/Review-BTKUTSMY.js","assets/Stamp-CAOEOIXP.js","assets/Steps-CWa5ou0z.js","assets/TordesillasMap-CgFnMMZO.js","assets/arrow-left-Dew1b-jM.js","assets/book-open-4WsWVN1J.js","assets/brain-BUAVG03O.js","assets/clock-Be5K2Fdp.js","assets/collections-C7uiADxL.js","assets/compass-MYEna1GL.js","assets/crown-CVAJzzlT.js","assets/download-CpKUGjnR.js","assets/fx-Dt0pNxqd.js","assets/gamification-ebvXjw1V.js","assets/geo-Bgixm8L8.js","assets/index-CXt5-oqG.css","assets/index-Chb1LzgF.js","assets/inter-latin-wght-normal-Dx4kXJAl.woff2","assets/lightbulb-CUpvjxIx.js","assets/lock-BXNr4c4V.js","assets/map-BzCJfBJg.js","assets/narration-Bt_EnanJ.js","assets/passport-BRxCvNXy.js","assets/play-Ykwx6Kol.js","assets/plus-jakarta-sans-latin-wght-normal-eXO_dkmS.woff2","assets/pt-D8C483wA.js","assets/rotate-ccw-CCJurlps.js","assets/satellite-zkBn6ivL.js","assets/sfx-DQt3tywN.js","assets/use-reduced-motion-DTdZoqgL.js","assets/use-spring-Ci8IQYu-.js","assets/x-CfTR2N1v.js","assets/zap-OHWvTpsc.js","content/en/daily.json","content/pt/daily.json","data/countries-110m.json","favicon.svg","icons/icon-192.png","img/owl.webp","img/world-1024.webp","manifest.webmanifest"];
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
