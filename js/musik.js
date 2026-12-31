// Musik: Titelbild, Tag und Abend. Leise im Hintergrund, mit Pausen, und eigenem Schalter in den Einstellungen
{
  const A = G.audio, V = 1, W = { titel: .42, tag: .24, abend: .26 }, PAUSE = { titel: [4, 8], tag: [70, 150], abend: [40, 90] };
  let an = true, el = null, g = null, art = null, ruhe = 0, ziel = 0, frei = false; try { an = localStorage.getItem('snowworks.musik') !== '0'; } catch { }
  const still = () => document.hidden || !an || !A.isOn() || !!G.filmAus || G.fast;
  const soll = () => G.title ? 'titel' : G.stubeS?.drin || (G.U?.uNight?.value || 0) > .45 ? 'abend' : 'tag';
  const laut = (v, k = .6) => { if (ziel === v || !g) return; ziel = v; const c = A.knoten().c; g.gain.setTargetAtTime(v, c.currentTime, k); };
  const spiele = q => { art = q; ruhe = 0; el.src = `ton/m_${q}.mp3?v=${V}`; el.play().catch(() => { frei = false; art = null; }); };
  // Browser erlauben Musik erst nach einem Antippen
  const los = () => { if (frei || still()) return; A.start(); const K = A.knoten(); if (!K) return; if (!el) { el = new Audio(); el.preload = 'auto'; g = K.c.createGain(); g.gain.value = 0; K.c.createMediaElementSource(el).connect(g).connect(K.out); el.onended = () => { const [a, b] = PAUSE[art] || [30, 60]; ruhe = a + Math.random() * (b - a); }; el.onerror = () => { ruhe = 600; }; } frei = true; spiele(soll()); };
  for (const e of ['pointerup', 'touchend', 'keydown', 'click']) addEventListener(e, los, { capture: true, passive: true });
  setInterval(() => {
    if (!frei) return; const q = soll();
    if (still()) { laut(0, .15); if (!el.paused && (document.hidden || g.gain.value < .02)) el.pause(); return; }
    if (art !== q) { laut(0, .4); if (el.paused || g.gain.value < .015) spiele(q); return; }
    if (ruhe > 0) { if ((ruhe -= .5) <= 0) spiele(q); return; }
    if (el.paused && !el.ended) el.play().catch(() => { frei = false; });
    const o = G.apres?.offen?.() ? G.apres.ORT : null, p = G.player?.pos, bar = o && p && !G.title ? G.clamp((Math.hypot(o[0] - p.x, o[1] - p.z) - 25) / 40, 0, 1) : 1; // bei der Schirmbar spielt deren Musik
    laut(+(W[q] * bar * (!G.title && A.maschine() ? .55 : 1)).toFixed(2));
  }, 500);
  document.addEventListener('visibilitychange', () => { if (document.hidden) el?.pause(); });
  G.musik = { an: () => an, set: v => { an = v; try { localStorage.setItem('snowworks.musik', v ? '1' : '0'); } catch { } if (v) los(); }, stand: () => ({ art, spielt: !!el && !el.paused, zeit: el?.currentTime, ruhe, ziel, frei }) };
}
