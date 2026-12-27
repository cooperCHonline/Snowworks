// Version des Spiels. Bei jeder Änderung am Spiel hochzählen (2.0, 2.1, 2.2 ...) und das Datum anpassen.
// Auf GitHub gehört die gleiche Nummer in CHANGELOG.md. Anzeige: Titelbild unten rechts und unter den Knöpfen im Spielmenü (Esc).
G.version = '2.1'; G.versionDatum = '27.12.2026';
{
  const t = `Version ${G.version} · ${G.versionDatum}`, e = document.createElement('div'), c = document.createElement('style');
  c.textContent = '#version{position:absolute;right:clamp(14px,3vw,36px);bottom:12px;font:500 13px/1.2 Barlow,Arial,sans-serif;color:#fff;opacity:.6;text-shadow:0 1px 3px #0c1522}#menuK::after{content:attr(data-version);font:500 12px/1.2 Barlow,Arial,sans-serif;color:#fff;opacity:.55;text-align:right;padding:2px 2px 0;grid-column:1/-1}';
  document.head.append(c); e.id = 'version'; e.textContent = t; document.getElementById('title')?.append(e); document.getElementById('menuK')?.setAttribute('data-version', t);
}
