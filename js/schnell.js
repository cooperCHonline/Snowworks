// Schneller Start ab dem zweiten Mal: meldet sw.js an, legt nach dem ersten Laden alles ins Lager, räumt alte Versionen weg und frischt Bilder nach einer neuen Version im Hintergrund auf
{
  const Q = new URLSearchParams(location.search); if ('serviceWorker' in navigator && 'caches' in window && (location.protocol === 'https:' && !Q.has('ohne') || Q.has('lager'))) {
    const warte = ms => new Promise(r => setTimeout(r, ms)), LAGER = 'snowworks-1', KEY = 'snowworks.lager';
    const pflege = async () => {
      await navigator.serviceWorker.register('sw.js'); const c = await caches.open(LAGER), V = `v=${G.version}`; let alt = null; try { alt = localStorage.getItem(KEY); } catch { }
      while (!G.ready) await warte(1000); await warte(9000);
      // Direkt nach dem Veröffentlichen kann GitHub noch alte Dateien unter der neuen Nummer liefern: dann nichts festhalten
      const soll = document.querySelector('script[src*="js/version.js"]')?.src.match(/[?&]v=([\d.]+)/)?.[1]; if (soll && soll !== G.version) { for (const k of await c.keys()) if (/[?&]v=/.test(k.url)) await c.delete(k); return; }
      const seite = new URL('./', location.href).href, hier = performance.getEntriesByType('resource').map(e => e.name).filter(n => n.startsWith(seite) && /[?&][vd]=|\/img\//.test(n) && !/[?&]t=/.test(n) || n.includes('/js/lib/three-') || n.includes('/three@')); // was gerade gebraucht wurde
      for (const n of new Set(hier)) { if (await c.match(n)) continue; try { const a = await fetch(n, { cache: 'force-cache' }); if (a.ok) await c.put(n, a); } catch { } await warte(20); }
      if (alt !== G.version) { // neue Version: alte Programmteile weg, Bilder einzeln und gemächlich neu holen
        const K = await c.keys(); if (!hier.some(n => n.includes('cdn.jsdelivr.net'))) for (const k of K) if (k.url.includes('cdn.jsdelivr.net')) await c.delete(k); /* die 3D-Technik liegt jetzt im Spiel selbst (js/lib/three-...), die alte Kopie von jsDelivr braucht es nicht mehr */ for (const k of K) if (/[?&]v=/.test(k.url) && /\/(js|css)\//.test(k.url) && !k.url.includes(V)) await c.delete(k);
        if (alt) for (const k of K) if (/\/img\//.test(k.url)) { await warte(350); try { const a = await fetch(k.url, { cache: 'reload' }); if (a.ok) await c.put(k.url, a); else if (a.status === 404) await c.delete(k); } catch { return; } }
        try { localStorage.setItem(KEY, G.version); } catch { }
      }
    };
    addEventListener('load', () => pflege().catch(() => { }));
  }
}
