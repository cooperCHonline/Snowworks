// Kamera wählen: Third Person (Figur immer in der Mitte), First Person (durch die eigenen Augen) oder Dynamisch (zu Fuss First, unterwegs Third).
// Läuft nach player.js und setzt nur die Kamera neu, gelenkt und gezielt wird überall gleich. In Häusern, beim Aufstehen und bei genauer Handarbeit geht die Kamera von selbst in die Augen und danach wieder zurück
{
  const P = G.player, KEY = 'snowworks.kamera', PI = Math.PI, ART = { third: 'Third Person', first: 'First Person', dyn: 'Dynamisch' }, FOLGE = ['third', 'first', 'dyn'];
  let art = 'third'; try { const a = localStorage.getItem(KEY); if (ART[a]) art = a; } catch { }
  { const c = document.createElement('style'); c.textContent = 'body.third #dot{display:none!important}'; document.head.append(c); }
  let D = 0, nah = 0, gier = null, hoch, zoom = 1, modus = '', ueb = null, sofort = true, fig = false, werk = 0, wahl = art; const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z); let base, o, q, e, w, letzt;
  const kino = () => document.body.classList.contains('kino'), fuss = () => P.mode === 'walk' || P.mode === 'wait' || P.mode === 'ride';
  const im = (b, x, z, m) => { const a = x - b.x, d = z - b.z; return Math.abs(a * b.c - d * b.s) < b.hw + m && Math.abs(a * b.s + d * b.c) < b.hd + m; };
  // Drinnen: Stube, Zentrale, Garage, Unterstand und die grossen Stationen
  const gross = (l, r) => /sessel4|gondel/.test(l.kind) && [l.a, l.b].some(a => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) < r);
  const innen = () => { const p = P.pos, U = G.unterstandOrt; return G.stubeS?.drin || G.zentraleDrin?.(p.x, p.z) || G.hallenBoden?.(p.x, p.z) != null || (G.daecher || []).some(b => im(b, p.x, p.z, 0)) || U && Math.abs(p.x - U.x) < U.w / 2 && Math.abs(p.z - U.z) < 3.6 || G.lifts.some(l => l.owned && gross(l, P.mode === 'ride' ? 13 : 8)); };
  // Genaue Arbeit: Eis abschlagen, schaufeln, Schaltschrank, Pfosten und Funpark setzen
  const arbeit = () => P.busy > .12 || G.saison?.redet() || G.setz?.on || G.park?.on || G.lifts.some(l => l.owned && l.engine?.sk && (l.engine.sk.blick > 0 || l.engine.sk.st) && l.checks[0].at.distanceTo(P.pos) < 5);
  // Wie weit die Kamera nach hinten darf, bis eine Wand kommt. u = Richtung nach hinten
  const frei = (x, z, ux, uz, L) => { let k = L; const t = (b, m) => { const a = x - b.x, d = z - b.z, lx = a * b.c - d * b.s, lz = a * b.s + d * b.c, vx = ux * b.c - uz * b.s, vz = ux * b.s + uz * b.c, hw = b.hw + m, hd = b.hd + m; if (Math.abs(lx) < hw && Math.abs(lz) < hd) return; let t0 = 0, t1 = k; for (const [l, v, h] of [[lx, vx, hw], [lz, vz, hd]]) { if (Math.abs(v) < 1e-6) { if (Math.abs(l) > h) return; continue; } const A = (-h - l) / v, B = (h - l) / v; t0 = Math.max(t0, Math.min(A, B)); t1 = Math.min(t1, Math.max(A, B)); } if (t0 < t1) k = Math.min(k, t0); };
    for (const b of G.colliders) if (Math.max(b.hw, b.hd) > .9 && Math.abs(b.x - x) + Math.abs(b.z - z) < 40) t(b, .3); for (const b of G.daecher || []) t(b, .2); return Math.max(0, k); };
  const abstand = () => { const l = P.lift; return (P.mode === 'ride' ? l.kind === 'gondel' ? 8.5 : l.t === 2 ? 5.6 : 4.6 : 3.9) * zoom * (innerWidth < innerHeight ? 1.12 : 1); };

  const u0 = G.updatePlayer; G.updatePlayer = dt => {
    u0(dt); if (P.mode === 'walk' && dt > 0) { /* weiches Tempo, Sprung und Neigung in der Kurve für die eigene Figur */ const t = P.gang ||= { v: 0, h: 0, r: 0, y: P.yaw }, y = gier ?? P.yaw, d = G.angDiff(t.y, y) / dt; t.y = y; t.v = G.damp(t.v, P.vel ? Math.hypot(...P.vel) : 0, 9, dt); t.h = G.damp(t.h, P.air > .05 ? 1 : 0, 16, dt); t.r = G.damp(t.r, G.clamp(-d * t.v * .009, -.13, .13), 5, dt); } const c = P.cam, p = P.pos; if (!c || G.title) return; if (!base) { base = V3(); o = V3(); w = V3(); letzt = V3(); q = new THREE.Quaternion(); e = new THREE.Euler(); }
    // Umschalten zwischen Laufen, Fahren und Ansichten: kurz weich hinüber statt hart geschnitten
    if (modus !== P.mode && P.mode === 'ride' && art === 'third' && P.lift.t === 2) P.yaw = P.lift.yaw + (P.seat < P.lift.cap / 2 ? -1.05 : 1.05); /* im Sessel schräg von der Seite, sonst verdeckt ihn die Lehne */
    if (modus !== P.mode || wahl !== art) { if (!sofort && modus && letzt.distanceTo(p) < 30) ueb = { t: 0, o: letzt.clone().sub(p), q: q.clone() }; modus = P.mode; wahl = art; }
    let sicht = false;
    if (fuss()) {
      const third = art === 'third', da = third && innen(), hand = third && arbeit(); if (hand) werk = 1.1; else werk = Math.max(0, werk - dt); const nahe = !third || da || werk > 0 || P.auf > 0;
      let soll = nahe ? 0 : abstand(); const y = P.yaw, pv = P.pitch - .16, el = Math.min(0, pv), ch = Math.cos(el); if (soll) { const f = frei(p.x, p.z, -Math.sin(y), -Math.cos(y), soll * ch) / ch; if (f < soll) soll = f < (nah ? 1.7 : 1.35) ? 0 : f; } nah = !soll;
      D = sofort ? soll : G.damp(D, soll, soll < D ? (nahe ? 9 : 16) : 4.5, dt); if (D < .02) D = 0;
      if (D) { const k = Math.min(1, D / 2.2), E = G.lerp(-P.pitch, -el, k); /* Neigung nach unten */ const eh = G.lerp(1.66, P.mode === 'ride' && P.lift.t === 2 ? 1.0 : 1.32, k); base.set(p.x, p.y + eh, p.z); const cE = Math.cos(E); o.set(base.x - Math.sin(y) * cE * D, base.y + Math.sin(E) * D, base.z - Math.cos(y) * cE * D);
        const bo = Math.max(G.surf(o.x, o.z) + .5, G.surf((o.x + p.x) / 2, (o.z + p.z) / 2) + .35); o.y = Math.max(o.y, G.lerp(o.y, bo, k)); hoch = sofort || hoch === undefined ? o.y - p.y : G.damp(hoch, o.y - p.y, 14, dt); o.y = Math.max(p.y + hoch, G.surf(o.x, o.z) + .3);
        const ho = Math.hypot(o.x - base.x, o.z - base.z), n = G.lerp(P.pitch, Math.atan2(base.y - o.y, ho) + Math.max(0, pv), k); c.position.copy(o); c.rotation.set(n, y + PI, 0, 'YXZ'); } else hoch = undefined;
      sicht = D > 1.25;
      // Die Figur schaut dorthin, wo sie hinläuft. Beim Stehen kann man sich um sie herum drehen
      const v = P.vel && P.mode === 'walk' ? Math.hypot(...P.vel) : 0; if (gier === null || !sicht || sofort) gier = y; if (v > .5) gier += G.angDiff(gier, Math.atan2(P.vel[0], P.vel[1])) * (1 - Math.exp(-11 * dt)); if (P.mode !== 'walk') gier = P.lift.yaw;
    } else { D = 0; hoch = undefined; gier = null; werk = 0; sicht = true; if (art === 'first') { augen(c, dt); sicht = false; } }
    scheiben(art === 'first' && (P.mode === 'cat' || P.mode === 'raupe') ? P.veh[P.mode].m : null);
    if (ueb) { ueb.t += dt / .42; if (ueb.t >= 1) ueb = null; else { const s = 1 - ueb.t * ueb.t * (3 - 2 * ueb.t); w.copy(p).add(ueb.o); c.position.lerp(w, s); if (P.mode !== 'ride') c.position.y = Math.max(c.position.y, G.surf(c.position.x, c.position.z) + .4); c.quaternion.slerp(ueb.q, s); if (c.position.distanceTo(w.set(p.x, p.y + 1.6, p.z)) < 1.2) sicht = false; } }
    fig = sicht; letzt.copy(c.position); q.copy(c.quaternion); sofort = false; for (const k of c.children) if (sicht && k.visible) k.visible = false; document.body.classList.toggle('third', sicht && fuss());
  };
  // Aus der Kabine schaut man durch klare Scheiben
  let klar = null; const scheiben = m => { if (klar === m) return; for (const [o, an] of [[klar, true], [m, false]]) o?.traverse(k => { if (k.material === G.mat.glass) k.visible = an; }); klar = m; };
  // First Person auf Ski und im Fahrzeug
  const SITZ = { alt: [0, 1.66, -.34], toeff: [0, 1.72, -.34], raupe: null, cat: null }, VOR = { cat: .55, raupe: .30 }; /* näher an der Scheibe: Dach und Pfosten stehen nicht im Bild */ let tief = 0, kipp = 0, roll = 0;
  const augen = (c, dt) => { const p = P.pos, y = P.yaw + P.camYaw; if (P.mode === 'ski') { tief = G.damp(tief, Math.abs(P.v) > 1.2 ? 1 : 0, 6, dt); const h = 1.64 - tief * .20, vor = .06 + tief * .22; hoch = undefined; kipp = G.damp(kipp, -(P.bpitch || 0) * .75, 7, dt); roll = G.damp(roll, -(P.roll || 0) * .28, 7, dt); c.position.set(p.x + Math.sin(P.yaw) * vor, p.y + h, p.z + Math.cos(P.yaw) * vor); c.rotation.set(G.clamp(kipp - .30 + P.camPitch, -1.2, 1), y + PI, roll, 'YXZ'); return; }
    if (P.mode === 'fraese') { const d = P.veh.fraese.gross ? 1.68 : 1.27, x = p.x - Math.sin(P.yaw) * d, z = p.z - Math.cos(P.yaw) * d; c.position.set(x, G.height(x, z) + G.snow.depth(x, z) * .85 + 1.68, z); c.rotation.set(G.clamp(-.28 + P.camPitch, -1.2, 1), y + PI, 0, 'YXZ'); return; }
    const m = P.veh[P.mode].m; m.updateMatrixWorld(); const s = SITZ[P.mode] || [m.seat[0], m.seat[1] + 1.27, m.seat[2] + .16]; c.position.set(s[0], s[1], s[2] + (VOR[P.mode] || 0)).applyMatrix4(m.matrixWorld); const a = new THREE.Euler().setFromQuaternion(m.quaternion, 'YXZ'); kipp = G.damp(kipp, -a.x, 9, dt); roll = G.damp(roll, -a.z * .7, 9, dt); c.rotation.set(G.clamp(kipp - (P.mode === 'cat' || P.mode === 'raupe' ? .12 : .26) + P.camPitch, -1.2, 1), y + PI, roll, 'YXZ'); };

  // Eigene Figur beim Laufen, Warten und Mitfahren
  const g0 = G.playerFigure; G.playerFigure = () => { const f = g0(); if (f && !fig && !kino() && !fuss()) return null; if (f || kino() || G.title || !fig || !fuss()) return f; const b = { pos: P.pos, yaw: gier ?? P.yaw, look: P.look, size: 1.03, nah: true, id: 3, pose: 0, amp: 0, phase: G.U.uTime.value }, v = P.vel ? Math.hypot(...P.vel) : 0;
    if (P.mode === 'walk') { const t = P.gang || { v, h: 0, r: 0 }; b.phase = P.bob || 0; b.geht = t.v; b.amp = .55 * G.ss(.12, 1.1, t.v); b.hoch = t.h > .02 ? t.h : 0; b.roll = t.r; b.greift = v < .4 && (G.keys.KeyE || G.keys.Act) && !document.getElementById('act').hidden; return b; }
    if (P.mode === 'wait') return { ...b, pose: 1 }; const l = P.lift; return { ...b, yaw: l.yaw + (l.kind === 'gondel' && P.seat >= 4 ? PI : 0), pose: l.t === 2 ? 3 : 4, seil: l.t === 0, seat: P.seat, pitch: l.t === 2 ? 0 : -.05 }; };

  G.kamera = { get art() { return art; }, get name() { return ART[art]; }, get third() { return art === 'third'; }, sofort: () => { sofort = true; ueb = null; },
    set(a, still) { if (!ART[a] || a === art) return; art = a; try { localStorage.setItem(KEY, a); } catch { } if (!still) G.toast(`Kamera: ${ART[a]}`); }, weiter(still) { G.kamera.set(FOLGE[(FOLGE.indexOf(art) + 1) % 3], still); } };
  addEventListener('keydown', e => { if (e.code !== 'KeyV' || e.repeat || G.title || G.ui.open || G.paused || kino() || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return; G.kamera.weiter(); });
  document.addEventListener('wheel', e => { if (e.target.id !== 'view' || G.paused || art !== 'third' || !fuss()) return; zoom = G.clamp(zoom * Math.exp(e.deltaY * .0011), .6, 1.8); }, { passive: true });
}
