// Die drei Liftplätze: Bau, Bewegung, Mitfahren. Die Art (Teller, Bügel, Sessel, Gondel) steht in anlagen.js
{
  const V = () => new THREE.Vector3();
  const tube = (B, pts, r, color) => { // dünnes Seil aus Punkten
    const a = V(), b = V(), d = V(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), cy = new THREE.CylinderGeometry(r, r, 1, 5, 1, true).toNonIndexed();
    for (let i = 0; i < pts.length - 1; i++) { a.copy(pts[i]); b.copy(pts[i + 1]); d.subVectors(b, a); const l = d.length(); q.setFromUnitVectors(up, d.normalize()); B.stack.push(B.m.clone()); B.m.compose(a.add(b).multiplyScalar(.5), q, new THREE.Vector3(1, l, 1)); B.add(cy, color); B.pop(); }
  };
  const STEEL = 0x7d8791, DARK = 0x2a2f36, RED = 0xc62f28, YEL = 0xe9b52c;
  const P_ = G.liftParts;
  G.Lift = class {
    constructor(i, scene, kind) {
      const D = G.liftDefs[i], K = G.KIND[kind], t = K.t; this.i = i; this.kind = kind; this.t = t; const nm = this.name = K.n + (D.mitte ? ' oben' : ''); this.dem = (K.f ? 'der ' : 'dem ') + nm; this.vom = (K.f ? 'von der ' : 'vom ') + nm; this.am = (K.f ? 'an der ' : 'am ') + nm; this.scene = scene; this.queue = []; this.riders = new Map(); this.offset = 0; this.running = false; this.broken = false; this.vel = 0; this.spin = 0;
      for (const k of ['o', 'h', 'hEnd', 'gap', 'v', 'cap', 'sag', 'load', 'c']) this[k] = K[k]; this.n = Math.max(3, Math.round(Math.hypot(D.b[0] - D.a[0], D.b[1] - D.a[1]) / K.mast) + 1);
      this.a = V().set(D.a[0], 0, D.a[1]); this.b = V().set(D.b[0], 0, D.b[1]); this.dir = V().subVectors(this.b, this.a); this.L = this.dir.length(); this.dir.normalize(); this.side = V().set(-this.dir.z, 0, this.dir.x); // rechts bergauf
      this.a.y = G.height(this.a.x, this.a.z); this.b.y = G.height(this.b.x, this.b.z); this.yaw = Math.atan2(this.dir.x, this.dir.z);
      // Masten und Seilverlauf
      this.masts = []; for (let k = 0; k < this.n; k++) { const t = k / (this.n - 1), p = V().lerpVectors(this.a, this.b, t); p.y = G.height(p.x, p.z); this.masts.push({ t, p, h: k === 0 || k === this.n - 1 ? this.hEnd : this.h }); }
      const N = this.N = Math.ceil(this.L); this.cy = new Float32Array(N + 1); const M = this.masts, seil = () => { let k = 0; for (let s = 0; s <= N; s++) { const q = s / N; while (k < M.length - 2 && M[k + 1].t < q) k++; const A = M[k], B = M[k + 1], f = (q - A.t) / (B.t - A.t); this.cy[s] = G.lerp(A.p.y + A.h, B.p.y + B.h, f) - this.sag * Math.min(1, (B.t - A.t) * (this.n0 - 1)) ** 2 * 4 * f * (1 - f); } }; this.n0 = this.n;
      // Kuppen: wo Bügel, Sessel oder Kabinen sonst im Boden verschwinden, kommt ein Mast dazu oder die Nachbarn werden höher
      const tief = [.55, 2.3, this.kind === 'gondel' ? 4.15 : 2.95][t], voll = [.15, .5, 1.6][t], bod = Array.from({ length: N + 1 }, (_, s) => { let y = -1e9; for (const o of [-this.o, 0, this.o]) for (const w of t === 2 ? [-1.1, 0, 1.1] : [0]) { const q = s / N * this.L; y = Math.max(y, G.height(this.a.x + this.dir.x * q + this.side.x * (o + w), this.a.z + this.dir.z * q + this.side.z * (o + w))); } return y; }), eng = (t ? 7 : 3.2) / this.L;
      for (let r = 0; r < 24; r++) { seil(); let m = .02, w = 0; for (let s = 2; s < N - 1; s++) { const rand = Math.min(s, N - s) / N * this.L, f = bod[s] + tief + voll * G.clamp((rand - 3) / 14, .12, 1) - this.cy[s]; if (f > m) { m = f; w = s; } } if (!w) break; const q = w / N; let k = 0; while (M[k + 1].t < q) k++; const A = M[k], B = M[k + 1];
        if (q - A.t > eng && B.t - q > eng) { const p = V().lerpVectors(this.a, this.b, q); p.y = G.height(p.x, p.z); M.splice(k + 1, 0, { t: q, p, h: Math.max(t === 0 ? 1.05 : t === 1 ? 4.6 : this.kind === 'gondel' ? 7 : 5.6, this.cy[w] + m + (t ? .5 : .1) - p.y) }); }
        else { const n = q - A.t > B.t - q ? k + 1 : k, z = n === 0 ? 1 : n === M.length - 1 ? n - 1 : n; M[z].h += m + (t ? .3 : .08); } }
      seil(); this.n = M.length;
      this.nach = 3.8; this.count = Math.floor(2 * this.L / this.gap); this.gap = 2 * this.L / this.count; this.seats = Array.from({ length: this.count }, () => []);
      this.loadPos = V().copy(this.a).addScaledVector(this.dir, this.load).addScaledVector(this.side, this.o + (t ? 0 : .55)); this.loadPos.y = G.surf(this.loadPos.x, this.loadPos.z);
      this.checks = (i < 2 ? [0, Math.floor(this.n / 2), this.n - 1] : [0, 2, Math.floor(this.n / 2) + 1, this.n - 1]).map((k, j) => { const m = this.masts[k], p = m.p.clone().addScaledVector(this.side, t ? .9 : .5); p.y = G.height(p.x, p.z); const at = m.p.clone().addScaledVector(this.side, t ? [0, .28, .36][t] : k === this.n - 1 ? .70 : this.o + .1).addScaledVector(this.dir, t ? -.05 : k === this.n - 1 ? -.12 : 0); at.y += t ? 1.35 : k ? 1.0 : 1.1; return { p, at, k, label: j === 0 ? this.name + ': Antrieb einstellen' : k === this.n - 1 ? this.name + ': Umlenkrolle prüfen' : this.name + ': Rollen enteisen', done: false }; });
      this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group); this.build();
      // Antrieb unten, Eis an den anderen Kontrollpunkten
      const zW = t ? 1.2 : 1.55, e = this.engine = G.makeEngine(kind, t ? .95 : 1.15, zW, nm); e.position.copy(this.a).addScaledVector(this.dir, -zW); if (t) e.position.addScaledVector(this.side, -(this.o + 3.4)); e.position.y = G.height(e.position.x, e.position.z) + (t ? .30 : 0); /* Plattform über dem Schnee */ e.rotation.y = this.yaw; this.group.add(e); e.lift = this; const c0 = this.checks[0], [vx, vz] = G.anlagePunkt(e, ...e.vorne.p), [ax, az] = G.anlagePunkt(e, e.vorne.at[0], e.vorne.at[2]); c0.p.set(vx, G.height(vx, vz), vz); c0.at.set(ax, e.position.y + e.vorne.at[1], az); this.repairPos = c0.p.clone();
      this.checks.forEach((c, j) => { if (!j) return; const m = c.ice = G.makeIce(i * 10 + j); m.position.copy(c.at); m.scale.setScalar(t ? 1.25 : 1); this.group.add(m); });
    }
    // Punkt auf dem Seil. d läuft bergauf 0..L und talwärts L..2L
    pt(d, out) {
      const L = this.L, up = d < L, s = G.clamp(up ? d : 2 * L - d, 0, L), t = s / L * this.N, i = Math.min(this.N - 1, t | 0);
      out.copy(this.a).addScaledVector(this.dir, s).addScaledVector(this.side, up ? this.o : -this.o); out.y = G.lerp(this.cy[i], this.cy[i + 1], t - i); return out;
    }
    build() {
      const B = new G.MBuilder().use('metall'), S = new G.MBuilder().use('schnee'), i = this.t, K = this.kind, c = this.c, o = this.o, N = this.n, gross = this.cap > 2, name = this.name;
      // Seil als geschlossener Lauf um beide Scheiben
      { const P = [], dt = i ? 2 : 1, bog = (p, a0) => { for (let q = 1; q < 14; q++) { const w = a0 + q / 14 * Math.PI; P.push(V().copy(p).addScaledVector(this.side, Math.cos(w) * o).addScaledVector(this.dir, Math.sin(w) * o)); } }; for (let d = .5; d < this.L - .2; d += dt) P.push(this.pt(d, V())); { const q = V().copy(this.b); q.y = this.cy[this.N]; bog(q, 0); } for (let d = this.L + .5; d < 2 * this.L - .2; d += dt) P.push(this.pt(d, V())); { const q = V().copy(this.a); q.y = this.cy[0]; bog(q, Math.PI); } this.seil = G.makeSeil(P, i === 2 ? .026 : i ? .017 : .013, i ? 0x6f767d : 0x868d93); this.group.add(this.seil); }
      this.masts.forEach((m, k) => {
        const end = k === 0 || k === N - 1, oben = k > 0; for (const b of [B, S]) b.push(m.p.x, m.p.y, m.p.z, this.yaw + (end && oben ? Math.PI : 0));
        if (!i) { end ? G.portalAlt(B, S, o, m.h, oben) : G.stuetzeAlt(B, S, o, m.h, k + this.i * 9); }
        else if (!end) { G.stuetze(B, S, K, m.h, o, c); for (const s of [-1, 1]) P_.sheaves(B, s * o, m.h, i === 1 ? 4 : 6, c); }
        else if (gross) G.saeulen(B, S, m.h, o, c, K); else G.stationOffen(B, S, m.h, o, c, oben, K);
        if (!oben && !gross) G.einstieg(B, -(o + (i ? 0 : .55)), this.load + .3, i === 0 ? .9 : this.kind === 'gondel' ? 2.4 : this.cap * .62 + .5, K);
        for (const b of [B, S]) b.pop();
        if (i && !end) { const q = G.nrSchild(String(k)), r = K === 'buegel' ? .70 : K === 'teller' ? .42 : K === 'gondel' ? .62 : .54; q.position.copy(m.p).addScaledVector(this.dir, -r); q.position.y = m.p.y + 2.55; q.rotation.y = this.yaw + Math.PI; this.group.add(q); }
      });
      if (gross) for (const k of [0, N - 1]) { const m = this.masts[k], q = G.stationHaube(o, K === 'gondel' ? 0xb8241d : 0x1f5fa8, K, name); q.position.set(m.p.x, m.p.y + m.h, m.p.z); q.rotation.y = this.yaw + (k ? Math.PI : 0); this.group.add(q); const h = G.stationGross(this, !!k); h.position.copy(m.p); h.rotation.y = q.rotation.y; this.group.add(h); }
      if (i) { // Kommandoraum unten und oben
        const f = K === 'gondel' ? 0xb8241d : K === 'buegel' ? 0x2f6b52 : 0x27507e, x0 = o + 4.6; for (const [e, s, a] of [[this.a, 1, 0], [this.b, 1, Math.PI]]) { const x = gross ? G.stationsMass(K, e === this.b).kx : x0, h = G.kommando(e === this.a ? name : 'Bergstation', f, e === this.a ? 4.2 : 3.2, e === this.a ? 3.0 : 2.6), p = e.clone().addScaledVector(this.side, s * x).addScaledVector(this.dir, e === this.a ? 1.2 : -1.2); h.position.set(p.x, G.height(p.x, p.z) - .05, p.z); h.rotation.y = this.yaw + Math.PI / 2 * (e === this.a ? 1 : 1); this.group.add(h); }
      }
      this.group.add(B.mesh(G.mat.anlage), S.mesh());
      // Umlenkscheiben
      this.wheels = [0, 1].map(k => { const m = this.masts[k ? this.n - 1 : 0], o = P_.bull(this.o, K === 'sessel2' ? 0xe4571b : i ? 0xe0a21c : RED, i ? .10 : .065); o.position.set(m.p.x, m.p.y + m.h - (i ? .02 : 0), m.p.z); this.group.add(o); return o; });
      // Bügel, Sessel, Handgriffe
      const far = new G.Builder(); if (this.cap > 2) P_.fern(far, this.kind); else if (i === 2) { far.box(STEEL, .07, 2.2, .07, 0, -1.1, -.35); far.box(DARK, 1.6, .1, .5, 0, -2.33, .02); far.box(DARK, 1.6, .6, .08, 0, -2.0, -.36); for (const s of [-1, 1]) far.box(STEEL, .07, 1.2, .07, s * .84, -1.85, -.40); far.box(STEEL, 1.7, .07, .07, 0, -1.24, -.40); far.box(STEEL, 1.7, .05, .05, 0, -1.96, .46); far.box(STEEL, 1.3, .04, .05, 0, -2.76, .5); }
      const im = (g, mat) => { const m = new THREE.InstancedMesh(g, mat, this.count); m.castShadow = i > 0; m.frustumCulled = false; this.group.add(m); return m; };
      this.car = im(i === 0 ? P_.grip() : i === 1 ? P_.spring() : this.kind === 'gondel' ? P_.cabin() : this.kind === 'sessel4' ? P_.chair4() : P_.chair(), i === 2 ? G.mat.bahn : G.mat.anlage); if (this.cap > 2) { this.glas = im(this.kind === 'gondel' ? P_.cabinGlass() : P_.hood(), this.kind === 'gondel' ? G.gondelGlas() : G.haubeMat()); this.glas.castShadow = false; this.glas.renderOrder = 6; if (this.kind === 'gondel') { this.deko = im(P_.deko(), G.dekoMat()); this.deko.castShadow = false; this.deko.renderOrder = 7; } } if (i === 2) this.carLo = im(far.geo(), G.mat.solid);
      if (i === 1) { this.cord = im(new THREE.CylinderGeometry(.006, .006, 1, 6).translate(0, -.5, 0), G.share(new THREE.MeshLambertMaterial({ color: 0x23272c }))); this.bar = im(this.kind === 'teller' ? P_.plate() : P_.tbar(), G.mat.shiny); }
      this.pose();
    }
    slot(k) { // Warteposition k in der Schlange
      if (this.kind === 'gondel') { const row = Math.floor(k / 4), c = k % 4, p = V().copy(this.loadPos).addScaledVector(this.dir, -(.8 + 1.5 * row)).addScaledVector(this.side, 2.1 + c * .9); if (row > 7) p.addScaledVector(this.side, (row - 7) * .9).addScaledVector(this.dir, (row - 7) * 1.5); p.y = G.surf(p.x, p.z); return p; } /* neben den Kabinen, nicht davor */
      const row = Math.floor(k / this.cap), c = k % this.cap, p = V().copy(this.loadPos).addScaledVector(this.dir, -(this.load - .6 + 1.5 * row) * (1)).addScaledVector(this.side, this.cap > 1 ? (c - .5) * 1.0 : 0); if (row > 5) p.addScaledVector(this.side, (row - 5) * .9).addScaledVector(this.dir, (row - 5) * 1.5); p.y = G.surf(p.x, p.z); return p;
    }
    barY(d, p) { // Höhe des Bügels über Boden
      const g = G.height(p.x, p.z); if (d >= this.L - 3 || d < 1) return p.y - 1.6; const k = Math.min(1, (d - 1) / 3, (this.L - 3 - d) / 4 + .1); return G.lerp(p.y - 1.6, g + .92, G.clamp(k, 0, 1));
    }
    pose() {
      const M = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw), q2 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw + Math.PI), one = new THREE.Vector3(1, 1, 1), p = V(), z = V(), cp = G.cam?.position, lim = G.low ? 42 : this.cap > 2 ? 110 : 75; let nh = 0, nl = 0;
      for (let k = 0; k < this.count; k++) {
        const d = (this.offset + k * this.gap) % (2 * this.L), up = d < this.L; this.pt(d, p); M.compose(p, up ? q : q2, one); if (this.carLo) { if (cp && cp.distanceToSquared(p) < lim * lim) { if (this.glas) this.glas.setMatrixAt(nh, M); if (this.deko) this.deko.setMatrixAt(nh, M); this.car.setMatrixAt(nh++, M); } else this.carLo.setMatrixAt(nl++, M); } else this.car.setMatrixAt(k, M);
        if (this.t === 1) { // Seilzug und Stange liegen in einer Linie genau in Fahrtrichtung: der Bügel hängt gerade hinter der Rolle
          const ro = z.copy(p); ro.y -= .72; const e = this.zug(d), w = this.w_ ||= V(), v = this.v_ ||= V(), qn = this.q_ ||= new THREE.Quaternion(), hoch = this.h_ ||= V().set(0, 1, 0); if (up) { w.copy(p).addScaledVector(this.dir, -e); w.y = Math.min(p.y - 1.75, G.surf(w.x, w.z) + (this.kind === 'teller' ? .72 : .78) + (1 - e / this.nach) * .5); } else { w.copy(p); w.y = p.y - 1.75; } v.subVectors(ro, w); const len = v.length(); qn.setFromUnitVectors(hoch, v.multiplyScalar(1 / len)); M.compose(ro, qn, new THREE.Vector3(1, Math.max(.05, len - .95), 1)); this.cord.setMatrixAt(k, M); M.compose(w, qn.multiply(up ? q : q2), one); this.bar.setMatrixAt(k, M); }
      }
      if (this.carLo) { if (this.glas) { this.glas.count = nh; this.glas.instanceMatrix.needsUpdate = true; } if (this.deko) { this.deko.count = nh; this.deko.instanceMatrix.needsUpdate = true; } this.car.count = nh; this.carLo.count = nl; this.carLo.instanceMatrix.needsUpdate = true; } this.car.instanceMatrix.needsUpdate = true; if (this.cord) { this.cord.instanceMatrix.needsUpdate = true; this.bar.instanceMatrix.needsUpdate = true; }
      for (const w of this.wheels) w.rotation.y = this.offset / this.o; this.seil.u.uOff.value = this.offset % 50;
    }
    carrierD(k) { return (this.offset + k * this.gap) % (2 * this.L); }
    // Wie weit der Bügel hinter der Rolle herläuft. Beim Ein- und Ausstieg weniger
    zug(d) { return this.nach * G.clamp(Math.min((d - 1) / 5, (this.L - 1.5 - d) / 4), .12, 1); }
    riderPose(k, slot, out) { // Lage einer mitfahrenden Person
      const d = this.carrierD(k); this.pt(d, out); const g = this.kind === 'gondel', s = g ? (slot % 4 - 1.5) * .46 : this.cap > 2 ? (slot - 1.5) * .62 : this.cap > 1 ? (this.t === 1 && (this.seats[k]?.length || 0) < 2 ? 0 : slot - .5) * (this.t === 1 ? .74 : .72) : this.t ? 0 : .42; if (g) { out.addScaledVector(this.side, s).addScaledVector(this.dir, slot < 4 ? -.62 : .62); out.y -= 3.26; return d; }
      out.addScaledVector(this.side, s); if (this.t < 2) { out.addScaledVector(this.dir, this.t ? .17 - this.zug(d) : -.12); out.y = G.surf(out.x, out.z) + .03; } else out.y -= 2.29 + .45; return d;
    }
    update(dt) {
      if (!this.owned) return; { const P = G.player?.pos, e = this.engine; e.tick(dt, this.vel / this.v, this.broken, !P || G.title || P.distanceToSquared(e.position) < 3600); for (const c of this.checks) if (c.ice) { const s = c.done ? 0 : (this.t ? 1.25 : 1) * (1 - .55 * (c.hit || 0) / 3); c.ice.visible = s > 0; if (s) c.ice.scale.setScalar(s); } } const tgt = this.running && !this.broken && !this.aus && !this.not ? this.v * Math.min(G.up?.['motor' + this.i] ? 1.45 : 1, this.tempo ?? 9) * (G.schluss ? 1.5 : 1) : 0; this.vel = G.damp(this.vel, tgt, this.not ? 6 : 1.6, dt); if (this.vel < .01 && !tgt) { if ((this.lodT = (this.lodT || 0) - dt) < 0) { this.lodT = .4; if (this.carLo) this.pose(); } return; } // auch im Stand: nahe Kabinen in voller Schönheit zeigen
      const step = this.vel * dt; this.offset = (this.offset + step) % (2 * this.L);
      for (let k = 0; k < this.count; k++) {
        const d = this.carrierD(k); if (d >= this.load && d - step < this.load && this.running) this.board(k);
        const s = this.seats[k]; if (s.length && d >= this.L - (this.t === 2 ? 2.5 : 3)) { for (const g of s) g.unload(this); s.length = 0; }
      }
      if (this.group.visible) this.pose();
    }
    board(k) {
      const s = this.seats[k], P = G.pistes[this.i]; if (this.rider && !s.length) { s.push(this.rider); this.rider.board(this, k, 0); this.rider = null; if (this.cap > 1 && this.queue[0]?.ready && P.n < P.cap) { P.n++; const g = this.queue.shift(); s.push(g); g.board(this, k, 1); } return; }
      const rein = G.einlass?.(this, k) ?? this.cap; /* siehe andrang.js */ while (s.length < rein && this.queue.length && this.queue[0].ready) { if (P.n >= P.cap) { if (this.queue.length > 3) P.voll = 6; break; } P.n++; const g = this.queue.shift(); s.push(g); g.board(this, k, s.length - 1); }
    }
    // Anlage abbauen, bevor eine andere Art am selben Ort entsteht
    remove() { this.scene.remove(this.group); this.group.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.isMesh) o.geometry.dispose(); }); for (const s of this.seats) { for (const g of s) g.unload(this); s.length = 0; } if (this.rider) G.unwait(); }
    // Feste Teile: [quer, längs, halbe Breite, halbe Tiefe] vom Anfang oder Ende aus
    fest() { const o = this.o, T = this.t, gross = this.cap > 2, F = []; if (T) { const w = o * .62 + .8; for (const [e, s] of [[this.a, 1], [this.b, -1]]) { const q = (x, z, a, b, nur = 1) => F.push([e.x + this.side.x * x * s + this.dir.x * z * s, e.z + this.side.z * x * s + this.dir.z * z * s, a, b, nur]); if (gross) { for (const z of [-o * .9, o * .95]) q(0, z, .62, .55); for (const [x, z, a, b, n] of G.stationsFest(this.kind, s < 0)) F.push([e.x + this.side.x * x + this.dir.x * z * s, e.z + this.side.z * x + this.dir.z * z * s, a, b, n]); } else if (this.kind === 'sessel2') q(0, -.1, .80, .66); else for (const a of [-1, 1]) for (const z of [-1.35, .95]) q(a * w, z, .30, .30); } for (const [e, m, l, t] of [[this.a, 1.2, 4.2, 3.0], [this.b, -1.2, 3.2, 2.6]]) { const x = gross ? G.stationsMass(this.kind, e === this.b).kx : o + 4.6; F.push([e.x + this.side.x * x + this.dir.x * m, e.z + this.side.z * x + this.dir.z * m, t / 2 + .1, l / 2 + .1, 0]); } } for (const [x, z, a, b] of this.engine.boxen) F.push([...G.anlagePunkt(this.engine, x, z), a, b, 1]); return F; }
    hart() { G.colliders = G.colliders.filter(b => b.lift !== this.i); for (const [x, z, a, b, nur] of this.fest()) { G.addBox(x, z, a, b, this.yaw); Object.assign(G.colliders.at(-1), { lift: this.i, nur }); } }
    show() { if (!this.owned || !this.hart_) { this.hart_ = 1; this.hart(); } this.owned = true; this.group.visible = true; this.pose(); }
  };
}
