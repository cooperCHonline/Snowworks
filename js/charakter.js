// Charakter wählen: gleiche Figur und gleiche Rechenarbeit, nur Farben, Helm, Brille und Schuhe sind anders. Muster siehe people.js (schnitt 7 bis 12)
{
  const L = (name, j, a, p, h, brille, schuh, haut, haar, x) => ({ name, mach: () => { const c = q => new THREE.Color(q), t = q => { const k = c(q); return [k.r, k.g, k.b]; }; return { j: c(j), a: c(a), p: c(p), h: c(h), l: t(brille), b: t(schuh), s: haut, g: t(haar), steppt: false, bits: 1, ...x }; } });
  const HELL = [.62, .37, .26], BRAUN = [.55, .31, .20];
  G.CHARAKTER = [
    L('Bergbahn', 0xe8701a, 0x1d2430, 0x1d2430, 0xf4f4f2, 0x3a9fd8, 0x3c4048, HELL, 0x5a4030, {}),
    L('Patrouille', 0xc8141c, 0x1b3f73, 0x16181d, 0xd8401c, 0xc9d24a, 0x565b62, BRAUN, 0x6b4226, { schnitt: 10, bits: 1 | 32 }),
    L('Skischule Gelb', 0xf2d411, 0x1660b8, 0xf2d411, 0x1a1b1e, 0x12b08a, 0x1c1d20, HELL, 0x4a3324, { schnitt: 7 }),
    L('Pistendienst', 0x15171b, 0xb8f01c, 0x15171b, 0x84888e, 0xa02bd0, 0x2a2d30, HELL, 0xa8a39c, { schnitt: 9, bits: 1 }),
    L('Nachtschicht', 0x1e1f23, 0x86786a, 0x1e1f23, 0x34363b, 0x23262c, 0x17181b, BRAUN, 0x3a2a20, { schnitt: 11, bits: 1 | 4 }),
    L('Pistenrettung', 0x15161a, 0xff5a14, 0x15161a, 0xf2f2f0, 0xf08a1c, 0xf0501a, HELL, 0x5a3c28, { schnitt: 8 }),
    L('Skischule Rot', 0xd0121c, 0xf2f2f0, 0xd0121c, 0xf2f2f0, 0x0b0c0f, 0xe8e8e6, BRAUN, 0x3a2a20, { schnitt: 12 })];

  // ---------- Wahl: gemerkt auf dem Gerät, wirkt sofort auf Figur und Ärmel
  const KEY = 'snowworks.charakter', ARM = [[0xd96a1c, 0x2a2420], [0xc8141c, 0xb08a52], [0xe8c80e, 0x2a2420], [0x1c1e23, 0xb08a52], [0x222429, 0x2a2420], [0x1c1e23, 0x2a2420], [0xd0121c, 0x2a2420]];
  let nr = 1; try { const n = +(localStorage.getItem(KEY) ?? 1); if (G.CHARAKTER[n]) nr = n; } catch { }
  G.charakter = { get nr() { return nr; }, get name() { return G.CHARAKTER[nr].name; },
    zieh() { const P = G.player; if (!P?.look) return; let k = null; try { k = G.koop?.meinLook?.(); } catch { } /* im Koop-Event: Team-Kleider mit eigener Helmfarbe (koop.js), die eigene Wahl gilt danach wieder */ P.look = k || G.CHARAKTER[nr].mach(); P.tools?.farbe(...ARM[k ? 1 : nr]); },
    set(n) { if (!G.CHARAKTER[n]) return; nr = n; try { localStorage.setItem(KEY, n); } catch { } G.charakter.zieh(); } };
  // Auswahl: sieben Bilder nebeneinander, fertig gerechnet (img/ch_0.webp bis ch_6.webp)
  G.charakterWahl = () => { const ui = G.ui; G.freeze = true; ui.panel('arbeit', `<header><h2>Charakter</h2><p>Antippen und weiterspielen.</p></header><ul class="jobs charak">${G.CHARAKTER.map((c, i) => `<li><button data-c="${i}" class="${i === nr ? 'an' : ''}" aria-pressed="${i === nr}"><img src="img/leute/figur${i}.webp" alt=""><b>${c.name}</b></button></li>`).join('')}</ul><footer><button data-x class="main">Zurück</button></footer>`);
    const an = () => document.querySelector('.charak .an')?.focus({ preventScroll: true }); an(); setTimeout(an, 60);
    document.getElementById('panel').onclick = e => { const b = e.target.closest('button'); if (!b) return; G.audio.click(); if ('c' in b.dataset) { G.charakter.set(+b.dataset.c); if (G.imMenu) G.modus(false); else ui.close(); return G.toast(`Charakter: ${G.charakter.name}`, 'good'); } ui.close(); }; };
}
