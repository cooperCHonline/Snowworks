// Hindernisse: Häuser (Rechtecke), Pfosten, Masten, Maschinen (Kreise). Niemand läuft oder fährt hindurch, Gäste suchen einen Weg darum herum
{
  const rund = new Map(), P = G.player, key = (x, z) => Math.floor(x / 6) + ',' + Math.floor(z / 6), W = (n, h) => { const f = G[n]; if (f) G[n] = (...a) => { const o = f(...a); o.hart = h; return o; }; };
  G.addRund = (x, z, r) => { const k = key(x, z); if (!rund.has(k)) rund.set(k, []); rund.get(k).push([x, z, r]); };
  W('makeLamp', [.17]); W('makeBench', [1.0, .36]); const pl = G.place; G.place = (s, o, x, z, ry = 0, dy = 0) => { if (o.hart) o.hart.length > 1 ? G.addBox(x, z, o.hart[0], o.hart[1], ry) : G.addRund(x, z, o.hart[0]); return pl(s, o, x, z, ry, dy); };
  G.initCollide = () => { for (const [x, z, r] of G.trees) G.addRund(x, z, r); };
  G.hartFest = () => { G.addRund(-36, 24, .12); for (const [x, z, a] of [[-5, 60.9, Math.PI], [4.5, 29.5, -.2], [-33, 20.5, 0]]) G.addBox(x, z, 1.7, .42, a); G.addRund(4.95, 21.1, .4); };
  // Bewegliches: Masten der eigenen Lifte, abgestellte Maschinen, Anhänger, Autos, Schneekanonen, Pistenpfosten. art 1 = deine Maschine, 2 = du selber
  let L = [], T = -1; const zwei = (x, z, a, d, r, art = 0) => { const s = Math.sin(a) * d, c = Math.cos(a) * d; L.push([x + s, z + c, r, art], [x - s, z - c, r, art]); };
  G.hart = () => {
    const t = G.U.uTime.value; if (Math.abs(t - T) < .2 && L.length) return L; T = t; L = []; for (const l of G.lifts) if (l.owned) for (const m of l.masts) L.push([m.p.x, m.p.z, [.22, .30, .75][l.t], 0]);
    for (const k in P.veh) { const v = P.veh[k]; if (!v.m.visible) continue; const c = k === 'cat', a = P.mode === k ? 1 : 0; if (k === 'fraese') { zwei(v.x, v.z, v.yaw, .42, .42, a); continue; } zwei(v.x, v.z, v.yaw, c ? 1.7 : .75, c ? 1.55 : .60, a); if (v.drag) L.push([v.x - Math.sin(v.dy ?? v.yaw) * 2.7, v.z - Math.cos(v.dy ?? v.yaw) * 2.7, .75, a]); }
    for (const e of G.los.L) L.push([e.x - Math.sin(e.yaw) * 1.2, e.z - Math.cos(e.yaw) * 1.2, .85, 0]); for (const c of G.autos || []) if (c.visible) zwei(c.position.x, c.position.z, c.rotation.y, 1.1, .95); for (const [m] of G.kanonen?.() || []) if (m.visible && m.parent.visible) L.push([m.position.x, m.position.z, .7, 0]);
    if (G.up.licht) L.push([-90, -10, .2, 0], [-30, -34, .2, 0], [-28, 8, .2, 0]); for (const p of G.tafeln.poles) L.push([p.x, p.z, .07, 0]); for (const p of [...G.tafeln.signs, ...G.tafeln.schilder]) L.push([p.x, p.z, .09, 0]); G.signal.hart(L); if (P.mode === 'walk' || P.mode === 'ski') L.push([P.pos.x, P.pos.z, .42, 2]); return L;
  };
  // Aus Hindernissen hinausschieben. Gibt die Tiefe zurück (0 = frei)
  G.stoss = (p, r, gast) => {
    let h = 0; const gx = Math.floor(p.x / 6), gz = Math.floor(p.z / 6), kreis = (x, z, q) => { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), m = r + q; if (d < m && d > 1e-4) { p.x += dx / d * (m - d); p.z += dz / d * (m - d); h = Math.max(h, m - d); } };
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const t of rund.get((gx + i) + ',' + (gz + j)) || []) kreis(t[0], t[1], t[2]); for (const c of G.hart()) if (gast ? c[3] < 2 : !c[3]) kreis(c[0], c[1], c[2]);
    for (const b of G.colliders) { const dx = p.x - b.x, dz = p.z - b.z; if (Math.abs(dx) + Math.abs(dz) > b.hw + b.hd + 6) continue; const lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c, ox = b.hw + r - Math.abs(lx), oz = b.hd + r - Math.abs(lz); if (ox > 0 && oz > 0) { let qx = lx, qz = lz; if (ox < oz) qx = (lx < 0 ? -1 : 1) * (b.hw + r); else qz = (lz < 0 ? -1 : 1) * (b.hd + r); p.x = b.x + qx * b.c + qz * b.s; p.z = b.z - qx * b.s + qz * b.c; h = Math.max(h, Math.min(ox, oz)); } }
    p.x = G.clamp(p.x, -128, 186); p.z = G.clamp(p.z, -482, 86); return h;
  };
  // Schneidet die Strecke das (vergrösserte) Rechteck? Gibt den Anteil bis zum Eintritt zurück oder 9
  const schnitt = (ax, az, bx, bz, w, d) => { let t0 = 0, t1 = 1; for (const [a, b, m] of [[ax, bx, w], [az, bz, d]]) { const v = b - a; if (Math.abs(v) < 1e-6) { if (Math.abs(a) >= m) return 9; continue; } let u = (-m - a) / v, o = (m - a) / v; if (u > o) [u, o] = [o, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, o); if (t0 >= t1) return 9; } return t0; };
  // Zwischenziel um das erste Hindernis auf dem Weg zum Ziel, sonst null
  G.umweg = (x, z, tx, tz, r = .5) => {
    const dx = tx - x, dz = tz - z, l = Math.hypot(dx, dz); if (l < .6) return null; let best = null, bt = 12 / l;
    for (const b of G.colliders) { const u = x - b.x, v = z - b.z; if (Math.abs(u) + Math.abs(v) > b.hw + b.hd + 14) continue; const A = [u * b.c - v * b.s, u * b.s + v * b.c], p = tx - b.x, q = tz - b.z, B = [p * b.c - q * b.s, p * b.s + q * b.c]; if (Math.abs(B[0]) < b.hw + r && Math.abs(B[1]) < b.hd + r) continue; const t = schnitt(...A, ...B, b.hw + r - .06, b.hd + r - .06); if (t < bt) { bt = t; best = [b, A, B]; } }
    const gx = Math.floor(x / 6), gz = Math.floor(z / 6), K = G.hart().filter(c => c[2] > .1); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const t of rund.get((gx + i) + ',' + (gz + j)) || []) K.push(t); let kr = null; for (const c of K) { const u = c[0] - x, v = c[1] - z, s = (u * dx + v * dz) / l; if (s < .05 || s > Math.min(l - .2, 5)) continue; const q = (-u * dz + v * dx) / l, m = c[2] + r; if (Math.abs(q) < m && s / l < bt) { bt = s / l; best = null; kr = [c, q, m]; } }
    if (best) { const [b, A, B] = best, w = b.hw + r + .12, d = b.hd + r + .12; let o = null, m = 1e9; for (const [i, j] of [[w, d], [w, -d], [-w, d], [-w, -d]]) { const e = Math.hypot(i - A[0], j - A[1]); if (e < .25 || schnitt(...A, i, j, b.hw + r - .1, b.hd + r - .1) < 9) continue; const f = e + Math.hypot(B[0] - i, B[1] - j); if (f < m) { m = f; o = [i, j]; } } return o && [b.x + o[0] * b.c + o[1] * b.s, b.z - o[0] * b.s + o[1] * b.c]; }
    if (kr) { const [c, q, m] = kr, s = q > 0 ? -1 : 1; return [c[0] + -dz / l * s * (m + .2), c[1] + dx / l * s * (m + .2)]; } return null;
  };
  // Für die Wegsuche auf der Piste: Kreise und Rechtecke sperren
  G.sperren = (feld, w, h, x0, z0) => { feld.fill(0); const c = (x, z, r) => { for (let j = Math.floor(z - r - z0); j <= z + r - z0; j++) for (let i = Math.floor(x - r - x0); i <= x + r - x0; i++) if (i >= 0 && j >= 0 && i < w && j < h && Math.hypot(x0 + i + .5 - x, z0 + j + .5 - z) < r) feld[j * w + i] = 1; }; for (const [x, z, r, a] of G.hart()) if (!a && r > .15) c(x, z, r + .8); for (const b of G.colliders) { if (b.lift !== undefined) continue; const R = b.hw + b.hd + 1; for (let j = Math.floor(b.z - R - z0); j < b.z + R - z0; j++) for (let i = Math.floor(b.x - R - x0); i < b.x + R - x0; i++) { if (i < 0 || j < 0 || i >= w || j >= h) continue; const u = x0 + i + .5 - b.x, v = z0 + j + .5 - b.z; if (Math.abs(u * b.c - v * b.s) < b.hw + .7 && Math.abs(u * b.s + v * b.c) < b.hd + .7) feld[j * w + i] = 1; } } };
}
