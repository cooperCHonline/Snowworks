// Ski anziehen und ausziehen, Kinder anziehen. Vor dem Lift sucht sich jede Gruppe einen Platz, legt die Ski hin und steigt ein, ein Fuss nach dem anderen.
// Kleinen Kindern hilft jemand Grosses: Jacke zu, Helm gerade, Ski an. Nach dem Fahren geht es umgekehrt. Nur in deiner Nähe, weit weg geht alles sofort wie bisher.
// Aufgerufen aus gruppen.js, Haltungen in G.umziehPose (aus szenen.js)
{
  const W = G.Guest.prototype, leave0 = W.leave, abfahrt0 = W.abfahrt, R_ = Math.random, { lerp, ss, clamp } = G, PI = Math.PI, zeit = () => G.U.uTime.value, AN = 3.7, AUS = 3.5, HILFE = 3.5;
  const nah = (g, d = 42) => { const c = G.cam.position; return !G.fast && !G.title && G.phase === 'betrieb' && Math.abs(g.pos.x - c.x) < d && Math.abs(g.pos.z - c.z) < d; };
  // Ein Platz pro Gruppe, alle nebeneinander mit Blick zum Lift
  const plan = (g, art, ort, yaw) => { const gr = g.g; let u = gr.um; if (!u || u.art !== art || zeit() - u.t > 9 || u.n > 7) { const o = ort(); if (!o) return null; u = gr.um = { art, t: zeit(), o, yaw: yaw(o), n: 0 }; if (G.platzNehmen) G.platzNehmen(o[0], o[1], 1.6, 16); }
    const k = u.n++, q = (k + 1 >> 1) * (k % 2 ? 1 : -1) * 1.15, x = u.o[0] + Math.cos(u.yaw) * q, z = u.o[1] - Math.sin(u.yaw) * q; return { art, x, z, yaw: u.yaw, t: 0, tw: 0, da: false, v: R_() * .5 }; };
  const planAn = g => { const l = g.lift, p = g.pos; g.um = nah(g) && plan(g, 'an', () => { const k = .3; return G.freierPlatz(lerp(p.x, l.a.x, k), lerp(p.z, l.a.z, k), 0, 9, 1.7, 1, 2) || G.freierPlatz(p.x, p.z, 1, 12, 1.5, 1, 2); }, o => Math.atan2(l.a.x - o[0], l.a.z - o[1])); if (!g.um) g.skis = true; };
  const planAus = (g, hier) => { const p = g.pos; g.um = nah(g) && plan(g, 'aus', () => hier ? [p.x, p.z] : G.freierPlatz(p.x, p.z, 1, 12, 1.7, 1, 2), () => g.yaw); g.skis = !!g.um; };
  W.leave = function () { const s = this.skis, hier = this.state === 'gipfel'; this.um = null; leave0.call(this); if (s && !this.seil) planAus(this, hier); };
  W.abfahrt = function (P) { const s = this.skis, oben = this.state === 'gipfel'; abfahrt0.call(this, P); if (!s && oben && this.state === 'toPiste' && nah(this)) { this.um = plan(this, 'an', () => [this.pos.x, this.pos.z], () => this.yaw); if (this.um) this.skis = false; } };

  // Wer hilft dem Kind? Jemand Grosses aus der Gruppe, der auch am Anziehen ist und noch niemandem hilft
  const helfer = g => { if (!g.child || g.g.geholfen >= 2) return null; return g.g.m.find(o => !o.child && o.um?.art === 'an' && !o.um.hilft && o.um.t <= 0 && o.pos.distanceToSquared(g.pos) < 36) || null; };
  const ruhig = (g, dt) => { g.hidden = false; g.sturz = false; g.steht = false; g.schlurf = false; g.greift = false; g.pose = 0; g.pitch = 0; g.amp = G.damp(g.amp, 0, 9, dt); g.geht = G.damp(g.geht || 0, 0, 9, dt); g.pos.y = G.surf(g.pos.x, g.pos.z); };
  const fertig = (g, an) => { const u = g.um; if (u?.h?.um) u.h.um.hilft = null; g.um = null; g.skis = an; g.skiDa = false; g.spiel = null; };
  // true = beschäftigt
  G.umziehen = (g, dt) => { if (!g.um) { if (G.fast) return false; if (g.state === 'toLift' && !g.skis && !g.ausw) planAn(g); else if (g.skis && !g.ausw && (g.state === 'kiosk' || g.state === 'szene' || g.state === 'gipfel')) planAus(g, g.state === 'gipfel'); if (!g.um) return false; }
    const u = g.um, an = u.art === 'an', w = g.state; if (G.phase !== 'betrieb' || an && w !== 'toLift' && w !== 'toPiste' || w === 'toLift' && !G.liftOffen(g.lift)) { fertig(g, an && w !== 'leave' && w !== 'kiosk' && w !== 'szene'); return false; }
    g.spiel = null; g.skiDa = false; if (g.wave > 0) g.wave -= dt;
    // Einem Kind helfen: daneben hinknien, dann erst selber anziehen
    if (u.hilft) { const c = u.hilft, k = c.um; if (!k || k.h !== g) { u.hilft = null; u.da = false; return true; } const a = k.yaw + 1.05, x = k.x + Math.sin(a) * .64, z = k.z + Math.cos(a) * .64; g.skis = false; g.traegt = false; if (!k.hda) { g.hidden = false; g.sturz = false; if (g.walk(x, z, dt, 1.7) || Math.hypot(x - g.pos.x, z - g.pos.z) < .16 || (k.ht = (k.ht || 0) + dt) > 4) k.hda = true; g.skiB = null; } else { ruhig(g, dt); g.face(c.pos.x, c.pos.z, dt * 1.5); g.spiel = { p: 'helfen', k: ss(0, .6, k.t) * (1 - ss(HILFE + AN - .5, HILFE + AN, k.t)), t: k.t, s: (c.size || .7) / (g.size || 1) }; } g.skiLiegt = u; return true; }
    if (!u.da) { g.skis = !an; g.traegt = an; g.hidden = false; g.sturz = false; u.tw += dt; if (g.walk(u.x, u.z, dt, 1.9) || Math.hypot(u.x - g.pos.x, u.z - g.pos.z) < .2 || u.tw > 9) { u.da = true; if (u.tw > 9) { u.x = g.pos.x; u.z = g.pos.z; } } g.steht = false; return true; }
    ruhig(g, dt); g.traegt = false; g.skis = false; g.yaw += G.angDiff(g.yaw, u.yaw) * Math.min(1, dt * 5); g.skiDa = true;
    if (an && u.h === undefined) { u.warte = (u.warte || 0) + dt; u.h = helfer(g); if (u.h) { u.h.um.hilft = g; g.g.geholfen = (g.g.geholfen || 0) + 1; } else if (g.child && u.warte < 3 && g.g.m.some(o => !o.child && o.um?.art === 'an' && !o.um.da && !o.um.hilft)) u.h = undefined; }
    if (an && u.h === undefined || u.h && !u.hda) { g.traegt = true; g.skiDa = false; g.steht = true; return true; }
    u.t += dt; const H = u.h ? HILFE : 0, t = u.t - H - (u.h ? 0 : u.v); if (u.h && u.t < H) { g.spiel = { p: 'angezogen', t: u.t }; return true; }
    if (an) { g.spiel = { p: 'skian', t: Math.max(0, t), hilfe: !!u.h }; if (!g.look.brett && (t > 1.62 && !u.k1 || t > 2.55 && !u.k2)) { u.k1 ? u.k2 = true : u.k1 = true; G.puff(g.pos.x, g.pos.y + .06, g.pos.z, 2, .3); } if (t > AN) fertig(g, true); }
    else { g.spiel = { p: 'skiaus', t: Math.max(0, t) }; if (t > AUS) { fertig(g, false); g.traegt = true; } }
    return !!g.um; };

  // ---------- Haltungen. Die Ski sind die echten der Figur: q.skiB = Lage jedes Skis [seitlich, hoch, vorne, Drehung, Kippung]
  const mi = (a, b, k) => a.map((v, i) => v + ((b[i] ?? 0) - v) * k), hocke = (q, k) => { q.h[1] -= .30 * k; q.h[2] -= .10 * k; q.hr[0] += .45 * k; q.c[0] += .60 * k; q.hd[0] -= .22 * k; }, VO = -.40;
  // Fuss i: k = 0 dahinter am Boden, 1 in der Bindung, dazwischen angehoben
  const fuss = (q, i, k) => { const s = i ? 1 : -1, e = k * k * (3 - 2 * k), h = Math.sin(Math.min(1, k * 1.0) * PI); q.f[i] = [s * lerp(.245, .11, e), .10 + .17 * h, lerp(VO, .0, e) + .05 * h, s * .04, -.28 * h, 0]; };
  const halten = (q, k) => { q.hand = null; q.a[0] = mi(q.a[0], [-.62, 0, -.42, -.55], k); q.a[1] = mi(q.a[1], [-.62, 0, .42, -.55], k); };
  // Ski vom Boden in die Hand (k = 1 senkrecht neben dem Körper)
  const heben = (q, k, ab = 0) => [0, 1].map(i => { const s = i ? 1 : -1; return [lerp(s * .11, .30 + s * .03, k), lerp(.10, .80, k), lerp(0, .24, k), s * .03 * (1 - k), -PI / 2 * .97 * k]; });
  const daneben = k => [0, 1].map(i => [lerp(-.56 + i * .14, (i ? 1 : -1) * .11, k), .10, 0, 0, 0]); // die Ski des Kindes liegen schon neben ihm
  const greifen = (q, k) => { hocke(q, 1 - Math.abs(k * 2 - .55) < 0 ? 0 : clamp(1.15 - k * 1.5, 0, 1)); q.hand = [[.10, lerp(.30, 1.02, k), lerp(.34, .32, k)], [.28, lerp(.28, 1.22, k), lerp(.34, .27, k)]]; };
  const brett = (q, g, k, vorne) => { const go = (g.id * 1.7) % 5 < 1.6 ? -1 : 1; if (k > 0) { q.b = [[lerp(0, .30, k), lerp(.10, .78, k), lerp(-.03, .22, k)], 0, -PI / 2 * .97 * k, 0]; } else q.b = [[0, .10, -.03], 0, 0, 0, go < 0]; };
  G.umziehPose = (q, g, t) => { const z = g.spiel, u = z.t, B = g.look.brett && !g.zieht; q.hr ||= [0, 0, 0];
    if (z.p === 'skian') { const ab = ss(0, .75, u);
      if (B) { brett(q, g, z.hilfe ? 0 : 1 - ab); if (z.hilfe) q.b[0][0] = lerp(-.48, 0, ab); if (ab < 1 && !z.hilfe) greifen(q, 1 - ab); else { const f = ss(.8, 1.2, u), b = ss(1.2, 1.6, u) * (1 - ss(3.1, 3.5, u)), vo = (g.id * 1.7) % 5 < 1.6 ? 1 : 0, hin = u > 2.3 && !0 ? 1 : 0; q.f[vo] = [0, .115 + .1 * Math.sin(f * PI), lerp(-.1, .21, f), (vo ? -1 : 1) * 1.1, 0, 0]; q.f[1 - vo] = [(vo ? -1 : 1) * .24, .10, -.12, 0, 0, 0]; hocke(q, .95 * b); if (b > .05) { const r = Math.sin(t * 9) * .03; q.hand = [[-.05, lerp(.9, .30, b) + r, .34], [.10, lerp(.9, .28, b) - r, .34]]; } } return; }
      q.skiB = z.hilfe ? daneben(ab) : heben(q, 1 - ab); const k1 = ss(.95, 1.7, u), k2 = ss(1.9, 2.6, u), m = (k1 + k2) / 2; fuss(q, 1, clamp((u - .95) / .75, 0, 1)); fuss(q, 0, clamp((u - 1.9) / .72, 0, 1)); q.h[2] += VO * (1 - m) * .92; q.h[0] += .07 * Math.sin(ss(1.75, 2.65, u) * PI) - .07 * Math.sin(ss(.8, 1.75, u) * PI); q.hd[0] += .34 * (1 - ss(2.7, 3.1, u));
      if (ab < 1 && !z.hilfe) greifen(q, 1 - ab); else if (z.hilfe) { q.hand = [[.02, 1.0, .30], [.36, 1.02, .24]]; q.c[0] += .10; } else { halten(q, ss(.8, 1.0, u)); q.c[0] += .10; }
      const r = ss(2.75, 2.85, u) * (1 - ss(3.5, 3.7, u)); if (r > 0) { const s = Math.sin((u - 2.75) * 13) * .09 * r; for (let i = 0; i < 2; i++) { const e = i ? s : -s; q.f[i][2] += e; q.f[i][1] += .035 * Math.max(0, e * 9) * r; q.skiB[i][2] += e; q.skiB[i][1] += .035 * Math.max(0, e * 9) * r; } q.h[1] -= .02 * r; } return; }
    if (z.p === 'skiaus') { const auf = ss(2.55, 3.4, u), b1 = ss(.1, .45, u) * (1 - ss(.75, 1.05, u)), b2 = ss(1.2, 1.5, u) * (1 - ss(1.75, 2.0, u));
      if (B) { brett(q, g, auf); const b = ss(.1, .5, u) * (1 - ss(1.8, 2.2, u)); if (auf > 0) greifen(q, auf); else { hocke(q, .95 * b); if (b > .05) { const r = Math.sin(t * 8) * .03; q.hand = [[-.05, lerp(.9, .30, b) + r, .34], [.10, lerp(.9, .28, b) - r, .34]]; } } return; }
      q.skiB = heben(q, auf); const k1 = 1 - clamp((u - 1.0) / .6, 0, 1), k2 = 1 - clamp((u - 1.95) / .6, 0, 1), m = (k1 + k2) / 2; fuss(q, 1, k1); fuss(q, 0, k2); q.h[2] += VO * (1 - m) * .92;
      if (auf > 0) greifen(q, auf); else { const b = Math.max(b1, b2), i = b2 > b1 ? 0 : 1; hocke(q, .80 * b); halten(q, 1); q.c[1] += (i ? -.25 : .25) * b; if (b > .05) { q.hand = [null, null]; q.hand[i] = [(i ? 1 : -1) * .17, lerp(.95, .30, b), lerp(.25, -.12, b) + .1]; } q.hd[0] += .25; } return; }
    if (z.p === 'angezogen') { if (B) q.b = [[-.48, .10, -.03], 0, 0, 0, false]; else q.skiB = daneben(0); const a = ss(0, .3, u), w = Math.sin(t * 2.3) * .05; if (u < 1.9) { q.hand = null; q.a[0] = mi(q.a[0], [.1, 0, -.62 + w, -.15], a); q.a[1] = mi(q.a[1], [.1, 0, .62 + w, -.15], a); q.hd = [.22, .35, 0]; } else { q.hd = [-.10 + .05 * Math.sin(t * 7), .45, .05 * Math.sin(t * 7)]; q.a[0] = [-.1, 0, -.14, -.25]; q.a[1] = [-.1, 0, .14, -.25]; } return; }
    if (z.p === 'helfen') { const k = z.k, s = z.s, r = Math.sin(t * 8); q.h[1] = lerp(q.h[1], .50, k); q.h[2] -= .06 * k; q.hr[0] += .10 * k; q.c[0] += .22 * k; q.hd = [.10, 0, 0]; q.f[0] = mi(q.f[0], [-.13, .10, .24, -.1, 0, 0], k); q.f[1] = mi(q.f[1], [.14, .13, -.42, .1, .95, 0], k);
      const J = [[-.05, .98 * s, .47], [.05, (.80 + .36 * ((u * .9) % 1)) * s, .46]], K = [[-.15, (1.58 + .02 * r) * s, .50], [.15, (1.58 - .02 * r) * s, .50]], F = [[-.12, .20 + .03 * r, .50], [.08, .18 - .03 * r, .46]], a = ss(1.7, 2.0, u), b = ss(3.3, 4.0, u); const P = [0, 1].map(i => mi(mi(J[i], K[i], a), F[i], b)); q.c[0] += .42 * b * k; q.h[1] -= .06 * b * k; q.hd[0] += .15 * b - .18 * a * (1 - b); q.hand = [0, 1].map(i => mi([(i ? .25 : -.25), .95, .2], P[i], k)); } };
}
