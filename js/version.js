// Version des Spiels. Bei jeder Änderung am Spiel hochzählen (2.0, 2.1, 2.2 ...) und das Datum anpassen.
// Auf GitHub gehört die gleiche Nummer in CHANGELOG.md. Anzeige: Titelbild unten rechts und unter den Knöpfen im Spielmenü (Esc).
G.version = '19.2'; G.versionDatum = '01.01.2027';
{
  const t = `Version ${G.version} · ${G.versionDatum}`, e = document.createElement('div'), c = document.createElement('style');
  c.textContent = '#version{position:absolute;right:clamp(14px,3vw,36px);bottom:12px;font:500 13px/1.2 Barlow,Arial,sans-serif;color:#fff;opacity:.6;text-shadow:0 1px 3px #0c1522}#menuK::after{content:attr(data-version);font:500 12px/1.2 Barlow,Arial,sans-serif;color:#fff;opacity:.55;text-align:right;padding:2px 2px 0;grid-column:1/-1}';
  document.head.append(c); e.id = 'version'; e.textContent = t; document.getElementById('title')?.append(e); document.getElementById('menuK')?.setAttribute('data-version', t);
  // Neue Fassung online? Alle fünf Minuten und beim Zurückkommen nachsehen. Der Knopf lädt frisch
  const neuer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); return x[0] > y[0] || x[0] === y[0] && x[1] > y[1]; }; let zuletzt = 0;
  const schau = () => { if (location.protocol !== 'https:' || Date.now() - zuletzt < 60000 || document.getElementById('neuV')) return; zuletzt = Date.now(); fetch(`js/version.js?t=${Date.now()}`, { cache: 'no-store' }).then(r => r.text()).then(q => { const v = /G\.version = '([\d.]+)'/.exec(q)?.[1]; if (!v || !neuer(v, G.version)) return; const b = document.createElement('button'); b.id = 'neuV'; b.textContent = `Version ${v} ist da: neu laden`; b.style.cssText = 'position:fixed;left:50%;top:max(14px,var(--oben,env(safe-area-inset-top)));transform:translateX(-50%);z-index:50;border:0;border-radius:0;background:#ffc933;color:#12263f;font:700 19px/1 "Barlow Condensed",Arial,sans-serif;padding:13px 20px;cursor:pointer'; b.onclick = () => { try { if (!G.title) G.save(); } catch { } location.replace(`${location.pathname}?v=${v}`); }; document.body.append(b); }).catch(() => { }); };
  setTimeout(schau, 4000); setInterval(schau, 300000); document.addEventListener('visibilitychange', () => { if (!document.hidden) schau(); });
}
