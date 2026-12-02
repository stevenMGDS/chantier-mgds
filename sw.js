// Mémoire de l'appli sur l'appareil (Steven, 02/12/2026 : « rendre ça toujours plus fluide »).
// - Bibliothèques des CDN (adresses avec un numéro de version) et polices : gardées une fois pour toutes.
// - Pages et scripts de l'appli : affichés tout de suite depuis la mémoire, rechargés en arrière-plan ; si la version
//   en ligne a changé, la page reçoit « maj » et propose de recharger.
// - Rien d'autre n'est gardé : les données (Supabase), les documents et les photos restent toujours lus en direct.
const C_LIB = "mgds-lib-v1", C_APP = "mgds-app-v1";
const LIB = /^https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;
const APP = /\.(html|js|css|svg|png|json)$|\/$/;

self.addEventListener("install", e => { self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(self.clients.claim()); });

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (LIB.test(r.url)) { e.respondWith(libFetch(r)); return; }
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
