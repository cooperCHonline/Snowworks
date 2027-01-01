// Koop-Event «Skirennen»: Zusammen einen Lauf ausstecken, dann fährt jeder gegen die Uhr. Die beste Zeit gewinnt.
// Angedockt über G.koop.event (Andockstelle in js/koop.js). Solange dieses Event nicht läuft, tut die Datei nichts.
//
// Ablauf:
// 1. «bau», Lauf ausstecken (knapp 3 Minuten oder bis alle fertig sind): Alle stehen oben am Start auf Ski und fahren die Piste hinunter.
//    Wo ein Tor stehen soll: E bzw. der grosse gelbe Knopf «Tor setzen». Fehlen am Ende Tore, stecken die Helfer (der Gastgeber) den Rest.
// 2. «nacht» (7 Sekunden), dann «wett», das Rennen (3½ Minuten echte Zeit): Jeder fährt für sich, so oft er will. «Zum Start» stellt dich an den Start.
//    Die Uhr läuft ab der Startlinie und stoppt im Ziel. Ein verpasstes Tor gibt 2 Sekunden Strafe. Die beste Zeit zählt.
// 3. «schluss»: Rangliste bei allen.
//
// Gemeinsamer Stand in raum().x, nur der Gastgeber schreibt:
//   t:  Tore von oben nach unten, je [Lage auf der Piste in dm, seitlich in dm, Platz des Spielers (4 = Helfer), laufende Nummer]
//   fe: Plätze der Spieler, die fertig gesteckt haben      z: { id: [beste Zeit in ms, verpasste Tore dabei, Fahrten, letzte Zeit] }
//   r:  Rest der Rennzeit in Sekunden      h: von den Helfern gesteckte Tore      e: 1 = vorbei
// Die anderen melden mit sende(): { t: 'tor', s, o } | { t: 'weg' } | { t: 'fertig', v } | { t: 'los' } | { t: 'ab' } | { t: 'zeit', z, f, w }
// Seine Zeit misst jedes Gerät selber (in Spielzeit, wie die Physik). Der Gastgeber prüft nur den Zahlenbereich und führt die Rangliste.
{
  const I = G.koop.innen, P = G.player, ui = G.ui, touch = I.touch, $ = id => document.getElementById(id);
  const PISTE = 2 /* «Mitte» bei der Sesselbahn: gut 300 m, endet beim Dorf. Dieselbe Strecke nimmt das Rennen in der Karriere */, S0 = 26 /* Startlinie, Meter ab Pistenanfang */, ENDE = 38 /* Ziel: so weit vor dem Pistenende, damit man ausfahren kann */;
  const MIN = 6, MAX = 16, ABST = 14 /* Meter zwischen zwei Toren */, RAND = 16 /* Meter Abstand zu Start und Ziel */, SEITE = 3.6 /* so weit neben der Pistenmitte darf ein Tor stehen */, HALB = 3.1 /* halbe Torbreite, wie in der Karriere */;
  const STRAFE = 2 /* Sekunden pro verpasstem Tor */, DAUER = 210 /* Sekunden Rennzeit */, NACH = 45 /* so lange darf eine angefangene Fahrt nach Ablauf noch dauern */, HELFER = 4, SCHNELL = 6000 /* ms: schneller geht die Strecke nicht */;
  const zahl = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi, ganz = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  const R = () => I.raum(), an = () => { const r = R(); return !!(G.koopEv && r && r.ev === 'rennen' && r.st === 'spiel'); }, X = () => an() && R().x || null;
  const piste = () => G.pistes[PISTE], S1 = () => piste().len - ENDE, ort = (s, o = 0) => piste().at(s, o) /* [x, z, Richtung x, Richtung z] */;
  let st_ = null, zi_ = null; const START = () => st_ ||= ort(S0), ZIEL = () => zi_ ||= ort(S1());
  // Wo liegt ein Punkt auf dem Lauf? [Meter ab Pistenanfang, Meter neben der Mitte]. Gleich gerechnet wie G.lineAt, auf allen Geräten dasselbe
  const lage = (x, z) => { const L = piste().line; let b = 0, m = 1e9; for (let i = 0; i < L.length; i++) { const d = (L[i][0] - x) ** 2 + (L[i][1] - z) ** 2; if (d < m) { m = d; b = i; } }
    let s = b, o = 0, nah = 1e9; for (const i of [b - 1, b]) { if (i < 0 || i > L.length - 2) continue; const a = L[i], c = L[i + 1], dx = c[0] - a[0], dz = c[1] - a[1], l2 = dx * dx + dz * dz || 1, t = G.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1), qx = a[0] + dx * t, qz = a[1] + dz * t, d = Math.hypot(x - qx, z - qz);
      if (d < nah) { nah = d; s = i + t; const l = Math.sqrt(l2); o = ((z - qz) * dx - (x - qx) * dz) / l; } } return [s, o]; };
  const platz = id => { const s = R()?.sp.find(s => s.id === id); return s ? s.f | 0 : -1; }, meinPlatz = () => platz(I.ich);
  const zeit = ms => { const h = Math.round(ms / 10); return `${Math.floor(h / 6000)}:${String(Math.floor(h / 100) % 60).padStart(2, '0')}.${String(h % 100).padStart(2, '0')}`; };
  const minSek = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const melde = d => I.wirt() ? tat(I.ich, d) : I.sende(d);

  // ---------- Gastgeber: Er entscheidet über Tore, Fertig-Meldungen und Zeiten
  let nr = 1, t0 = 0, teilT = 0, teilZ = 0; const unterwegs = {};
  const teile = () => { pflege(); const t = performance.now(); if (t - teilT >= 340) { teilT = t; I.teilen(); } else if (!teilZ) teilZ = setTimeout(() => { teilZ = 0; teilT = performance.now(); if (I.wirt() && an()) I.teilen(); }, 350); };
  const proKopf = () => Math.ceil(MAX / Math.max(1, R()?.sp.length || 1)) + 1; // damit nicht einer alle Tore setzt
  // Darf an dieser Lage ein Tor hin? '' = ja, sonst der Grund. Das Gerät des Spielers und der Gastgeber rechnen gleich
  const grund = (s, f) => { const x = X(); if (!x) return 'weg'; if (s < S0 + RAND) return 'oben'; if (s > S1() - RAND) return 'unten'; if (x.t.length >= MAX) return 'voll'; if (x.t.some(g => Math.abs(g[0] / 10 - s) < ABST)) return 'nah'; if (x.t.filter(g => g[2] === f).length >= proKopf()) return 'genug'; return ''; };
  // Zu wenig Tore? Die Helfer stecken den Rest: ohne Tore gleichmässig verteilt, sonst immer in die grösste Lücke, abwechselnd links und rechts
  const helfen = () => { const x = X(); if (!x) return 0; const a = S0 + RAND, b = S1() - RAND; let n = 0;
    if (!x.t.length) { for (let k = 0; k < MIN; k++) x.t.push([Math.round((a + (b - a) * (k + .5) / MIN) * 10), k % 2 ? 26 : -26, HELFER, nr++]); return MIN; }
    while (x.t.length < MIN) { const A = [S0, ...x.t.map(g => g[0] / 10), S1()]; let k = 0; for (let i = 1; i < A.length - 1; i++) if (A[i + 1] - A[i] > A[k + 1] - A[k]) k = i; const vor = x.t[k - 1]; x.t.push([Math.round(G.clamp((A[k] + A[k + 1]) / 2, a, b) * 10), vor && vor[1] < 0 ? 26 : -26, HELFER, nr++]); x.t.sort((p, q) => p[0] - q[0]); n++; } x.t.forEach((g, i) => { if (g[2] === HELFER) g[1] = x.t[i - 1]?.[1] < 0 ? 26 : -26; }); return n; };
  const tat = (von, d) => { const r = R(), x = X(); if (!I.wirt() || !x || !d || typeof d !== 'object' || von === '__proto__') return; const f = platz(von); if (f < 0) return;
    if (r.ph === 'bau') {
      if (d.t === 'tor') { if (!zahl(d.s, 0, 5000) || !zahl(d.o, -60, 60) || grund(d.s, f)) return; x.t.push([Math.round(d.s * 10), Math.round(G.clamp(d.o, -SEITE, SEITE) * 10), f, nr++]); x.t.sort((p, q) => p[0] - q[0]); return teile(); }
      if (d.t === 'weg') { let b = null; for (const g of x.t) if (g[2] === f && (!b || g[3] > b[3])) b = g; if (!b) return; x.t = x.t.filter(g => g !== b); return teile(); }
      if (d.t === 'fertig') { const v = !!d.v; if (v === x.fe.includes(f)) return; x.fe = v ? [...x.fe, f] : x.fe.filter(q => q !== f); return teile(); }
      return; }
    if (r.ph !== 'wett') return;
    if (d.t === 'los') { unterwegs[von] = performance.now(); return; } if (d.t === 'ab') { delete unterwegs[von]; return; }
    if (d.t === 'zeit') { if (!ganz(d.z, 1, 300000) || !ganz(d.f, 0, x.t.length) || d.z < SCHNELL + d.f * STRAFE * 1000) return; const e = x.z[von] ||= [0, 0, 0, 0], besser = !e[0] || d.z < e[0];
      if (d.w) { /* wiederholt, weil die erste Meldung nicht ankam */ if (!besser) return; if (!e[2]) e[2] = 1; } else { e[2] = Math.min(99, e[2] + 1); delete unterwegs[von]; } e[3] = d.z; if (besser) { e[0] = d.z; e[1] = d.f; } teile(); } };

  // ---------- Tore, Start und Ziel: dieselben Modelle wie beim Skirennen in der Karriere (auftrag_rennen.js)
  let torKey = null, TORE = [], M = null, mKey = null, BOG = null;
  const tore = () => { const x = X(), k = x ? JSON.stringify(x.t.map(g => [g[0], g[1]])) : ''; if (k !== torKey) { torKey = k; TORE = x ? x.t.map(g => ort(g[0] / 10, g[1] / 10)) : []; } return TORE; };
  const tuch = (t, c) => { const k = document.createElement('canvas'); k.width = 512; k.height = 96; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 512, 96); x.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(20 + i * 22, 14); x.lineTo(34 + i * 22, 14); x.lineTo(20 + i * 22, 82); x.lineTo(6 + i * 22, 82); x.fill(); x.beginPath(); x.moveTo(492 - i * 22, 14); x.lineTo(478 - i * 22, 14); x.lineTo(492 - i * 22, 82); x.lineTo(506 - i * 22, 82); x.fill(); }
    x.font = 'italic 800 74px "Barlow Condensed","Arial Narrow",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 256, 51); const q = new THREE.CanvasTexture(k); q.colorSpace = THREE.SRGBColorSpace; q.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: q, roughness: .8, side: THREE.DoubleSide }); };
  const bogen = (g, [x, z, dx, dz], t, c) => { const y = G.surf(x, z), B = new G.MBuilder(), h = new THREE.Group(); B.use('lack'); for (const s of [-1, 1]) B.cyl(c === '#c3161c' ? 0xc3161c : 0x1b4f9c, .075, .085, 3.7, s * 3.4, 1.6, 0, 0, 0, 0, 14).cyl(0xf4f4f2, .078, .080, .5, s * 3.4, 2.2, 0, 0, 0, 0, 14); B.use('metall').cyl(0x8f979e, .03, .03, 6.8, 0, 3.35, 0, 0, 0, Math.PI / 2, 10); h.add(B.mesh(G.mat.klein));
    for (const r of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, .86), tuch(t, c)); m.position.set(0, 2.92, r ? -.02 : .02); m.rotation.y = r; h.add(m); } h.position.set(x, y, z); h.rotation.y = Math.atan2(-dx, -dz); g.add(h); };
  const bogenBauen = () => { if (BOG) return; BOG = new THREE.Group(); bogen(BOG, START(), 'START', '#1b4f9c'); bogen(BOG, ZIEL(), 'ZIEL', '#c3161c'); G.scene.add(BOG); };
  const bauen = () => { const T = tore(); if (mKey === torKey) return; mKey = torKey; if (M) { G.scene.remove(M); M.traverse(o => { o.geometry?.dispose(); }); M = null; } if (!T.length) return;
    const B = new G.MBuilder(), F = [0xd01f1c, 0x1f5fb8]; T.forEach(([x, z, dx, dz], i) => { const c = F[i % 2]; for (const s of [-1, 1]) { const px = x + dz * s * HALB, pz = z - dx * s * HALB, y = G.surf(px, pz); B.push(px, y, pz, Math.atan2(-dx, -dz)); B.use('lack'); for (const e of [-.36, .36]) B.cyl(c, .017, .019, 1.95, e, .85, 0, 0, 0, 0, 8); B.use('matt').rbox(c, .70, .62, .012, 0, 1.36, 0, .004); B.pop(); } });
    M = new THREE.Group(); const m = B.mesh(G.mat.shiny); m.frustumCulled = false; M.add(m); G.scene.add(M); };

  // ---------- Anzeigen: die eigene Zeit oben in der Mitte, grosse Ansage, zwei Knöpfe
  const css = document.createElement('style'); css.textContent = `#rnZ{position:fixed;left:50%;top:84px;transform:translateX(-50%);z-index:6;display:flex;align-items:center;gap:14px;padding:7px 18px 6px;background:#0b1728e6;border-bottom:3px solid #ffc933;color:#dfe8f3;font:600 15px/1.1 Barlow,Arial,sans-serif;pointer-events:none;white-space:nowrap}#rnZ[hidden]{display:none}
#rnZ b{font:700 34px/1 "Barlow Condensed","Arial Narrow",Arial,sans-serif;color:#fff;font-variant-numeric:tabular-nums;min-width:3.4em;text-align:center}#rnZ span{min-width:4.4em}#rnZ span:first-child{text-align:right}#rnZ span:empty{display:none}#rnZ.s span:last-child{color:#ff9b82}#rnZ.z b{color:#ffc933}
@media(max-height:480px),(max-width:620px){#rnZ{gap:9px;padding:5px 11px 4px;font-size:12.5px;border-bottom-width:2px}#rnZ b{font-size:23px}#rnZ span{min-width:3.9em}}
body.klein #rnZ{top:max(8px,env(safe-area-inset-top))}@media(orientation:portrait){body.klein #rnZ{top:calc(max(8px,env(safe-area-inset-top)) + 54px)}}body.klein[data-rnz] #toasts{margin-top:40px}#modal.arbeit #panel.arbeit header.rnK h2{flex:none}
#rnB{position:fixed;left:50%;top:24%;transform:translateX(-50%);z-index:8;pointer-events:none;text-align:center;color:#fff;background:#0b1728e6;padding:12px 26px 13px;border-bottom:4px solid #ffc933;max-width:92vw;transition:opacity .4s}#rnB b{display:block;font:700 clamp(28px,6.4vh,56px)/1 "Barlow Condensed","Arial Narrow",Arial,sans-serif;text-transform:uppercase;letter-spacing:.02em}#rnB.g b{color:#ffc933}#rnB span{display:block;margin-top:5px;font:600 clamp(14px,2.3vh,19px)/1.2 Barlow,Arial,sans-serif;color:#dfe8f3}#rnB[hidden]{display:none}
body.klein:not([data-fz]) #dock.kn #tools #tRnS,body.klein:not([data-fz]) #dock.kn #tools #tRnW{position:absolute;bottom:0;right:calc(var(--k) + var(--l))}body.klein:not([data-fz]) #dock.kn #tools #tRnW{right:calc(var(--k)*2 + var(--l)*2)}`; document.head.append(css);
  const uhrEl = document.createElement('div'); uhrEl.id = 'rnZ'; uhrEl.hidden = true; uhrEl.setAttribute('aria-hidden', 'true'); uhrEl.innerHTML = '<span></span><b></b><span></span>'; document.body.append(uhrEl);
  const ansage = (gross, klein, gelb) => { let e = $('rnB'); if (!e) { e = document.createElement('div'); e.id = 'rnB'; e.setAttribute('role', 'status'); document.body.append(e); } e.textContent = ''; const b = document.createElement('b'), t = document.createElement('span'); b.textContent = gross; t.textContent = klein; e.append(b, t); e.className = gelb ? 'g' : ''; e.hidden = false; e.style.opacity = 1;
    clearTimeout(ansage.t); ansage.t = setTimeout(() => { e.style.opacity = 0; ansage.t = setTimeout(() => { e.hidden = true; }, 450); }, gelb ? 4200 : 2800); };
  const knopf = (id, taste, sym, text, fn) => { const b = document.createElement('button'); b.id = id; b.hidden = true; b.innerHTML = `<kbd>${taste}</kbd>${G.symbol?.(sym) || ''}<span>${text}</span>`; b.addEventListener('click', e => { try { G.audio.start(); } catch { } fn(); e.currentTarget.blur(); }); $('tools')?.append(b); return b; };

  // ---------- Dieses Gerät: meine Fahrt
  let lauf = null /* { t: Sekunden seit der Startlinie, tor: nächstes Tor, fehl: verpasste Tore } */, scharf = false /* am Start bereit: Die Uhr läuft, sobald du über die Startlinie fährst */;
  let lx, lz, dtVor = 0, meinBest = 0, meinFehl = 0, meldT = 0, zeig = null /* letzte Zeit, bleibt ein paar Sekunden stehen */, tippT = 0, setzT = 0;
  const rest = () => { const r = R(), x = X(); if (!x) return 0; if (r.ph === 'bau') return Math.max(0, (I.karte().bis - I.uhr()) * I.karte().std / 1000); if (r.ph !== 'wett') return 0;
    return Math.max(0, I.wirt() ? t0 ? DAUER - (performance.now() - t0) / 1000 : DAUER : x.r - (performance.now() - (x.T || performance.now())) / 1000); };
  const rang = () => { const r = R(), x = X(); if (!x) return []; return r.sp.map(s => s.id).concat(Object.keys(x.z).filter(id => !I.mitglied(id))).map(id => { const e = x.z[id]; return { id, n: I.namen[id] || r.sp.find(s => s.id === id)?.n || 'Gast', t: e?.[0] || 0, f: e?.[1] || 0, l: e?.[2] || 0 }; }).sort((a, b) => (a.t || 1e9) - (b.t || 1e9) || a.f - b.f); };
  const zumStart = () => { const r = R(); if (!an()) return; const n = Math.max(1, r.sp.length), i = Math.max(0, r.sp.findIndex(s => s.id === I.ich)), a = ort(S0 - 7, (i - (n - 1) / 2) * 2.1), yaw = Math.atan2(a[2], a[3]);
    try { G.zuFuss(a[0], a[1], yaw); if (P.mode === 'walk') G.toggleSki(); if (P.mode !== 'ski') { P.tool = 'hand'; P.mode = 'ski'; } const S = P.sk; if (S) { S.st = null; S.sturz = S.pkt = S.lade = 0; S.vx = S.vz = S.vf = 0; } P.v = P.air = P.steer = 0; P.md = yaw; P.gl = P.bodY = undefined; ui.tools(); G.kamera?.sofort?.(); } catch (e) { console.warn('Koop rennen', e); }
    lauf = null; lx = undefined; zeig = null; scharf = r.ph === 'wett' && rest() > 0; };
  const zumStartTat = () => { const r = R(); if (!an() || G.paused || r.ph === 'nacht') return; if (r.ph === 'wett' && rest() <= 0) { G.audio.bad?.(); return G.toast('Die Rennzeit ist um. Gleich kommt die Rangliste.'); } if (lauf) melde({ t: 'ab' }); zumStart(); G.audio.click?.(); ui.tasks(true); };
  const WARUM = { oben: 'Zu nah am Start. Fahr ein Stück hinunter.', unten: 'Zu nah am Ziel. Das letzte Tor steht weiter oben.', nah: `Hier steht schon ein Tor. Es braucht ${ABST} Meter Abstand.`, voll: `Es stehen schon ${MAX} Tore. Mehr geht nicht.`, genug: 'Du hast schon viele Tore gesetzt. Lass den anderen auch welche.' };
  const SCHILD = { '': 'Tor setzen', oben: 'Tor setzen: weiter unten', unten: 'Tor setzen: weiter oben', nah: 'Zu nah am nächsten Tor', voll: `Alle ${MAX} Tore stehen`, genug: 'Du hast genug Tore' };
  const torTat = () => { const x = X(); if (!x || R().ph !== 'bau') return; const [s, o] = lage(P.pos.x, P.pos.z), g = grund(s, meinPlatz()); if (g) { G.audio.bad?.(); return G.toast(WARUM[g] || 'Hier geht es nicht.', 'bad'); } const t = performance.now(); if (t - setzT < 500) return; setzT = t; G.audio.knock?.(); melde({ t: 'tor', s: +s.toFixed(1), o: +G.clamp(o, -SEITE, SEITE).toFixed(1) }); };
  const wegTat = () => { const x = X(); if (!x || R().ph !== 'bau' || G.paused) return; if (!x.t.some(g => g[2] === meinPlatz())) { G.audio.bad?.(); return G.toast('Von dir steht kein Tor.'); } G.audio.click?.(); melde({ t: 'weg' }); };
  const fertigTat = () => { const x = X(); if (!x || R().ph !== 'bau') return; melde({ t: 'fertig', v: x.fe.includes(meinPlatz()) ? 0 : 1 }); };
  // Fährt die Strecke a nach b über die Linie bei q? Gibt [Anteil der Strecke bis zur Linie, Abstand von der Mitte] zurück
  const quer = (q, ax, az, bx, bz) => { const a = (ax - q[0]) * q[2] + (az - q[1]) * q[3], b = (bx - q[0]) * q[2] + (bz - q[1]) * q[3]; if (!(a < 0 && b >= 0)) return null; const f = -a / (b - a), cx = ax + (bx - ax) * f, cz = az + (bz - az) * f; return [f, Math.abs((cx - q[0]) * q[3] - (cz - q[1]) * q[2])]; };
  const tipp = t => { const j = performance.now(); if (j - tippT < 8000) return; tippT = j; G.toast(t); };
  const abbruch = t => { lauf = null; melde({ t: 'ab' }); if (t) G.toast(t, 'bad'); ui.tasks(true); };
  const imZiel = t => { const fehl = lauf.fehl, ms = Math.round(t * 1000) + fehl * STRAFE * 1000, neu = !meinBest || ms < meinBest; lauf = null; if (neu) { meinBest = ms; meinFehl = fehl; } zeig = { ms, fehl, neu, bis: performance.now() + 7000 }; meldT = performance.now(); melde({ t: 'zeit', z: ms, f: fehl });
    try { G.audio.done?.(); } catch { } ansage(neu ? 'Bestzeit!' : 'Im Ziel', `${zeit(ms)}${fehl ? ` mit ${fehl * STRAFE} s Strafe` : ''}${neu ? '' : ` · deine Bestzeit ${zeit(meinBest)}`}`, neu); ui.tasks(true); };
  const rennTick = (px, pz, da) => { if (G.paused) return; const T = TORE;
    if (!lauf) { if (scharf) { if (rest() <= 0 || P.veh[P.mode] || P.mode === 'ride' || P.mode === 'wait') scharf = false; else { const s = lage(px, pz)[0]; if (s < S0 - 9.5) { scharf = false; tipp(`Von so weit oben gilt die Zeit nicht. ${touch ? 'Tipp auf «Zum Start».' : 'Drück N: zum Start.'}`); } else if (s > S0 + 8) { scharf = false; tipp(`Du bist am Starttor vorbeigefahren. ${touch ? 'Tipp auf «Zum Start».' : 'Drück N: zum Start.'}`); } } }
      if (P.mode !== 'ski' || lx === undefined) return; const k = quer(START(), lx, lz, px, pz); if (!k || k[1] > 12) return; if (!scharf) { if (rest() > 0) tipp(`Die Uhr läuft nur, wenn du vom Start kommst. ${touch ? 'Tipp auf «Zum Start».' : 'Drück N: zum Start.'}`); return; }
      scharf = false; zeig = null; lauf = { t: da * (1 - k[0]), tor: 0, fehl: 0 }; melde({ t: 'los' }); try { G.audio.bell?.(1); } catch { } ui.tasks(true); return; }
    if (P.mode !== 'ski') return abbruch('Fahrt abgebrochen. Die Zeit zählt nur auf Ski.'); lauf.t += da; if (lx === undefined) return;
    for (let q = T[lauf.tor]; q; q = T[lauf.tor]) { const k = quer(q, lx, lz, px, pz); if (!k || k[1] > 40) break; if (k[1] > HALB + .35) { lauf.fehl++; G.audio.bad?.(); G.toast(`Tor verpasst: ${STRAFE} Sekunden Strafe`, 'bad'); } else try { G.audio.klapp ? G.audio.klapp() : G.audio.click(); } catch { } lauf.tor++; }
    const k = quer(ZIEL(), lx, lz, px, pz); if (k && k[1] < 10) { lauf.fehl += T.length - lauf.tor; return imZiel(lauf.t - da * (1 - k[0])); }
    if (lauf.t > 150 || lage(px, pz)[0] > S1() + 30) abbruch('Das Ziel hast du verpasst. Die Fahrt zählt nicht.'); };
  const setz = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  const uhrZeigen = () => { let a = '', b = '', c = '', art = ''; if (an() && R().ph === 'wett' && !ui.open && !G.imMenu) { const n = TORE.length; if (lauf) { a = lauf.tor < n ? `Tor ${lauf.tor + 1}/${n}` : 'Ziel'; b = zeit(lauf.t * 1000); c = lauf.fehl ? `+${lauf.fehl * STRAFE} s` : ''; art = lauf.fehl ? 's' : ''; } else if (zeig && performance.now() < zeig.bis) { a = zeig.neu ? 'Bestzeit' : 'Im Ziel'; b = zeit(zeig.ms); c = zeig.fehl ? `+${zeig.fehl * STRAFE} s dabei` : ''; art = zeig.fehl ? 'z s' : 'z'; } else if (scharf) { a = 'Bereit'; b = zeit(0); } }
    if (uhrEl.hidden !== !b) { uhrEl.hidden = !b; document.body.toggleAttribute('data-rnz', !!b); } if (!b) return; const [e1, e2, e3] = uhrEl.children; setz(e1, a); setz(e2, b); setz(e3, c); if (uhrEl.className !== art) uhrEl.className = art; };

  // ---------- Handlung am grossen Knopf (E): im Lauf ein Tor setzen, im Rennen zum Start
  const g0 = G.gipfelAktion; G.gipfelAktion = add => { g0(add); try { const x = X(); if (!x) return; const r = R(), p = P.pos;
      if (r.ph === 'bau') { const [s, o] = lage(p.x, p.z); if (Math.abs(o) > 11 || s < S0 - 12 || s > S1() + 6) return; add(p.x, p.z, 1, SCHILD[grund(s, meinPlatz())] || 'Tor setzen', torTat, { pr: -6 }); }
      else if (r.ph === 'wett' && !lauf && !scharf && rest() > 0) add(p.x, p.z, 1, meinBest ? 'Nochmal: zum Start' : 'Zum Start', zumStartTat, { pr: -6 }); } catch (e) { console.warn('Koop rennen', e); } };
  // Der grosse Knopf bekommt ein passendes Symbol (knoepfe.js kennt nur die Handlungen des Spiels)
  const TORSYM = '<i class="sym" data-k="rnTor"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M6 4.500h12v7.500H6z"/><path class="k" d="M6 3v18.500M18 3v18.500"/></svg></i>';
  if ($('act') && window.MutationObserver) new MutationObserver(() => { if (!X()) return; const l = $('actT')?.textContent || '', i = $('act').querySelector('.sym'), k = /^(Tor setzen|Zu nah am|Alle \d+ Tore|Du hast genug)/.test(l) ? 'rnTor' : /um Start$/.test(l) ? 'drehen' : ''; if (k && i && i.dataset.k !== k) i.outerHTML = k === 'rnTor' ? TORSYM : G.symbol(k); }).observe($('act'), { childList: true, subtree: true, characterData: true });
  const kS = knopf('tRnS', 'N', 'drehen', 'Zum Start', zumStartTat), kW = knopf('tRnW', 'X', 'weg', 'Tor weg', wegTat);
  const k0 = G.onKey; G.onKey = c => { if ((c === 'KeyN' || c === 'KeyX') && an() && !G.title && !ui.open && !G.imMenu && !G.setz?.on) { if (c === 'KeyN') return zumStartTat(); if (R().ph === 'bau' && !P.veh[P.mode]) return wegTat(); } return k0(c); };
  const ao = G.aufgabenOrte; G.aufgabenOrte = () => { const o = ao(); try { if (X() && R().ph !== 'nacht') o.push([START()[0], START()[1], 'Start', 'go'], [ZIEL()[0], ZIEL()[1], 'Ziel', '']); } catch { } return o; };

  // ---------- Pflege, fünfmal pro Sekunde und auch bei offenem Fenster: Tore nachführen, Neues melden, Knöpfe, Fenster
  let gesehen = null, zAlt = {}, fKey = '';
  const fSig = () => { const r = R(), x = X(); return x ? JSON.stringify([r.ph, x.t.length, x.t.filter(g => g[2] === meinPlatz()).length, x.fe, x.z, x.e, r.sp.map(s => s.id)]) : ''; };
  const schild = () => { const w = R()?.ph !== 'bau', b = $('bBau'), h = $('hinweis'); if (b) b.textContent = w ? 'Rangliste' : 'Event'; else if (h) h.innerHTML = `<kbd>J</kbd>${w ? 'Rangliste' : 'Event'}<kbd class="z">Enter</kbd>Chat<kbd class="z">Esc</kbd>Menü`; };
  const pflege = () => { const x = X(), r = R(); if (!x) { if (!kS.hidden) kS.hidden = kW.hidden = true; uhrZeigen(); return; }
    try { bauen(); } catch (e) { console.warn('Koop rennen', e); }
    { const S = new Set(x.t.map(g => g[3])); if (gesehen && r.ph === 'bau') for (const g of x.t) if (!gesehen.has(g[3])) { const q = ort(g[0] / 10, g[1] / 10); if (Math.hypot(q[0] - P.pos.x, q[1] - P.pos.z) < 90) try { G.puff(q[0], G.surf(q[0], q[1]) + .3, q[1], 8, .8); } catch { } } gesehen = S; }
    for (const id in x.z) { const e = x.z[id], a = zAlt[id]; if (id !== I.ich && r.ph === 'wett' && (!a || a[2] !== e[2])) G.toast(`${I.namen[id] || 'Gast'} ist im Ziel: ${zeit(e[3])}${e[3] === e[0] && rang()[0]?.id === id ? '. Das ist die schnellste Zeit!' : ''}`); zAlt[id] = [e[0], e[1], e[2], e[3]]; }
    // Kam meine beste Zeit beim Gastgeber nicht an, melde ich sie nochmals
    if (!I.wirt() && r.ph === 'wett' && meinBest && performance.now() - meldT > 2500 && !(x.z[I.ich]?.[0] <= meinBest)) { meldT = performance.now(); I.sende({ t: 'zeit', z: meinBest, f: meinFehl, w: 1 }); }
    const frei = !G.title && !P.veh[P.mode] && !G.setz?.on && !G.park?.on, s = !(frei && r.ph !== 'nacht'), w = !(frei && r.ph === 'bau'); if (kS.hidden !== s) kS.hidden = s; if (kW.hidden !== w) kW.hidden = w;
    uhrZeigen(); if (ui.open === 'arbeit' && $('panel')?.querySelector('[data-rn]')) { if (fSig() !== fKey) G.koop.fenster(); else { const e = $('rnRest'); if (e) setz(e, minSek(rest())); } } };
  setInterval(() => { try { pflege(); } catch (e) { console.warn('Koop rennen', e); } }, 200);

  const pv = {}, V = (k, q, h = 0) => (pv[k] ||= new THREE.Vector3()).set(q[0], G.surf(q[0], q[1]) + h, q[1]);
  const EV = {
    karte: { n: 'Skirennen', kurz: 'Ausstecken und gegen die Uhr', bau: 'Steckt zusammen einen Lauf aus: Fahrt vom Start hinunter und setzt Tore.', von: 16, bis: 17, std: 165000 /* ms für eine Spielstunde: Ausstecken dauert höchstens 2¾ Minuten */, los: 'Ihr habt knapp 3 Minuten, dann kommt das Rennen.', ohneBett: 1,
      regeln: ['Ihr steht oben am Start auf Ski. Fahrt hinunter und steckt zusammen den Lauf aus.', `Wo ein Tor stehen soll: ${touch ? 'Tipp auf «Tor setzen»' : 'Drück E'}. Es braucht mindestens ${MIN} Tore.`, `Das dauert knapp 3 Minuten. Früher fertig? Sagt es im Event-Fenster (${touch ? 'gelber Haken oben rechts' : 'Taste J'}).`,
        `Dann läuft das Rennen 3½ Minuten. ${touch ? '«Zum Start»' : 'Die Taste N'} stellt dich an den Start.`, `Die Uhr läuft ab dem Starttor bis ins Ziel. Ein verpasstes Tor gibt ${STRAFE} Sekunden Strafe.`, 'Fahr, so oft du willst. Die beste Zeit gewinnt.'] },
    // Gast: Stand vom Gastgeber prüfen
    lies(x) { if (!x || typeof x !== 'object' || !Array.isArray(x.t) || x.t.length > MAX) return null; const t = []; for (const g of x.t) { if (!Array.isArray(g) || !ganz(g[0], 0, 50000) || !ganz(g[1], -100, 100) || !ganz(g[2], 0, HELFER) || !ganz(g[3], 0, 1e6)) return null; t.push([g[0], g[1], g[2], g[3]]); } t.sort((a, b) => a[0] - b[0]);
      const z = {}; if (x.z && typeof x.z === 'object') for (const id of Object.keys(x.z).slice(0, 8)) { const a = x.z[id]; if (id === '__proto__' || id.length > 12 || !Array.isArray(a) || !ganz(a[0], 1, 300000)) continue; z[id] = [a[0], ganz(a[1], 0, MAX) ? a[1] : 0, ganz(a[2], 1, 99) ? a[2] : 1, ganz(a[3], 1, 300000) ? a[3] : a[0]]; }
      return { t, fe: Array.isArray(x.fe) ? x.fe.filter(f => ganz(f, 0, 3)).slice(0, 4) : [], z, r: zahl(x.r, 0, 3600) ? x.r : 0, h: ganz(x.h, 0, MAX) ? x.h : 0, e: x.e ? 1 : 0, T: performance.now() /* wann dieser Stand ankam: für den Rest der Rennzeit */ }; },
    wirtPhase(p) { const r = R(); if (p === 'bau') { nr = 1; t0 = 0; for (const k in unterwegs) delete unterwegs[k]; r.x = { t: [], fe: [], z: {}, r: DAUER, h: 0, e: 0 }; return; } const x = r.x; if (!x) return;
      if (p === 'nacht') { x.h = helfen(); x.fe = []; } if (p === 'wett') { if (x.t.length < MIN) x.h += helfen(); t0 = performance.now(); x.r = DAUER; x.z = {}; for (const k in unterwegs) delete unterwegs[k]; } if (p === 'schluss') { x.r = 0; x.e = 1; } },
    wirt() { const r = R(), x = X(); if (!x) return; const t = performance.now();
      if (r.ph === 'bau') { if (r.sp.every(s => x.fe.includes(s.f | 0)) || I.uhr() >= I.karte().bis - 1e-4) I.phase('nacht'); return; } if (r.ph !== 'wett') return;
      if (!t0) t0 = t; const re = DAUER - (t - t0) / 1000, alt = x.r; x.r = Math.max(0, Math.ceil(re)); if (re > 0) return; if (alt > 0) teile(); /* die Zeit ist um: Wer noch fährt, darf fertig fahren */
      for (const id in unterwegs) if (!I.mitglied(id) || t - unterwegs[id] > 170000) delete unterwegs[id]; if (!Object.keys(unterwegs).length || re < -NACH) I.phase('schluss'); },
    start() { lauf = null; scharf = false; meinBest = meinFehl = 0; zeig = null; gesehen = null; zAlt = {}; torKey = mKey = null; fKey = ''; try { bogenBauen(); } catch (e) { console.warn('Koop rennen', e); } pflege(); zumStart(); schild(); },
    phase(neu) { if (!an()) return; const zu = () => { try { if (G.imMenu) G.modus(false); if (ui.open) ui.close(); } catch { } };
      if (neu === 'nacht') { zu(); lauf = null; scharf = false; G.freeze = G.paused = true; I.decke('Gute Nacht', 'Der Lauf ist gesteckt. Morgen früh ist das Rennen.'); return true; }
      if (neu === 'wett') { zu(); I.deckeWeg(); G.freeze = G.paused = false; meinBest = meinFehl = 0; zAlt = {}; pflege(); zumStart(); schild(); ui.tasks(true); const x = X(), n = x?.t.length || 0;
        G.toast(`Guten Morgen! ${x?.h ? `Die Helfer haben ${x.h === n ? 'den Lauf' : x.h === 1 ? 'noch ein Tor' : `noch ${x.h} Tore`} gesteckt. ` : ''}Der Lauf hat ${n} Tore. Du stehst am Start.`, 'good'); ansage('Das Rennen läuft', `Fahr los, wann du willst. Die Uhr läuft ab dem Starttor. ${touch ? 'Mit «Zum Start»' : 'Mit N'} fährst du nochmals.`, 1); try { G.audio.bell?.(2); } catch { } if (!touch) G.mausFangen?.(); return true; }
      if (neu === 'schluss') { lauf = null; scharf = false; pflege(); schild(); const s = rang()[0]; try { G.audio.done?.(); } catch { } ansage(s?.t ? `Sieger: ${s.id === I.ich ? 'du' : s.n}` : 'Das Rennen ist vorbei', s?.t ? `Beste Zeit ${zeit(s.t)}` : 'Niemand ist ins Ziel gekommen.', 1); ui.tasks(true);
        setTimeout(() => { if (an() && R().ph === 'schluss' && !ui.open && !G.stop) G.koop.fenster(); }, 3800); return true; } },
    tick(dt) { if (!X()) return; const px = P.pos.x, pz = P.pos.z, da = dtVor; dtVor = dt; /* P.pos ist der Ort nach dem vorigen Schritt, der da Sekunden dauerte */ if (R().ph === 'wett') rennTick(px, pz, da); lx = px; lz = pz; uhrZeigen(); },
    auf(von, d) { if (I.wirt()) tat(von, d); },
    aufgaben() { const r = R(), x = X(); if (!x) return [['Skirennen', null]]; const J = touch ? 'Tipp oben rechts auf den gelben Haken' : 'Drück J', n = x.t.length, N = r.sp.length;
      if (r.ph === 'bau') { const f = x.fe.includes(meinPlatz()), k = r.sp.filter(s => x.fe.includes(s.f | 0)).length; return [[`Lauf ausstecken: ${n} ${n === 1 ? 'Tor' : 'Tore'}, mindestens ${MIN}`, n >= MIN, '', `Fahr vom Start die Piste hinunter. Wo ein Tor stehen soll: ${touch ? 'Tipp auf den gelben Knopf «Tor setzen». «Zum Start» bringt dich wieder hinauf, «Tor weg» nimmt dein letztes Tor weg.' : 'Drück E. N bringt dich wieder hinauf, X nimmt dein letztes Tor weg.'}`],
        [f ? 'Du bist fertig' : 'Fertig gesteckt? Sag es den anderen', f, 'frei', `${J} und wähl «Fertig». Sind alle fertig, kommt das Rennen.`], [`Fertig ${k}/${N} · noch ${minSek(rest())}`, null]]; }
      if (r.ph === 'nacht') return [['Gute Nacht. Morgen ist das Rennen', null]];
      const Rg = rang().map((q, i) => [`${q.t ? `${i + 1}.` : '–'} ${I.esc(q.n)}${q.id === I.ich ? ' (du)' : ''}: ${q.t ? zeit(q.t) : 'noch keine Zeit'}`, null]); if (r.ph !== 'wett') return [['Das Rennen ist vorbei', true], ...Rg, [`Rangliste: ${J}`, null]];
      const re = rest(), T = TORE.length; return [re <= 0 ? ['Die Rennzeit ist um', null] : lauf ? [`Du fährst: ${lauf.tor < T ? `Tor ${lauf.tor + 1} von ${T}` : 'ab ins Ziel'}`, false, '', `Fahr bei jedem Tor zwischen den zwei Fahnen durch. Ein verpasstes Tor gibt ${STRAFE} Sekunden Strafe.`] : [scharf ? 'Du stehst am Start: fahr los' : meinBest ? 'Nochmal? Zum Start und los' : 'Zum Start und los', false, '', scharf ? 'Die Uhr läuft, sobald du durch das Starttor fährst.' : `${touch ? 'Tipp auf «Zum Start»' : 'Drück N'}. Du darfst so oft fahren, wie du willst. Die beste Zeit zählt.`],
        [`Rennen: noch ${minSek(re)}`, null], ...Rg]; },
    pins(L) { const r = R(); if (!X() || r.ph === 'nacht') return; if (r.ph !== 'schluss') L.length = 0; /* beim Ausstecken und im Rennen zählen nur Start, Tor und Ziel */ if (r.ph === 'wett' && lauf) { const q = TORE[lauf.tor]; L.push(q ? [V('n', q), `Tor ${lauf.tor + 1}`, 'go', 2.4] : [V('z', ZIEL()), 'Ziel', 'go', 3.9, 3]); return; } L.push([V('a', START()), 'Start', r.ph === 'wett' && !scharf ? 'go' : '', 3.9, 3], [V('z', ZIEL()), 'Ziel', '', 3.9, 3]); },
    fenster() { const r = R(), x = X(); if (!x) return; fKey = fSig(); const e = I.esc, N = r.sp.length, n = x.t.length, ich = meinPlatz(); let kopf, text, mitte;
      if (r.ph === 'bau' || r.ph === 'nacht') { const f = x.fe.includes(ich), k = r.sp.filter(s => x.fe.includes(s.f | 0)).length, m = x.t.filter(g => g[2] === ich).length; kopf = 'Lauf ausstecken'; text = `Noch <span id="rnRest">${minSek(rest())}</span>. Setzt auf der Piste Tore, wo ihr wollt: mindestens ${MIN}, höchstens ${MAX}. Fehlende Tore stecken die Helfer. Dann fährt jeder gegen die Uhr.`;
        mitte = `<div class="mz${n >= MIN ? ' k1' : ''}"><b>Tore</b><div class="kl"><span class="ks">von dir ${m}</span><span class="ks an kb">${n} von mindestens ${MIN}</span></div></div><div class="mz"><b>Spieler</b><div class="kl">${r.sp.map(s => `<span class="ks${x.fe.includes(s.f | 0) ? ' an' : ''}">${e(s.n)}${s.id === I.ich ? ' (du)' : ''}</span>`).join('')}</div></div><div class="mz"><b>Fertig ${k}/${N}</b><div role="group"><button data-kp="fertig" class="${f ? 'an' : ''}">${f ? 'Ich bin fertig' : 'Fertig'}</button></div></div>`; }
      else { const Rg = rang(), aus = r.ph !== 'wett', s = Rg[0]?.t ? Rg[0] : null; kopf = aus ? s ? `Sieger: ${s.id === I.ich ? 'du' : e(s.n)}` : 'Rangliste' : 'Skirennen'; text = aus ? `Es zählt die beste Zeit. Ein verpasstes Tor gab ${STRAFE} Sekunden Strafe.` : `Noch <span id="rnRest">${minSek(rest())}</span>. Fahr, so oft du willst: Die beste Zeit zählt. Ein verpasstes Tor gibt ${STRAFE} Sekunden Strafe.`;
        mitte = Rg.map((q, i) => `<div class="mz${i || !q.t ? '' : ' k1'}"><b>${q.t ? `${i + 1}.` : '–'} ${e(q.n)}${q.id === I.ich ? ' (du)' : ''}</b><div class="kl">${q.t ? `<span class="ks">${q.l} ${q.l === 1 ? 'Fahrt' : 'Fahrten'}</span>${q.f ? `<span class="ks">${q.f} ${q.f === 1 ? 'Tor' : 'Tore'} verpasst</span>` : ''}<span class="ks an kb">${zeit(q.t)}</span>` : '<span class="ks">noch keine Zeit</span>'}</div></div>`).join(''); }
      ui.panel('arbeit', `<header><h2>${kopf}</h2><p>${text}</p></header><div class="mf kp" data-koop="ev" data-rn="1">${mitte}<div class="mz"><b>Event</b><div role="group"><button data-kp="weg">Verlassen</button></div></div></div><footer><button data-x class="main">Zurück</button></footer>`); $('panel').querySelector('header')?.classList.add('rnK');
      $('panel').onclick = ev => { const k = ev.target.closest('button'); if (!k) return; G.audio?.click?.(); if ('x' in k.dataset) return G.imMenu ? G.modus(false) : ui.close(); if (k.dataset.kp === 'fertig') return fertigTat(); if (k.dataset.kp === 'weg') I.verlassen(); }; },
    titel() { return { bau: 'Ausstecken', nacht: 'Nacht', wett: 'Skirennen', schluss: 'Rangliste' }[R()?.ph] || 'Skirennen'; }
  };
  G.koop.event('rennen', EV); G.koopRennen = EV; // G.koopRennen: nur zum Prüfen von aussen (z. B. lies mit einem echten Stand füttern)
}
