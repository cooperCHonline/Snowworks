// Wege auf den präparierten Pisten: Gäste fahren nur dort, wo gespurt ist. Raster 1 m, Suche vom Talplatz den Berg hinauf
{
  const S = G.snow, NW = S.W / 2, NH = S.H / 2, N = NW * NH, x0 = S.x0, z0 = S.z0, OUT = 1e9;
  const ok = new Uint8Array(N), clear = new Float32Array(N), hgt = new Float32Array(N), tree = new Uint8Array(N), zu = new Uint8Array(N), pen = new Float32Array(N), dist = new Float32Array(N), par = new Int32Array(N);
  const cx = k => x0 + (k % NW) + .5, cz = k => z0 + (k / NW | 0) + .5, cell = (x, z) => G.clamp(Math.floor(z - z0), 0, NH - 1) * NW + G.clamp(Math.floor(x - x0), 0, NW - 1);
  // Kleiner Haufen für die Suche nach dem kürzesten Weg
  let hk = new Int32Array(1 << 17), hv = new Float32Array(1 << 17), hn = 0;
  const push = (k, v) => { if (hn >= hk.length) { const a = new Int32Array(hk.length * 2), b = new Float32Array(hk.length * 2); a.set(hk); b.set(hv); hk = a; hv = b; } let i = hn++; while (i) { const p = (i - 1) >> 1; if (hv[p] <= v) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = v; };
  const pop = () => { const r = hk[0], k = hk[--hn], v = hv[hn]; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= hn) break; if (c + 1 < hn && hv[c + 1] < hv[c]) c++; if (hv[c] >= v) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = k; hv[i] = v; return r; };
  const nb = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

  const grid = () => { // Karte zusammenfassen und Abstand zum Pistenrand messen
    G.sperren(zu, NW, NH, x0, z0); for (const l of G.lifts) if (l.owned) for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) zu[cell(l.b.x + a, l.b.z + b)] = 0;
    const D = S.data, W = S.W; for (let j = 0, k = 0; j < NH; j++) for (let i = 0; i < NW; i++, k++) { let n = 0, y = 0; for (const m of [(j * 2) * W + i * 2, (j * 2) * W + i * 2 + 1, (j * 2 + 1) * W + i * 2, (j * 2 + 1) * W + i * 2 + 1]) { if (S.mask[m] && D[m * 4 + 3] < 120) n++; else if (S.pad[m] === 2) n++; if (S.pad[m] === 1) y++; } ok[k] = tree[k] || zu[k] ? 0 : y > 1 ? 2 : n > 2 ? 1 : 0; clear[k] = ok[k] ? 20 : 0; }
    for (let j = 1; j < NH - 1; j++) for (let i = 1; i < NW - 1; i++) { const k = j * NW + i; if (clear[k]) clear[k] = Math.min(clear[k], clear[k - 1] + 1, clear[k - NW] + 1, clear[k - NW - 1] + 1.4, clear[k - NW + 1] + 1.4); }
    for (let j = NH - 2; j > 0; j--) for (let i = NW - 2; i > 0; i--) { const k = j * NW + i; if (clear[k]) clear[k] = Math.min(clear[k], clear[k + 1] + 1, clear[k + NW] + 1, clear[k + NW + 1] + 1.4, clear[k + NW - 1] + 1.4); }
  };
  // Suche vom Tal zum Punkt start. frei = true: auch durch Tiefschnee (sehr teuer), um die Lücke zu finden
  const search = (start, frei) => {
    dist.fill(OUT); par.fill(-1); hn = 0; const step = frei ? 2 : 1;
    for (let k = 0; k < N; k++) if (ok[k] === 2) { const i = k % NW, j = k / NW | 0; if (frei ? !(i % 2) && !(j % 2) && j < 505 : (ok[k - NW] === 1 || ok[k + 1] === 1 || ok[k - 1] === 1 || ok[k + NW] === 1)) { dist[k] = 0; push(k, 0); } }
    while (hn) {
      const v = hv[0], k = pop(); if (v > dist[k]) continue; if (k === start || (frei && Math.abs(k % NW - start % NW) < 2 && Math.abs((k / NW | 0) - (start / NW | 0)) < 2)) return k; const i = k % NW, j = k / NW | 0;
      for (const [a, b, l] of nb) { const p = i + a * step, q = j + b * step; if (p < 1 || q < 1 || p >= NW - 1 || q >= NH - 1) continue; const m = q * NW + p; if (!ok[m] && (!frei || tree[m])) continue; if (ok[m] === 2) continue; const rise = hgt[k] - hgt[m]; // so viel müsste man bergauf
        let c = l * step * (1 + 1.5 / (clear[m] + .4) + pen[m]); if (!ok[m]) c = l * step * (S.lt[((q * 2) * S.W + p * 2) * 2] ? 60 : 9); if (rise > .1 * l * step) c += (rise - .1 * l * step) * 30; const d = v + c; if (d < dist[m]) { dist[m] = d; par[m] = k; push(m, d); } }
    } return -1;
  };
  const free = (x, z) => { const k = cell(x, z); return ok[k] > 0; };
  const route = k => { // Kette der Felder glätten, dann Breite links und rechts messen
    let L = []; while (k >= 0) { L.push([cx(k), cz(k)]); k = par[k]; } if (L.length < 4) return null; { const a = L[L.length - 1], b = L[L.length - 4], l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; for (let i = 1; i < 4; i++) L.push([a[0] + (a[0] - b[0]) / l * i, a[1] + (a[1] - b[1]) / l * i]); }
    for (let t = 0; t < 26; t++) for (let i = 1; i < L.length - 1; i++) { const x = (L[i - 1][0] + L[i + 1][0]) / 4 + L[i][0] / 2, z = (L[i - 1][1] + L[i + 1][1]) / 4 + L[i][1] / 2; if (clear[cell(x, z)] >= Math.min(1.9, clear[cell(L[i][0], L[i][1])])) L[i] = [x, z]; }
    L = G.resample(L); const n = L.length; if (n < 6) return null; const wl = new Float32Array(n), wr = new Float32Array(n);
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { let o = .4; while (o < 13) { const a = G.lineAt(L, i, s * o); if (!S.isPiste(a[0], a[1]) || !free(a[0], a[1])) break; o += .4; } (s < 0 ? wl : wr)[i] = Math.max(.1, o - .4); }
    const soft = w => { const a = w.slice(); for (let i = 0; i < n; i++) { let m = 99; for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) m = Math.min(m, a[j]); w[i] = m; } for (let t = 0; t < 4; t++) for (let i = 1; i < n - 1; i++) w[i] = Math.min(w[i], (w[i - 1] + w[i + 1]) / 2 + .25); }; soft(wl); soft(wr);
    let b = 0; for (let i = 0; i < n; i++) b += wl[i] + wr[i]; return { L, len: n - 1, wl, wr, w: b / n, at: (s, o) => G.lineAt(L, s, o), lim: s => { const i = G.clamp(s | 0, 0, n - 2), f = G.clamp(s - i, 0, 1); return [-G.lerp(wl[i], wl[i + 1], f), G.lerp(wr[i], wr[i + 1], f)]; } };
  };
  G.nav = {
    init() { for (let k = 0; k < N; k++) hgt[k] = G.height(cx(k), cz(k)); for (const [x, z, r] of G.trees) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (Math.hypot(i, j) < r + 1) { const u = Math.floor(x - x0) + i, v = Math.floor(z - z0) + j; if (u >= 0 && v >= 0 && u < NW && v < NH) tree[v * NW + u] = 1; } },
    build(i) { // Pisten eines Lifts neu suchen: bis zu vier verschiedene Wege
      const P = G.pistes[i], l = G.lifts[i], o = l.o + (i ? 0 : .5), s0 = cell(l.b.x + l.side.x * o - l.dir.x * 1.5, l.b.z + l.side.z * o - l.dir.z * 1.5), R = []; let start = s0; if (!ok[s0]) { let m = 99; for (let b = -7; b <= 7; b++) for (let a = -7; a <= 7; a++) { const k = s0 + b * NW + a, d = Math.hypot(a, b); if (ok[k] === 1 && d < m) { m = d; start = k; } } } pen.fill(0); let best = 0;
      if (ok[start]) for (let n = 0; n < 4; n++) { const k = search(start, false); if (k < 0) break; const r = route(k); if (!r) break; if (!n) best = r.len; else { const f = R[0].L; let far = 0; for (let q = 0; q < r.L.length; q += 4) { let m = 99; for (let e = 0; e < f.length; e += 3) m = Math.min(m, Math.hypot(f[e][0] - r.L[q][0], f[e][1] - r.L[q][1])); if (m > 5) far++; } if (far < 3 || r.len > best * 2.2) break; } R.push(r); for (const p of r.L) for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const c = cell(p[0] + a, p[1] + b); pen[c] = Math.min(6, pen[c] + .5); } }
      P.routes = R; P.ok = R.length > 0; P.width = R.length ? R.reduce((a, r) => a + r.w, 0) / R.length : 0; P.idx = []; for (const r of R) for (let s = 0; s < r.len; s += 2) { const [a, b] = r.lim(s); for (let e = a + .4; e <= b - .3; e += 1.2) { const p = r.at(s, e), u = Math.floor((p[0] - x0) * 2), v = Math.floor((p[1] - z0) * 2); if (S.mask[v * S.W + u]) P.idx.push((v * S.W + u) * 4); } }
      { const A = new Set(); for (const r of R) for (let s = 0; s < r.len; s++) { const [a, b] = r.lim(s); for (let e = a; e <= b; e += .7) { const p = r.at(s, e); A.add(cell(p[0], p[1])); } } P.area = A.size; P.cap = Math.max(4, Math.round(A.size / 38)); P.safe = 1 - Math.min(.6, G.tafeln.signs.filter(e => R.some(r => r.L.some(p => Math.hypot(p[0] - e.x, p[1] - e.z) < 9))).length * .12 + G.tafeln.poles.filter(e => R.some(r => r.L.some(p => Math.hypot(p[0] - e.x, p[1] - e.z) < 9))).length * .007); P.safe = Math.max(.35, P.safe - Math.min(.3, G.tafeln.netze.filter(e => R.some(r => r.L.some(p => Math.hypot(p[0] - e[0], p[1] - e[1]) < 10))).length * .03)); P.fun = G.parkList.filter(e => R.some(r => r.L.some(p => Math.hypot(p[0] - e.x, p[1] - e.z) < 6))).length; } // ein Gast braucht 38 m²
      P.miss = 0; P.tipp = null; if (!P.ok) { pen.fill(0); let k = search((start / NW & ~1) * NW + (start % NW & ~1), true); const L = []; while (k >= 0) { L.push([cx(k), cz(k), ok[k]]); k = par[k]; } P.tipp = L; P.miss = L.filter(q => !q[2]).length * 2.2; { const f = L.filter(q => !q[2]); P.zu = f.length ? f.filter(q => S.mask[Math.floor((q[1] - z0) * 2) * S.W + Math.floor((q[0] - x0) * 2)]).length / f.length : 0; } if (P.miss <= 9 && (P.flick = (P.flick || 0) + 1) < 6) { for (let q = 0; q < L.length; q++) if (!L[q][2]) { const a = L[Math.max(0, q - 1)], b = L[Math.min(L.length - 1, q + 1)], dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz) || 1; S.groom(L[q][0], L[q][1], dx / d, dz / d, 1.6, 1.8, 200, true); } S.nav = true; } /* kleine Lücken schliessen sich von selbst */ } else P.flick = 0; P.q = P.quality(); G.benenne(P, i);
    },
    // Liftspur unter dem Schlepplift: fehlt noch ein Stück?
    spur(l) { if (l.t === 2) { l.spurOk = true; l.spurMiss = 0; l.spurGap = null; return; } const o = l.t ? l.o : l.o + .42, G_ = []; let n = 0; for (let s = l.load + 3; s < l.L - 3; s += 2) { const x = l.a.x + l.dir.x * s + l.side.x * o, z = l.a.z + l.dir.z * s + l.side.z * o; let ok = false; for (const e of [0, -.6, .6, -1.2, 1.2]) if (S.isSpur(x + l.side.x * e, z + l.side.z * e)) ok = true; n++; if (!ok) G_.push([x, z]); } l.spurMiss = G_.length * 2; l.spurOk = G_.length <= Math.max(3, n * .08); l.spurGap = l.spurOk ? null : G_; },
    all() { G.lifts.forEach(l => { if (l.owned) this.spur(l); }); grid(); G.lifts.forEach((l, i) => { if (l.owned) this.build(i); }); S.nav = false; this.job = null; },
    // Im Spiel verteilt auf mehrere Bilder, damit nichts ruckelt
    update(dt) { this.t = (this.t || 0) + dt; if (this.job) { const i = this.job.shift(); if (i === undefined) this.job = null; else this.build(i); return; } if (S.nav && this.t > 1.4) { this.t = 0; S.nav = false; G.lifts.forEach(l => { if (l.owned) this.spur(l); }); grid(); this.job = G.lifts.filter(l => l.owned).map(l => l.i); } }
  };
  for (const P of G.pistes) { P.cap = 0; P.n = 0; P.voll = 0; P.fun = 0; }
  for (const P of G.pistes) P.quality = () => { if (!P.ok || !P.idx?.length) return 0; let s = 0; for (const k of P.idx) s += S.data[k]; return s / P.idx.length / 255; };
}
