// Koop-Event «Ein Tag im Skigebiet» (Wunsch von Cooper, 2.1.2027, ersetzt das Skirennen): frei Ski fahren auf dem offenen Berg, mit Gästen, ohne Aufgaben.
// Nur Ski und Lifte. Dazu stehen unten beim Skilift drei Töffs ohne Anhänger. Alle anderen Fahrzeuge bleiben in der geschlossenen Garage.
// Ein Skitag geht von 9 bis 16 Uhr und dauert 25 Minuten. Dann ist Feierabend (phase «schluss», ein paar Sekunden), und der nächste Tag beginnt von selbst, so lange ihr wollt.
// Zwei Orte sind markiert: die Rennpiste (Tore stehen, die Uhr läuft von selbst ab dem Starttor) und der fertige Funpark.
//
// Gemeinsamer Stand in raum().x, nur der Gastgeber schreibt:
//   tag: der wievielte Skitag      z: { id: [beste Zeit in ms, verpasste Tore dabei, Fahrten, letzte Zeit] }      k: { id: bester Trick in Punkten }
// Die anderen melden mit sende(): { t: 'zeit', z, f, w } (w: wiederholt) | { t: 'trick', p }
// Zeit und Trick misst jedes Gerät selber. Der Gastgeber prüft nur den Zahlenbereich. Die Gäste auf dem Berg sind auf jedem Gerät eigene.
{
  const I = G.koop.innen, P = G.player, ui = G.ui, touch = I.touch, $ = id => document.getElementById(id), ID = 'skitag';
  const PISTE = 2 /* «Mitte» bei der Sesselbahn: gut 300 m, endet beim Dorf */, S0 = 26 /* Startlinie, Meter ab Pistenanfang */, ENDE = 38 /* Ziel: so weit vor dem Pistenende */, TORZAHL = 10, HALB = 3.1, STRAFE = 2 /* Sekunden pro verpasstem Tor */, SCHNELL = 6000;
  const VON = 9, BIS = 16, MINUTEN = 25, PAUSE = 9000 /* ms Feierabend bis zum nächsten Morgen */;
  const TOEFFS = ['t1', 't2', 't3'], FARBEN = [0xc22a20, 0x1f5fa8, 0xe0a21c], STAND = [-52, 5.2] /* unten zwischen Schlepplift und Sesselbahn */, TREFF = [-60, 9];
  const ganz = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  const R = () => I.raum(), an = () => { const r = R(); return !!(G.koopEv && r && r.ev === ID && r.st === 'spiel'); }, X = () => an() && R().x || null;
  const piste = () => G.pistes[PISTE], S1 = () => piste().len - ENDE, ort = (s, o = 0) => piste().at(s, o) /* [x, z, Richtung x, Richtung z] */;
  let st_ = null, zi_ = null; const START = () => st_ ||= ort(S0), ZIEL = () => zi_ ||= ort(S1());
  const lage = (x, z) => { const L = piste().line; let b = 0, m = 1e9; for (let i = 0; i < L.length; i++) { const d = (L[i][0] - x) ** 2 + (L[i][1] - z) ** 2; if (d < m) { m = d; b = i; } }
    let s = b, o = 0, nah = 1e9; for (const i of [b - 1, b]) { if (i < 0 || i > L.length - 2) continue; const a = L[i], c = L[i + 1], dx = c[0] - a[0], dz = c[1] - a[1], l2 = dx * dx + dz * dz || 1, t = G.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1), qx = a[0] + dx * t, qz = a[1] + dz * t, d = Math.hypot(x - qx, z - qz);
      if (d < nah) { nah = d; s = i + t; const l = Math.sqrt(l2); o = ((z - qz) * dx - (x - qx) * dz) / l; } } return [s, o]; };
  const zeit = ms => { const h = Math.round(ms / 10); return `${Math.floor(h / 6000)}:${String(Math.floor(h / 100) % 60).padStart(2, '0')}.${String(h % 100).padStart(2, '0')}`; };
  const minSek = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const melde = d => I.wirt() ? tat(I.ich, d) : I.sende(d);

  // ---------- Gastgeber: Zeiten, Tricks und der Wechsel von Tag zu Tag
  let schlussT = 0; const tat = (von, d) => { const r = R(), x = X(); if (!I.wirt() || !x || !d || typeof d !== 'object' || !I.mitglied(von) || von === '__proto__') return;
    if (d.t === 'zeit') { if (!ganz(d.z, 1, 300000) || !ganz(d.f, 0, TORZAHL) || d.z < SCHNELL + d.f * STRAFE * 1000) return; const e = x.z[von] ||= [0, 0, 0, 0], besser = !e[0] || d.z < e[0]; if (d.w) { if (!besser) return; if (!e[2]) e[2] = 1; } else e[2] = Math.min(999, e[2] + 1); e[3] = d.z; if (besser) { e[0] = d.z; e[1] = d.f; } pflege(); I.teilen(); }
    if (d.t === 'trick') { if (!ganz(d.p, 10, 99999) || (x.k[von] || 0) >= d.p) return; x.k[von] = d.p; pflege(); I.teilen(); } };

  // ---------- Rennpiste: Tore, Start und Ziel, dieselben Modelle wie beim Skirennen in der Karriere
  let torKey = null, TORE = [], M = null, mKey = null, BOG = null;
  const tore = () => { if (torKey) return TORE; torKey = 'fest'; const a = S0 + 20, b = S1() - 18; TORE = Array.from({ length: TORZAHL }, (_, i) => ort(a + (b - a) * i / (TORZAHL - 1), i % 2 ? 2.7 : -2.7)); return TORE; };
  const tuch = (t, c) => { const k = document.createElement('canvas'); k.width = 512; k.height = 96; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 512, 96); x.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(20 + i * 22, 14); x.lineTo(34 + i * 22, 14); x.lineTo(20 + i * 22, 82); x.lineTo(6 + i * 22, 82); x.fill(); x.beginPath(); x.moveTo(492 - i * 22, 14); x.lineTo(478 - i * 22, 14); x.lineTo(492 - i * 22, 82); x.lineTo(506 - i * 22, 82); x.fill(); }
    x.font = 'italic 800 74px "Barlow Condensed","Arial Narrow",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 256, 51); const q = new THREE.CanvasTexture(k); q.colorSpace = THREE.SRGBColorSpace; q.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: q, roughness: .8, side: THREE.DoubleSide }); };
  const bogen = (g, [x, z, dx, dz], t, c) => { const y = G.surf(x, z), B = new G.MBuilder(), h = new THREE.Group(); B.use('lack'); for (const s of [-1, 1]) B.cyl(c === '#c3161c' ? 0xc3161c : 0x1b4f9c, .075, .085, 3.7, s * 3.4, 1.6, 0, 0, 0, 0, 14).cyl(0xf4f4f2, .078, .080, .5, s * 3.4, 2.2, 0, 0, 0, 0, 14); B.use('metall').cyl(0x8f979e, .03, .03, 6.8, 0, 3.35, 0, 0, 0, Math.PI / 2, 10); h.add(B.mesh(G.mat.klein));
    for (const r of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, .86), tuch(t, c)); m.position.set(0, 2.92, r ? -.02 : .02); m.rotation.y = r; h.add(m); } h.position.set(x, y, z); h.rotation.y = Math.atan2(-dx, -dz); g.add(h); };
  const bogenBauen = () => { if (BOG) return; BOG = new THREE.Group(); bogen(BOG, START(), 'START', '#1b4f9c'); bogen(BOG, ZIEL(), 'ZIEL', '#c3161c'); G.scene.add(BOG); };
  const bauen = () => { const T = tore(); if (mKey === torKey) return; mKey = torKey; if (M) { G.scene.remove(M); M.traverse(o => { o.geometry?.dispose(); }); M = null; } if (!T.length) return;
    const B = new G.MBuilder(), F = [0xd01f1c, 0x1f5fb8]; T.forEach(([x, z, dx, dz], i) => { const c = F[i % 2]; for (const s of [-1, 1]) { const px = x + dz * s * HALB, pz = z - dx * s * HALB, y = G.surf(px, pz); B.push(px, y, pz, Math.atan2(-dx, -dz)); B.use('lack'); for (const e of [-.36, .36]) B.cyl(c, .017, .019, 1.95, e, .85, 0, 0, 0, 0, 8); B.use('matt').rbox(c, .70, .62, .012, 0, 1.36, 0, .004); B.pop(); } });
    M = new THREE.Group(); const m = B.mesh(G.mat.shiny); m.frustumCulled = false; M.add(m); G.scene.add(M); };
  // Gäste fahren nicht durch die Rennstrecke: Sie nehmen die anderen Wege an der Sesselbahn. Ohne andere Wege bleibt alles, wie es war
  { const w0 = G.wege; G.wege = p => { const L = w0(p); if (!an() || p !== piste()) return L; const F = L.filter(r => { if (r.rnT !== undefined) return !r.rnT; let n = 0; for (const t of [.3, .5, .7]) { const a = r.at(r.len * t, 0); if (Math.abs(lage(a[0], a[1])[1]) < 7) n++; } r.rnT = n > 1; return !r.rnT; }); return F.length ? F : L; }; }

  // ---------- Fertiger Funpark am ersten Schlepplift: links die Schanzen, rechts Boxen, Röhre und Wellen. Der Gastgeber stellt ihn auf, bevor der Berg an die anderen geht
  const PARK = [['tor', 30, 0], ['k1', 44, -3.6, 3], ['k2', 64, -3.6, 1], ['tisch', 90, -3.6, 0], ['k3', 117, -3.6, 1], ['box', 44, 3.4, 4], ['upbox', 57, 3.4, 2], ['tube', 71, 3.4, 0], ['welle', 82, 3.4], ['welle', 84.3, 3.4], ['welle', 86.6, 3.4], ['pipe', 97, 3.6], ['hip', 112, 3.4, 5], ['tunnel', 128, 3.2], ['hand', 138, 0, 5], ['fahne', 40, -3.6, 1], ['fahne', 113, -3.6, 1], ['foto', 60, 7.4, 2]];
  const parkBauen = () => { const p = G.pistes[0], L = G.parkList; L.length = 0; for (const [t, s, o, c] of PARK) { if (!G.PARK[t] || s > p.len - 20) continue; const a = p.at(s, o); L.push({ t, x: +a[0].toFixed(2), z: +a[1].toFixed(2), a: +Math.atan2(a[2], a[3]).toFixed(3), c: c ?? 0 }); } G.park.rebuild(); };
  const parkOrt = () => { const a = G.pistes[0].at(34, 0); return [a[0], a[1]]; };

  // ---------- Drei Töffs ohne Anhänger. Eigene Plätze in der Flotte (t1 bis t3), damit die Garage sie in Ruhe lässt. Die gemeinsame Flotte in koop.js gleicht sie ab
  const toeffs = neu => { const T = G.TOEFF[0]; TOEFFS.forEach((k, i) => { let v = P.veh[k]; if (!v) { v = P.veh[k] = { m: G.makeToeff(FARBEN[i]), yaw: Math.PI, half: 1.65, vmax: T.v, acc: 9, turn: 1.7, r: .8, cam: [11.0, 5.8], kit: -1, drag: null, solo: 1, v: 0, rise: 0, lift: 0, name: 'Schneetöff' }; G.scene.add(v.m); neu = true; } if (!neu) return; v.x = STAND[0] + i * 3.1; v.z = STAND[1]; v.yaw = Math.PI; v.v = 0; v.fern = null; v.m.visible = true; G.rest(v); }); };
  { const g0 = G.garage.act; G.garage.act = add => an() ? undefined : g0(add); }
  const garageZu = () => { G.garage.zu = true; for (const [k] of G.garage.PL) if (!P.veh[k].drin) G.garage.stell(k); };

  // ---------- Anzeigen: die eigene Zeit oben in der Mitte, grosse Ansage
  const css = document.createElement('style'); css.textContent = `#rnZ{position:fixed;left:50%;top:84px;transform:translateX(-50%);z-index:6;display:flex;align-items:center;gap:14px;padding:7px 18px 6px;background:#0b1728e6;border-bottom:3px solid #ffc933;color:#dfe8f3;font:600 15px/1.1 Barlow,Arial,sans-serif;pointer-events:none;white-space:nowrap}#rnZ[hidden]{display:none}
#rnZ b{font:700 34px/1 "Barlow Condensed","Arial Narrow",Arial,sans-serif;color:#fff;font-variant-numeric:tabular-nums;min-width:3.4em;text-align:center}#rnZ span{min-width:4.4em}#rnZ span:first-child{text-align:right}#rnZ span:empty{display:none}#rnZ.s span:last-child{color:#ff9b82}#rnZ.z b{color:#ffc933}
@media(max-height:480px),(max-width:620px){#rnZ{gap:9px;padding:5px 11px 4px;font-size:12.5px;border-bottom-width:2px}#rnZ b{font-size:23px}#rnZ span{min-width:3.9em}}
body.klein #rnZ{top:max(8px,env(safe-area-inset-top))}@media(orientation:portrait){body.klein #rnZ{top:calc(max(8px,env(safe-area-inset-top)) + 54px)}}body.klein[data-rnz] #toasts{margin-top:40px}#modal.arbeit #panel.arbeit header.rnK h2{flex:none}
#rnB{position:fixed;left:50%;top:24%;transform:translateX(-50%);z-index:8;pointer-events:none;text-align:center;color:#fff;background:#0b1728e6;padding:12px 26px 13px;border-bottom:4px solid #ffc933;max-width:92vw;transition:opacity .4s}#rnB b{display:block;font:700 clamp(28px,6.4vh,56px)/1 "Barlow Condensed","Arial Narrow",Arial,sans-serif;text-transform:uppercase;letter-spacing:.02em}#rnB.g b{color:#ffc933}#rnB span{display:block;margin-top:5px;font:600 clamp(14px,2.3vh,19px)/1.2 Barlow,Arial,sans-serif;color:#dfe8f3}#rnB[hidden]{display:none}`; document.head.append(css);
  const uhrEl = document.createElement('div'); uhrEl.id = 'rnZ'; uhrEl.hidden = true; uhrEl.setAttribute('aria-hidden', 'true'); uhrEl.innerHTML = '<span></span><b></b><span></span>'; document.body.append(uhrEl);
  const ansage = (gross, klein, gelb) => { let e = $('rnB'); if (!e) { e = document.createElement('div'); e.id = 'rnB'; e.setAttribute('role', 'status'); document.body.append(e); } e.textContent = ''; const b = document.createElement('b'), t = document.createElement('span'); b.textContent = gross; t.textContent = klein; e.append(b, t); e.className = gelb ? 'g' : ''; e.hidden = false; e.style.opacity = 1;
    clearTimeout(ansage.t); ansage.t = setTimeout(() => { e.style.opacity = 0; ansage.t = setTimeout(() => { e.hidden = true; }, 450); }, gelb ? 4200 : 2800); };
  // ---------- Dieses Gerät: meine Fahrt. Die Uhr läuft von selbst, sobald jemand auf Ski durch das Starttor fährt
  let lauf = null /* { t: Sekunden seit der Startlinie, tor: nächstes Tor, fehl: verpasste Tore } */, lx, lz, dtVor = 0, meinBest = 0, meinFehl = 0, meinTrick = 0, meldT = 0, zeig = null, pktA = 0;
  const wer = id => id === I.ich ? 'du' : I.namen[id] || R()?.sp.find(s => s.id === id)?.n || 'Gast';
  const rang = f => { const x = X(), r = R(); if (!x) return []; return r.sp.map(s => ({ id: s.id, n: s.n, v: f === 'z' ? x.z[s.id]?.[0] || 0 : x.k[s.id] || 0, l: x.z[s.id]?.[2] || 0, f: x.z[s.id]?.[1] || 0 })).sort((a, b) => f === 'z' ? (a.v || 1e9) - (b.v || 1e9) : b.v - a.v); };
  const quer = (q, ax, az, bx, bz) => { const a = (ax - q[0]) * q[2] + (az - q[1]) * q[3], b = (bx - q[0]) * q[2] + (bz - q[1]) * q[3]; if (!(a < 0 && b >= 0)) return null; const f = -a / (b - a), cx = ax + (bx - ax) * f, cz = az + (bz - az) * f; return [f, Math.abs((cx - q[0]) * q[3] - (cz - q[1]) * q[2])]; };
  const abbruch = t => { lauf = null; if (t) G.toast(t); };
  const imZiel = t => { const fehl = lauf.fehl, ms = Math.round(t * 1000) + fehl * STRAFE * 1000, neu = !meinBest || ms < meinBest; lauf = null; if (neu) { meinBest = ms; meinFehl = fehl; } zeig = { ms, fehl, neu, bis: performance.now() + 7000 }; meldT = performance.now(); melde({ t: 'zeit', z: ms, f: fehl });
    try { G.audio.done?.(); } catch { } ansage(neu ? 'Bestzeit!' : 'Im Ziel', `${zeit(ms)}${fehl ? ` mit ${fehl * STRAFE} s Strafe` : ''}${neu ? '' : ` · deine Bestzeit ${zeit(meinBest)}`}`, neu); ui.tasks(true); };
  const rennTick = (px, pz, da) => { if (G.paused) return; const T = tore();
    if (!lauf) { if (P.mode !== 'ski' || lx === undefined) return; const k = quer(START(), lx, lz, px, pz); if (!k || k[1] > 3.6) return; zeig = null; lauf = { t: da * (1 - k[0]), tor: 0, fehl: 0 }; try { G.audio.bell?.(1); } catch { } return; }
    if (P.mode !== 'ski') return abbruch('Fahrt abgebrochen. Die Zeit zählt nur auf Ski.'); lauf.t += da; if (lx === undefined) return;
    for (let q = T[lauf.tor]; q; q = T[lauf.tor]) { const k = quer(q, lx, lz, px, pz); if (!k || k[1] > 40) break; if (k[1] > HALB + .35) { lauf.fehl++; G.audio.bad?.(); G.toast(`Tor verpasst: ${STRAFE} Sekunden Strafe`, 'bad'); } else try { G.audio.klapp ? G.audio.klapp() : G.audio.click(); } catch { } lauf.tor++; }
    const k = quer(ZIEL(), lx, lz, px, pz); if (k && k[1] < 10) { lauf.fehl += T.length - lauf.tor; return imZiel(lauf.t - da * (1 - k[0])); }
    const [s, o] = lage(px, pz); if (lauf.t > 150 || s > S1() + 30 || Math.abs(o) > 26) abbruch('Du hast die Rennpiste verlassen. Die Fahrt zählt nicht.'); };
  const trickTick = () => { const S = P.sk; if (!S) return; const p = P.mode === 'ski' ? Math.round(S.pkt || 0) : 0; if (p > 0 && p !== pktA && !P.air && !(S.sturz > 0) && p > meinTrick) { meinTrick = p; meldT = performance.now(); melde({ t: 'trick', p }); ui.tasks(true); } pktA = p; };
  const setz = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  const uhrZeigen = () => { let a = '', b = '', c = '', art = ''; if (an() && R().ph === 'bau' && !ui.open && !G.imMenu) { const n = TORE.length; if (lauf) { a = lauf.tor < n ? `Tor ${lauf.tor + 1}/${n}` : 'Ziel'; b = zeit(lauf.t * 1000); c = lauf.fehl ? `+${lauf.fehl * STRAFE} s` : ''; art = lauf.fehl ? 's' : ''; } else if (zeig && performance.now() < zeig.bis) { a = zeig.neu ? 'Bestzeit' : 'Im Ziel'; b = zeit(zeig.ms); c = zeig.fehl ? `+${zeig.fehl * STRAFE} s dabei` : ''; art = zeig.fehl ? 'z s' : 'z'; } }
    if (uhrEl.hidden !== !b) { uhrEl.hidden = !b; document.body.toggleAttribute('data-rnz', !!b); } if (!b) return; const [e1, e2, e3] = uhrEl.children; setz(e1, a); setz(e2, b); setz(e3, c); if (uhrEl.className !== art) uhrEl.className = art; };

  // Auf einen Töff steigen, zu Fuss oder auf Ski
  const g0 = G.gipfelAktion; G.gipfelAktion = add => { g0(add); try { if (!an() || R().ph !== 'bau' || P.mode !== 'walk' && P.mode !== 'ski' || Math.abs(P.v) > 4) return; for (const k of TOEFFS) { const v = P.veh[k]; if (!v || v.fern) continue; add(v.x, v.z, v.r + 2.4, 'Auf den Schneetöff steigen', () => { if (P.mode === 'ski') G.toggleSki(); if (P.mode === 'walk') G.enter(k); }, { pr: .2 }); } } catch (e) { console.warn('Koop Skitag', e); } };
  const ao = G.aufgabenOrte; G.aufgabenOrte = () => { const o = ao(); try { if (X()) { const p = parkOrt(); o.push([START()[0], START()[1], 'Rennpiste', 'go'], [p[0], p[1], 'Funpark', 'go']); for (const k of TOEFFS) { const v = P.veh[k]; if (v && P.mode !== k) o.push([v.x, v.z, 'Töff', '']); } } } catch { } return o; };
  // Keine Unfälle und Pannen: Es gibt keine Patrouille, und jedes Gerät hätte andere
  { const e0 = G.event; G.event = (k, o) => an() && k === 'unfall' ? undefined : e0(k, o); }

  // ---------- Pflege, fünfmal pro Sekunde: Neues melden, Uhr, offenes Fenster
  let zAlt = {}, kAlt = {}, fKey = '', gesetzt = false;
  const fSig = () => { const x = X(); return x ? JSON.stringify([R().ph, x.tag, x.z, x.k, R().sp.map(s => s.id), Math.ceil(restMin())]) : ''; };
  const restMin = () => Math.max(0, (BIS - I.uhr()) * MINUTEN / (BIS - VON));
  const pflege = () => { const x = X(); if (!x) return uhrZeigen(); const r = R();
    for (const id in x.z) { const e = x.z[id], a = zAlt[id]; if (gesetzt && id !== I.ich && (!a || a[2] !== e[2])) G.toast(`${wer(id)} ist im Ziel: ${zeit(e[3])}${e[3] === e[0] && rang('z')[0]?.id === id ? '. Das ist die schnellste Zeit!' : ''}`); zAlt[id] = [...e]; }
    for (const id in x.k) { if (gesetzt && id !== I.ich && kAlt[id] !== x.k[id] && rang('k')[0]?.id === id) G.toast(`${wer(id)} hat den besten Trick: ${x.k[id]} Punkte`); kAlt[id] = x.k[id]; } gesetzt = true;
    // Kam meine beste Zeit oder mein bester Trick beim Gastgeber nicht an, melde ich sie nochmals
    if (!I.wirt() && performance.now() - meldT > 2500) { if (meinBest && !(x.z[I.ich]?.[0] <= meinBest)) { meldT = performance.now(); I.sende({ t: 'zeit', z: meinBest, f: meinFehl, w: 1 }); } if (meinTrick && !(x.k[I.ich] >= meinTrick)) { meldT = performance.now(); I.sende({ t: 'trick', p: meinTrick }); } }
    uhrZeigen(); if (ui.open === 'arbeit' && $('panel')?.querySelector('[data-rn]') && fSig() !== fKey && r.ph === 'bau') G.koop.fenster(); };
  setInterval(() => { try { pflege(); } catch (e) { console.warn('Koop Skitag', e); } }, 200);

  // ---------- Morgen: Pisten präpariert, Töffs unten beim Lift, alle auf Ski, Gäste kommen
  const gaesteWeg = () => { for (const l of G.lifts) { l.queue.length = 0; l.rider = null; l.broken = false; } G.kasse.length = 0; G.kioskQ.length = 0; G.guests.length = 0; };
  const praeparieren = () => { const S = G.snow; for (const p of G.piles) G.verwehungWeg?.(p); G.pistes.forEach(p => p.linien.forEach(L => S.set(L, p.w - 1, .97))); for (const l of G.lifts) if (l.owned && l.t < 2) { const o = l.t ? l.o : l.o + .42; for (let s = 0; s < l.L; s += .8) S.spur(l.a.x + l.dir.x * s + l.side.x * o, l.a.z + l.dir.z * s + l.side.z * o, l.dir.x, l.dir.z, 1.05, .8); } G.nav.all(); };
  const morgen = erst => { const r = R(), i = Math.max(0, r.sp.findIndex(s => s.id === I.ich)), n = Math.max(1, r.sp.length); lauf = null; zeig = null; lx = undefined; if (P.veh[P.mode]) G.exit();
    if (!erst) { gaesteWeg(); G.phase = 'morgen'; G.liftOpen = false; G.schluss = 0; G.t = 0; praeparieren(); } garageZu(); G.los.heim?.(); toeffs(true); G.wx = 'sonnig'; G.zu.l = {}; G.zu.p = {}; G.hour = VON; if (G.phase === 'morgen') G.oeffnen(); G.breakAt = 9; G.unfaelle = []; G.freigabeSetzen();
    G.zuFuss(TREFF[0] + (i - (n - 1) / 2) * 1.9, TREFF[1], Math.PI); G.toggleSki(); G.kamera?.sofort?.(); bogenBauen(); bauen(); I.merken(); ui.tools(); ui.tasks(true); };

  const pv = {}, V = (k, q, h = 0) => (pv[k] ||= new THREE.Vector3()).set(q[0], G.surf(q[0], q[1]) + h, q[1]);
  const EV = {
    keineRangliste: 1,
    karte: { n: 'Ein Tag im Skigebiet', kurz: 'Frei Ski fahren mit Freunden', bau: 'Der Berg ist offen, die Sonne scheint. Fahrt, wohin ihr wollt.', von: VON, bis: BIS, std: MINUTEN * 60000 / (BIS - VON), los: 'Viel Spass!', ohneBett: 1,
      regeln: ['Ein freier Skitag: Nehmt die Lifte und fahrt, wohin ihr wollt. Es gibt keine Aufgaben.', 'Bei der Sesselbahn steht eine Rennpiste. Fahr durch das Starttor, und die Uhr läuft von selbst bis ins Ziel.', 'Am ersten Schlepplift steht ein fertiger Funpark. Eure besten Tricks werden gezählt.', 'Unten beim Skilift stehen drei Töffs bereit. Andere Fahrzeuge gibt es nicht.', `Ein Tag dauert ${MINUTEN} Minuten. Dann geht es am nächsten Tag weiter, so lange ihr wollt.`] },
    lies(x) { if (!x || typeof x !== 'object') return null; const z = {}, k = {}; if (x.z && typeof x.z === 'object') for (const id of Object.keys(x.z).slice(0, 8)) { const a = x.z[id]; if (id === '__proto__' || id.length > 12 || !Array.isArray(a) || !ganz(a[0], 1, 300000)) continue; z[id] = [a[0], ganz(a[1], 0, TORZAHL) ? a[1] : 0, ganz(a[2], 1, 999) ? a[2] : 1, ganz(a[3], 1, 300000) ? a[3] : a[0]]; }
      if (x.k && typeof x.k === 'object') for (const id of Object.keys(x.k).slice(0, 8)) if (id !== '__proto__' && id.length <= 12 && ganz(x.k[id], 1, 99999)) k[id] = x.k[id]; return { tag: ganz(x.tag, 1, 999) ? x.tag : 1, z, k }; },
    wirtWelt() { parkBauen(); },
    wirtPhase(p) { const r = R(); if (p === 'bau') r.x = r.x && schlussT ? { ...r.x, tag: r.x.tag + 1 } : { tag: 1, z: {}, k: {} }; schlussT = p === 'schluss' ? performance.now() : 0; },
    wirt() { const r = R(); if (!r.x) return; if (r.ph === 'bau' && I.uhr() >= BIS - 1e-4) I.phase('schluss'); else if (r.ph === 'schluss' && performance.now() - schlussT > PAUSE) I.phase('bau'); },
    start() { meinBest = meinFehl = meinTrick = pktA = 0; zAlt = {}; kAlt = {}; gesetzt = false; fKey = ''; morgen(true); },
    phase(neu) { if (!an()) return; const zu = () => { try { if (G.imMenu) G.modus(false); if (ui.open) ui.close(); } catch { } }, x = X();
      if (neu === 'schluss') { zu(); lauf = null; zeig = null; uhrZeigen(); G.freeze = G.paused = true; const z = rang('z')[0], k = rang('k')[0]; I.decke('Feierabend', `${z?.v ? `Schnellste Zeit: ${wer(z.id)}, ${zeit(z.v)}. ` : ''}${k?.v ? `Bester Trick: ${wer(k.id)}, ${k.v} Punkte. ` : ''}Gleich beginnt der nächste Skitag.`); return true; }
      if (neu === 'bau') { zu(); G.freeze = G.paused = false; try { morgen(false); } catch (e) { console.warn('Koop Skitag', e); } I.deckeWeg(); G.toast(`Guten Morgen! Skitag ${x?.tag || 2}: Die Pisten sind frisch präpariert.`, 'good'); if (!touch) G.mausFangen?.(); return true; } },
    tick(dt) { if (!X() || R().ph !== 'bau') return; G.t = G.clamp((I.uhr() - VON) / (BIS - VON), 0, 1) * .85; /* Gäste kommen wie an einem normalen Tag, der Betrieb hört nicht von selber auf */ const px = P.pos.x, pz = P.pos.z, da = dtVor; dtVor = dt; /* P.pos stammt vom letzten Bild, darum zählt dessen Zeit */ rennTick(px, pz, da); trickTick(); lx = px; lz = pz; },
    auf(von, d) { if (I.wirt()) tat(von, d); },
    betrieb: () => true, tagNr: () => X()?.tag,
    aufgaben() { const x = X(); if (!x) return [['Ein Tag im Skigebiet', null]]; const z = rang('z')[0], k = rang('k')[0]; return [[`Skitag ${x.tag}: frei fahren, noch ${Math.ceil(restMin())} Minuten`, null], [z?.v ? `Schnellste Zeit: ${I.esc(wer(z.id))}, ${zeit(z.v)}` : 'Rennpiste bei der Sesselbahn: noch keine Zeit', null], [k?.v ? `Bester Trick: ${I.esc(wer(k.id))}, ${k.v} Punkte` : 'Funpark am Schlepplift: noch kein Trick', null]]; },
    pins(L) { L.length = 0; if (!X() || R().ph !== 'bau') return; if (lauf) { const q = TORE[lauf.tor]; L.push(q ? [V('n', q), `Tor ${lauf.tor + 1}`, 'go', 2.4] : [V('z', ZIEL()), 'Ziel', 'go', 3.9, 3]); return; } L.push([V('a', START()), 'Rennpiste', '', 3.9, 3], [V('p', parkOrt()), 'Funpark', '', 3.9, 3]); },
    fenster() { const x = X(); if (!x) return; fKey = fSig(); const e = I.esc, Z = rang('z'), K = rang('k');
      ui.panel('arbeit', `<header><h2>Skitag ${x.tag}</h2><p>Noch ${Math.ceil(restMin())} Minuten bis Feierabend, dann beginnt der nächste Tag. Fahrt, wohin ihr wollt.</p></header><div class="mf kp" data-koop="ev" data-rn="1">${Z.map(q => { const t = x.k[q.id] || 0; return `<div class="mz"><b>${e(q.n)}${q.id === I.ich ? ' (du)' : ''}</b><div class="kl"><span class="ks${q.v && q === Z[0] ? ' an kb' : ''}">${q.v ? `Rennen ${zeit(q.v)}` : 'noch keine Zeit'}</span><span class="ks${t && K[0].id === q.id ? ' an kb' : ''}">${t ? `Trick ${t} Punkte` : 'noch kein Trick'}</span></div></div>`; }).join('')}<div class="mz"><b>Event</b><div role="group"><button data-kp="weg">Verlassen</button></div></div></div><footer><button data-x class="main">Weiterfahren</button></footer>`); $('panel').querySelector('header')?.classList.add('rnK');
      $('panel').onclick = ev => { const k = ev.target.closest('button'); if (!k) return; G.audio?.click?.(); if ('x' in k.dataset) return G.imMenu ? G.modus(false) : ui.close(); if (k.dataset.kp === 'weg') I.verlassen(); }; },
    titel() { return R()?.ph === 'schluss' ? 'Feierabend' : `Skitag ${X()?.tag || 1}`; }
  };
  G.koop.event(ID, EV); G.koopSkitag = EV; // G.koopSkitag: nur zum Prüfen von aussen
}
