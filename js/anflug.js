// Kurzer Flug vom Berg zu dir, beim Weiterspielen und im Freispiel: knapp drei Sekunden. Beginnt beim neusten Lift, zeigt dich kurz von hinten und endet genau in der Kamera vom Spiel.
// Die neue Karriere hat ihren Intro-Film (introfilm.js). Antippen oder eine Taste überspringt. Wer im System weniger Bewegung wünscht, startet ohne Flug
{
  const P = G.player, ui = G.ui, K = G.kino, n = document.getElementById('night'), Q = new URLSearchParams(location.search), PI = Math.PI, f1 = K.frame, h1 = Object.getOwnPropertyDescriptor(K, 'hour').get, ruhig = matchMedia('(prefers-reduced-motion:reduce)');
  const T1 = 2.05, T2 = 2.85, sm = (a, b, t) => { const q = G.clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); }, weich = q => q * q * q * (q * (q * 6 - 15) + 10), mix = (a, b, k) => a.map((q, i) => G.lerp(q, b[i], k)); let v = null, halt = null;
  { const c = document.createElement('style'); c.textContent = 'body.anflug #night #nBl{display:none}body.anflug #night::after{transition:opacity .32s}body.anflug #night.zu::after{transition:opacity .13s}body.anflug #night.gleich::after{transition:none;opacity:1}'; document.head.append(c); }

  // ---------- Planen: Endbild vom Spiel, Punkt hinter dir, Startpunkt am Berg
  const kasten = (o, x, z, m) => { const a = x - o.x, b = z - o.z; return Math.abs(a * o.c - b * o.s) < o.hw + m && Math.abs(a * o.s + b * o.c) < o.hd + m; }, haus = (x, z, m = .7) => (G.daecher || []).some(o => kasten(o, x, z, m)) || G.colliders.some(o => o.hw > 1.5 && o.hd > 1.5 && kasten(o, x, z, m));
  const planen = () => { G.freeze = G.paused = false; P.was3 = false; G.kamera?.sofort(); for (let i = 0; i < 30; i++) G.updatePlayer(.03); G.freeze = G.paused = true;
    const c = G.cam, e = new THREE.Euler().setFromQuaternion(c.quaternion, 'YXZ'), p = P.pos, E = v.E = { o: c.position.toArray(), yaw: e.y + PI, pit: e.x, fov: c.fov }, f = [Math.sin(E.yaw), Math.cos(E.yaw)], fuss = v.fuss = P.mode === 'walk';
    v.innen = fuss && (G.boden(p.x, p.z) !== null || (G.daecher || []).some(o => kasten(o, p.x, p.z, 0)) || G.unterstandOrt && Math.abs(p.x - G.unterstandOrt.x) < G.unterstandOrt.w / 2 && Math.abs(p.z - G.unterstandOrt.z) < 3.6 || G.lifts.some(l => l.owned && /sessel4|gondel/.test(l.kind) && [l.a, l.b].some(q => Math.hypot(q.x - p.x, q.z - p.z) < 8)));
    // Hinter dir. Steht dort ein Haus, kommt die Kamera von oben
    let D = 4.4, B; if (fuss) while (D > 1.8 && [1, .8, .6].some(k => haus(p.x - f[0] * D * k, p.z - f[1] * D * k))) D -= .3;
    if (v.innen) B = [[p.x - f[0] * 5, p.y + 14, p.z - f[1] * 5], -.75]; else if (!fuss) B = [[E.o[0] - f[0] * 3.5, E.o[1] + 2.2, E.o[2] - f[1] * 3.5], E.pit - .10]; else if (D <= 1.8) B = [[p.x - f[0], p.y + 7, p.z - f[1]], -.70]; else B = [[p.x - f[0] * D, Math.max(p.y + 3.5, G.surf(p.x - f[0] * D, p.z - f[1] * D) + 2), p.z - f[1] * D], -.30]; [v.B, v.pB] = B; const b = v.B;
    // Am Berg: beim neusten Lift, etwa 160 m weg. Wer selber oben steht, bekommt ihn von weiter oben
    let L = null, A = null; for (const l of G.lifts) if (l.owned) L = l; const weit = q => Math.hypot(q[0] - p.x, q[1] - p.z);
    if (L && p.z > -70) { for (let s = .1; s <= 1; s += .05) { const q = [G.lerp(L.a.x, L.b.x, s) + L.side.x * 9, G.lerp(L.a.z, L.b.z, s) + L.side.z * 9]; A = q; if (weit(q) > 160) break; } if (weit(A) < 60) A = null; } if (!A) { L = null; const d = Math.min(130, p.z + 470); A = d > 45 ? [p.x * .9, p.z - d] : [p.x, p.z + 120]; }
    // Höhe: über Bäume und Dächer hinweg, erst ganz am Schluss steil hinunter
    const w = Math.hypot(A[0] - b[0], A[1] - b[2]); let h = Math.max(18, G.surf(...A) + 17 - b[1]); for (let d = 3; d < w; d += d < 30 ? 1.5 : 6) { const u = d / w, x = G.lerp(b[0], A[0], u), z = G.lerp(b[2], A[1], u); h = Math.max(h, (G.surf(x, z) + 3 + 11 * sm(3, 10, d) - b[1]) / u ** .55); } v.h = Math.min(h, 150); v.A = A; const y0 = b[1] + v.h;
    // Schaust du zum Berg, fliegt die Kamera rückwärts zu dir und sieht den Berg. Schaust du ins Tal, fliegt sie vorwärts. So dreht sie sich möglichst wenig
    const r = [A[0] - p.x, A[1] - p.z], zumBerg = r[0] * f[0] + r[1] * f[1] >= 0; v.yA = zumBerg ? L ? L.yaw : Math.atan2(...r) : Math.atan2(-r[0], -r[1]); v.pA = zumBerg ? L ? G.clamp(Math.atan2(L.b.y + 4 - y0, Math.hypot(L.b.x - A[0], L.b.z - A[1])), -.30, .25) : -.05 : Math.atan2(p.y - y0, weit(A)) + .04; v.dy = G.angDiff(v.yA, E.yaw); };

  const start = () => { v = { t: 0, n: 0, s: performance.now(), l: performance.now() }; G.freeze = G.paused = true; document.body.classList.add('kino', 'anflug'); n.className = 'on gleich'; };
  const ende = () => { const w = v, c = G.cam, E = w.E, T = halt; v = halt = null; if (E) { c.position.set(...E.o); c.rotation.set(E.pit, E.yaw - PI, 0, 'YXZ'); if (c.fov !== E.fov) { c.fov = E.fov; c.updateProjectionMatrix(); } } Object.assign(G.weather, G.weatherT); if (P.tools?.g) P.tools.g.visible = true; document.body.classList.remove('kino', 'anflug'); n.className = ''; if (!ui.open) G.freeze = G.paused = false; w.danach?.(); for (const a of T || []) G.toast(...a); };

  // ---------- In der Spielschleife vor dem Zeichnen
  Object.defineProperty(K, 'hour', { get: () => v ? G.hour : h1.call(K) }); Object.defineProperty(K, 'ort', { get: () => v ? P.pos : null });
  K.frame = () => { if (!v) return f1.call(K); if (!v.E) planen(); const j = performance.now(), dt = Math.min(.2, (j - v.l) / 1000); v.l = j; if (++v.n > 3 && !v.steht) v.t += dt; const t = v.t, E = v.E, c = G.cam, b = v.B; if (t >= (v.innen ? T1 + .45 : T2)) { ende(); return false; }
    G.freeze = G.paused = true; if (!v.steht) { for (const l of G.lifts) if (l.owned) l.update(dt); G.updateGuests(dt); }
    const s = weich(G.clamp(t / T1, 0, 1)), u = 1 - s, k = sm(.05, 1, s); let o = [G.lerp(b[0], v.A[0], u), b[1] + v.h * u ** .55, G.lerp(b[2], v.A[1], u)], y = v.yA + v.dy * k, pi = G.lerp(v.pA, v.pB, k);
    if (v.innen) { if (t > T1 + .08) { o = E.o; y = E.yaw; pi = E.pit; } } else { const w = sm(T1 - .40, T2, t); o = mix(o, E.o, w); y = v.yA + v.dy * G.lerp(k, 1, w); pi = G.lerp(pi, E.pit, w); }
    c.position.set(...o); c.rotation.set(pi, y - PI, 0, 'YXZ'); if (c.fov !== E.fov) { c.fov = E.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld(); if (P.tools?.g) P.tools.g.visible = false; v.fig = Math.hypot(o[0] - P.pos.x, o[1] - P.pos.y - 1.6, o[2] - P.pos.z) > .95 && !(v.innen && t > T1);
    // Bei Schnee und Nebel ist die Sicht am Anfang frei
    { const q = sm(.3, 1, s), W = G.weather, Z = G.weatherT; W.fog = G.lerp(Math.min(.05, Z.fog), Z.fog, q); W.snow = Z.snow * q; W.cloud = Z.cloud; }
    n.classList.toggle('gleich', v.n < 4); n.classList.toggle('zu', !!v.innen && t > T1 - .14 && t < T1 + .12); return true; };
  // Du selbst bist von aussen zu sehen
  const g1 = G.playerFigure; G.playerFigure = () => !v ? g1() : !v.fig ? null : v.fuss ? (g1(), { pos: P.pos, yaw: P.yaw, look: P.look, size: 1.03, pose: 0, amp: 0, phase: G.U.uTime.value, nah: true, id: 3 }) : g1();
  const weg = e => { if (!v) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && !v.wartet && (e.timeStamp || performance.now()) - v.s > 350) ende(); /* zählt, wann gedrückt wurde: Was während des Ladebilds getippt wurde, überspringt nichts */ }; n.addEventListener('pointerdown', weg); addEventListener('keydown', weg, true);

  // ---------- Einhängen. Meldungen und die Arbeitswahl vom Freispiel warten, bis du da bist
  const t1 = G.toast; G.toast = (...a) => halt ? void halt.push(a) : t1(...a); const a1 = ui.arbeit; ui.arbeit = () => { if (v) v.danach = () => a1.call(ui); else a1.call(ui); };
  const b1 = G.begin; G.begin = sv => { if (!sv || G.fast || ruhig.matches || Q.has('test') && !G.anflugTest) return b1(sv); halt = []; try { b1(sv); start(); } catch (e) { const T = halt; halt = v = null; for (const a of T) G.toast(...a); throw e; } };
  G.anflug = { an: () => !!v, zeit(t) { if (v) { v.t = t; v.steht = 1; } }, /* warte: der Flug steht still und lässt sich nicht überspringen (warmlauf.js bereitet den Berg vor), weiter: jetzt von vorn fliegen */ warte(nah) { if (v) { v.t = nah && v.E ? (v.innen ? T1 + .2 : T2 - .02) : 0; /* nah: die Kamera steht schon fast bei dir, so wird vorbereitet, was du gleich siehst */ v.steht = v.wartet = 1; v.s = performance.now(); } }, weiter() { if (v) { v.steht = v.wartet = 0; v.t = 0; v.n = 0; v.l = v.s = performance.now(); } }, los() { halt = []; start(); }, aus() { if (v) ende(); }, plan: () => v };
}
