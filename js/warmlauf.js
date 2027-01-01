// Warmlauf: Das Spiel lädt Formen, Bilder und Grafikprogramme erst in den Grafikchip, wenn sie das erste Mal im Blick sind.
// Im vollen Resort ruckelte es darum bei jedem Umschauen, bis alles einmal da war. Jetzt kommt die Umgebung gleich nach dem Start in kleinen Häppchen dran:
// Pro Bild werden ein paar Dinge gezeichnet, auch wenn sie gerade hinter dir stehen. Man sieht davon nichts
// Vor dem Spielstart: Beim Weiterspielen und im Freispiel läuft dieselbe Arbeit zuerst mit vollem Tempo hinter einem dunklen Bild (höchstens 10 Sekunden).
// Geht es schnell, sieht man nur kurz Dunkel, dann beginnt der Anflug. Erst wenn es länger als 2 Sekunden dauert, erscheinen Titel, Balken und «Berg wird vorbereitet».
// So stockt das Spiel am Anfang nicht mehr. Der Anflug wartet so lange. Bei einer neuen Karriere läuft die Arbeit leise hinter dem Intro-Film, ohne Ladebild.
// Mit ?test gibt es kein Ladebild (Bilder für Vergleiche), ausser mit ?vorb
{
  let Q = [], bis = 0, n = 0, zahl = 6, da = new WeakMap(), bilder = new WeakSet(); const an = [], WEIT = G.spar ? 150 : 900; let c;
  // Alles in der Nähe, was sichtbar ist und noch nicht dran war, das Nächste zuerst
  const neu = o => { const g = o.geometry, k = [].concat(o.material).map(x => x.uuid).join(); let s = da.get(g); if (!s) da.set(g, s = new Set()); if (s.has(k)) return false; s.add(k); return true; };
  // Bilder sind das Teuerste: höchstens zwei neue pro Bild
  const bilderVon = o => { const l = []; for (const m of [].concat(o.material)) for (const k of ['map', 'alphaMap', 'emissiveMap', 'lightMap', 'aoMap', 'normalMap', 'roughnessMap']) if (m?.[k] && !bilder.has(m[k].source)) l.push(m[k].source); return l; };
  const sammeln = () => { c ||= new THREE.Vector3(); const p = G.player.pos, l = Q;
    G.scene.traverseVisible(o => { if (!(o.isMesh || o.isSprite || o.isPoints || o.isLine) || !o.frustumCulled || !o.geometry) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); c.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); const d = Math.max(0, Math.hypot(c.x - p.x, c.z - p.z) - g.boundingSphere.radius); if (d < WEIT && neu(o)) l.push([d, o]); }); l.sort((a, b) => b[0] - a[0]); };
  // ---------- Vorbereiten hinter dem Ladebild
  const QS = new URLSearchParams(location.search), MAX = (+QS.get('vorb') || 10) * 1000 /* ?vorb=60: für Tests auf langsamen Rechnern länger warten */, SPAET = (+QS.get('spaet') || 2) * 1000 /* erst nach so langer Zeit erscheinen Titel und Balken, vorher ist das Bild nur dunkel */, MIN = 700 /* einmal gezeigt, bleiben sie mindestens so lange stehen: kein Aufblitzen */, $ = id => document.getElementById(id); let vorb = null, frei = 0; const zu = e => !!vorb && !vorb.leise || (e?.timeStamp || performance.now()) < frei; /* Ladebild steht, oder die Taste wurde gedrückt, als es noch stand: Solche Tasten kommen erst nach dem Rechnen an */
  { const c = document.createElement('style'); c.textContent = '#load.vorb{z-index:50;background:#050b18}' /* deckend und gleich dunkel wie der Anfang vom Anflug (nacht.css): Das Bild dahinter sieht man nicht */ + '#load.vorb i{transition:transform .35s linear}#load.vorb>*{transition:opacity .25s}#load.vorb.still>*{opacity:0}'; document.head.append(c); }
  const balken = p => { const b = $('bar'); if (b) b.style.transform = `scaleX(${p.toFixed(3)})`; };
  // Solange das Ladebild steht, gehen Tasten nicht ans Spiel (sonst öffnet sich dahinter ein Menü)
  const sperre = e => { if (!zu(e) || e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); }; addEventListener('keydown', sperre, true); addEventListener('keyup', sperre, true);
  const vorStart = () => { vorb = null; if (G.fast || G.spar > 1 || QS.has('test') && !QS.has('vorb')) return; const l = $('load'), film = !!$('introfilm');
    vorb = { t0: performance.now(), leise: film || !l || !$('loadT'), n: 0, k: 0, ges: 0, fertig: 0, leer: 0, p: .04, unt: 0, eis: false }; if (vorb.leise) return;
    $('loadT').textContent = 'Berg wird vorbereitet'; balken(.04); l.classList.add('vorb', 'still'); l.hidden = false;
    if (G.anflug?.an()) G.anflug.warte(true); else if (!G.ui.open && !G.freeze) { vorb.eis = true; G.freeze = G.paused = true; } };
  const vorEnde = () => { const w = vorb, t = performance.now(); vorb = null; G.schonzeit = t + 12000; bis = t + 15000; n = 0; zahl = 6; if (w.leise) return; frei = t + 350;
    const l = $('load'); l.hidden = true; l.classList.remove('vorb', 'still'); if (G.anflug?.an()) G.anflug.weiter(); else if (w.eis && !G.ui.open) G.freeze = G.paused = false; };
  const vorBild = dt => { const w = vorb, alt = performance.now() - w.t0;
    if (!w.leise) { if (w.n++ < 2) return; /* zuerst das dunkle Bild zeigen, dann rechnen */ if (!w.zeigt && alt > SPAET) { w.zeigt = performance.now(); $('load').classList.remove('still'); } G.anflug?.warte(!w.fern); /* zuerst mit der Kamera bei dir (was du im Spiel gleich siehst), am Schluss kurz vom Anfang des Flugs aus */ }
    // Sind Bilder der Innenräume inzwischen angekommen (flach.js), alles noch einmal ansehen: So kommen auch sie jetzt in den Grafikchip
    const unt = G.bildSpaeter?.unterwegs?.() || 0; if (w.unt && !unt) da = new WeakMap(); w.unt = unt;
    if (!Q.length || w.k++ % 8 === 7) { const v = Q.length; sammeln(); w.ges += Q.length - v; }
    const ziel = w.leise ? 28 : 90, bmax = w.leise ? 3 : 14; let b = 0, k = 0;
    for (; k < zahl && Q.length; k++) { const o = Q[Q.length - 1][1], l = bilderVon(o); if (b && b + l.length > bmax) break; b += l.length; for (const q of l) bilder.add(q); Q.pop(); if (o.frustumCulled) { o.frustumCulled = false; an.push(o); } }
    w.fertig += k; const t = performance.now(); try { f0(dt); } finally { for (const o of an) o.frustumCulled = true; an.length = 0; }
    const ms = performance.now() - t; zahl = ms > ziel * 1.4 ? Math.max(6, Math.floor(zahl * .6)) : ms < ziel * .7 ? Math.min(400, Math.ceil(zahl * 1.5) + 4) : zahl;
    w.leer = Q.length || unt ? 0 : w.leer + 1; if (!w.leise && !w.fern && w.leer >= 2 && G.anflug?.an()) { w.fern = true; w.leer = 0; } if (!w.leise) { w.p = Math.min(.97, Math.max(w.p, w.ges ? w.fertig / w.ges * .95 : 0, alt / MAX * .5)); balken(w.p); }
    if (w.leer >= 3 && (w.leise || w.fern || !G.anflug?.an()) && (!w.zeigt || performance.now() - w.zeigt >= MIN) || alt > (w.leise ? 60000 : MAX)) { if (!w.leise) balken(1); vorEnde(); } };
  const b0 = G.begin; G.begin = sv => { G.schonzeit = performance.now() + 14000; const r = b0(sv), t = performance.now(); G.schonzeit = t + 12000; bis = t + 20000; n = 0; zahl = 6; Q = []; da = new WeakMap(); bilder = new WeakSet(); vorStart(); return r; };
  const f0 = G.frame; G.frame = dt => {
    if (vorb) return vorBild(dt);
    if (!bis || G.title || G.spar > 1) return f0(dt); if (n++ % 15 === 1) sammeln(); for (let i = 0, b = 0; i < zahl && Q.length; i++) { const o = Q[Q.length - 1][1], l = bilderVon(o); if (b && b + l.length > 2) break; b += l.length; for (const s of l) bilder.add(s); Q.pop(); if (o.frustumCulled) { o.frustumCulled = false; an.push(o); } }
    const t = performance.now(); try { f0(dt); } finally { for (const o of an) o.frustumCulled = true; an.length = 0; } const e = performance.now(), ms = e - t; zahl = ms > 16 ? Math.max(3, zahl - 2) : Math.min(16, zahl + 1); if (e > bis && !Q.length) { bis = 0; da = new WeakMap(); } };
  G.warmlauf = { offen: () => Q.length, sammeln, vorb: () => vorb && { leise: vorb.leise, fertig: vorb.fertig, ges: vorb.ges, p: vorb.p, zeigt: !!vorb.zeigt }, decke: zu /* das Ladebild steht: keine Eingaben ans Spiel */ };
}
