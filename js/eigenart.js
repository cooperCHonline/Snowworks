// Eigenarten (Wunsch von Cooper): Jede Person hat ihre eigene Art, damit die Gäste natürlicher wirken.
// 1. Ski tragen auf sechs Arten statt alle gleich: rechte oder linke Schulter, senkrecht in der Hand, unter dem Arm, in jeder Hand ein Ski, Kinder drücken sie an den Bauch
// 2. Gehen: eigenes Tempo je Gruppe, eigene Haltung und eigener Armschwung. Unterwegs schaut man sich um, redet mit der Person daneben und zeigt mit der freien Hand, Kinder hüpfen
// Liegt aussen um guests.js, gruppen.js und szenen.js herum: Nur wer gerade nichts anderes spielt (g.spiel leer), bekommt die Eigenart. Gerechnet wird wenig: Ziele nur alle 0,4 Sekunden
{
  const W = G.Guest.prototype, PI = Math.PI, { lerp, ss, clamp } = G, hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, zeit = () => G.U.uTime.value;
  // Tragarten: 0 rechte Schulter (wie bisher), 1 senkrecht in der rechten Hand, 2 unter dem rechten Arm, 3 in jeder Hand ein Ski, 4 an den Bauch gedrückt (Kinder), 5 linke Schulter
  const neu = g => { const h = k => hash((g.id + 1) * 1.37 + k * 7.1), kind = !!g.child || (g.size || 1) < .85, t = h(1);
    return { p: 'ea', kind, trag: g.look?.brett ? 0 : kind ? (t < .5 ? 4 : t < .78 ? 1 : 0) : t < .30 ? 0 : t < .48 ? 5 : t < .70 ? 1 : t < .88 ? 2 : 3,
      halt: h(2), schwung: .65 + .7 * h(3), breit: .88 + .34 * h(4), neugier: h(5), gern: h(6), huepft: kind && h(7) < .5, blick: 0, nick: 0, rede: 0, zu: 0, nz: 0, rz: 0, T: h(9) * .4 }; };
  const art = g => g.ea || (g.ea = neu(g));

  // ---------- Haltung. q = Gelenke aus people.js (nach Gang und Tragen), e = Eigenart
  const tragen = (q, g, e, a, ph) => { const k = e.trag; if (!k || !g.traegt || g.look?.brett) return k ? -1 : 0; const dy = q.h[1] - .90, c0 = Math.cos(ph); q.ski = 'hand';
    if (k === 1) { const x = .305, y = 1.03 + dy, n = -PI / 2 + .07 + .02 * c0 * a; q.skiB = [[x - .02, y, .10, 0, n], [x + .02, y, .088, 0, n]]; q.hand = [null, [x - .04, y + .05, .135]]; q.p[1] = [.05, 0, .03]; return 0; }
    if (k === 2) { const y = 1.03 + dy, n = -.20 + .03 * c0 * a; q.skiB = [[.272, y, .06, .03, n], [.272, y + .032, .06, .03, n]]; q.hand = [null, [.262, y - .055, .36]]; q.p[1] = [1.37, 0, 0]; q.c[2] += .03; return 0; }
    if (k === 3) { const y = 1.02 + dy, n = -PI / 2 + .05; q.skiB = [[-.30, y, .07, 0, n + .03 * c0 * a], [.30, y, .07, 0, n - .03 * c0 * a]]; q.hand = [[-.29, y + .05, .10], [.29, y + .05, .10]]; q.p = [[.04, 0, -.03], [.04, 0, .03]]; return -1; }
    if (k === 4) { const y = 1.0 + dy, n = -PI / 2 - .17; q.skiB = [[.03, y, .215, 0, n], [.075, y, .205, 0, n]]; q.hand = [[-.03, y - .10, .25], [.14, y + .13, .235]]; q.p = [[.10, 0, 0], [.10, 0, 0]]; q.hd[2] -= .09; q.hd[1] -= .14; q.c[0] -= .04; return -1; }
    /* 5: linke Schulter, die rechte Hand schwingt frei */ const y = 1.44 + dy; q.skiB = [[-.167, y + .009, .04, .12, -2.0], [-.173, y - .009, .0, .12, -2.0]]; q.hand = [[-.175, y - .31, .185], null]; q.a[1] = [-.12 + c0 * .14 * a, 0, .10, -.5]; q.p[0] = [-.43, 0, 0]; q.p[1] = [.12, 0, .03]; return 1; };
  const halte = (q, g, t) => { const e = g.spiel, a = Math.min(1, (g.amp || 0) / .55), ph = g.phase || 0; if (g.pose) return;
    // Gang: vor- oder zurückgelehnt, breit oder schmal, Kinder hüpfen
    q.c[0] += (e.halt - .45) * .10 * a; for (const f of q.f) f[0] *= lerp(1, e.breit, a); if (e.huepft && a > .2) { const h = Math.abs(Math.sin(ph)) * .04 * a; q.h[1] += h; for (const f of q.f) f[1] += h * .6; }
    let frei = g.traegt ? tragen(q, g, e, a, ph) : 2; if (g.traegt && !e.trag) frei = 0; /* frei: welcher Arm nichts hält. 0 links, 1 rechts, 2 beide, -1 keiner */
    if (frei === 2) for (const A of q.a) A[0] *= e.schwung;
    // Kopf: zur Person daneben, in die Runde, beim Zuhören nicken
    q.hd[1] += e.blick; q.hd[0] += e.nick * (.5 + .5 * Math.sin(t * 5.2)) * .16; q.c[1] += e.blick * .22;
    // Reden: die freie Hand zeigt und wippt
    if (e.rede > .02 && frei >= 0) { const i = frei === 2 ? (g.id & 1) : frei, s = i ? 1 : -1, w = Math.sin(t * 4.3 + g.id), w2 = Math.sin(t * 2.9 + g.id * 2); q.a[i] = q.a[i].map((v, n) => lerp(v, [-.62 - .22 * w, 0, s * (.20 + .12 * w2), -1.30 + .32 * w2][n], e.rede)); if (q.hand) q.hand[i] = null; } };
  { const p0 = G.spielPose; G.spielPose = (q, g, t) => g.spiel.p === 'ea' ? halte(q, g, t) : p0(q, g, t); }

  // ---------- Wohin der Kopf schaut und wann geredet wird. Läuft nach dem normalen Ablauf
  const GEHT = { weg: 1, leave: 1, stau: 1, treff: 1, kasse: 1, kiosk: 1, toLift: 1, toPiste: 1 };
  const ziele = (g, e) => { const t = zeit(), p = g.pos, geht = g.amp > .2; let mit = null, md = 12; for (const o of g.g?.m || []) { if (o === g || o.gone || o.hidden || !GEHT[o.state]) continue; const d = (o.pos.x - p.x) ** 2 + (o.pos.z - p.z) ** 2; if (d < md) { md = d; mit = o; } }
    // Gespräche: alle paar Sekunden ein Fenster, wer gern redet, redet öfter. Die andere Person hört zu und nickt
    const P = 5 + 5 * hash(g.id + 3), n = Math.floor((t + g.id * 1.31) / P), f = (t + g.id * 1.31) / P - n, redet = !!mit && hash(n * 3.1 + g.id) < .25 + .5 * e.gern && f < .5; e.redet = redet; e.rz = redet ? 1 : 0;
    const hoert = mit?.ea?.redet && !redet, w = o => clamp(G.angDiff(g.yaw, Math.atan2(o.pos.x - p.x, o.pos.z - p.z)), -1.15, 1.15);
    if (redet || hoert) { e.zu = w(mit) * (geht ? .75 : 1); e.nz = hoert ? 1 : 0; return; } e.nz = 0;
    // Sonst: umschauen. Neugierige mehr, beim Gehen weniger weit. Wer nah an dir vorbeikommt, schaut kurz her
    const Q = G.player.pos, dq = (Q.x - p.x) ** 2 + (Q.z - p.z) ** 2; if (dq < 30 && hash(n + g.id * 2.3) < .5 && f < .4) { e.zu = w(G.player) * .8; return; }
    e.zu = geht ? (Math.sin(t * (.35 + .3 * e.neugier) + g.id * 1.7) * .34 + (hash(n + g.id) < .3 * e.neugier && f > .55 && f < .85 ? (hash(n) < .5 ? .8 : -.8) : 0)) * (.4 + .8 * e.neugier) : 0; };
  const u0 = W.update; W.update = function (dt) { u0.call(this, dt); if (G.fast || this.spiel || this.hidden || this.pose || !GEHT[this.state]) return; const e = art(this); this.spiel = e;
    if ((e.T -= dt) < 0) { e.T = .4; ziele(this, e); } const k = Math.min(1, dt * 4.5); e.blick += (e.zu - e.blick) * k; e.nick += (e.nz - e.nick) * k; e.rede += (e.rz - e.rede) * k; };
  // Tempo: Jede Gruppe geht ihr eigenes Tempo, in der Schlange (geh) bleibt alles gleich
  const w0 = W.walk; W.walk = function (tx, tz, dt, sp = 2) { if (!this.direkt && !G.fast) sp *= this.g.tempo ||= .80 + .30 * Math.random(); return w0.call(this, tx, tz, dt, sp); };
  G.eigenart = { neu, art };
}
