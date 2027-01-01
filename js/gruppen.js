// Gruppen bleiben zusammen: Familien und Freunde entscheiden gemeinsam, warten unten und oben aufeinander und halten an, wenn jemand stürzt.
// Wer allein da ist, macht alles wie bisher. Liegt um guests.js herum: choose, weiter, abfahrt und update werden ergänzt, nicht ersetzt
{
  const W = G.Guest.prototype, choose0 = W.choose, weiter0 = W.weiter, abfahrt0 = W.abfahrt, update0 = W.update, R_ = Math.random, zeit = () => G.U.uTime.value;
  const DABEI = { kasse: 1, stau: 1, toLift: 1, ride: 1, toPiste: 1, ski: 1, fall: 1, kiosk: 1, gipfel: 1, treff: 1 }, GEDULD = 26; // so lange wartet eine Gruppe höchstens
  const mit = g => g.g.m.filter(o => DABEI[o.state] && !o.hurt && !o.gone), zuZweit = g => !G.fast && g.g.m?.length > 1 && G.phase === 'betrieb';

  // ---------- Treffpunkt: ein freier Platz in der Nähe, nicht auf der Piste, nicht vor Kasse und Kiosk und nicht in der Schlange vor einem Lift
  const inSchlange = (x, z) => G.lifts.some(l => { if (!l.owned) return false; const q = G.gasse(l), a = x - l.a.x, b = z - l.a.z, u = a * l.side.x + b * l.side.z, w = a * l.dir.x + b * l.dir.z; return u > q.u0 - 1.2 && u < q.u1 + 2 && w > q.w1 - 9 && w < q.w2 + 1.5; });
  // Wo die Leute unten ausfahren, steht niemand im Weg. Die Wege ändern sich selten, darum nur alle 5 Sekunden
  let aus = [], aT = -9; const amAuslauf = (x, z) => { const t = zeit(); if (Math.abs(t - aT) > 5) { aT = t; aus = []; for (const P of G.pistes) for (const R of (P.routes || [])) for (let s = Math.max(3, R.len - 46); s < R.len; s += 3) { const a = R.at(s, 0); if (a[1] > -6) aus.push(a[0], a[1]); } } for (let i = 0; i < aus.length; i += 2) if (Math.abs(aus[i] - x) < 4.5 && Math.abs(aus[i + 1] - z) < 4.5) return true; return false; };
  const besetzt = []; // Treffpunkte und Szenen anderer Leute
  G.freierPlatz = (x0, z0, r0, r1, platz = 1.3, zu = 3, weg = 1) => { /* weg: 0 egal, 1 lieber auf festem Boden, 2 nur dort */ for (let n = 0; n < 40; n++) { const r = r0 + (r1 - r0) * R_(), a = R_() * 6.283, x = x0 + Math.sin(a) * r, z = z0 + Math.cos(a) * r; if (z < 3 || z > 47 || x < -52 || x > 30) continue; /* nicht auf die Strasse */ if ((weg === 2 || weg && n < 24) && !G.aufWeg(x, z)) continue; let ok = !(x > -31 && x < -20 && z < 33 && z > 18) && !(x > -13 && x < -7 && z < 31 && z > 18) && !inSchlange(x, z) && !amAuslauf(x, z);
    for (let i = 0; ok && i < 9; i++) { const b = i * .785, q = i ? platz : 0; ok = G.platzFrei(x + Math.sin(b) * q, z + Math.cos(b) * q); } if (ok && !besetzt.some(o => o.bis > zeit() && Math.hypot(o.x - x, o.z - z) < zu + (o.r || 1))) return [x, z]; } return null; };
  G.platzNehmen = (x, z, r, s) => { for (let i = besetzt.length; i--;) if (besetzt[i].bis <= zeit()) besetzt.splice(i, 1); const o = { x, z, r, bis: zeit() + s }; besetzt.push(o); return o; };

  const entscheiden = da => { const g = da[0].g, n = Math.max(...da.map(o => o.runs)); g.ort = null; for (const o of da) o.runs = n;
    // Zwischendurch oder vor dem Heimgehen etwas unternehmen, siehe szenen.js
    if (n <= 0 ? R_() < .75 && G.szene?.(da) : !g.erst && R_() < .36 && G.szene?.(da)) return; g.erst = true;
    // Jemand holt etwas am Kiosk, die anderen warten so lange
    if (n > 0 && G.up.kiosk) { let hol = 0; for (const o of da) { if (o.fed || o.kr === n || hol === da.length - 1) continue; o.kr = n; if (R_() < .36 + .06 * G.kioskStufe() && G.kioskQ.length < 5 + G.kioskStufe()) { o.fed = true; o.state = 'kiosk'; G.kioskQ.push(o); o.t = 0; o.wait = 0; hol++; } } if (hol) { for (const o of da) if (o.state !== 'kiosk') { o.state = 'treff'; o.tz = -24; } return; } }
    const a = da[0], f = a.fed; a.fed = true; choose0.call(a); a.fed = f;
    da.forEach((o, i) => { if (o === a) return; if (a.state === 'toLift') { o.lift = a.lift; o.state = 'toLift'; o.t = 0; o.wait = 0; } else if (a.state === 'stau') { if (o.state !== 'stau') { o.state = 'stau'; o.t = 0; o.wait = 0; } o.sx = a.sx + Math.sin(i * 2.1) * .9; o.sz = a.sz + Math.cos(i * 2.1) * .9; } else if (o.state !== 'leave') o.leave(); }); };
  const pruefen = g => { const M = mit(g), da = M.filter(o => o.state === 'treff'); if (da.length && (da.length === M.length || Math.max(...da.map(o => o.tz)) > GEDULD)) entscheiden(da); };

  W.choose = function () { const M = zuZweit(this) ? mit(this) : []; if (!M.includes(this)) M.push(this); if (M.length < 2) { if (!G.fast && G.phase === 'betrieb' && (this.runs <= 0 ? R_() < .75 : !this.g.erst && R_() < .36) && this.g.m?.length && G.szene?.([this])) return; this.g.erst = true; return choose0.call(this); }
    if (this.state === 'stau') { const S = M.filter(o => o.state === 'stau'); if (S[0] === this) entscheiden(S); return; }
    // Die anderen stehen schon an: gleich dazu
    const v = M.find(o => o !== this && o.state === 'toLift' && !G.liftDefs[o.lift.i].mitte && G.liftOffen(o.lift)); this.wait = 0; if (v && this.runs > 0) { this.lift = v.lift; this.state = 'toLift'; this.t = 0; return; }
    this.state = 'treff'; this.tz = 0; pruefen(this); if (this.state === 'treff' && !this.g.ort) { const p = this.pos; this.g.ort = G.freierPlatz(p.x, p.z, 2, 9) || [p.x, p.z]; G.platzNehmen(...this.g.ort, 1, 50); } };

  // ---------- An der Mittelstation und oben: alle machen dasselbe und fahren denselben Weg hinunter
  const gleich = (w, g) => w && zeit() - w.t < 45 && !w.wer.has(g);
  W.weiter = function (p) { const g = this.g, w = g.wm; if (!zuZweit(this)) return weiter0.call(this, p); if (gleich(w, this)) { w.wer.add(this); this.wait = 0; if (!w.l) return this.abfahrt(G.pistes[0]); if (w.l.owned && G.liftOffen(w.l)) { this.lift = w.l; this.state = 'toLift'; this.t = 0; return; } } weiter0.call(this, p); g.wm = { t: zeit(), l: this.state === 'toLift' ? this.lift : null, wer: new Set([this]) }; };
  W.abfahrt = function (P) { abfahrt0.call(this, P); this.tw = 0; if (this.state !== 'toPiste' || !zuZweit(this)) return; const g = this.g, w = g.ab; if (gleich(w, this) && w.P === P) { w.wer.add(this); this.R = w.R; } else g.ab = { t: zeit(), P, R: this.R, wer: new Set([this]) }; };

  const ruhig = (g, dt) => { g.hidden = false; g.sturz = false; g.schlurf = false; g.greift = false; g.traegt = !g.skis; if (g.wave > 0) g.wave -= dt; };
  W.update = function (dt) { const p = this.pos;
    if (G.umziehen(this, dt)) return; // Ski an und aus, siehe umziehen.js
    if (this.state === 'szene') { ruhig(this, dt); if (G.phase !== 'betrieb' || !this.sz) return this.leave(); return G.szeneGast(this, dt); } this.spiel = null; if (G.regung(this, dt)) return; /* regungen.js */
    if (this.state === 'treff') { ruhig(this, dt); this.tz += dt; if (G.phase !== 'betrieb') return this.leave(); const o = this.g.ort ||= [p.x, p.z], M = this.g.m, n = M.length, a = M.indexOf(this) / n * 6.283 + o[0], r = n < 3 ? .55 : .5 + n * .1, da = this.walk(o[0] + Math.sin(a) * r, o[1] + Math.cos(a) * r, dt, 1.7); this.steht = da; if (da) this.face(o[0], o[1], dt); if ((this.tp = (this.tp || 0) - dt) < 0) { this.tp = .6; pruefen(this); } return; }
    // Oben warten, bis die anderen ausgestiegen sind
    if (this.state === 'toPiste' && !this.ausw && this.tw < 15 && zuZweit(this) && this.R) { const s = (this.s0 || 3) + 2.5, a = this.R.at(s), l = this.P.i ?? G.pistes.indexOf(this.P); if (Math.hypot(a[0] - p.x, a[1] - p.z) < 7 && this.g.m.some(o => o !== this && o.state === 'ride' && o.lift.i >= l && o.lift.carrierD(o.car) > o.lift.L - 45 && o.lift.carrierD(o.car) <= o.lift.L + 2)) { this.tw += dt; ruhig(this, dt); this.traegt = false; const L = this.R.lim(s), k = this.g.m.indexOf(this), b = this.R.at(s + k * 1.1, L[1] - Math.min(1.4, (L[1] - L[0]) * .2)); this.steht = this.walk(b[0], b[1], dt, 2); if (this.steht) this.face(this.lastLift?.b.x ?? p.x, this.lastLift?.b.z ?? p.z, dt); return; } }
    const vor = this.state; if (vor === 'ride') this.lastLift = this.lift; update0.call(this, dt);
    // Jemand aus der Gruppe ist gestürzt: am Rand anhalten, bis er wieder steht
    if (vor === 'ski' && this.state === 'fall' && !this.hurt && zuZweit(this)) for (const o of this.g.m) { if (o === this || o.state !== 'ski' || o.R !== this.R || o.rast || o.wy > 0 || Math.abs(o.s - this.s) > 60 || o.R.len - o.s < 20) continue; const L = o.R.lim(o.s); if (L[1] - L[0] < 5) continue; if (o.folgt === this) o.folgt = null; o.rast = 1; o.rw = 0; o.rt = 4.5 + R_() * 1.5; o.rSeite = o.lat > (L[0] + L[1]) / 2 ? 1 : -1; } };
}
