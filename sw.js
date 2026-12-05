/* Service worker — lecture hors connexion (fichier généré par build.py) */
'use strict';
const VERSION = 'b96485900027';
const PREFIX = 'rasail-dawiyya-';
const CACHE = PREFIX + VERSION;
const FILES = [
 "./",
 "./01-dawat-at-tawhid.html",
 "./02-at-takfir.html",
 "./03-al-ijtima.html",
 "./04-al-jihad.html",
 "./05-at-tabdi.html",
 "./06-al-fia-ad-dalla.html",
 "./07-al-istihza.html",
 "./08-inna-kunna-fi-jahiliyya.html",
 "./09-at-tawakkul.html",
 "./10-al-huquq.html",
 "./11-asbab-najat-al-umma.html",
 "./12-tawjihat-chabab.html",
 "./13-taammulat-al-ahzab.html",
 "./14-as-sihr.html",
 "./15-ar-riba.html",
 "./16-makanat-al-mara.html",
 "./17-nasiha-lil-mara.html",
 "./18-sifat-ad-daiya.html",
 "./app.js",
 "./assets/icons/apple-touch-icon.png",
 "./assets/icons/favicon-32.png",
 "./assets/icons/icon-192.png",
 "./assets/icons/icon-512.png",
 "./assets/icons/icon-maskable-192.png",
 "./assets/icons/icon-maskable-512.png",
 "./chapitres.js",
 "./fonts/amiri-arabic-400-normal.woff2",
 "./fonts/amiri-arabic-700-normal.woff2",
 "./fonts/fonts.css",
 "./fonts/source-serif-4-latin-400-italic.woff2",
 "./fonts/source-serif-4-latin-400-normal.woff2",
 "./fonts/source-serif-4-latin-600-normal.woff2",
 "./fonts/source-serif-4-latin-ext-400-italic.woff2",
 "./fonts/source-serif-4-latin-ext-400-normal.woff2",
 "./fonts/source-serif-4-latin-ext-600-normal.woff2",
 "./index.html",
 "./manifest.webmanifest",
 "./style.css"
];
const HOME = new URL('./index.html', self.location).href;
const ROOT = new URL('./', self.location).href;
const OPT = { ignoreSearch: true, ignoreVary: true };

// ordre de téléchargement : accueil et fichiers communs d'abord, puis les chapitres
function rank(f) {
  if (f === './' || f === './index.html') return 0;
  if (/\.(css|js|webmanifest)$/.test(f)) return 1;
  if (/fonts\//.test(f)) return 2;
  if (/\.html$/.test(f)) return 3;
  return 4;
}
const ORDER = FILES.slice().sort((a, b) => rank(a) - rank(b));

function tell(msg) {
  return self.clients.matchAll({ includeUncontrolled: true, type: 'window' })
    .then(list => list.forEach(c => c.postMessage(msg)));
}

// une réponse redirigée ne peut pas servir une navigation : on en fait une copie « propre »
async function clean(res) {
  if (!res || !res.redirected) return res;
  const body = await res.blob();
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
}

// cherche d'abord dans le cache courant, puis dans tous les caches du site (anciennes versions)
async function fromCache(req) {
  const cur = await caches.open(CACHE);
  let hit = await cur.match(req, OPT);
  if (hit) return hit;
  const keys = await caches.keys();
  for (const k of keys) {
    if (!k.startsWith(PREFIX) || k === CACHE) continue;
    hit = await (await caches.open(k)).match(req, OPT);
    if (hit) return hit;
  }
  return null;
}

async function countCached() {
  const cache = await caches.open(CACHE);
  let n = 0;
  for (const f of FILES) { if (await cache.match(f, OPT)) n++; }
  return n;
}

// Installation : fichier par fichier ; un fichier inaccessible est repris d'une version
// précédente du cache, pour ne jamais perdre ce qui était déjà disponible hors connexion
self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    let done = 0;
    const queue = ORDER.slice();
    async function worker() {
      while (queue.length) {
        const f = queue.shift();
        try {
          if (!(await cache.match(f, OPT))) {
            const res = await fetch(new Request(f, { cache: 'reload' }));
            if (!res.ok) throw new Error(res.status);
            await cache.put(f, await clean(res));
          }
        } catch (e) {
          const old = await fromCache(f);
          if (old) await cache.put(f, old.clone());
        }
        done++;
        if (done % 3 === 0) tell({ type: 'sw-progress', done: await countCached(), total: FILES.length });
      }
    }
    await Promise.all([worker(), worker(), worker(), worker()]);
    tell({ type: 'sw-progress', done: await countCached(), total: FILES.length, end: true });
  })());
});

// Activation : les anciennes versions ne sont supprimées que si la nouvelle est complète
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim();
    if ((await countCached()) === FILES.length) {
      const keys = await caches.keys();
      await Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)));
    }
  })());
});

// État demandé par la page
self.addEventListener('message', event => {
  if (!event.data || event.data.type !== 'sw-status') return;
  event.waitUntil((async () => {
    const msg = { type: 'sw-progress', done: await countCached(), total: FILES.length, end: true };
    if (event.source) event.source.postMessage(msg); else tell(msg);
  })());
});

const OFFLINE_PAGE = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
  '<title>Hors connexion</title><style>body{font-family:Georgia,serif;background:#f7f3ea;color:#2b2a27;margin:0;padding:2rem 1.2rem;line-height:1.6}' +
  '.b{max-width:34rem;margin:15vh auto;padding:1.5rem;border:1px solid #e3dccb;border-radius:12px;background:#fffdf8}a{color:#1f6b5c}' +
  '@media (prefers-color-scheme:dark){body{background:#16181a;color:#e6e2d8}.b{background:#1e2124;border-color:#33373b}a{color:#5fc0a6}}</style></head>' +
  '<body><div class="b"><h1 style="font-size:1.3rem;margin-top:0">Page non disponible hors connexion</h1>' +
  '<p>Cette page n\'a pas encore été enregistrée sur cet appareil. Ouvrez le site une fois avec une connexion et attendez, sur l\'accueil, le message « ✓ Site entier disponible hors connexion ».</p>' +
  '<p><a href="' + HOME + '">Retour à l\'accueil</a></p></div></body></html>';

// Cache d'abord (paramètres d'URL ignorés), puis réseau ; ce qui vient du réseau est mis en cache
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const nav = req.mode === 'navigate';
  event.respondWith((async () => {
    let hit = await fromCache(req);
    if (!hit && nav && url.href.split(/[?#]/)[0] === ROOT) hit = await fromCache(HOME);
    if (hit) return nav ? clean(hit) : hit;
    try {
      const res = await fetch(req);
      if (res && res.ok && res.type === 'basic') {
        const copy = await clean(res.clone());
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      }
      if (res && res.status === 404 && nav) {
        const home = await fromCache(HOME);
        if (home) return Response.redirect(HOME, 302);
      }
      return res;
    } catch (e) {
      if (nav) {
        const home = await fromCache(HOME);
        if (home && url.href.split(/[?#]/)[0] !== HOME) return Response.redirect(HOME, 302);
        return new Response(OFFLINE_PAGE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
      return new Response('', { status: 504, statusText: 'Hors connexion' });
    }
  })());
});
