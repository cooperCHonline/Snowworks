// Wege auf den präparierten Pisten: Gäste fahren nur dort, wo gespurt ist. Raster 1 m, Suche vom Talplatz den Berg hinauf
{
  const S = G.snow, NW = S.W / 2, NH = S.H / 2, N = NW * NH, x0 = S.x0, z0 = S.z0, OUT = 1e9;
  const ok = new Uint8Array(N), clear = new Float32Array(N), hgt = new Float32Array(N), tree = new Uint8Array(N), zu = new Uint8Array(N), pen = new Float32Array(N), dist = new Float32Array(N), par = new Int32Array(N), okA = new Uint8Array(N);
  const cx = k => x0 + (k % NW) + .5, cz = k => z0 + (k / NW | 0) + .5, cell = (x, z) => G.clamp(Math.floor(z - z0), 0, NH - 1) * NW + G.clamp(Math.floor(x - x0), 0, NW - 1);
  // Kleiner Haufen für die Suche nach dem kürzesten Weg
  let mitte = []; const beiMitte = p => { const [a, b] = G.MITTE; return p[1] < -130 && p[0] > a[0] - 12 && p[0] < b[0] + 12 && p[1] > -180; };
  let hk = new Int32Array(1 << 17), hv = new Float32Array(1 << 17), hn = 0;
  const push = (k, v) => { if (hn >= hk.length) { const a = new Int32Array(hk.length * 2), b = new Float32Array(hk.length * 2); a.set(hk); b.set(hv); hk = a; hv = b; } let i = hn++; while (i) { const p = (i - 1) >> 1; if (hv[p] <= v) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = v; };
  const pop = () => { const r = hk[0], k = hk[--hn], v = hv[hn]; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= hn) break; if (c + 1 < hn && hv[c + 1] < hv[c]) c++; if (hv[c] >= v) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = k; hv[i] = v; return r; };
  const nb = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

  const rand = []; // Felder am Rand der festen Plätze, von dort beginnt die Suche
  const grid = () => { // Karte zusammenfassen und Abstand zum Pistenrand messen
    G.sperren(zu, NW, NH, x0, z0); for (const l of G.lifts) if (l.owned) for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) zu[cell(l.b.x + a, l.b.z + b)] = 0;
    mitte = []; if (G.lifts[1].owned) { const [p, q] = G.MITTE; for (let t = .25; t <= .8; t += .1) for (let b = -2; b <= 2; b += 2) mitte.push(cell(G.lerp(p[0], q[0], t), G.lerp(p[1], q[1], t) + b)); mitte = mitte.map(k => (k / NW & ~1) * NW + (k % NW & ~1)); }
    const D = S.data, W = S.W; for (let j = 0, k = 0; j < NH; j++) for (let i = 0; i < NW; i++, k++) { let n = 0, y = 0; for (const m of [(j * 2) * W + i * 2, (j * 2) * W + i * 2 + 1, (j * 2 + 1) * W + i * 2, (j * 2 + 1) * W + i * 2 + 1]) { if (S.mask[m] && D[m * 4 + 3] < 120) n++; else if (S.pad[m] === 2) n++; if (S.pad[m] === 1) y++; } ok[k] = tree[k] || zu[k] ? 0 : y > 1 ? 2 : n > 2 ? 1 : 0; clear[k] = ok[k] ? 20 : 0; }
    for (let j = 1; j < NH - 1; j++) for (let i = 1; i < NW - 1; i++) { const k = j * NW + i; if (clear[k]) clear[k] = Math.min(clear[k], clear[k - 1] + 1, clear[k - NW] + 1, clear[k - NW - 1] + 1.4, clear[k - NW + 1] + 1.4); }
    for (let j = NH - 2; j > 0; j--) for (let i = NW - 2; i > 0; i--) { const k = j * NW + i; if (clear[k]) clear[k] = Math.min(clear[k], clear[k + 1] + 1, clear[k + NW] + 1, clear[k + NW + 1] + 1.4, clear[k + NW - 1] + 1.4); }
    rand.length = 0; for (let k = 0; k < N; k++) if (ok[k] === 2 && (ok[k - NW] === 1 || ok[k + 1] === 1 || ok[k - 1] === 1 || ok[k + NW] === 1)) rand.push(k);
  };
  // Suche vom Tal zum Punkt start. frei = true: auch durch Tiefschnee (sehr teuer), um die Lücke zu finden
  // Sie rechnet in Häppchen: beginne() stellt sie bereit, weiter(n) macht n Schritte und gibt undefined zurück, solange sie nicht fertig ist
  let sS = 0, sF = false; const NA = Int32Array.from(nb, e => e[0]), NB = Int32Array.from(nb, e => e[1]), NL = Float64Array.from(nb, e => e[2]);
  const beginne = (start, frei, ziel) => {
    dist.fill(OUT); par.fill(-1); hn = 0; sS = start; sF = !!frei;
    if (ziel) for (const k of ziel) if (ok[k] || frei && !tree[k]) { dist[k] = 0; push(k, 0); }
    if (!frei) for (const k of rand) { dist[k] = 0; push(k, 0); } else for (let k = 0; k < N; k++) if (ok[k] === 2) { const i = k % NW, j = k / NW | 0; if (!(i % 2) && !(j % 2) && j < 505) { dist[k] = 0; push(k, 0); } }
  };
  const weiter = max => {
    const frei = sF, start = sS, step = frei ? 2 : 1, si = start % NW, sj = start / NW | 0, W2 = S.W, lt = S.lt;
    while (hn) {
      if (max-- <= 0) return undefined; const v = hv[0], k = pop(); if (v > dist[k]) continue; const i = k % NW, j = k / NW | 0; if (k === start || (frei && Math.abs(i - si) < 2 && Math.abs(j - sj) < 2)) return k; const hk0 = hgt[k];
      for (let e = 0; e < 8; e++) { const p = i + NA[e] * step, q = j + NB[e] * step; if (p < 1 || q < 1 || p >= NW - 1 || q >= NH - 1) continue; const m = q * NW + p, om = ok[m]; if (om === 2 || !om && (!frei || tree[m])) continue; const l = NL[e], rise = hk0 - hgt[m]; // so viel müsste man bergauf
        let c = l * step * (1 + 1.5 / (clear[m] + .4) + pen[m]); if (!om) c = l * step * (lt[((q * 2) * W2 + p * 2) * 2] ? 60 : 9); if (rise > .1 * l * step) c += (rise - .1 * l * step) * 30; const d = Math.fround(v + c); /* gleich genau wie das Feld, sonst kommen Punkte tausendfach in die Liste */ if (d < dist[m]) { dist[m] = d; par[m] = k; push(m, d); } }
    } return -1;
  };
  const suche = function* (start, frei, ziel) { beginne(start, frei, ziel); let k; while ((k = weiter(1200)) === undefined) yield; return k; }, ganz = g => { let r; do r = g.next(); while (!r.done); return r.value; };
  // Liegt ein Punkt näher als r an einem der Wege?
  const nahe = (R, x, z, r) => { const q = r * r; for (const { L } of R) for (let i = 0; i < L.length; i++) { const p = L[i], d = Math.abs(p[0] - x) + Math.abs(p[1] - z); if (d > r * 1.5) { i += Math.max(0, Math.floor((d - r * 1.5) / 2.2) - 1); continue; } const a = p[0] - x, b = p[1] - z; if (a * a + b * b < q) return true; } return false; };
  const free = (x, z) => { const k = cell(x, z); return ok[k] > 0; };
  const route = function* (k) { // Kette der Felder glätten, dann Breite links und rechts messen
    let L = []; while (k >= 0) { L.push([cx(k), cz(k)]); k = par[k]; } if (L.length < 4) return null; { const a = L[L.length - 1], b = L[L.length - 4], l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; for (let i = 1; i < 4; i++) L.push([a[0] + (a[0] - b[0]) / l * i, a[1] + (a[1] - b[1]) / l * i]); }
    for (let t = 0; t < 26; t++) for (let i = 1; i < L.length - 1; i++) { const x = (L[i - 1][0] + L[i + 1][0]) / 4 + L[i][0] / 2, z = (L[i - 1][1] + L[i + 1][1]) / 4 + L[i][1] / 2; if (clear[cell(x, z)] >= Math.min(1.9, clear[cell(L[i][0], L[i][1])])) L[i] = [x, z]; }
    yield; L = G.resample(L); const n = L.length; if (n < 6) return null; const wl = new Float32Array(n), wr = new Float32Array(n);
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { if (s < 0 && i % 150 === 149) yield; let o = .4; while (o < 13) { const a = G.lineAt(L, i, s * o); if (!S.isPiste(a[0], a[1]) || !free(a[0], a[1])) break; o += .4; } (s < 0 ? wl : wr)[i] = Math.max(.1, o - .4); }
    yield;
    const soft = w => { const a = w.slice(); for (let i = 0; i < n; i++) { let m = 99; for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) m = Math.min(m, a[j]); w[i] = m; } for (let t = 0; t < 4; t++) for (let i = 1; i < n - 1; i++) w[i] = Math.min(w[i], (w[i - 1] + w[i + 1]) / 2 + .25); }; soft(wl); soft(wr);
    let b = 0; for (let i = 0; i < n; i++) b += wl[i] + wr[i]; return { L, len: n - 1, wl, wr, w: b / n, at: (s, o) => G.lineAt(L, s, o), lim: s => { const i = G.clamp(s | 0, 0, n - 2), f = G.clamp(s - i, 0, 1); return [-G.lerp(wl[i], wl[i + 1], f), G.lerp(wr[i], wr[i + 1], f)]; } };
  };
  G.nav = { feld: (x, z) => ok[cell(x, z)],
    init() { for (let k = 0; k < N; k++) hgt[k] = G.height(cx(k), cz(k)); for (const [x, z, r] of [...G.trees, ...G.natur.felsen.filter(f => f[4] < 2)]) for (let j = -Math.ceil(r + 1); j <= r + 1; j++) for (let i = -Math.ceil(r + 1); i <= r + 1; i++) if (Math.hypot(i, j) < r + 1) { const u = Math.floor(x - x0) + i, v = Math.floor(z - z0) + j; if (u >= 0 && v >= 0 && u < NW && v < NH) tree[v * NW + u] = 1; } },
    build(i) { ganz(this.bau(i)); },
    *bau(i) { // Pisten eines Lifts neu suchen: bis zu vier verschiedene Wege. Rechnet in Häppchen (yield), das Ergebnis kommt am Schluss auf einmal
      const P = G.pistes[i], l = G.lifts[i], o = l.o, ziel = i === 1 ? mitte : null, s0 = cell(l.b.x + l.side.x * o - l.dir.x * 1.5, l.b.z + l.side.z * o - l.dir.z * 1.5), R = []; let start = s0; if (!ok[s0]) { let m = 99; for (let b = -7; b <= 7; b++) for (let a = -7; a <= 7; a++) { const k = s0 + b * NW + a, d = Math.hypot(a, b); if (ok[k] === 1 && d < m) { m = d; start = k; } } } pen.fill(0); let best = 0;
      if (ok[start]) for (let n = 0; n < 8 && R.length < 6; n++) { let k = yield* suche(start, false, ziel); if (k < 0 && !n) { let m = 8; for (let b = -7; b <= 7; b++) for (let a = -7; a <= 7; a++) { const c = s0 + b * NW + a, d = Math.hypot(a, b); if (dist[c] < OUT && ok[c] === 1 && d < m) { m = d; k = start = c; } } } if (k < 0) break; /* Startfeld kann eine Insel sein */ const r = yield* route(k); if (!r) break; yield; r.mitte = i === 1 && beiMitte(r.L[r.L.length - 1]); let gut = true; if (!n) best = r.len; else { if (r.len > best * 2.4) break; for (const o of R) { const f = o.L; let far = 0; for (let q = 0; q < r.L.length; q += 4) { let m = 9801, w = 0; const X = r.L[q][0], Z = r.L[q][1]; for (let e = 0; e < f.length; e += 3) { const a = f[e][0] - X, b = f[e][1] - Z, d = a * a + b * b; if (d < m) { m = d; w = e; } } w = m < 9801 ? (o.wl[w] + o.wr[w]) / 2 : 0; if (Math.sqrt(m) > Math.max(5, w + 2)) far++; } if (far < 5) gut = false; yield; } } if (gut) R.push(r);
        /* die ganze Breite teurer machen, damit die Suche beim nächsten Mal eine andere Piste nimmt */ const st = new Set(); r.L.forEach((p, s) => { if (s > r.len) return; const [a, b] = r.lim(s); for (let e = Math.min(a, -2); e <= Math.max(b, 2); e += .9) { const q = r.at(s, e); st.add(cell(q[0], q[1])); } }); for (const c of st) pen[c] = Math.min(7, pen[c] + 1.1); yield; }
      const idx = []; for (const r of R) { yield; for (let s = 0; s < r.len; s += 2) { const [a, b] = r.lim(s); for (let e = a + .4; e <= b - .3; e += 1.2) { const p = r.at(s, e), u = Math.floor((p[0] - x0) * 2), v = Math.floor((p[1] - z0) * 2); if (S.mask[v * S.W + u]) idx.push((v * S.W + u) * 4); } } }
      yield; const A = new Set(); for (const r of R) { for (let s = 0; s < r.len; s++) { const [a, b] = r.lim(s); for (let e = a; e <= b; e += .7) { const p = r.at(s, e); A.add(cell(p[0], p[1])); } } yield; }
      const T = G.tafeln; let sig = 0, pfo = 0, net = 0; for (const e of T.signs) if (nahe(R, e.x, e.z, 9)) sig++; yield; for (const e of T.poles) if (nahe(R, e.x, e.z, 9)) pfo++; yield; for (const e of T.netze) if (nahe(R, e[0], e[1], 10)) net++;
      const fun = G.parkList.filter(e => nahe(R, e.x, e.z, 6)).length; yield;
      P.routes = R; P.ok = R.length > 0; P.width = R.length ? R.reduce((a, r) => a + r.w, 0) / R.length : 0; P.idx = idx; P.area = A.size; P.cap = Math.max(4, Math.round(A.size / 38)); P.safe = 1 - Math.min(.6, sig * .12 + pfo * .007); P.safe = Math.max(.35, P.safe - Math.min(.3, net * .03)); P.fun = fun; // ein Gast braucht 38 m²
      P.miss = 0; P.tipp = null; if (!P.ok) { pen.fill(0); let k = yield* suche((start / NW & ~1) * NW + (start % NW & ~1), true, ziel); const L = []; while (k >= 0) { L.push([cx(k), cz(k), ok[k]]); const m = par[k]; if (m >= 0) { const c = cell((cx(k) + cx(m)) / 2, (cz(k) + cz(m)) / 2); L.push([cx(c), cz(c), ok[c]]); } k = m; } P.tipp = L; P.miss = Math.max(L.length ? 1 : 0, L.filter(q => !q[2]).length * 1.1); /* auch das Feld zwischen zwei Schritten prüfen, sonst bleibt eine schmale Lücke unentdeckt */ { const f = L.filter(q => !q[2]); P.zu = f.length ? f.filter(q => S.mask[Math.floor((q[1] - z0) * 2) * S.W + Math.floor((q[0] - x0) * 2)]).length / f.length : 0; } if (P.miss <= 9 && (P.flick = (P.flick || 0) + 1) < 6) { for (let q = 0; q < L.length; q++) if (!L[q][2]) { const a = L[Math.max(0, q - 1)], b = L[Math.min(L.length - 1, q + 1)], dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz) || 1; S.groom(L[q][0], L[q][1], dx / d, dz / d, 1.6, 1.8, 200, true); } S.nav = true; } /* kleine Lücken schliessen sich von selbst */ } else P.flick = 0; P.q = P.quality();
    },
    // Liftspur unter dem Schlepplift: fehlt noch ein Stück?
    spur(l) { if (l.t === 2) { l.spurOk = true; l.spurMiss = 0; l.spurGap = null; return; } const o = l.t ? l.o : l.o + .42, G_ = []; let n = 0; for (let s = l.load + 3; s < l.L - 3; s += 2) { const x = l.a.x + l.dir.x * s + l.side.x * o, z = l.a.z + l.dir.z * s + l.side.z * o; let ok = false; for (const e of [0, -.6, .6, -1.2, 1.2]) if (S.isSpur(x + l.side.x * e, z + l.side.z * e)) ok = true; n++; if (!ok) G_.push([x, z]); } l.spurMiss = G_.length * 2; l.spurOk = G_.length <= Math.max(3, n * .08); l.spurGap = l.spurOk ? null : G_; },
    all() { G.lifts.forEach(l => { if (l.owned) this.spur(l); }); grid(); G.lifts.forEach((l, i) => { if (l.owned) this.build(i); else G.pistes[i].routes = []; }); S.nav = false; this.job = null; this.stand = null; G.nummern(); },
    // Im Spiel verteilt auf viele Bilder, höchstens 3 Millisekunden pro Bild. Früher kam alles auf einmal, und beim Präparieren stockte das Spiel auf dem Handy alle 1,8 Sekunden
    *arbeit() {
      for (const l of G.lifts) if (l.owned) this.spur(l); yield; grid(); yield;
      // Hat sich am Berg nichts geändert, bleiben die Pisten, wie sie sind. Nur ihre Qualität wird nachgeführt
      const T = G.tafeln, sum = (L, x, z) => { let s = L.length; for (const e of L) s = (s * 31 + e[x] * 100 + e[z] * 7) % 1e9; return Math.round(s); }, stand = [G.lifts.map(l => l.owned ? 1 : 0).join(''), sum(T.signs, 'x', 'z'), sum(T.poles, 'x', 'z'), sum(T.netze, 0, 1), sum(G.parkList, 'x', 'z')].join(); let gleich = stand === this.stand; if (gleich) for (let k = 0; k < N; k++) if (ok[k] !== okA[k]) { gleich = false; break; }
      if (gleich) { for (const l of G.lifts) if (l.owned) G.pistes[l.i].q = G.pistes[l.i].quality(); return; } const neu = ok.slice();
      for (const l of G.lifts) if (l.owned) { yield; yield* this.bau(l.i); } yield; okA.set(neu); this.stand = stand; const A = G.nummern(true); for (const f of A || []) { yield; f(); }
    },
    update(dt) {
      this.t = (this.t || 0) + dt; if (!this.job) { if (!S.nav || this.t <= 1.8) return; this.t = 0; S.nav = false; this.job = this.arbeit(); }
      const t = performance.now(); do if (this.job.next().done) { this.job = null; this.t = 0; return; } while (G.fast || performance.now() - t < 2.5); }
  };
  for (const P of G.pistes) { P.cap = 0; P.n = 0; P.voll = 0; P.fun = 0; }
  for (const P of G.pistes) P.quality = () => { if (!P.ok || !P.idx?.length) return 0; let s = 0; for (const k of P.idx) s += S.data[k]; return s / P.idx.length / 255; };
}
