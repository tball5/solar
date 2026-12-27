/* Lets the page open with no signal. With a signal you always get the newest version: the saved copy is only a fallback.
   FILES must list every file the page needs. test/offline.test.js checks that it does. */
const APP = 'solar-app', PICS = 'solar-pics', WAIT = 4000;
const FILES = ['./',
  'css/style.css', 'fonts/ibm-plex-mono-400.woff2', 'fonts/ibm-plex-mono-500.woff2', 'fonts/space-grotesk.woff2', 'js/app.js', 'js/art.js', 'js/bodies.js',
  'js/camera.js', 'js/clock.js', 'js/compare.js', 'js/craft.js', 'js/craftmap.js', 'js/deep.js', 'js/draw.js',
  'js/ephemeris.js', 'js/facing.js', 'js/globe.js', 'js/keys.js', 'js/labels.js', 'js/launch.js', 'js/lineup.js',
  'js/main.js', 'js/measure.js', 'js/moments.js', 'js/paths.js', 'js/photo.js', 'js/places.js', 'js/poster.js',
  'js/probe.js', 'js/search.js', 'js/share.js', 'js/sound.js', 'js/state.js', 'js/timebar.js', 'js/tour.js',
  'js/tours.js', 'js/transfer.js', 'js/ui.js', 'js/worlds.js', 'js/zoombar.js'];
const base = new URL('./', self.location), here = new Set(FILES.map(f => new URL(f, base).href)), clean = u => { const v = new URL(u); return v.origin + v.pathname.replace(/index\.html$/, ''); };
const saved = async (url, box = APP) => (await caches.open(box)).match(url);

/* Save the whole page in one go, and only if every file arrived, so the copy is never a mix of two versions. */
async function keep() {
  const got = await Promise.all([...here].map(async u => { const r = await fetch(u); if (!r.ok) throw new Error(u); return [u, r]; }));
  const box = await caches.open(APP); await Promise.all(got.map(([u, r]) => box.put(u, r)));
  for (const r of await box.keys()) if (!here.has(r.url)) await box.delete(r); /* files the page no longer uses */
}
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(keep()); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { if (e.data === 'keep') e.waitUntil(keep().catch(() => {})); });

const offline = new Set(); /* pages opened from the saved copy: the rest of their files come from it too */
self.addEventListener('fetch', e => {
  const { request: q } = e, url = clean(q.url); if (q.method !== 'GET' || !url.startsWith(base.href)) return;
  if (here.has(url)) e.respondWith(q.mode === 'navigate' ? page(e, url) : part(e, url));
  else if (url.startsWith(base.href + 'img/')) e.respondWith(pic(e, url));
});
async function page(e, url) {
  const old = await saved(url), stop = new AbortController(), fresh = fetch(url, { cache: 'no-cache', signal: stop.signal }); if (!old) return fresh;
  const r = await Promise.race([fresh.catch(() => null), new Promise(r => setTimeout(r, WAIT))]); if (r && r.ok) return r;
  stop.abort(); /* a request left hanging would hold up the next try */
  offline.add(e.resultingClientId); return old;
}
async function part(e, url) {
  if (offline.has(e.clientId)) { const old = await saved(url); if (old) return old; }
  try { const r = await fetch(url, { cache: 'no-cache' }); if (r.ok) return r; throw 0; } catch { return await saved(url) || Response.error(); }
}
/* planet pictures are big and rarely change: once seen, they are kept */
async function pic(e, url) {
  const box = await caches.open(PICS), get = fetch(url).then(async r => { if (r.ok) await box.put(url, r.clone()); return r; }), old = await box.match(url);
  if (!old) return get; e.waitUntil(get.catch(() => {})); return old;
}
