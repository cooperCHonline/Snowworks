// Speicher auf dem Gerät: GitHub lässt Dateien nur 10 Minuten merken, darum hält dieser Helfer sie selber fest.
// - Seite (index.html): immer zuerst aus dem Netz, damit eine neue Version sofort kommt. Ohne Netz die letzte bekannte
// - Dateien mit ?v= oder ?d=: ändern sich unter dieser Adresse nie, also direkt aus dem Speicher
// - Bilder ohne Nummer: direkt aus dem Speicher, js/schnell.js frischt sie nach einer neuen Version im Hintergrund auf
const LAGER = 'snowworks-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('snowworks-') && k !== LAGER) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || r.headers.has('range')) return;
  const eigen = u.origin === location.origin, three = eigen && u.pathname.includes('/js/lib/three-') /* 3D-Technik liegt im Spiel: der Ordner trägt die Versionsnummer, die Dateien ändern sich darin nie */ || u.origin === 'https://cdn.jsdelivr.net' && u.pathname.includes('/three@') /* falls die Seite sie doch wieder von dort holt */;
  if (r.mode === 'navigate' && eigen) { e.respondWith((async () => { const c = await caches.open(LAGER), k = new URL('./', self.registration.scope).href; try { const a = await fetch(r); if (a.ok && u.pathname === new URL(k).pathname) e.waitUntil(c.put(k, a.clone())); return a; } catch (x) { const a = await c.match(k); if (a) return a; throw x; } })()); return; }
  if (r.cache === 'no-store' || r.cache === 'reload' || u.searchParams.has('t')) return;
  const fest = eigen && (u.searchParams.has('v') || u.searchParams.has('d')), bild = eigen && /\/img\/.*\.(jpg|png|webp|json)$/.test(u.pathname); if (!fest && !bild && !three) return;
  e.respondWith((async () => { try { const c = await caches.open(LAGER), da = await c.match(r.url); if (da) return da; const a = await fetch(r); if (a.ok && a.type !== 'opaque') e.waitUntil(c.put(r.url, a.clone()).catch(() => { })); return a; } catch (x) { return fetch(r); } })());
});
