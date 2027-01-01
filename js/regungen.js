// Kleine Regungen, damit die Leute lebendig wirken: Atem in der kalten Luft, auf dem Platz ausrutschen, darüber lachen, dir zuwinken.
// Läuft nur in deiner Nähe. Aufgerufen aus gruppen.js, Haltungen in szenen.js
{
  const R_ = Math.random, STEHT = { treff: 1, stau: 1, kasse: 1, kiosk: 1 }, GEHT = { weg: 1, leave: 1 }; let naechster = 12, hT = 0;
  const nah = (g, d) => { const c = G.cam.position; return Math.abs(g.pos.x - c.x) < d && Math.abs(g.pos.z - c.z) < d; };
  // true = die Person ist beschäftigt, der normale Ablauf wartet
  G.regung = (g, dt) => { if (G.fast) return false; const P = G.player;
    if (g.rutsch) { const r = g.rutsch; r.t += dt; g.hidden = false; g.sturz = false; g.skis = false; g.steht = false; g.amp = G.damp(g.amp, 0, 6, dt); g.pose = 0; g.pos.y = G.surf(g.pos.x, g.pos.z);
      if (r.t < .75) { const v = 1.5 * (1 - r.t / .75); g.pos.x += Math.sin(g.yaw) * v * dt; g.pos.z += Math.cos(g.yaw) * v * dt; g.traegt = true; g.spiel = { p: 'rutschen', k: G.ss(0, .2, r.t) }; return true; }
      if (!r.faellt) { g.spiel = { p: 'rutschen', k: 1 - G.ss(.75, 1.25, r.t) }; if (r.t > 1.25) g.rutsch = null; return true; }
      if (!r.da) { r.da = true; G.puff(g.pos.x, g.pos.y + .1, g.pos.z, 7, .5); r.ski = G.szenen.ablegen(g, 5.4); for (const o of G.guests) if (o !== g && !o.rutsch && !o.lacht && (STEHT[o.state] || GEHT[o.state]) && o.pos.distanceToSquared(g.pos) < 42 && (o.g === g.g || R_() < .5)) { o.lacht = 2.2 + R_() * 1.2; o.lachtUeber = g; } }
      g.traegt = false; const k = G.ss(.75, 1.0, r.t) * (1 - G.ss(3.3, 4.2, r.t)); g.spiel = r.t > 4.2 ? { p: 'abklopfen' } : { p: 'sitzen', k }; if (r.t > 6) { g.rutsch = null; } return true; }
    if (g.lacht > 0) { g.lacht -= dt; if (STEHT[g.state] || GEHT[g.state]) { g.hidden = false; g.amp = G.damp(g.amp, 0, 7, dt); g.face(g.lachtUeber.pos.x, g.lachtUeber.pos.z, dt); g.spiel = { p: 'lachen' }; return true; } g.lacht = 0; }
    if (!STEHT[g.state] && !GEHT[g.state]) return false;
    // Ausrutschen: höchstens alle 25 Sekunden jemand, und nur dort, wo du es siehst
    if (GEHT[g.state] && g.amp > .4 && naechster < 0 && !g.skis && R_() < dt * .12 && nah(g, 24) && g.pos.z < 50 && !(G.gasse && G.lifts.some(l => l.owned && Math.hypot(l.a.x - g.pos.x, l.a.z - g.pos.z) < 9))) { naechster = 25 + R_() * 40; g.rutsch = { t: 0, faellt: R_() < .55 }; return true; }
    // Zuwinken: Kinder fast immer, wenn du mit einer Maschine vorbeikommst, Erwachsene ab und zu
    if ((g.grussT = (g.grussT ?? R_() * 4) - dt) < 0) { g.grussT = .5; const d = Math.hypot(P.pos.x - g.pos.x, P.pos.z - g.pos.z), m = P.veh?.[P.mode] && Math.abs(P.v) > .6; if (d < (m ? 12 : 5) && !G.title) { if (R_() < (g.child ? m ? .85 : .5 : m ? .35 : .18)) { g.wave = 1.6; g.gruss = 1.6; } g.grussT = 40 + R_() * 40; } }
    if (g.gruss > 0) { g.gruss -= dt; if (g.amp < .1) g.face(P.pos.x, P.pos.z, dt * 1.6); }
    return false; };
  // Atem: kleine Wölkchen vor dem Mund, am kalten Morgen und am Abend stärker als am Mittag
  const hauch = (x, y, z, yaw, s, k, v = 0) => { const a = Math.sin(yaw), b = Math.cos(yaw); for (let i = 0; i < 2; i++) G.flocke(x + a * (.16 + i * .05) * s, y + 1.57 * s, z + b * (.16 + i * .05) * s, a * (v * 1.15 + .6 + R_() * .2), .28 + R_() * .1, b * (v * 1.15 + .6 + R_() * .2), .06 + R_() * .04, .46 * k, .75 + R_() * .35); };
  const u0 = G.updateGuests; G.updateGuests = dt => { naechster -= dt; u0(dt); if (G.fast || G.title || (hT -= dt) > 0) return; hT = .12; const t = G.U.uTime.value, h = G.hour, k = .45 + .55 * Math.max(G.ss(11.5, 8.5, h), G.ss(14.5, 17, h)), P = G.player;
    const wer = (o, id, s) => { const T = 2.9 + (id * 37 % 11) * .13, n = Math.floor((t + id * .73) / T); if (o.hauchN === undefined) o.hauchN = n; if (o.hauchN !== n) { o.hauchN = n; hauch(o.pos.x, o.pos.y, o.pos.z, o.yaw, s, k, o.amp > .2 ? o.geht || 0 : 0); } };
    for (const g of G.guests) if (!g.hidden && !g.sturz && g.state !== 'ride' && g.state !== 'ski' && nah(g, 12)) wer(g, g.id, g.size); if (P.mode === 'walk' && G.kamera?.art !== 'first') wer(P, 3, 1.03); };
}
