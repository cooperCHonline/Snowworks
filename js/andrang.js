// Andrang im grossen Gebiet: Was die Lifte an einem Tag befördern, wie viele Gäste das ergibt und wie lang man ansteht.
// Gezeichnet wird nur ein Teil der Leute. Die übrigen Gäste belegen die Plätze in den Kabinen und auf den Sesseln, darum bildet sich vor dem Lift eine Schlange
{
  const { clamp } = G, FAHRTEN = () => G.stage > 3 ? 2 : 1.7, gross = () => G.stage > 2 && !G.fast; // Fahrten pro Gast im Schnitt
  const kurve = (P, h) => { let k = 0; while (k < P.length - 2 && h > P[k + 1][0]) k++; const [a, u] = P[k], [b, v] = P[k + 1]; return u + (v - u) * clamp((h - a) / (b - a), 0, 1); };
  const DA = [[9, 0], [9.3, .4], [9.8, .8], [10.4, 1], [12, .95], [12.7, .82], [13.5, 1], [14.7, .95], [15.3, .65], [16, .3]], VOLL = [[9, .3], [9.8, .8], [10.4, 1], [12, .9], [12.7, .7], [13.5, 1], [14.7, .9], [15.4, .5], [16, .25]];

  // ---------- Förderleistung: Plätze pro Sekunde mal Länge des Skitags
  G.fahrten = l => l.owned && !G.zu.l[l.i] ? l.cap * l.v * Math.min(G.up['motor' + l.i] ? 1.45 : 1, l.tempo ?? 9) / l.gap * G.tagSek() * .92 : 0;
  G.maxGaeste = () => Math.round(G.lifts.reduce((a, l) => a + G.fahrten(l), 0) / FAHRTEN());
  const e0 = G.erwartet; G.erwartet = (d, wx) => { const n = e0(d, wx); return G.stage > 2 ? Math.min(n, Math.max(60, G.maxGaeste())) : n; };
  G.auslastung = () => clamp((G.want || 0) / Math.max(1, G.maxGaeste()), 0, 1);

  // ---------- Einsteigen: Je voller der Tag, desto länger steht man an. Familien fahren zusammen
  let last = 0, T = 10; const stehen = () => 8 + 38 * G.ss(.12, .78, last) * kurve(VOLL, G.hour);
  G.einlass = (l, k) => { if (!gross() || !G.liftOpen || G.schluss) { l.geist && (l.geist[k] = 0); return l.cap; }
    const Q = l.queue, takt = l.gap / Math.max(.6, l.vel); l.frei = Math.min((l.frei || 0) + Q.length / T * takt, l.cap + 1); let n = 0; while (n < l.cap && Q[n]?.ready && Q[n].g === Q[0].g) n++;
    const los = n && (l.frei >= n || Q[0].wait > T * 1.2); if (los) l.frei = Math.max(0, l.frei - n); else n = 0;
    const platz = l.cap - n; (l.geist ||= [])[k] = l.t < 2 ? (n || Math.random() > last * kurve(VOLL, G.hour) ? 0 : 1) : Math.round(platz * clamp(last * kurve(VOLL, G.hour) * (.55 + Math.random() * .6), 0, 1)); return n; };

  // ---------- Mitfahrende, die man nur in der Nähe sieht. Sie gehören zu den bezahlten Gästen ohne eigene Figur
  const pool = [], figur = i => pool[i %= 53] ||= { look: G.look(), size: .95 + (i * 7 % 10) * .012, phase: i, id: i };
  G.mitfahrer = () => { const o = []; if (!gross() || G.title || G.phase !== 'betrieb') return o; const c = G.cam.position, R = G.low ? 62 : 95, MAX = G.mini ? 14 : G.low ? 24 : 44; let nr = 0;
    for (const l of G.lifts) { if (!l.owned || !l.geist) continue; const t2 = l.t === 2; for (let k = 0; k < l.count; k++) { const n = l.geist[k]; if (!n) continue; const d = l.carrierD(k); if (d < l.load + (t2 ? 5 : 3) || d > l.L - (t2 ? 3 : 5)) { if (d > l.L) l.geist[k] = 0; continue; } const s0 = l.seats[k].length; if (!t2 && s0) continue;
      for (let s = s0; s < Math.min(l.cap, s0 + n) && o.length < MAX; s++) { const f0 = figur(k * 5 + s * 3 + l.i * 17), f = (G._mf ||= [])[nr] ||= { pos: new THREE.Vector3() }; l.riderPose(k, s, f.pos); if (f.pos.distanceToSquared(c) > R * R) break; nr++; Object.assign(f, f0, { yaw: l.yaw + (l.kind === 'gondel' && s >= 4 ? Math.PI : 0), pose: t2 ? 3 : 4, amp: 0, pitch: t2 ? 0 : -.05, roll: 0, skis: true }); o.push(f); } } }
    return o; };

  // ---------- Es sollen immer genug Leute unterwegs sein: Bezahlte Gäste tauchen oben am Lift auf, wo gerade niemand hinschaut, fahren ab und stehen dann an
  let zT = 0, sT = 0; const wo = [1, .5, 2.2, 3.4];
  G.andrangTick = dt => { if (!gross()) return; if ((sT -= dt) < 0) { sT = 1; last = G.auslastung(); T = stehen(); }
    if ((zT -= dt) > 0 || G.kopf < 1.25 || G.hour < 9.12 || G.hour > 15.1 || !G.liftOpen || G.guests.length >= G.sicht * .9 * kurve(DA, G.hour)) return; zT = .7;
    const c = G.cam.position, L = G.lifts.filter(l => G.liftOffen(l) && G.wege(G.pistes[l.i]).length && Math.hypot(l.b.x - c.x, l.b.z - c.z) > 75); if (!L.length) return; let r = Math.random() * L.reduce((a, l) => a + wo[l.i], 0), i = 0; while ((r -= wo[L[i].i]) > 0 && i < L.length - 1) i++;
    const l = L[i], g = G.spawnGroup(); g.bezahlt = true; g.fahrten = 1 + (Math.random() * 3 | 0); g.m.forEach((o, n) => { o.runs = g.fahrten; o.skis = true; o.fed = Math.random() < .2; const q = 3 + n * 1.1; o.pos.set(l.b.x + l.side.x * l.o - l.dir.x * q, 0, l.b.z + l.side.z * l.o - l.dir.z * q); o.pos.y = G.surf(o.pos.x, o.pos.z); o.yaw = l.yaw + Math.PI; o.abfahrt(G.pistes[l.i]); G.ausstieg(o, l); }); };
}
