// Übergabe an die Sanität: kurzer Film. Zwei Sanitäter tragen die verletzte Person auf der Trage zur Ambulanz oder, wenn es noch keine gibt, in die Zentrale.
// Klick, Tippen, Esc, Enter oder Leertaste überspringt. Erst am Schluss läuft die gewohnte Übergabe mit Dank und Trinkgeld
{
  const R = G.rett, PI = Math.PI, ui = G.ui, TEST = new URLSearchParams(location.search).has('test'), TEMPO = 1.45, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ss = (a, b, x) => { x = G.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  // Weg der Trage (Mitte) und Kamera: Standort am Anfang und Ende, dazu Höhe
  const WEG = {
    zentrale: { p: [[-20.6, 35.3], [-18.4, 34.0], [-16.6, 33.45], [-13.6, 33.45]], k: [[-21.6, 29.2], [-19.0, 29.6]], h: 1.9, t: 'Gut gemacht! In der Zentrale wird die Person versorgt' },
    ambulanz: { p: [[-1.4, 48.0], [-3.6, 47.4], [-5.6, 46.4], [-7.9, 45.75]], k: [[-3.2, 42.4], [-4.6, 42.6]], h: 1.8, t: 'Gut gemacht! Ab hier übernimmt die Sanität' } };
  const css = document.createElement('style'); css.textContent = '#uebg{position:fixed;inset:0;z-index:58;cursor:pointer}#uebg[hidden]{display:none}#uebg i{position:absolute;left:0;right:0;height:9vh;background:#0a0f17}#uebg i:first-child{top:0}#uebg i:nth-child(2){bottom:0}#uebg p{position:absolute;left:0;right:0;bottom:calc(9vh + 14px);margin:0;padding:0 20px;text-align:center;color:#fff;font:600 clamp(17px,2.2vw,24px)/1.25 Barlow,Arial,sans-serif;text-shadow:0 1px 3px #000c,0 0 16px #0009}#uebg b{position:absolute;right:max(16px,env(safe-area-inset-right));bottom:calc(4.5vh - 10px);color:#ffffffc4;font:600 15px/20px Barlow,Arial,sans-serif}#uebg u{position:absolute;inset:0;background:#0a0f17;opacity:1;pointer-events:none}'; document.head.append(css);
  const el = document.createElement('div'); el.id = 'uebg'; el.hidden = true; el.innerHTML = '<i></i><i></i><p></p><b>Überspringen ›</b><u></u>'; document.body.append(el); const dunkel = el.querySelector('u');
  let F = null, trage = null, a_, b_;
  const bauen = () => { const m = R.bauLager(), B = new G.MBuilder(); B.use('metall'); for (const s of [-1, 1]) { B.cyl(0xb9c0c7, .018, .018, 3.3, s * .31, -.03, .03, PI / 2, 0, 0, 10); for (const z of [-1.52, 1.58]) B.cyl(0x14171b, .023, .023, .22, s * .31, -.03, z, PI / 2, 0, 0, 10); } for (const z of [-1.02, 1.12]) B.cyl(0xb9c0c7, .014, .014, .62, 0, -.03, z, 0, 0, PI / 2, 8); B.use('matt').rbox(0xe4571b, .60, .02, 2.2, 0, -.02, .05, .006); m.add(B.mesh()); m.visible = false; G.scene.add(m); return m; };
  const boden = (x, z) => G.boden?.(x, z) ?? G.surf(x, z);
  // Punkt auf dem Weg nach d Metern, Ecken weich
  const punkt = (P, d) => { let i = 0, r = d; while (i < P.length - 2) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (r <= l) break; r -= l; i++; } const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [G.lerp(a[0], b[0], r / l), G.lerp(a[1], b[1], r / l)]; };
  const mensch = (id, look) => ({ pos: V(), look, id, size: 1, yaw: 0, pose: 0, amp: 0, phase: id === 41 ? 0 : PI, nah: true });
  const start = () => {
    const s = R.tow, g = s?.g; if (!g) return ab0(); a_ ||= V(); b_ ||= V(); trage ||= bauen(); const tuer = G.zentraleStufe() > 1; WEG.zentrale.p = tuer ? [[-20.6, 39.2], [-18.4, 37.6], [-16.6, 36.95], [-13.4, 36.95]] : [[-20.6, 35.3], [-18.4, 34.0], [-16.6, 33.45], [-13.6, 33.45]]; WEG.zentrale.k = tuer ? [[-21.6, 32.7], [-19.0, 33.1]] : [[-21.6, 29.2], [-19.0, 29.6]]; const W = G.up.ambulanz && G.zentraleStufe() > 2 ? WEG.ambulanz : WEG.zentrale, P = G.player, c = G.cam, v = P.veh[P.mode]; let len = 0; for (let i = 1; i < W.p.length; i++) len += Math.hypot(W.p[i][0] - W.p[i - 1][0], W.p[i][1] - W.p[i - 1][1]);
    F = { W, s, g, len, t: 0, dauer: len / TEMPO, fov: c.fov, m: v?.m, t0: performance.now(), blick: V(), toast: [], v: mensch(41, R.san.look), h: mensch(42, G.sanLook(3)) };
    F.v.trage = -.10; F.h.trage = .26; P.v = 0; for (const k in G.keys) G.keys[k] = false; ui.close(); G.paused = true; ui.open = 'film'; document.body.classList.add('film'); el.querySelector('p').textContent = W.t; el.hidden = false; dunkel.style.opacity = 1; trage.visible = true; stell(0); };
  const stell = dt => { const { W, g, len, t, dauer } = F, d = Math.min(len - .001, t * TEMPO), mitte = punkt(W.p, d); let yaw = F.yaw; { const q = punkt(W.p, Math.min(len - .001, d + .9)), n = q[0] - mitte[0] || q[1] - mitte[1] ? Math.atan2(q[0] - mitte[0], q[1] - mitte[1]) : yaw; yaw = F.yaw = yaw === undefined ? n : yaw + G.angDiff(yaw, n) * (1 - Math.exp(-4 * dt)); }
    const fx = Math.sin(yaw), fz = Math.cos(yaw), wipp = Math.abs(Math.sin(t * 6.2)) * .014, gehn = d < len - .01;
    for (const [m, o] of [[F.v, 1.62], [F.h, -1.80]]) { const x = mitte[0] + fx * o, z = mitte[1] + fz * o; m.pos.set(x, boden(x, z) + .02, z); m.yaw = yaw; m.geht = gehn ? TEMPO : 0; m.amp = gehn ? .5 : 0; m.phase += dt * 6.2; }
    const y1 = F.v.pos.y, y0 = F.h.pos.y; trage.position.set(mitte[0], (y0 + y1) / 2 + .83 + wipp, mitte[1]); trage.rotation.set(-Math.atan2(y1 - y0, 3.4), yaw, 0, 'YXZ'); trage.updateMatrixWorld(); R.legt(trage, g); trage.scale.setScalar(1); g.hidden = !!trage.userData.modell; /* im fertigen Modell liegt die Person schon unter der Decke */
    F.s.m.visible = false; if (F.m) F.m.visible = false;
    const c = G.cam, p = ss(0, 1, t / dauer), h = innerWidth / innerHeight; a_.set(G.lerp(W.k[0][0], W.k[1][0], p), 0, G.lerp(W.k[0][1], W.k[1][1], p)); a_.y = G.surf(a_.x, a_.z) + W.h; b_.set(mitte[0] + fx * .7, trage.position.y + .05, mitte[1] + fz * .7); F.blick.copy(b_); c.position.copy(a_); const f = h < .8 ? 76 : 46; if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); } c.lookAt(b_); c.updateMatrixWorld();
    dunkel.style.opacity = Math.max(1 - t / .45, G.clamp((t - dauer + .45) / .45, 0, 1), 0).toFixed(3); };
  const ende = () => { if (!F) return; const f = F, c = G.cam; F = null; trage.visible = false; f.s.m.visible = true; if (f.m) f.m.visible = true; c.fov = f.fov; c.updateProjectionMatrix(); document.body.classList.remove('film'); el.hidden = true; ui.open = null; G.paused = G.freeze = false; for (const a of f.toast) G.toast(...a); ab0(); ui.top(); ui.tools(); ui.tasks(true); };
  // ---------- Einhängen
  const ab0 = R.ab; R.ab = () => { if (F) return; if (G.fast || G.title || !R.tow?.g || TEST && !G.filmTest) return ab0(); start(); };
  const s0 = G.sim; G.sim = dt => { if (!F) return s0(dt); F.t += dt; if (F.t > F.dauer + .1) { ende(); return s0(dt); } for (const l of G.lifts) l.update(dt); G.updateGuests(dt); stell(dt); };
  const t0 = G.setTime; G.setTime = (h, o, r) => t0(h, F ? F.blick : o, r);
  const f0 = R.folk; R.folk = () => F ? [F.v, F.h] : f0.call(R); const p0 = G.playerFigure; G.playerFigure = () => F ? null : p0();
  const o0 = G.toast; G.toast = (...a) => F ? void F.toast.push(a) : o0(...a);
  const weiter = e => { if (!F || performance.now() - F.t0 < 350) return; e?.preventDefault?.(); e?.stopImmediatePropagation?.(); F.t = Math.max(F.t, F.dauer - .3); };
  el.addEventListener('click', weiter); addEventListener('click', e => { if (F && document.pointerLockElement) weiter(e); }, true); document.addEventListener('pointerlockchange', e => { if (F && !document.pointerLockElement) weiter(e); });
  addEventListener('keydown', e => { if (F && ['Escape', 'Enter', 'Space', 'KeyE'].includes(e.code)) weiter(e); else if (F) { e.stopImmediatePropagation(); } }, true);
  G.uebergabe = { an: () => !!F, zeit(t) { F.t = t; stell(.05); }, dauer: () => F?.dauer, ende };
}
