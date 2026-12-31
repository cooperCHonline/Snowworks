// Übergang ins Spiel beim Start einer neuen Karriere, gleich nach dem Intro-Film (introfilm.js): gut zwei Sekunden, die Kamera dreht um dich herum bis dorthin, wo sie im Spiel steht
{
  const ui = G.ui, P = G.player, n = document.getElementById('night'), K = G.kino, f0 = K.frame, h0 = Object.getOwnPropertyDescriptor(K, 'hour').get; let v = null;
  const DAUER = 10.6, C = 7.9, TEMPO = 1.25, sm = (a, b, t) => { const q = G.clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
  // Hier beginnt die Kamera: schräg vor dir
  const anfang = () => { const p = P.pos, x = p.x + Math.sin(P.yaw) * 6.5, z = p.z + Math.cos(P.yaw) * 6.5; return [x, G.height(p.x, p.z) + 2.7, z]; };
  const ende = () => { const go = v.go, v0 = v.lief; v = null; G.nachtHimmel(null); G.lifts[0].running = v0; if (!v0) G.lifts[0].vel = 0; Object.assign(G.weather, G.weatherT); document.body.classList.remove('kino', 'vorspann'); n.className = ''; if (P.tools?.g) P.tools.g.visible = true; dispatchEvent(new Event('resize')); G.freeze = G.paused = false; go(); };
  G.vorspann = go => { v = { lief: G.lifts[0].running, t: C, n: 0, s: performance.now(), l: performance.now(), go, q: anfang(), hour: 15.9 }; G.freeze = G.paused = true; G.lifts[0].running = true; document.body.classList.add('kino', 'vorspann'); n.className = 'on zu'; };
  G.vorspannZeit = t => { if (v) { v.t = t; v.steht = 1; } }; G.vorspannAus = () => { if (v) ende(); };
  Object.defineProperty(K, 'hour', { get: () => v ? v.hour : h0.call(K) });
  K.frame = () => { if (!v) return f0.call(K); const j = performance.now(), dt = Math.min(.1, (j - v.l) / 1000); v.l = j; if (++v.n > 4 && !v.steht) v.t += dt * TEMPO; const t = v.t; if (t >= DAUER) { ende(); return false; }
    G.freeze = G.paused = true; G.lifts[0].update(dt); const c = G.cam, p = P.pos, q = v.q, f = [Math.sin(P.yaw), Math.cos(P.yaw)], fovE = c.aspect < .8 ? 74 : 62; let o, z; v.fig = null;
    if (G.kamera?.third) { // Third Person: um dich herum bis genau dorthin, wo die Kamera im Spiel steht
      if (!v.E) { G.kamera.sofort(); P.was3 = false; for (let i = 0; i < 3; i++) G.updatePlayer(0); const e = new THREE.Euler().setFromQuaternion(c.quaternion, 'YXZ'); v.E = { o: c.position.toArray(), r: [e.x, e.y] }; }
      const s = sm(C, DAUER, t), E = v.E, a0 = Math.atan2(q[0] - p.x, q[2] - p.z), r0 = Math.hypot(q[0] - p.x, q[2] - p.z), re = Math.hypot(E.o[0] - p.x, E.o[2] - p.z), a = a0 + G.angDiff(a0, P.yaw + Math.PI) * s, r = G.lerp(r0, re, s), w = Math.cos(E.r[0]), z2 = [E.o[0] - Math.sin(E.r[1]) * w * re, E.o[1] + Math.sin(E.r[0]) * re, E.o[2] - Math.cos(E.r[1]) * w * re]; o = [p.x + Math.sin(a) * r, G.lerp(q[1], E.o[1], s), p.z + Math.cos(a) * r]; z = [p.x, p.y + 1.3, p.z].map((k, i) => G.lerp(k, z2[i], s)); v.fig = 1; }
    else { const s = sm(C, DAUER, t), a0 = Math.atan2(q[0] - p.x, q[2] - p.z), r0 = Math.hypot(q[0] - p.x, q[2] - p.z), d = G.angDiff(a0, P.yaw + Math.PI), a = a0 + d * sm(0, .72, s), r = r0 * (1 - sm(0, .55, s)) + 2.5 * sm(0, .55, s) * (1 - sm(.62, 1, s)); o = [p.x + Math.sin(a) * r, G.lerp(q[1], p.y + 1.66, sm(0, .8, s)), p.z + Math.cos(a) * r]; const w = sm(.35, .85, s), T = Math.tan(P.pitch) * 12; z = [p.x + f[0] * 12 * w, G.lerp(p.y + 1.35, p.y + 1.66 + T, w), p.z + f[1] * 12 * w]; if (r > .75) v.fig = 1; }
    c.fov = G.lerp(fovE - 8, fovE, sm(6, DAUER, t)); c.updateProjectionMatrix(); c.position.set(...o); c.lookAt(...z); if (P.tools?.g) P.tools.g.visible = false;
    // Goldener Himmel, am Schluss genau das Licht des ersten Morgens (17.8 Uhr steht die Sonne gleich tief wie um 7 Uhr)
    v.hour = G.lerp(15.9, 17.8, sm(1.5, DAUER - .6, t)); G.nachtHimmel({ abend: sm(1.0, 4.0, t) * (1 - sm(7.6, DAUER, t)) * .8, seite: -1, warm: sm(1.0, 4.0, t) * (1 - sm(7.6, DAUER, t)) * .12, t, h: G.ren.domElement.height });
    n.classList.toggle('zu', v.n < 6); return true; };
  // Du selbst bist im Vorspann von aussen zu sehen und winkst
  const g0 = G.playerFigure; G.playerFigure = () => v ? v.fig ? (g0(), { pos: P.pos, yaw: P.yaw, look: P.look, size: 1.03, pose: 0, amp: 0, phase: G.U.uTime.value, wave: v.t < 9.2 ? 1 : 0, nah: true, id: 3 }) : null : g0();
  const weg = e => { if (!v || performance.now() - v.s < 500) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) ende(); }; n.addEventListener('pointerdown', weg); addEventListener('keydown', weg, true);
}
