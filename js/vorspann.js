// Vorspann: nur beim Start einer neuen Karriere. Etwa zehn Sekunden Flug: auf den Berg zu, dem alten Lift entlang hinunter, über den Platz zu dir und in deine Augen hinein
{
  const ui = G.ui, P = G.player, n = document.getElementById('night'), K = G.kino, f0 = K.frame, h0 = Object.getOwnPropertyDescriptor(K, 'hour').get; let v = null;
  const DAUER = 10.6, C = 7.9, sm = (a, b, t) => { const q = G.clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
  // Zeit, Ort der Kamera, Blickziel
  const bahn = () => { const L = G.lifts[0], a = L.a, b = L.b, p = P.pos, f = [Math.sin(P.yaw), Math.cos(P.yaw)], m = s => [G.lerp(a.x, b.x, s), G.lerp(a.y, b.y, s), G.lerp(a.z, b.z, s)], u = m(.62), o = m(.30), y = (x, z, h) => G.height(x, z) + h;
    return [[0, [-6, 168, 390], [8, 250, -520]], [2.0, [-20, 92, 205], [-2, 215, -480]], [3.5, [-36, 44, 70], [-30, 74, -260]], [4.9, [-47, y(-47, -44, 9), -44], [u[0], u[1] + 4, u[2]]], [6.3, [-55, y(-55, 3, 3.6), 3], [a.x + 1.5, a.y + 2.2, a.z - 4]], [C, [p.x + f[0] * 6.5, y(p.x, p.z, 2.7), p.z + f[1] * 6.5], [p.x, p.y + 1.3, p.z]]]; };
  const kurve = (B, t, k) => { let i = 0; while (i < B.length - 2 && t > B[i + 1][0]) i++; const A = B[i], E = B[i + 1], d = E[0] - A[0], s = G.clamp((t - A[0]) / d, 0, 1), s2 = s * s, s3 = s2 * s, st = j => { const a = B[Math.max(0, j - 1)], b = B[Math.min(B.length - 1, j + 1)]; return a[k].map((q, c) => (b[k][c] - q) / (b[0] - a[0])); }, m0 = st(i), m1 = st(i + 1); return A[k].map((q, c) => (2 * s3 - 3 * s2 + 1) * q + (s3 - 2 * s2 + s) * d * m0[c] + (3 * s2 - 2 * s3) * E[k][c] + (s3 - s2) * d * m1[c]); };
  const ende = () => { const go = v.go, v0 = v.lief; v = null; G.nachtHimmel(null); G.lifts[0].running = v0; if (!v0) G.lifts[0].vel = 0; Object.assign(G.weather, G.weatherT); document.body.classList.remove('kino', 'vorspann'); n.className = ''; if (P.tools?.g) P.tools.g.visible = true; dispatchEvent(new Event('resize')); G.freeze = G.paused = false; go(); };
  G.vorspann = go => { v = { lief: G.lifts[0].running, t: 0, n: 0, s: performance.now(), l: performance.now(), go, B: bahn(), hour: 15.9 }; G.freeze = G.paused = true; G.lifts[0].running = true; document.body.classList.add('kino', 'vorspann'); n.className = 'on zu'; };
  G.vorspannZeit = t => { if (v) { v.t = t; v.steht = 1; } }; G.vorspannAus = () => { if (v) ende(); };
  Object.defineProperty(K, 'hour', { get: () => v ? v.hour : h0.call(K) });
  K.frame = () => { if (!v) return f0.call(K); const j = performance.now(), dt = Math.min(.1, (j - v.l) / 1000); v.l = j; if (++v.n > 4 && !v.steht) v.t += dt; const t = v.t; if (t >= DAUER) { ende(); return false; }
    G.freeze = G.paused = true; G.lifts[0].update(dt); const c = G.cam, p = P.pos, B = v.B, f = [Math.sin(P.yaw), Math.cos(P.yaw)], fovE = c.aspect < .8 ? 74 : 62; let o, z; v.fig = null;
    if (t < C) { o = kurve(B, t, 1); z = kurve(B, t, 2); o[1] = Math.max(o[1], G.surf(o[0], o[2]) + 2.2); if (t > 5.6) v.fig = 1; }
    else { const s = sm(C, DAUER, t), q = B[B.length - 1][1], a0 = Math.atan2(q[0] - p.x, q[2] - p.z), r0 = Math.hypot(q[0] - p.x, q[2] - p.z), d = G.angDiff(a0, P.yaw + Math.PI), a = a0 + d * sm(0, .72, s), r = r0 * (1 - sm(0, .55, s)) + 2.5 * sm(0, .55, s) * (1 - sm(.62, 1, s)); o = [p.x + Math.sin(a) * r, G.lerp(q[1], p.y + 1.66, sm(0, .8, s)), p.z + Math.cos(a) * r]; const w = sm(.35, .85, s), T = Math.tan(P.pitch) * 12; z = [p.x + f[0] * 12 * w, G.lerp(p.y + 1.35, p.y + 1.66 + T, w), p.z + f[1] * 12 * w]; if (r > .75) v.fig = 1; }
    c.fov = G.lerp(fovE - 8, fovE, sm(6, DAUER, t)); c.updateProjectionMatrix(); c.position.set(...o); c.lookAt(...z); if (P.tools?.g) P.tools.g.visible = false;
    // Goldener Himmel, am Schluss genau das Licht des ersten Morgens (17.8 Uhr steht die Sonne gleich tief wie um 7 Uhr)
    v.hour = G.lerp(15.9, 17.8, sm(1.5, DAUER - .6, t)); G.nachtHimmel({ abend: sm(1.0, 4.0, t) * (1 - sm(7.6, DAUER, t)) * .8, seite: -1, warm: sm(1.0, 4.0, t) * (1 - sm(7.6, DAUER, t)) * .12, t, h: G.ren.domElement.height });
    n.classList.toggle('zu', v.n < 6); return true; };
  // Du selbst bist im Vorspann von aussen zu sehen und winkst
  const g0 = G.playerFigure; G.playerFigure = () => v ? v.fig ? (g0(), { pos: P.pos, yaw: P.yaw, look: P.look, size: 1.03, pose: 0, amp: 0, phase: G.U.uTime.value, wave: v.t < 9.2 ? 1 : 0, nah: true, id: 3 }) : null : g0();
  const weg = e => { if (!v || performance.now() - v.s < 500) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) ende(); }; n.addEventListener('pointerdown', weg); addEventListener('keydown', weg, true);
}
