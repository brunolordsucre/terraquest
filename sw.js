/* TerraQuest offline worker (generated at build time) */
const VERSION = 'bed3be9fe8';
const SHELL = 'tq-shell-' + VERSION;
const AUDIO = 'tq-audio-v1';
const MEDIA = 'tq-media-v1';
const PRECACHE = ["./","pt/","assets/App-3bDRIzMQ.js","assets/AppBar-9VKCpKl3.js","assets/ComingNext-DIP1Tbuw.js","assets/Daily-BdRNPAwW.js","assets/DailyQuestion-lxlVMKXq.js","assets/Explore-1s7seOUm.js","assets/Landing-CQCQGpzW.js","assets/LangSwitch-yrT5FPxE.js","assets/Lesson-DEfNowMz.js","assets/LessonPlayer-Ca3qkD_F.js","assets/Logo-Ruu_lE9W.js","assets/Onboarding-B0xXxR2O.js","assets/Passport-DU7y1ZRX.js","assets/QuestionStep-C6ENXsnv.js","assets/RegionMap-thjVKn00.js","assets/Review-RTzWKLKJ.js","assets/Stamp-B3xsNDv8.js","assets/Steps-BNoAUeWS.js","assets/TordesillasMap-CoaHFUq_.js","assets/arrow-left-133ueZPh.js","assets/book-open-B9gdoZ8m.js","assets/brain-BMqOemWC.js","assets/clock-CZG9nwPp.js","assets/collections-CsIphX6y.js","assets/compass-BVb_nDHl.js","assets/crown-CFZtLOx9.js","assets/download-BKIKuzwL.js","assets/fx-7WtA9rxB.js","assets/gamification-MCaVyDXe.js","assets/index-BqDZ1Xx5.js","assets/index-CfM07Pr0.css","assets/inter-latin-wght-normal-Dx4kXJAl.woff2","assets/lightbulb-CaqCi5p3.js","assets/lock-DzHI3zVX.js","assets/narration-DxqzUtKI.js","assets/passport-CGW0kiA7.js","assets/play-zMKh4aHX.js","assets/plus-jakarta-sans-latin-wght-normal-eXO_dkmS.woff2","assets/pt-DyBZw8ks.js","assets/rotate-ccw-BJpdBl5b.js","assets/satellite-DpRMrm6g.js","assets/sfx-BYOK0BxW.js","assets/store-BSc4ooBK.js","assets/use-spring-Bhw7O0Bb.js","assets/x-CI3ZRMOt.js","assets/zap-DfWcgRKX.js","content/en/daily.json","content/pt/daily.json","data/countries-110m.json","favicon.svg","icons/icon-192.png","img/owl.webp","img/world-1024.webp","manifest.webmanifest"];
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
