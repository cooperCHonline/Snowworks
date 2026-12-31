// Schneezustand: eine Karte mit 0,5 m Auflösung. R = Pistenqualität, G = Querabstand zur Spurmitte (für die Rillen), B = aufgeschobener Schnee für Schanzen, A = Höhe des lockeren Schnees (255 = unberührter Tiefschnee, 0 = präpariert)
{
  const W = 640, H = 1472, C = .5, x0 = -130, z0 = -646, N = W * H;
  const D = new Uint8Array(N * 4), MASK = new Uint8Array(N), DIR = new Uint8Array(N), PAD = new Uint8Array(N), LT = new Uint8Array(N * 2); // LT: Liftspur (vorhanden, Querabstand), MASK: hier wurde präpariert (Nächte bis es verfällt), DIR: Fahrtrichtung, PAD: festgetretene Plätze
  const S = G.snow = { x0, z0, w: W * C, h: H * C, W, H, C, tex: null, data: D, mask: MASK, pad: PAD, dirty: false, nav: true };
  const DEEP = S.deep = 1, PARK = S.parkH = 3.2; // Tiefschnee und höchste Schanze in Metern
  // Farben und Namen der Pisten je Lift. Wo sie verlaufen, bestimmt allein, wer präpariert (nav.js). pts = Schneisen ohne Bäume
  // mehr = weitere Beispiele. Sie dienen nur als baumfreie Schneisen, fürs Titelbild und fürs Freispiel
  G.pistes = [
    { name: 'Talhang', color: 'blau', w: 7, pts: [[-62, -164], [-78, -148], [-88, -112], [-86, -66], [-82, -26], [-80, 2]], mehr: [[[-56, -160], [-42, -138], [-38, -96], [-45, -50], [-52, -18], [-52, 2]]] },
    { name: 'Oberhang', color: 'blau', w: 7, pts: [[-46, -378], [-68, -360], [-76, -304], [-70, -236], [-58, -190], [-40, -163]], mehr: [[[-41, -378], [-20, -350], [-12, -292], [-12, -224], [-20, -180], [-30, -160]]] },
    { name: 'Mitte', color: 'rot', w: 8, pts: [[27, -300], [45, -270], [46, -200], [34, -128], [14, -66], [4, -24], [2, 2]], mehr: [[[20, -301], [0, -272], [-8, -205], [-14, -138], [-26, -76], [-38, -26], [-42, 2]]] },
    { name: 'Gipfel', color: 'rot', w: 9, pts: [[46, -590], [66, -562], [78, -520], [76, -470], [84, -424], [120, -376], [130, -318], [122, -262], [126, -200], [118, -130], [108, -70], [103, -24], [101, 2]], mehr: [[[31, -592], [14, -566], [8, -522], [14, -470], [34, -420], [68, -372], [86, -330], [90, -290], [88, -222], [82, -150], [68, -82], [60, -32], [60, 2]]] }
  ];
  // Reihenfolge = Bauabfolge: Schlepplift, seine Verlängerung oben, Sesselbahn daneben, Gondel ganz rechts
  G.liftDefs = [
    { name: 'Schlepplift', a: [-66, -8], b: [-60, -158] }, { name: 'Schlepplift oben', a: [-34, -160], b: [-44, -372], mitte: true }, { name: 'Sesselbahn', a: [-24, -8], b: [24, -296] }, { name: 'Gondelbahn', a: [84, -6], b: [36, -590] }
  ];
  // Mittelstation: flacher Boden zwischen dem Ausstieg vom unteren und dem Einstieg vom oberen Schlepplift
  G.MITTE = [[-60, -162], [-34, -154]];
  const segD = (px, pz, a, b) => { const vx = b[0] - a[0], vz = b[1] - a[1], t = G.clamp(((px - a[0]) * vx + (pz - a[1]) * vz) / (vx * vx + vz * vz || 1), 0, 1); return Math.hypot(px - a[0] - vx * t, pz - a[1] - vz * t); };
  // Feste Plätze: 1 Talplatz (Ziel), 2 Ausstieg oben (Start), 3 Liftspur (keine Piste), 4 Gipfel
  const initPads = () => {
    const stamp = (f, x, z, r, kind) => { for (let j = Math.max(0, Math.floor((z - r - z0) / C)); j < Math.min(H, (z + r - z0) / C); j++) for (let i = Math.max(0, Math.floor((x - r - x0) / C)); i < Math.min(W, (x + r - x0) / C); i++) { const px = x0 + (i + .5) * C, pz = z0 + (j + .5) * C, e = f(px, pz) + (G.noise(px / 2.2, pz / 2.2) - .5) * 1.2; if (e <= 0) continue; const k = j * W + i, a = Math.max(18, 255 - e * 260); if (a < D[k * 4 + 3]) D[k * 4 + 3] = a; if (e > .7 && (!PAD[k] || kind < 3)) PAD[k] = kind; } };
    stamp((x, z) => (Math.min(z + 15, 78 - z, x + 98, 118 - x) + G.fbm(x / 6, z / 6, 2) * 8 - 4), 10, 40, 110, 1);
    G.liftDefs.forEach((L, i) => {
      const dx = L.b[0] - L.a[0], dz = L.b[1] - L.a[1], l = Math.hypot(dx, dz), u = [dx / l, dz / l], n = [-u[1], u[0]], o = [1.5, 1.5, 2.5, 3.1][i];
      if (false) for (let j = 0; j < H; j++) for (let k = 0; k < W; k++) { const px = x0 + (k + .5) * C, pz = z0 + (j + .5) * C, d = segD(px, pz, L.a, L.b), m = j * W + k; if (d < 3.2) { D[m * 4 + 3] = Math.min(D[m * 4 + 3], 140 + 115 * G.ss(1.8, 3.2, d)); if (d < 2 && !PAD[m]) PAD[m] = 6; } } // unter dem Seil liegt etwas weniger Schnee
      stamp((x, z) => 7.5 - Math.hypot(x - L.a[0], z - L.a[1]), L.a[0], L.a[1], 9, L.mitte ? 2 : 1); const r = [8, 8, 9, 10][i], bx = L.b[0] + n[0] * o * 1.4, bz = L.b[1] + n[1] * o * 1.4; stamp((x, z) => r - Math.hypot(x - bx, z - bz), bx, bz, r + 2, 2);
    });
    { const [a, b] = G.MITTE; stamp((x, z) => 7 - segD(x, z, a, b), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 26, 2); }
    stamp((x, z) => 5 - Math.abs(x - 22.5), 22.5, 84, 9, 5);
    stamp((x, z) => 7 - Math.hypot(x - 43, z + 603), 43, -603, 9, 4); stamp((x, z) => 13 - Math.hypot(x - 64, z + 607), 64, -607, 15, 4); stamp((x, z) => 2.6 - segD(x, z, [40, -593], [61, -603]), 50, -598, 16, 4); stamp((x, z) => 2.2 - segD(x, z, [34, -594], [26, -599]), 30, -596, 9, 4);
  };
  const smooth = pts => { // Catmull-Rom, gleichmässige Schritte von 1 m
    const o = []; const p = i => pts[G.clamp(i, 0, pts.length - 1)];
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 24; k++) { const t = k / 24, q = j => .5 * (2 * p(i)[j] + (p(i + 1)[j] - p(i - 1)[j]) * t + (2 * p(i - 1)[j] - 5 * p(i)[j] + 4 * p(i + 1)[j] - p(i + 2)[j]) * t * t + (3 * p(i)[j] - p(i - 1)[j] - 3 * p(i + 1)[j] + p(i + 2)[j]) * t * t * t); o.push([q(0), q(1)]); }
    o.push(pts[pts.length - 1]); return G.resample(o);
  };
  G.resample = o => { const r = [o[0]]; let acc = 0; for (let i = 1; i < o.length; i++) { let a = o[i - 1]; const b = o[i]; let l = Math.hypot(b[0] - a[0], b[1] - a[1]); while (acc + l >= 1) { const t = (1 - acc) / l; a = [G.lerp(a[0], b[0], t), G.lerp(a[1], b[1], t)]; r.push(a); l = Math.hypot(b[0] - a[0], b[1] - a[1]); acc = 0; } acc += l; } return r; };
  // Punkt auf einer Linie: Lage s in Metern, seitlicher Abstand off
  G.lineAt = (L, s, off = 0) => { const q = G.clamp(s, 0, L.length - 1.001), i = q | 0, f = q - i, a = L[i], b = L[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [a[0] + dx * f - dz / l * off, a[1] + dz * f + dx / l * off, dx / l, dz / l]; };
  G.initPistes = () => {
    for (const P of G.pistes) { P.line = smooth(P.pts); P.len = P.line.length - 1; P.linien = [P.line, ...P.mehr.map(smooth)]; }
    for (let k = 0; k < N; k++) { D[k * 4] = 0; D[k * 4 + 1] = 128; D[k * 4 + 2] = 0; D[k * 4 + 3] = 255; } initPads(); G.natur.schnee(S); S.base = new Uint8Array(N); for (let k = 0; k < N; k++) S.base[k] = D[k * 4 + 3];
    S.tex = new THREE.DataTexture(D, W, H); S.tex.magFilter = THREE.LinearFilter; S.tex.minFilter = THREE.LinearFilter; S.tex.needsUpdate = true;
    S.ltTex = new THREE.DataTexture(LT, W, H, THREE.RGFormat); S.ltTex.magFilter = S.ltTex.minFilter = THREE.LinearFilter; S.ltTex.unpackAlignment = 1; S.ltTex.needsUpdate = true;
  };
  for (const P of G.pistes) {
    P.at = (s, off = 0) => G.lineAt(P.line, s, off);
    P.dist = (x, z) => { let m = 1e9; for (const Q of [P.pts, ...P.mehr]) for (let i = 0; i < Q.length - 1; i++) m = Math.min(m, segD(x, z, Q[i], Q[i + 1])); return m; };
    P.q = 0; P.ok = false; P.miss = 0; P.routes = [];
  }
  // Alles auf unberührten Schnee zurück
  // Schnee auf dem Talplatz: tief zwischen den Wegen, Wälle am Wegrand, Verwehungen an den Hausmauern. Muss nach allen Bauten laufen
  S.formen = frei => {
    const R = Object.values(G.roads), H = G.colliders.filter(b => b.hw > 1.1 && b.hd > 1.1 && b.lift === undefined);
    for (let j = 0; j < S.H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (PAD[k] !== 1) continue; const x = x0 + (i + .5) * C, z = z0 + (j + .5) * C; if (z < -16 || z > 82) continue;
      let dw = 99; for (const r of R) for (let q = 0; q < r.line.length; q += 2) { const a = r.line[q], b = r.line[Math.min(r.line.length - 1, q + 2)]; if (Math.abs(a[0] - x) > 16 || Math.abs(a[1] - z) > 16) continue; dw = Math.min(dw, segD(x, z, a, b) - r[1] / 2); }
      let f = 1; for (const [a, b, r] of frei) f = Math.min(f, G.ss(r - .4, r + 1.5, Math.hypot(a - x, b - z)));
      let dh = 99; for (const b of H) { const u = x - b.x, v = z - b.z; if (Math.abs(u) > 18 || Math.abs(v) > 18) continue; const lx = Math.abs(u * b.c - v * b.s) - b.hw, lz = Math.abs(u * b.s + v * b.c) - b.hd; dh = Math.min(dh, Math.hypot(Math.max(lx, 0), Math.max(lz, 0)) + Math.min(0, Math.max(lx, lz))); }
      const n1 = G.fbm(x / 5.5 + 3, z / 5.5, 3), n2 = G.fbm(x / 1.7 + 11, z / 1.7 + 5, 2), offen = G.ss(-.1, 1.3, dw) * f; let d = .07 + offen * (.10 + .30 * n1) + offen * .22 * G.ss(.58, .75, n1);
      d += f * .34 * Math.exp(-(((dw - .75) / .5) ** 2)) * (.25 + 1.1 * n2) + (dw > .2 ? f * Math.exp(-((Math.max(0, dh) / 1.25) ** 2)) * (.30 + .75 * n2) : 0); S.base[k] = Math.max(S.base[k], Math.min(250, d * 255)); if (!MASK[k]) D[k * 4 + 3] = S.base[k]; } S.all(); S.nav = true; };
  // Unter Hallendächern liegt nie Schnee
  S.leer = () => { let n = 0; for (const [a, b, c, d] of G.hallen || []) for (let j = Math.floor((c - z0) / C); j < (d - z0) / C; j++) for (let i = Math.floor((a - x0) / C); i < (b - x0) / C; i++) { const k = j * W + i; if (D[k * 4 + 3] > 0) { D[k * 4 + 3] = 0; S.base[k] = 0; n = 1; } } if (n) S.all(); };
  S.reset = () => { MASK.fill(0); LT.fill(0); S.ltDirty = true; for (let k = 0; k < N; k++) { D[k * 4] = 0; D[k * 4 + 2] = 0; D[k * 4 + 3] = S.base[k]; } S.park = false; S.all(); S.nav = true; };
  // Bereiche ohne Bäume
  G.keepOut = (x, z, m = 0) => {
    if (z > -18 && z < 92 && x > -105 && x < 125) return true; if (segD(x, z, ...G.MITTE) < 22) return true;
    for (const P of G.pistes) if (P.dist(x, z) < P.w + m + 5) return true;
    for (const L of G.liftDefs) if (segD(x, z, L.a, L.b) < 5 + m * .5) return true;
    return Math.hypot(x - 40, z + 456) < 34;
  };
  // Geänderte Zeilen merken, damit nur diese zur Grafikkarte gehen
  const r0 = new Int16Array(H).fill(W), r1 = new Int16Array(H).fill(-1); let full = true;
  S.all = () => { full = S.dirty = true; };
  const each = (x, z, r, f) => {
    const i0 = Math.max(0, Math.floor((x - r - x0) / C)), i1 = Math.min(W - 1, Math.ceil((x + r - x0) / C)), j0 = Math.max(0, Math.floor((z - r - z0) / C)), j1 = Math.min(H - 1, Math.ceil((z + r - z0) / C)); if (i1 < i0) return;
    for (let j = j0; j <= j1; j++) { if (i0 < r0[j]) r0[j] = i0; if (i1 > r1[j]) r1[j] = i1; for (let i = i0; i <= i1; i++) f(x0 + (i + .5) * C - x, z0 + (j + .5) * C - z, (j * W + i) * 4); } S.dirty = true;
  };
  // Liegt der Punkt in der Spur unter einem eigenen Schlepplift? So löschen sich Piste und Liftspur nicht gegenseitig
  const korridor = (x, z, w) => { for (const l of G.lifts || []) { if (!l.owned || l.t === 2) continue; const a = x - l.a.x, b = z - l.a.z, s = a * l.dir.x + b * l.dir.z; if (s > -1 && s < l.L - 2 && Math.abs(a * l.side.x + b * l.side.z - (l.t ? l.o : l.o + .42)) < w) return true; } return false; };
  // Präparieren: Streifen quer zur Fahrtrichtung glätten. Gibt die neu präparierte Fläche in m² zurück
  // Die Rillen schliessen an schon vorhandene an: Der Querabstand läuft im Takt von 5,1 m (30 Rillen) weiter
  S.groom = (x, z, dx, dz, half, len, q = 255) => {
    let n = 0, sx = 0, sy = 0; if (dz < 0 || (dz === 0 && dx < 0)) { dx = -dx; dz = -dz; } const dr = Math.round(Math.atan2(dx, dz) / 6.2832 * 256) & 255, w = 6.2832 / 5.1, r = Math.hypot(half, len) + .5, frisch = (m, k) => MASK[m] === 4 && D[k] > 225 && D[k + 3] === 0 && Math.abs(((dr - DIR[m] + 64) & 127) - 64) < 14;
    each(x, z, r, (u, v, k) => { const a = Math.abs(u * dx + v * dz), b = -u * dz + v * dx; if (a > len || Math.abs(b) > half + .5 || !frisch(k >> 2, k)) return; const d = ((D[k + 1] - 127.5) / 42.333 - b) * w; sx += Math.cos(d); sy += Math.sin(d); }); const off = sx || sy ? Math.atan2(sy, sx) / w : 0;
    each(x, z, r, (u, v, k) => {
      const a = Math.abs(u * dx + v * dz), b = -u * dz + v * dx; if (a > len || Math.abs(b) > half) return; const m = k >> 2; if (LT[m * 2] && korridor(x + u, z + v, 1.25)) return;
      if (D[k] < q - 40) n++; if (!MASK[m] || D[k + 3] > 110) S.nav = true; if (!frisch(m, k)) { const c = ((b + off + 2.55) % 5.1 + 5.1) % 5.1 - 2.55; D[k + 1] = 127.5 + c * 42.333; DIR[m] = dr; } D[k] = Math.max(D[k], q); D[k + 3] = 0; MASK[m] = 4; if (LT[m * 2]) { LT[m * 2] = 0; S.ltDirty = true; }
    }); return n * C * C;
  };
  // Rand der frischen Spur: im Tiefschnee eine aufgewühlte Böschung, bei wenig Schnee ein kleiner Wall. Der Anhänger bleibt so immer sichtbar
  S.wall = (x, z, dx, dz, half, len) => { each(x, z, Math.hypot(half + 2, len) + .3, (u, v, k) => { const a = Math.abs(u * dx + v * dz), b = Math.abs(-u * dz + v * dx) - half; if (a > len || b < .05 || b > 1.9) return; const m = k >> 2; if (MASK[m] || LT[m * 2] || PAD[m] && PAD[m] < 3) return; const h = D[k + 3], X = x + u, Z = z + v, n = G.noise(X * .95 + 7, Z * .95) * .72 + WUHL[m * 7 & 1023] * .28, oben = b < .5 ? 3 + n * 16 : 40 + (b - .5) * 128 + (n - .5) * 84; if (h > oben) { D[k + 3] = oben; if (h > 200) D[k] = 0; } else if (b > .4 && b < 1.1 && h < 100) D[k + 3] = Math.min(100, Math.max(h, 28 + n * 62 + h * .3)); }); };
  const WUHL = Float32Array.from({ length: 1024 }, (_, i) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); });
  // Liftspur: fester Schnee mit zwei Skirillen, zählt nicht als Piste
  S.lt = LT; S.mask = MASK; S.spur = (x, z, dx, dz, half, len) => { const dr = Math.round(Math.atan2(dx, dz) / 6.2832 * 256) & 255; each(x, z, Math.hypot(half, len) + .5, (u, v, k) => { const a = Math.abs(u * dx + v * dz), b = -u * dz + v * dx; if (a > len || Math.abs(b) > half) return; const m = k >> 2; if (MASK[m]) { if (!korridor(x + u, z + v, 1.5)) return; S.nav = true; } if (!LT[m * 2]) S.nav = true; MASK[m] = 0; DIR[m] = dr; D[k] = 0; D[k + 3] = 0; LT[m * 2] = 255; LT[m * 2 + 1] = 127.5 + b * 90; }); S.ltDirty = true; };
  S.isSpur = (x, z) => { const i = Math.floor((x - x0) / C), j = Math.floor((z - z0) / C); if (i < 0 || j < 0 || i >= W || j >= H) return false; const m = j * W + i; return LT[m * 2] > 0 && D[m * 4 + 3] < 120; };
  // Abnützen: a zieht Qualität ab, press drückt lockeren Schnee zusammen
  S.wear = (x, z, r, a, press = a * 3) => each(x, z, r, (u, v, k) => { const d = u * u + v * v; if (d > r * r) return; D[k] = Math.max(0, D[k] - (a | 0) - (Math.random() < a % 1 ? 1 : 0)); if (D[k + 3] > 16) D[k + 3] = Math.max(16, D[k + 3] - press); });
  // Schneefräse: Streifen ausräumen, gibt die Menge in m³ zurück. auf: den Schnee anderswo wieder ablegen
  S.fraes = (x, z, dx, dz, half, len, max) => { let n = 0; each(x, z, Math.hypot(half, len) + .5, (u, v, k) => { if (Math.abs(u * dx + v * dz) > len || Math.abs(-u * dz + v * dx) > half) return; const m = k >> 2, t = 4; if (!MASK[m] && !LT[m * 2]) return; /* sonst schneidet schneise.js */ if (D[k + 3] <= t) return; if (MASK[m] && D[k + 3] >= 120) S.nav = true; const w = Math.min(D[k + 3] - t, max); D[k + 3] -= w; n += w; }); return n / 255 * DEEP * C * C; };
  S.auf = (x, z, r, vol) => { const h = vol / (r * r * 1.6) / DEEP * 255; each(x, z, r, (u, v, k) => { const d = Math.hypot(u, v) / r; if (d > 1) return; const m = k >> 2, w = h * (1 - d * d) * 1.6, o = MASK[m] || LT[m * 2] ? 60 : PAD[m] ? Math.min(245, S.base[m] + 70) : 255; if (D[k + 3] < o) { const q = w | 0; D[k + 3] = Math.min(o, D[k + 3] + q + (Math.random() < w - q ? 1 : 0)); } }); };
  S.at = (x, z) => { const i = Math.floor((x - x0) / C), j = Math.floor((z - z0) / C); if (i < 0 || j < 0 || i >= W || j >= H) return [0, 1]; const k = (j * W + i) * 4; return [D[k] / 255, D[k + 3] / 255]; };
  // Höhe des lockeren Schnees über dem festen Boden, weich zwischen den Feldern
  S.depth = (x, z) => { const u = (x - x0) / C - .5, w = (z - z0) / C - .5; if (u < 0 || w < 0 || u >= W - 1 || w >= H - 1) return DEEP; const i = u | 0, j = w | 0, f = u - i, g = w - j, k = (j * W + i) * 4 + 3, n = W * 4; return ((D[k] * (1 - f) + D[k + 4] * f) * (1 - g) + (D[k + n] * (1 - f) + D[k + n + 4] * f) * g) / 255 * DEEP; };
  S.gebaut = (x, z) => { const i = Math.floor((x - x0) / C), j = Math.floor((z - z0) / C); return i < 0 || j < 0 || i >= W || j >= H ? 0 : D[(j * W + i) * 4 + 2] / 255 * PARK; };
  S.park = false; // erst wenn etwas gebaut ist, wird gerechnet
  S.built = (x, z) => { const u = (x - x0) / C - .5, w = (z - z0) / C - .5; if (u < 0 || w < 0 || u >= W - 1 || w >= H - 1) return 0; const i = u | 0, j = w | 0, f = u - i, g = w - j, k = (j * W + i) * 4 + 2, n = W * 4; return ((D[k] * (1 - f) + D[k + 4] * f) * (1 - g) + (D[k + n] * (1 - f) + D[k + n + 4] * f) * g) / 255 * PARK; };
  // Bauform auftragen: fn(vorwärts, seitwärts) = Höhe in Metern, amt = wie weit gebaut (0..1)
  S.shape = (x, z, dx, dz, r, fn, amt = 1) => { S.park = true; const dr = Math.round(Math.atan2(dx, dz) / 6.2832 * 256) & 255; each(x, z, r, (u, v, k) => { const f = u * dx + v * dz, s = -u * dz + v * dx, h = fn(f, s); if (h === null) return; D[k + 2] = Math.max(D[k + 2], Math.min(255, h * amt / PARK * 255)); const m = k >> 2; D[k + 3] = Math.min(D[k + 3], 255 * (1 - amt)); if (amt >= 1) { D[k] = Math.max(D[k], 225); D[k + 1] = G.clamp(127.5 + s * 42.333, 0, 255); MASK[m] = 4; DIR[m] = dr; } }); if (amt >= 1) S.nav = true; };
  // Rechteck fast schneefrei wischen und als Piste zählen (Funpark-Module)
  S.wischen = (x, z, dx, dz, hw, hl, max = 0) => { const dr = Math.round(Math.atan2(dx, dz) / 6.2832 * 256) & 255; each(x, z, Math.hypot(hw, hl), (u, v, k) => { if (Math.abs(u * dx + v * dz) > hl || Math.abs(u * dz - v * dx) > hw) return; const m = k >> 2; D[k + 3] = Math.min(D[k + 3], max); D[k] = Math.max(D[k], 200); if (!MASK[m]) { D[k + 1] = G.clamp(127.5 + ((((-u * dz + v * dx) % 5.1) + 5.1) % 5.1 - 2.55) * 42.333, 0, 255); DIR[m] = dr; } MASK[m] = Math.max(MASK[m], 3); LT[m * 2] = 0; }); S.nav = true; };
  S.flat = () => { for (let k = 2; k < N * 4; k += 4) D[k] = 0; S.park = false; S.all(); };
  G.surf = (x, z) => G.height(x, z) + S.depth(x, z);
  // Piste befahrbar? Nur wo präpariert wurde und kein Neuschnee darüber liegt
  S.isPiste = (x, z) => { const i = Math.floor((x - x0) / C), j = Math.floor((z - z0) / C); if (i < 0 || j < 0 || i >= W || j >= H) return false; const k = j * W + i; return (MASK[k] > 0 && D[k * 4 + 3] < 120) || PAD[k] === 1 || PAD[k] === 2; };
  // Neuschnee über Nacht (0..1). Festgetretene Plätze bleiben begehbar
  S.fall = (f, max = 255) => { for (let k = 0, m = 0; m < N; k += 4, m++) { D[k] *= 1 - f * .85; const t = D[k + 3] + f * 235; D[k + 3] = PAD[m] && !MASK[m] && !LT[m * 2] ? Math.min(t, S.base[m] + 45) : Math.min(MASK[m] || LT[m * 2] ? Math.max(max, D[k + 3]) : 255, t); } G.natur.offen(); G.park.frei?.(22); S.all(); S.nav = true; };
  // Spuren eines Skitags: Schwünge kratzen Streifen frei und schieben kleine Haufen zusammen. st = wie stark (0..1)
  // Vor dem ersten Schnee: nur dünn bedeckt. winter() füllt alles auf
  S.duenn = () => { for (let m = 0; m < N; m++) D[m * 4 + 3] = Math.min(D[m * 4 + 3] * .38, 78); S.all(); };
  S.winter = () => { for (let m = 0; m < N; m++) if (!MASK[m] && !LT[m * 2]) D[m * 4 + 3] = Math.max(D[m * 4 + 3], S.base[m]); S.all(); };
  S.zerfahren = st => { const c = Math.random() * 90; for (let j = 0, m = 0; j < H; j++) for (let i = 0; i < W; i++, m++) { if (!MASK[m] || LT[m * 2]) continue; const k = m * 4, a = DIR[m] / 128 * Math.PI, x = i * C, z = j * C, u = x * Math.sin(a) + z * Math.cos(a), v = x * Math.cos(a) - z * Math.sin(a), n = G.noise(v * .85 + c, u * .16 + Math.sin(u * .11 + v * .3) * 1.2), h = G.noise(x * .42 + c, z * .42), q = 255 * (.03 + .55 * n * n + .12 * h); D[k] = Math.min(D[k], G.lerp(D[k], q, st)); const w = (h * .6 + (1 - n) * .55 - .50) * 190 * st; if (w > 4 && D[k + 3] < w) D[k + 3] = Math.min(62, w); } S.all(); S.nav = true; };
  // Nach jeder Nacht verfällt, was lange niemand präpariert hat
  S.night = sepp => { for (let m = 0; m < N; m++) if (LT[m * 2]) { if (sepp) D[m * 4 + 3] = 0; } else if (MASK[m]) { if (sepp) { D[m * 4] = 255; D[m * 4 + 3] = 0; MASK[m] = 4; } else if (!--MASK[m]) D[m * 4] = 0; } if (sepp) S.all(); S.nav = true; };
  // Eine Linie in voller Breite präparieren (Titelbild, alte Spielstände, Tests)
  S.set = (line, w, q = 1) => { for (let s = 0; s <= line.length - 1; s += .6) { const n = Math.max(1, Math.round(w * 2 / 4.2)); for (let i = 0; i < n; i++) { const a = G.lineAt(line, s, (i + .5) / n * w * 2 - w), up = i % 2 ? 1 : -1; S.groom(a[0], a[1], a[2] * up, a[3] * up, w / n + .25, .8, 255 * q); } } };
  // Speichern: Läufe gleicher Felder. Wert = 5 Stufen (0 = verschneit) mal 16 Richtungen
  S.pack = () => { let o = '', v = -1, n = 0; const put = () => { while (n > 0) { const c = Math.min(n, 6399); o += String.fromCharCode(40 + v, 40 + (c / 80 | 0), 40 + c % 80); n -= c; } }; for (let m = 0; m < N; m++) { const w = MASK[m] ? 1 + (D[m * 4 + 3] >= 120 ? 0 : 1 + Math.min(3, D[m * 4] >> 6)) * 16 + (DIR[m] + 8 >> 4 & 15) : LT[m * 2] ? 81 + (D[m * 4 + 3] >= 120 ? 16 : 0) + (DIR[m] + 8 >> 4 & 15) : 0; if (w === v) n++; else { put(); v = w; n = 1; } } if (v) put(); return o; };
  S.NORD = 320 * W; // so viele Felder kamen mit dem hohen Gipfel im Norden dazu. Ältere Stände beginnen erst danach
  S.unpack = (s, fresh, alt) => { let m = alt ? S.NORD : 0; for (let i = 0; i + 2 < s.length; i += 3) { const v = s.charCodeAt(i) - 40, c = (s.charCodeAt(i + 1) - 40) * 80 + s.charCodeAt(i + 2) - 40; if (v > 80) { const d = (v - 81 & 15) / 16 * 6.2832, dx = Math.sin(d), dz = Math.cos(d); for (let e = m; e < m + c && e < N; e++) { let b = 0; { const l = G.liftDefs.reduce((a, L) => { const vx = L.b[0] - L.a[0], vz = L.b[1] - L.a[1], n = Math.hypot(vx, vz), t = 0, x = x0 + (e % W) * C - L.a[0], z = z0 + (e / W | 0) * C - L.a[1], s = (-x * vz + z * vx) / n; return Math.abs(s) < Math.abs(a) ? s : a; }, 9); b = G.clamp(l - 1.4, -1.2, 1.2); } LT[e * 2] = 255; LT[e * 2 + 1] = 127.5 + b * 90; DIR[e] = d / 6.2832 * 256; D[e * 4 + 3] = v > 96 ? Math.max(125, fresh * 235) : 0; } S.ltDirty = true; } else if (v > 0) { const q = (v - 1) >> 4, d = (v - 1 & 15) / 16 * 6.2832, dx = Math.sin(d), dz = Math.cos(d); for (let e = m; e < m + c && e < N; e++) { const x = x0 + (e % W) * C, z = z0 + (e / W | 0) * C, b = (((-x * dz + z * dx) % 5.1) + 5.1) % 5.1 - 2.55; MASK[e] = 3; DIR[e] = d / 6.2832 * 256; D[e * 4] = [40, 50, 110, 175, 250][q]; D[e * 4 + 1] = 127.5 + b * 42.333; D[e * 4 + 3] = q ? 0 : Math.max(125, fresh * 235); } } m += c; } S.all(); S.nav = true; };
  let t = 0;
  S.update = dt => { t += dt; if (S.ltDirty && (S.ltT = (S.ltT || 0) + dt) > .12) { S.ltT = 0; S.ltDirty = false; S.ltTex.needsUpdate = true; } if (!S.dirty || t < (S.eilt ? 0 : G.low ? .1 : .04)) return; S.eilt = false; let c = 0; if (!full) for (let j = 0; j < H; j++) if (r1[j] >= 0) c++; S.tex.clearUpdateRanges(); if (!full && c < 260) for (let j = 0; j < H; j++) if (r1[j] >= 0) S.tex.addUpdateRange((j * W + r0[j]) * 4, (r1[j] - r0[j] + 1) * 4); r0.fill(W); r1.fill(-1); full = false; S.tex.needsUpdate = true; S.dirty = false; t = 0; };

  // --- Skispuren und Fussstapfen als Abdrücke im Schnee
  let tr, ti = 0, fp, fi = 0; const TN = 520, FN = 70;
  S.initTracks = scene => {
    const cv = document.createElement('canvas'); cv.width = 32; cv.height = 8; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(7, 0, 5, 8); c.fillRect(20, 0, 5, 8); const tx = new THREE.CanvasTexture(cv);
    const mk = (geo, map, n, o) => { const m = new THREE.InstancedMesh(geo, G.share(new THREE.MeshBasicMaterial({ color: 0x5f7fb8, alphaMap: map, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })), n); m.frustumCulled = false; const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) m.setMatrixAt(i, z); m.renderOrder = 2; scene.add(m); return m; };
    tr = mk(new THREE.PlaneGeometry(.62, 1).rotateX(-Math.PI / 2), tx, TN, .15);
    const c2 = document.createElement('canvas'); c2.width = 16; c2.height = 32; const d = c2.getContext('2d'); d.fillStyle = '#fff'; d.beginPath(); d.ellipse(8, 11, 5.5, 9, 0, 0, 7); d.fill(); d.beginPath(); d.ellipse(8, 26, 4.5, 5, 0, 0, 7); d.fill();
    fp = mk(new THREE.PlaneGeometry(.2, .42).rotateX(-Math.PI / 2), new THREE.CanvasTexture(c2), FN, .22);
    S._m = new THREE.Matrix4(); S._n = new THREE.Vector3(); S._x = new THREE.Vector3(); S._z = new THREE.Vector3(); S._zero = new THREE.Matrix4().makeScale(0, 0, 0); S._pos = new Float32Array(TN * 2).fill(1e6);
  };
  const put = (m, i, x, z, dx, dz, len) => {
    G.normal(x, z, S._n, .5); S._z.set(dx, 0, dz); S._z.addScaledVector(S._n, -S._z.dot(S._n)).normalize(); S._x.crossVectors(S._n, S._z);
    S._m.makeBasis(S._x, S._n, S._z); S._m.scale(new THREE.Vector3(1, 1, len * 1.12)); S._m.setPosition(x, G.surf(x, z) + .035, z); m.setMatrixAt(i, S._m); m.instanceMatrix.needsUpdate = true;
  };
  S.track = (x, z, dx, dz, len) => { put(tr, ti, x, z, dx, dz, len); S._pos[ti * 2] = x; S._pos[ti * 2 + 1] = z; ti = (ti + 1) % TN; };
  S.foot = (x, z, dx, dz) => { put(fp, fi, x, z, dx, dz, 1); fi = (fi + 1) % FN; };
  S.clearTracks = (x, z, r) => { let h = false; for (let i = 0; i < TN; i++) if (Math.abs(S._pos[i * 2] - x) < r && Math.abs(S._pos[i * 2 + 1] - z) < r) { S._pos[i * 2] = 1e6; tr.setMatrixAt(i, S._zero); h = true; } if (h) tr.instanceMatrix.needsUpdate = true; };
  S.clearAll = () => { S.clearTracks(0, 0, 1e5); for (let i = 0; i < FN; i++) fp.setMatrixAt(i, S._zero); fp.instanceMatrix.needsUpdate = true; };
}
