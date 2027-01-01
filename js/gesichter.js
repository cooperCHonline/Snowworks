// Gesichter: Porträts der Helfer und Gäste (img/leute). In Meldungen, wenn jemand mit Namen vorkommt, im Baumenü bei den Helfern und bei den Rückmeldungen
{
  const ORT = 'img/leute/', TEAM = Object.values(G.TEAM).flat(), W = new RegExp(`(^|[^A-Za-zÄÖÜäöü])(${TEAM.join('|')})(?![A-Za-zäöü])`);
  const zahl = t => { let h = 7; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d) >>> 0; return (h ^ h >>> 13) >>> 0; };
  const NEU = '?v=3'; // Porträts in Game-Grafik statt Fotos (1.1.2027): neue Adresse, sonst zeigt das Lager auf dem Gerät noch eine Weile das alte Bild
  G.kopfBild = (name, g = 56, c = '') => `<img class="kopf ${c}" src="${ORT}${name.toLowerCase()}.webp${NEU}" alt="" width="${g}" height="${g}">`;
  // Gast: gleicher Name, gleiches Gesicht. Familien 0 bis 2, Frauen 3 bis 5, Männer 6 bis 8
  const gast = n => { const h = zahl(n); return `gast${/^Familie/.test(n) ? h % 3 : /^Frau/.test(n) ? 3 + h % 3 : /^Herr/.test(n) ? 6 + h % 3 : h % 9}`; };
  // Gast mit kleinem Smiley für die Laune
  G.gastKopf = (f, g = 46) => `<span class="gast" style="--k:${g}px">${G.kopfBild(gast(f.n), g)}${G.gesicht((f.s - 1) / 4, Math.round(g * .44))}</span>`;
  // Meldung: Wer spricht oder etwas tut, ist links zu sehen
  G.toastKopf = (e, t) => { const m = W.exec(t), f = G.feed?.[0], n = m ? m[2] : f && t.startsWith(f.n + ':') ? gast(f.n) : null; if (!n) return; e.insertAdjacentHTML('afterbegin', G.kopfBild(n, 44)); e.classList.add('mitKopf'); };
  G.teamKoepfe = id => { const n = G.team(id); return `<div class="koepfe">${G.TEAM[id].map((q, i) => `<figure class="${i < n ? 'an' : ''}">${G.kopfBild(q, 72)}<figcaption>${q}</figcaption></figure>`).join('')}</div>`; };
}
