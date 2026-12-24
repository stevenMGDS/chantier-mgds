// Mémoire de l'appli sur l'appareil (Steven, 02/12/2026 : « rendre ça toujours plus fluide »).
// - Bibliothèques des CDN (adresses avec un numéro de version) et polices : gardées une fois pour toutes.
// - Pages et scripts de l'appli : affichés tout de suite depuis la mémoire, rechargés en arrière-plan ; si la version
//   en ligne a changé, la page reçoit « maj » et propose de recharger.
// - Photos et documents déjà ouverts (24/12/2026, économie Supabase) : gardés, 200 au plus. Seulement ceux dont l'adresse ne
//   resservira jamais pour un autre contenu (nom unique à chaque envoi) ; les fichiers du serveur sont toujours relus. Vidés à la déconnexion.
// - Les données (Supabase) ne passent pas par ici : voir memoire.js.
const C_LIB = "mgds-lib-v1", C_APP = "mgds-app-v1", C_MEDIA = "mgds-media-v1", MAX_MEDIA = 200;
const MEDIA = /^\/storage\/v1\/object\/(?:sign\/|authenticated\/)?((?:photos\/|documents\/(?:app|chiffrage)\/|documents\/[0-9a-f]{32}$).*)$/;
const LIB = /^https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;
const APP = /\.(html|js|css|svg|png|json)$|\/$/;

self.addEventListener("install", e => { self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(self.clients.claim()); });

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (LIB.test(r.url)) { e.respondWith(libFetch(r)); return; }
  if (u.hostname.endsWith(".supabase.co")) { const m = MEDIA.exec(u.pathname); if (m && !r.headers.has("range")) e.respondWith(mediaFetch(e, r, m[1])); return; }
  if (u.origin !== location.origin || u.pathname.startsWith("/_blob/") || u.pathname.endsWith("/sw.js")) return;
  if (r.mode === "navigate" || APP.test(u.pathname)) e.respondWith(appFetch(e, r));
});

async function libFetch(r) {
  const c = await caches.open(C_LIB), hit = await c.match(r);
  if (hit) return hit;
  const res = await fetch(r);
  if (res.ok || res.type === "opaque") c.put(r, res.clone());
  return res;
}

// photo ou document à nom unique : lu une fois, puis servi depuis l'appareil (la clé ignore la signature de l'adresse, qui change à chaque fois)
async function mediaFetch(e, r, chemin) {
  const key = "https://media.mgds/" + chemin;
  let c = null;
  try { c = await caches.open(C_MEDIA); const hit = await c.match(key); if (hit) return hit; } catch (_) {}
  let res;
  // une image demandée par la page arrive sans droit de lecture : on la redemande en lecture ouverte pour pouvoir la garder
  try { res = r.mode === "no-cors" ? await fetch(r.url, { mode: "cors", credentials: "omit" }) : await fetch(r); } catch (_) { return fetch(r); }
  if (c && res.status === 200 && +(res.headers.get("content-length") || 0) < 12e6) {
    const copie = res.clone();
    e.waitUntil((async () => { try { await c.put(key, copie); const k = await c.keys(); for (const x of k.slice(0, Math.max(0, k.length - MAX_MEDIA))) await c.delete(x); } catch (_) {} })());
  }
  return res;
}

// la page s'affiche avec la copie gardée ; la version en ligne est relue en même temps et remplace la copie
async function appFetch(e, r) {
  const c = await caches.open(C_APP), key = new URL(r.url); key.search = key.search.replace(/[?&]_=\d+/, "");
  const hit = await c.match(key.href, { ignoreVary: true });
  const net = fetch(r, { cache: "no-cache" }).then(async res => {
    if (res.ok) {
      const old = hit ? (hit.headers.get("etag") || hit.headers.get("last-modified")) : null;
      const neu = res.headers.get("etag") || res.headers.get("last-modified");
      await c.put(key.href, res.clone());
      if (hit && old && neu && old !== neu) {
        const cl = await self.clients.matchAll({ type: "window" });
        cl.forEach(x => x.postMessage({ mgds: "maj" }));
      }
    }
    return res;
  }).catch(() => hit);
  if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
  return net;
}
