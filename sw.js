/* TerraQuest offline worker (generated at build time) */
const VERSION = 'cdf8f88d3f';
const SHELL = 'tq-shell-' + VERSION;
const AUDIO = 'tq-audio-v1';
const MEDIA = 'tq-media-v1';
const PRECACHE = ["./","pt/","assets/App-MNvyeElj.js","assets/AppBar-TkNtjnK3.js","assets/ComingNext-BGd45iLq.js","assets/Daily-CR30YdLs.js","assets/Explore-DpmOSRi9.js","assets/Guide-COJa3NOk.js","assets/HiddenCoin-BKggQaSK.js","assets/Hud-CL__ZowW.js","assets/Hud-DxgPAxyN.js","assets/Landing-D27Qbt5B.js","assets/Legal-C8ukPEnk.js","assets/Lesson-D_QWCI-9.js","assets/LessonPlayer-DZK0vwdw.js","assets/Logo-DnKa8VTD.js","assets/Medals-B74F7bRE.js","assets/Missions-SUkR-OmF.js","assets/Onboarding-BvKc2DMd.js","assets/Passport-BvuBwyLQ.js","assets/PrizeChest-B0KwjeDT.js","assets/RegionMap-BK3gCXQ7.js","assets/Review-Bym0R2NF.js","assets/Stamp-30Z4alWt.js","assets/Stars-QZk_JGGv.js","assets/Steps-BDfuEqk8.js","assets/TordesillasMap-Bnd8Goi3.js","assets/TripPlayer-DALXG6zO.js","assets/WorldMap-CeP3ZrV0.js","assets/ambience-tKo8etMw.js","assets/animate-B3HgFkNy.js","assets/arrow-left-BKbe6zS9.js","assets/book-open-B6gd_aVX.js","assets/clock-CE0gfltV.js","assets/collections-BEq95BeR.js","assets/dailyBank-DX3cvJr1.js","assets/download-BohHjvDB.js","assets/flame-BONCwegj.js","assets/fx-C95BX_9U.js","assets/geo-Q_dQZehS.js","assets/index-BUTB_vjI.js","assets/index-BiHzfcVp.css","assets/inter-latin-wght-normal-Dx4kXJAl.woff2","assets/map-D62Qir4A.js","assets/narration-ogISdTbD.js","assets/navigation-CqBLaoGw.js","assets/onboarding-CiCoJB4H.js","assets/passport-IefsrSqN.js","assets/plus-jakarta-sans-latin-wght-normal-eXO_dkmS.woff2","assets/pt-CiyntUrj.js","assets/satellite-BPrL1ml8.js","assets/sfx-BCsPFWGN.js","assets/share-2-ntjXW_LW.js","assets/singapore-CTSoIRK9.js","assets/sparkles-DUMo1PiH.js","assets/telescope-QcLVvLH2.js","assets/use-spring-4ajCAqWU.js","assets/useStoryGame-D-slfKb6.js","content/en/daily.json","content/pt/daily.json","data/countries-110m.json","data/trips/singapore.json","favicon.svg","icons/icon-192.png","img/owl.webp","img/world-1024.webp","manifest.webmanifest"];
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
