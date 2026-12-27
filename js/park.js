// Parkschaufel: Schanzen, Wellen, Steilkurven und Boxen aus Schnee bauen. v = in Fahrtrichtung, s = seitwärts, Rückgabe = Höhe in Metern
{
  const S = G.snow, side = (s, w) => 1 - G.ss(w, w + .7, Math.abs(s)), F = [
    { id: 'kicker', n: 'Kleine Schanze', p: 40, t: 3, r: 6, d: 7, fn: (v, s) => Math.abs(s) > 2.6 || v < -4.4 || v > 3 ? null : (v < 1.6 ? 1.1 * Math.max(0, (v + 4) / 5.6) ** 1.7 : v < 2.1 ? 1.1 * (1 - (v - 1.6) / .5) : 0) * side(s, 1.5) },
    { id: 'tisch', n: 'Grosse Schanze', p: 180, t: 5, r: 13, d: 12, fn: (v, s) => Math.abs(s) > 3.4 || v < -9 || v > 11 ? null : (v < -1.5 ? 2.0 * Math.max(0, (v + 8.6) / 7.1) ** 1.6 : v < 3.5 ? 1.85 : 1.85 * (1 - G.ss(3.5, 10.6, v))) * side(s, 2.3) },
    { id: 'wellen', n: 'Wellen', p: 60, t: 3.5, r: 10, d: 10, fn: (v, s) => Math.abs(s) > 3 || Math.abs(v) > 8.4 ? null : .85 * Math.max(0, Math.cos(v / 5.2 * 6.283)) ** 1.2 * side(s, 2.1) * (1 - G.ss(6.6, 8, Math.abs(v))) },
    { id: 'kurve', n: 'Steilkurve', p: 70, t: 3.5, r: 9, d: 9, fn: (v, s) => Math.abs(v) > 7 || s < -2.6 || s > 4 ? null : 1.7 * G.ss(-1.2, 2.4, s) * (1 - G.ss(2.7, 3.7, s)) * (1 - (Math.abs(v) / 7) ** 4) },
    { id: 'box', n: 'Box', p: 120, t: 2.5, r: 6, d: 7, box: true, fn: (v, s) => Math.abs(s) > 1.7 || Math.abs(v) > 5 ? null : .46 * G.ss(-4.4, -2.6, v) * (1 - G.ss(2.7, 3.1, v)) * (1 - G.ss(.45, .95, Math.abs(s))) }
  ];
  let ghost, group, cur = null; const L = G.parkList = [], dir = a => [Math.sin(a), Math.cos(a)];
  const boxMesh = () => { const B = new G.MBuilder(); B.use('lack').rbox(0x1f5fa8, .62, .12, 5.4, 0, .02, .1, .03); B.rbox(0xe9a81c, .50, .02, 5.3, 0, .09, .1, .008); B.use('metall'); for (const s of [-1, 1]) B.tube(0xc3c9ce, [[s * .30, .07, -2.65], [s * .30, .08, 0], [s * .30, .07, 2.85]], .022, 4, 8); B.use('lack'); for (let i = 0; i < 6; i++) B.rbox(0xffffff, .30, .006, .18, 0, .102, -2 + i * .85, .002, 0, .6); return B.mesh(); };
  const mesh = e => { const f = F[e.t]; if (!f.box) return; const m = boxMesh(), [dx, dz] = dir(e.a), y = v => G.height(e.x + dx * v, e.z + dz * v); m.position.set(e.x, (y(-2) + y(2)) / 2 + .03, e.z); m.rotation.set(-Math.atan2(y(2) - y(-2), 4), e.a, 0, 'YXZ'); e.m = m; group.add(m); };
  const K = G.park = {
    F, form: 0, on: false,
    init(scene) { group = new THREE.Group(); scene.add(group); const g = new THREE.PlaneGeometry(1, 1, 16, 48); ghost = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: .42, side: THREE.DoubleSide, depthWrite: false })); ghost.frustumCulled = false; ghost.visible = false; ghost.renderOrder = 8; const w = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: .16, depthWrite: false })); w.frustumCulled = false; w.renderOrder = 9; ghost.add(w); scene.add(ghost); },
    toggle(v = !K.on) { if (!G.up.park) return; K.on = v && G.player.mode === 'walk'; if (!K.on) K.drop(); G.audio.click(); G.ui.tools(); },
    next() { if (!K.on) return; K.drop(); K.form = (K.form + 1) % (F.length + 1); G.audio.click(); G.ui.tools(); },
    name() { return K.form < F.length ? `${F[K.form].n}, CHF ${F[K.form].p}` : 'Abtragen'; },
    drop() { if (cur) { G.cash += cur.p; cur = null; K.rebuild(); G.ui.top(); } },
    rebuild() { S.flat(); group.clear(); for (const e of L) { const [dx, dz] = dir(e.a), f = F[e.t]; S.shape(e.x, e.z, dx, dz, f.r + 1, f.fn); } for (const e of L) mesh(e); S.nav = true; },
    load(a) { L.length = 0; for (const e of a || []) if (F[e[0]]) L.push({ t: e[0], x: e[1], z: e[2], a: e[3] }); if (L.length || S.park) K.rebuild(); else group.clear(); },
    pack: () => L.map(e => [e.t, +e.x.toFixed(1), +e.z.toFixed(1), +e.a.toFixed(3)]),
    spot() { const P = G.player, d = F[Math.min(K.form, F.length - 1)].d, h = K.form < F.length ? d : 4; return { x: P.pos.x + Math.sin(P.yaw) * h, z: P.pos.z + Math.cos(P.yaw) * h, a: P.yaw }; },
    // Was man gerade tun kann (für den grossen Knopf)
    action() {
      const s = K.spot(); if (K.form === F.length) { let b = null, m = 6; for (const e of L) { const d = Math.hypot(e.x - s.x, e.z - s.z); if (d < m) { m = d; b = e; } } return b ? { label: F[b.t].n + ' abtragen', hold: 1.6, tool: 'shovel', d: 0, fn: () => { L.splice(L.indexOf(b), 1); K.rebuild(); G.audio.done(); } } : { label: 'Hier steht nichts zum Abtragen', fn: () => G.audio.bad(), d: 0 }; }
      const f = F[K.form]; if (!cur) { if (s.z > -4 || !S.isPiste(s.x, s.z) && S.at(s.x, s.z)[1] < .4) { if (s.z > -4) return { label: 'Bau weiter oben am Hang', fn: () => G.audio.bad(), d: 0 }; } if (G.cash < f.p) return { label: `Zu wenig Geld, kostet CHF ${f.p}`, fn: () => G.audio.bad(), d: 0 }; }
      return { label: cur ? `${f.n} fertig bauen` : `${f.n} bauen`, hold: f.t, tool: 'shovel', d: 0, keep: true, k0: () => cur ? cur.k : 0, prog: k => { if (!cur) { cur = { t: K.form, ...s, k: 0, p: f.p }; G.cash -= f.p; G.ui.top(); } if (k > cur.k + .02 || k >= 1) { cur.k = k; const [dx, dz] = dir(cur.a); S.shape(cur.x, cur.z, dx, dz, f.r + 1, f.fn, Math.min(.98, k)); } }, puff: () => { if (!cur) return; const [dx, dz] = dir(cur.a), v = (Math.random() - .6) * f.r, w = (Math.random() - .5) * 3, x = cur.x + dx * v - dz * w, z = cur.z + dz * v + dx * w; G.puff(x, G.surf(x, z) + .3, z, 14, 1.5); }, fn: () => { const e = { t: cur.t, x: cur.x, z: cur.z, a: cur.a }; cur = null; L.push(e); K.rebuild(); G.audio.done(); G.toast(`${f.n} steht. Probier sie auf den Ski aus.`, 'good'); G.save(); } };
    },
    frame() { const P = G.player, v = K.on && P.mode === 'walk' && !cur && K.form < F.length && !G.paused; ghost.visible = v; if (!v) return; const f = F[K.form], s = K.spot(), [dx, dz] = dir(s.a), p = ghost.geometry.attributes.position, W = 4.4, n = 17; for (let j = 0, k = 0; j < 49; j++) for (let i = 0; i < n; i++, k++) { const u = (i / (n - 1) * 2 - 1) * W, q = (j / 48 * 2 - 1) * f.r, h = f.fn(q, u), x = s.x + dx * q - dz * u, z = s.z + dz * q + dx * u; p.setXYZ(k, x, G.surf(x, z) * (h === null ? 1 : 0) + (h === null ? .02 : G.height(x, z) + h + .06), z); } p.needsUpdate = true; ghost.geometry.boundingSphere = null; ghost.material.color.setHex(G.cash < f.p || s.z > -4 ? 0xd0382c : 0xff8a2a); }
  };
}
