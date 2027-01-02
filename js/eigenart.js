// Eigenarten (Wunsch von Cooper): Jede Person hat ihre eigene Art, damit die Gäste natürlicher wirken.
// 1. Ski tragen auf sechs Arten statt alle gleich: rechte oder linke Schulter, senkrecht in der Hand, unter dem Arm, in jeder Hand ein Ski, Kinder drücken sie an den Bauch
// 2. Gehen: eigenes Tempo je Gruppe, eigene Haltung und eigener Armschwung. Unterwegs schaut man sich um, redet mit der Person daneben und zeigt mit der freien Hand, Kinder hüpfen
// 3. Ski fahren: Nach einem Sturz setzt man sich auf und steht auf statt einfach wieder zu fahren. Snowboarder sitzen am Pistenrand. Wer vorne fährt, schaut zurück zur Familie,
//    nach einem Sprung wird gejubelt, Kinder machen das Flugzeug, und wer nah an dir vorbeifährt, winkt manchmal
// 4. Nicht einfach da: Am Parkplatz streckt man sich nach der Fahrt und nimmt die Ski aus dem Auto, beim Heimgehen lädt man sie wieder ein. Nach dem Anziehen der Ski
//    richtet man die Brille, schiebt die Ski hin und her oder stampft. Unterwegs bleibt ab und zu jemand stehen: Brille richten, aufs Handy schauen, zum Berg zeigen, aufs Kind warten
// 5. Wer stehen bleibt, stellt die Ski vor sich auf den Boden. Auf dem Lift schaut man zur Person daneben und winkt hinunter. Gute Fahrer streifen in der Kurve mit der Hand den Schnee,
//    kleine Kinder fahren mit den Händen auf den Knien
// Zum Vergleichen: Mit ?ohneart in der Adresse ist alles aus
// Liegt aussen um guests.js, gruppen.js und szenen.js herum: Nur wer gerade nichts anderes spielt (g.spiel leer), bekommt die Eigenart. Gerechnet wird wenig: Ziele nur alle 0,4 Sekunden
{
  const W = G.Guest.prototype, PI = Math.PI, { lerp, ss, clamp } = G, hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, zeit = () => G.U.uTime.value;
  // Tragarten: 0 rechte Schulter (wie bisher), 1 senkrecht in der rechten Hand, 2 unter dem rechten Arm, 3 in jeder Hand ein Ski, 4 an den Bauch gedrückt (Kinder), 5 linke Schulter
  const neu = g => { const h = k => hash((g.id + 1) * 1.37 + k * 7.1), kind = !!g.child || (g.size || 1) < .85, t = h(1);
    return { p: 'ea', kind, trag: g.look?.brett ? 0 : kind ? (t < .5 ? 4 : t < .78 ? 1 : 0) : t < .30 ? 0 : t < .48 ? 5 : t < .70 ? 1 : t < .88 ? 2 : 3,
      halt: h(2), schwung: .65 + .7 * h(3), breit: .88 + .34 * h(4), neugier: h(5), gern: h(6), huepft: kind && h(7) < .5, blick: 0, nick: 0, rede: 0, zu: 0, nz: 0, rz: 0, T: h(9) * .4, sitz: 0, juhu: 0, flug: 0, fl: 0, mutig: h(10), knie: h(13) < .5, abst: 0, ruh: 0, tief: 0, gruss: 0, bk: 0, str: 0, pk: 0, pa: 0, nk: 0, na: 0, eil: 0 }; };
  const art = g => g.ea || (g.ea = neu(g));

  // ---------- Haltung. q = Gelenke aus people.js (nach Gang und Tragen), e = Eigenart
  // Abgestellt: beide Ski senkrecht vor der rechten Schulter, die Enden am Boden, eine Hand hält sie. w = wie weit abgestellt
  const STAND = [[.255, .855, .235, 0, -PI / 2 + .05], [.295, .855, .228, 0, -PI / 2 + .05]], SHAND = [.262, 1.16, .255];
  const stellen = (q, e, w, frei) => { if (e.trag === 3) { for (const b of q.skiB) b[1] = lerp(b[1], .855, w); for (const h of q.hand) h[1] = lerp(h[1], .93, w); return frei; } const s = e.trag === 5 ? -1 : 1, i = s > 0 ? 1 : 0, H = [SHAND[0] * s, SHAND[1], SHAND[2]]; q.skiB = q.skiB.map((b, n) => mi(b, [STAND[n][0] * s, STAND[n][1], STAND[n][2], 0, STAND[n][4]], w)); q.hand[i] = mi(q.hand[i] || H, H, w); q.p[i] = mi(q.p[i], [.06, 0, s * .03], w); return frei; };
  const tragen = (q, g, e, a, ph) => { let k = e.trag; const w = k === 4 ? 0 : e.abst; if (g.look?.brett || !g.traegt) return k ? -1 : 0; const dy = q.h[1] - .90, c0 = Math.cos(ph);
    if (!k) { if (w < .01) return 0; /* rechte Schulter wie in people.js, hier nachgebaut, damit sie sich abstellen lässt */ const y = 1.44 + dy; q.ski = 'hand'; q.skiB = [[.167, y + .009, .04, -.12, -2.0], [.173, y - .009, .0, -.12, -2.0]]; q.hand = [null, [.175, y - .31, .185]]; q.p[1] = [-.43, 0, 0]; return stellen(q, e, w, 0); }
    const f = tragen1(q, g, e, a, ph, k, dy, c0); return w > .01 ? stellen(q, e, w, f) : f; };
  const tragen1 = (q, g, e, a, ph, k, dy, c0) => { q.ski = 'hand';
    if (k === 1) { const x = .305, y = 1.03 + dy, n = -PI / 2 + .07 + .02 * c0 * a; q.skiB = [[x - .02, y, .10, 0, n], [x + .02, y, .088, 0, n]]; q.hand = [null, [x - .04, y + .05, .135]]; q.p[1] = [.05, 0, .03]; return 0; }
    if (k === 2) { const y = 1.03 + dy, n = -.20 + .03 * c0 * a; q.skiB = [[.272, y, .06, .03, n], [.272, y + .032, .06, .03, n]]; q.hand = [null, [.262, y - .055, .36]]; q.p[1] = [1.37, 0, 0]; q.c[2] += .03; return 0; }
    if (k === 3) { const y = 1.02 + dy, n = -PI / 2 + .05; q.skiB = [[-.30, y, .07, 0, n + .03 * c0 * a], [.30, y, .07, 0, n - .03 * c0 * a]]; q.hand = [[-.29, y + .05, .10], [.29, y + .05, .10]]; q.p = [[.04, 0, -.03], [.04, 0, .03]]; return -1; }
    if (k === 4) { const y = 1.0 + dy, n = -PI / 2 - .17; q.skiB = [[.03, y, .215, 0, n], [.075, y, .205, 0, n]]; q.hand = [[-.03, y - .10, .25], [.14, y + .13, .235]]; q.p = [[.10, 0, 0], [.10, 0, 0]]; q.hd[2] -= .09; q.hd[1] -= .14; q.c[0] -= .04; return -1; }
    /* 5: linke Schulter, die rechte Hand schwingt frei */ const y = 1.44 + dy; q.skiB = [[-.167, y + .009, .04, .12, -2.0], [-.173, y - .009, .0, .12, -2.0]]; q.hand = [[-.175, y - .31, .185], null]; q.a[1] = [-.12 + c0 * .14 * a, 0, .10, -.5]; q.p[0] = [-.43, 0, 0]; q.p[1] = [.12, 0, .03]; return 1; };
  const mi = (a, b, k) => a.map((v, i) => v + ((b[i] ?? 0) - v) * k), mi2 = (A, B, k) => A.map((a, i) => mi(a, B[i], k));
  // Nach dem Sturz: liegen (wie in people.js), aufsetzen, aufstehen. w1 und w2 = wie weit
  const LIEGT = { h: [0, .62, 0], hr: [.5, .4, 0], c: [.5, .5, .2], hd: [-.2, .3, 0], f: [[-.28, .22, .30, .7, .4, 0], [.24, .12, -.22, -.6, 0, .2]], a: [[-2.1, 0, -.8, -.7], [-.8, 0, 1.3, -.4]], p: [[1.4, .8, -.7], [.5, 0, 1.2]] }, SITZT = { h: [0, .23, -.20], hr: [-.25, 0, 0], c: [.02, 0, 0], hd: [.10, 0, 0], f: [[-.17, .105, .56, -.28, -.10, 0], [.17, .105, .56, .28, -.10, 0]], a: [[.55, 0, -.45, -.15], [.55, 0, .45, -.15]], p: [[1.3, 0, -.5], [1.3, 0, .5]] };
  // Wer sitzt, sitzt im Hang: die Figur kippt mit dem Gelände in Blickrichtung
  const hang = g => { const p = g.pos, fx = Math.sin(g.yaw), fz = Math.cos(g.yaw); return Math.atan2(G.surf(p.x - fx * .25, p.z - fz * .25) - G.surf(p.x + fx * .6, p.z + fz * .6), .85); };
  const aufstehen = (q, e) => { const w1 = e.w1, w2 = e.w2; q.hand = null; for (const k of ['h', 'hr', 'c', 'hd']) q[k] = mi(mi(LIEGT[k], SITZT[k], w1), q[k], w2); for (const k of ['f', 'a', 'p']) q[k] = mi2(mi2(LIEGT[k], SITZT[k], w1), q[k], w2); if (q.b && q.b !== 'arm') { q.b[0] = mi([0, .13, .52], q.b[0], w2); q.b[1] = lerp(PI / 2, q.b[1], w2); } q.c[0] += .35 * Math.sin(PI * w2); /* beim Aufstehen nach vorn beugen */ };
  // Snowboarder sitzen am Pistenrand: Brett quer vor sich auf der Kante, Hände hinten im Schnee
  const sitzen = (q, k) => { for (const n of ['h', 'hr', 'c']) q[n] = mi(q[n], SITZT[n], k); q.hr[1] *= 1 - k; for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; q.f[i] = mi(q.f[i], [s * .25, .15, .50, 0, -.30, 0], k); q.a[i] = mi(q.a[i], SITZT.a[i], k); } q.hand = null; if (q.b && q.b !== 'arm') { q.b[0] = mi(q.b[0], [0, .13, .53], k); q.b[1] = lerp(q.b[1], PI / 2, k); q.b[2] = 0; q.b[3] = lerp(q.b[3] || 0, -.45, k); } };
  const fahre = (q, g, e, t) => { if (e.sitz > .02) sitzen(q, e.sitz);
    if (g.pose === 2 && !g.sturz && !g.inAir && !q.b) { const r = g.roll || 0;
      /* Carver: die innere Hand streift den Schnee */ if (e.mutig > .5 && g.typ === 2 && Math.abs(r) > .34) { const k = ss(.34, .55, Math.abs(r)), i = r > 0 ? 1 : 0, s = i ? 1 : -1; q.a[i] = mi(q.a[i], [-.25, 0, s * 1.25, -.12], k); q.p[i] = mi(q.p[i], [1.5, 0, s * .2], k); }
      /* kleine Kinder im Pflug: Hände auf den Knien */ else if (e.kind && e.knie && g.typ === 0 && !(e.fl > .02)) { q.hand = [[-.15, q.h[1] - .30, .13], [.15, q.h[1] - .30, .13]]; q.c[0] += .10; q.p = [[1.55, 0, -.1], [1.55, 0, .1]]; } }
    if (e.juhu > 0) { const k = Math.min(1, e.juhu * 5, (1.25 - e.juhu) * 7); q.hand = null; for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; q.a[i] = mi(q.a[i], [-2.7 + .14 * Math.sin(t * 10 + i), 0, s * .5, -.25], k); q.p[i] = mi(q.p[i], [.5, 0, s * .4], k); } q.hd[0] -= .12 * k; }
    if (e.fl > .02 && !g.sturz) { const k = e.fl, w = Math.sin(t * 2.3 + g.id); for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; q.a[i] = mi(q.a[i], [-.05, 0, s * (1.38 + .16 * w * s), -.06], k); q.p[i] = mi(q.p[i], [1.5, 0, s * .2], k); } q.c[2] += .10 * w * k; } };
  const halte = (q, g, t) => { const e = g.spiel, a = Math.min(1, (g.amp || 0) / .55), ph = g.phase || 0; if (e.w1 !== undefined && g.state === 'fall') return aufstehen(q, e);
    if (g.pose) { if (g.pose < 3) { fahre(q, g, e, t); if (e.nk > .01) { const k = e.nk, w = Math.sin(t * 7); if (e.na === 0) { q.hand = null; q.a[1] = mi(q.a[1], [-2.05 + .05 * Math.sin(t * 5), -.30, -.05, -1.95], k); q.p[1] = mi(q.p[1], [.35, 0, .15], k); q.hd[0] += .10 * k; } else if (e.na === 1) { q.f[0][2] += .15 * w * k; q.f[1][2] -= .15 * w * k; q.hd[0] += .28 * k; q.c[0] += .08 * k; } else for (let i = 0; i < 2; i++) q.f[i][1] += Math.max(0, Math.sin(t * 6.5 + i * PI)) * .09 * k; } q.hd[1] += e.blick; q.c[1] += e.blick * (g.pose === 2 ? .32 : .2); q.hd[0] += e.nick * (.5 + .5 * Math.sin(t * 5.2)) * .16; } else if (g.pose < 5) { q.hd[1] += e.blick; q.c[1] += e.blick * .15; q.hd[0] += e.nick * (.5 + .5 * Math.sin(t * 5.2)) * .14 + e.tief * .3; } return; }
    // Gang: vor- oder zurückgelehnt, breit oder schmal, Kinder hüpfen
    q.c[0] += (e.halt - .45) * .10 * a; for (const f of q.f) f[0] *= lerp(1, e.breit, a); if (e.huepft && a > .2) { const h = Math.abs(Math.sin(ph)) * .04 * a; q.h[1] += h; for (const f of q.f) f[1] += h * .6; }
    // Am Auto: strecken, dann die Ski herausnehmen oder hineinlegen (bk = wie weit gebückt)
    if (e.bk > .01 || e.str > .01) { const b = e.bk, k = e.str; q.h[1] -= .10 * b; q.hr[0] += .22 * b; q.c[0] += .50 * b - .16 * k; q.hd[0] += .15 * b - .16 * k; if (k > .01) { q.hand = null; for (let i = 0; i < 2; i++) q.a[i] = mi(q.a[i], [-2.85, 0, (i ? 1 : -1) * .35, -.35 + .1 * Math.sin(t * 2 + i)], k); } if (!g.traegt) { if (b > .05) q.hand = [[-.14, lerp(.95, .78, b), .30 + .18 * b], [.14, lerp(.95, .78, b), .30 + .18 * b]]; return; } }
    let frei = g.traegt ? tragen(q, g, e, a, ph) : 2; /* frei: welcher Arm nichts hält. 0 links, 1 rechts, 2 beide, -1 keiner */
    if (frei === 2) for (const A of q.a) A[0] *= e.schwung;
    // Stehen bleiben: mit der freien Hand die Brille richten, aufs Handy schauen, zum Berg zeigen, das Kind herwinken
    if (e.pk > .01) { const k = e.pk, i = frei === 2 ? 1 : frei, s = i ? 1 : -1, A = e.pa === 0 ? [-2.05 + .05 * Math.sin(t * 5), -s * .30, -s * .05, -1.95] : e.pa === 1 ? [-.72, -s * .35, s * .10, -1.55] : e.pa === 2 ? [-1.55 + .04 * Math.sin(t * 3), 0, s * .35, -.05] : [-1.0 + .22 * Math.sin(t * 6), 0, s * .30, -1.2]; if (i >= 0) { q.a[i] = mi(q.a[i], A, k); if (q.hand) q.hand[i] = null; } q.hd[0] += (e.pa === 1 ? .32 : e.pa === 2 ? -.12 : 0) * k; }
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
  // Auf der Piste. Die Haltung wird nur eingeschaltet, wenn wirklich etwas anders ist als sonst
  const faehrt = (g, e, dt) => { let an = false; const t = zeit();
    if (g.look.brett) { const z = g.rast === 2 ? 1 : 0; e.sitz += (z - e.sitz) * Math.min(1, dt * (z ? 1.8 : 5)); if (e.sitz > .02) { an = true; if (z) g.pitch = hang(g) * e.sitz; } }
    if (g.wy > 0) e.flug = g.flug || 0; else if (e.flug > 0) { if (e.flug > .4 && hash(g.id + Math.floor(g.s)) < .35 + .5 * e.mutig) e.juhu = 1.25; e.flug = 0; } if (e.juhu > 0) { e.juhu -= dt; an = true; }
    if ((e.T -= dt) < 0) { e.T = .4; const P = 6 + 6 * hash(g.id + 3), n = Math.floor((t + g.id * 1.31) / P), f = (t + g.id * 1.31) / P - n; e.zu = 0; e.nz = 0;
      if (g.rast === 2) { let mit = null; for (const o of g.g?.m || []) if (o !== g && o.state === 'ski' && o.rast === 2 && (o.pos.x - g.pos.x) ** 2 + (o.pos.z - g.pos.z) ** 2 < 20) mit = o; if (mit) { e.zu = clamp(G.angDiff(g.yaw, Math.atan2(mit.pos.x - g.pos.x, mit.pos.z - g.pos.z)), -1.1, 1.1) * (f < .6 ? 1 : .2); e.nz = f > .3 && f < .6 ? 1 : 0; } }
      else { /* zurückschauen, ob die Familie nachkommt */ let hinten = null; if (f < .22 && g.v > 1.5) for (const o of g.g?.m || []) if (o.folgt === g && o.state === 'ski' && g.s - o.s < 30) hinten = o; if (hinten) e.zu = (hinten.lat > g.lat ? -1 : 1) * 1.25;
        /* Flugzeug: Kinder, ab und zu */ e.flz = e.kind && e.mutig > .45 && g.v > 2.5 && !g.rast && hash(n * 1.7 + g.id) < .45 && f > .3 && f < .75 ? 1 : 0;
        /* winken, wenn du am Rand stehst oder mit der Maschine kommst */ if ((e.gruss -= .4) < 0 && !G.title) { const Q = G.player, d = (Q.pos.x - g.pos.x) ** 2 + (Q.pos.z - g.pos.z) ** 2; if (d < 200 && Q.mode !== 'ride' && Q.mode !== 'ski') { if (hash(n + g.id * 5.1) < (e.kind ? .7 : .3)) g.wave = 1.5; e.gruss = 25 + 30 * hash(n + g.id); } else e.gruss = 1; } } }
    const k = Math.min(1, dt * 5); e.blick += (e.zu - e.blick) * k; e.nick += (e.nz - e.nick) * k; e.fl += ((e.flz || 0) - e.fl) * Math.min(1, dt * 3); if (Math.abs(e.blick) > .03 || e.nick > .03 || e.fl > .02) an = true; if (an) g.spiel = e; };
  // Auf dem Lift: zur Person daneben schauen und reden, ab und zu hinunterschauen. Wer über dir schwebt, winkt manchmal
  const lift = (g, e, dt) => { if ((e.T -= dt) < 0) { e.T = .5; const t = zeit(), P = 7 + 6 * hash(g.id + 3), n = Math.floor((t + g.id * 1.31) / P), f = (t + g.id * 1.31) / P - n; e.zu = 0; e.nz = 0; e.tz = 0; let mit = null;
      for (const o of g.g?.m || []) if (o !== g && o.state === 'ride' && o.lift === g.lift && o.car === g.car) mit = o; if (mit && f < .55 && hash(n * 2.3 + g.g.m.indexOf(g) + g.car) < .7) { e.zu = clamp(G.angDiff(g.yaw, Math.atan2(mit.pos.x - g.pos.x, mit.pos.z - g.pos.z)), -1.2, 1.2) * .8; e.nz = hash(n + g.id) < .5 ? 1 : 0; }
      else if (f > .6 && f < .9 && hash(n * 1.3 + g.id) < .4) { e.zu = (hash(n + g.id * 3) < .5 ? -1 : 1) * .75; e.tz = g.pose === 3 ? 1 : 0; }
      if ((e.gruss -= .5) < 0 && !G.title) { const Q = G.player.pos, d = (Q.x - g.pos.x) ** 2 + (Q.z - g.pos.z) ** 2; if (d < 260 && g.pos.y - Q.y > 1.5) { if (hash(n + g.id * 5.1) < (e.kind ? .75 : .3)) g.wave = 1.6; e.gruss = 30 + 30 * hash(n + g.id); } else e.gruss = 1.5; } }
    const k = Math.min(1, dt * 3.5); e.blick += (e.zu - e.blick) * k; e.nick += (e.nz - e.nick) * k; e.tief += ((e.tz || 0) - e.tief) * k; if (Math.abs(e.blick) > .03 || e.nick > .03 || e.tief > .03) g.spiel = e; };
  // Nach einem harmlosen Sturz: 1,2 s liegen, dann aufsetzen und aufstehen, bis es bei 3,2 s weitergeht (guests.js)
  const liegt = (g, e) => { const t = g.t; if (g.hurt || t < 1.2) { e.w1 = undefined; return; } e.w1 = ss(1.2, 1.75, t); e.w2 = ss(2.1, 3.0, t); g.sturz = false; g.pose = 1; g.amp = 0; g.roll = (g.look.brett ? .9 : .9) * (1 - ss(1.3, 1.9, t)); g.pitch = hang(g) * e.w1 * (1 - e.w2); g.spiel = e; if (!e.puff && t > 2.7) { e.puff = 1; G.puff?.(g.pos.x, g.pos.y + .5, g.pos.z, 3, .3); } };
  // ---------- Kurze Einlagen. Solange eine läuft, wartet der normale Ablauf (true)
  const still = (g, dt) => { g.amp = G.damp(g.amp, 0, 8, dt); g.geht = G.damp(g.geht || 0, 0, 8, dt); g.hidden = false; g.pos.y = G.surf(g.pos.x, g.pos.z); if (g.wave > 0) g.wave -= dt; }, drehen = (g, y, dt, v = 3) => { g.yaw += G.angDiff(g.yaw, y) * Math.min(1, dt * v); }, sicht = (g, d) => { const c = G.cam.position; return Math.abs(g.pos.x - c.x) < d && Math.abs(g.pos.z - c.z) < d; };
  const einlage = (g, e, dt) => {
    if (e.an) { const a = e.an; a.t += dt; if (g.state !== 'park') { e.an = null; e.bk = e.str = 0; return false; } g.t = Math.max(g.t, .2); still(g, dt); g.pose = 0; drehen(g, a.y, dt); e.str = a.s ? ss(.25, .7, a.t) * (1 - ss(a.d - .6, a.d - .15, a.t)) : 0; e.bk = ss(a.d, a.d + .5, a.t) * (1 - ss(a.d + .75, a.d + 1.3, a.t)); g.traegt = a.t > a.d + .6; g.spiel = e; if (a.t > a.d + 1.35) { e.an = null; e.bk = e.str = 0; g.t = 0; } return true; }
    if (e.ab) { const a = e.ab; a.t += dt; if (g.state !== 'leave') { e.ab = null; e.bk = 0; return false; } still(g, dt); g.pose = 0; drehen(g, a.y, dt, 4); e.bk = ss(.3, .85, a.t) * (1 - ss(1.1, 1.6, a.t)); g.traegt = a.t < .95; g.skis = false; g.spiel = e; if (a.t > 1.7) { e.ab = null; e.bk = 0; e.abDa = true; return false; } return true; }
    if (e.nach) { const a = e.nach; a.t += dt; if (g.state !== 'toLift' || !G.liftOpen) { e.nach = null; e.nk = 0; return false; } still(g, dt); g.pose = 1; g.steht = false; e.na = a.art; e.nk = Math.min(1, a.t * 4, (a.d - a.t) * 4); g.spiel = e; if (a.t > a.d) { e.nach = null; e.nk = 0; return false; } return true; }
    if (e.pause) { const a = e.pause; a.t += dt; if (g.state !== 'weg' && g.state !== 'leave' || G.phase !== 'betrieb' || g.ausw) { e.pause = null; e.pk = 0; return false; } still(g, dt); g.pose = 0; g.traegt = !g.skis; e.pa = a.art; e.blick *= 1 - Math.min(1, dt * 4); g.spiel = e;
      if (a.art === 3) { const c = a.kind; drehen(g, Math.atan2(c.pos.x - g.pos.x, c.pos.z - g.pos.z), dt); if (a.aus === undefined && (a.t > 7 || c.gone || c.state !== g.state || (c.pos.x - g.pos.x) ** 2 + (c.pos.z - g.pos.z) ** 2 < 2.2)) a.aus = a.t; e.pk = a.aus === undefined ? Math.min(1, a.t * 3.5) : Math.max(0, 1 - (a.t - a.aus) * 3.5); if (a.aus !== undefined && a.t > a.aus + .3) { e.pause = null; e.pk = 0; return false; } return true; }
      if (a.art === 2) drehen(g, a.y, dt, 2); e.pk = Math.max(0, Math.min(1, a.t * 3.5, (a.d - a.t) * 3.5)); if (a.t > a.d) { e.pause = null; e.pk = 0; e.eil = 3.5; return false; } return true; }
    return false; };
  const AUS = new URLSearchParams(location.search).has('ohneart');
  const u0 = W.update; W.update = function (dt) { if (AUS || G.eigenart.aus) return u0.call(this, dt); if (this.spiel === this.ea) this.spiel = null; const um = this.um;
    if (!G.fast) { let e = this.ea; const st = this.state;
      // Ankunft mit dem Auto: zum Auto schauen, strecken, Ski herausnehmen. Die Gruppe nacheinander
      if (st === 'park' && !this.eaDa) { this.eaDa = true; if (!this.g.her && G.phase === 'betrieb' && sicht(this, 110)) { e = art(this); const n = Math.max(0, this.g.m.indexOf(this)); e.an = { t: 0, d: .5 + 1.6 * hash(this.id + 5) + n * .55, s: !e.kind && hash(this.id + 6) < .45, y: (hash(this.id + 7) - .5) * .7 }; } }
      // Heimfahrt: die Ski ins Auto legen
      else if (st === 'leave' && e && !e.abDa && !e.ab && !this.g.her && this.exit && !this.way?.length && (this.exit[0] - this.pos.x) ** 2 + (this.exit[1] - this.pos.z) ** 2 < .16 && sicht(this, 110)) e.ab = { t: 0, y: (hash(this.id + 7) - .5) * .7 };
      if (e && (e.an || e.ab || e.nach || e.pause) && einlage(this, e, dt)) return; }
    u0.call(this, dt); if (this.ea?.abDa && this.state === 'leave') this.traegt = false; /* die Ski sind schon im Auto */ if (G.fast || this.spiel || this.hidden) return; const s = this.state;
    // Ski frisch angezogen: die einen richten noch etwas, die anderen fahren gleich los
    if (um && um.art === 'an' && !this.um && this.skis && s === 'toLift' && !this.look.brett) { const e = art(this), k = hash(this.id + 11) * 4 | 0; if (k < 3) e.nach = { t: 0, d: 1.1 + 1.7 * hash(this.id + 12), art: k }; }
    if (s === 'ski') { const e = art(this); if (e.w1 !== undefined) { e.w1 = undefined; e.puff = 0; } return faehrt(this, e, dt); } if (s === 'ride') return lift(this, art(this), dt); if (s === 'fall') return liegt(this, art(this)); if (this.pose > 1 || !GEHT[s]) return; const e = art(this); this.spiel = e;
    if (e.eil > 0) e.eil -= dt; e.ruh = this.amp < .08 && this.traegt ? e.ruh + dt : 0; e.abst += ((e.ruh > 1.1 ? 1 : 0) - e.abst) * Math.min(1, dt * (e.ruh > 1.1 ? 3 : 7));
    // Unterwegs stehen bleiben: selten, und nur wo du es siehst. Eltern warten, wenn das Kind zurückbleibt
    if ((s === 'weg' || s === 'leave') && !this.skis && this.amp > .45 && G.phase === 'betrieb' && (e.pT = (e.pT ?? 12 + 75 * Math.random()) - dt) < 0) { e.pT = 40 + 70 * Math.random(); if (sicht(this, 55) && !this.ausw) { let kind = null; if (!e.kind) for (const o of this.g.m) if (o.child && o.state === s && !o.gone && !o.ea?.pause) { const d = (o.pos.x - this.pos.x) ** 2 + (o.pos.z - this.pos.z) ** 2; if (d > 5 && d < 120 && (o.pos.x - this.pos.x) * Math.sin(this.yaw) + (o.pos.z - this.pos.z) * Math.cos(this.yaw) < 0) kind = o; /* nur wenn das Kind hinten ist */ }
        const frei = !this.traegt || e.trag < 3 || e.trag === 5; e.pause = kind ? { t: 0, d: 9, art: 3, kind } : { t: 0, d: 1.7 + 1.6 * Math.random(), art: frei ? Math.random() * 3 | 0 : 2, y: PI + (Math.random() - .5) * 1.1 }; } }
    if ((e.T -= dt) < 0) { e.T = .4; ziele(this, e); } const k = Math.min(1, dt * 4.5); e.blick += (e.zu - e.blick) * k; e.nick += (e.nz - e.nick) * k; e.rede += (e.rz - e.rede) * k; };
  // Tempo: Jede Gruppe geht ihr eigenes Tempo, in der Schlange (geh) bleibt alles gleich
  const w0 = W.walk; W.walk = function (tx, tz, dt, sp = 2) { if (!AUS && !G.eigenart.aus && !this.direkt && !G.fast) sp *= (this.g.tempo ||= .80 + .30 * Math.random()) * (this.ea?.eil > 0 ? 1.28 : 1); return w0.call(this, tx, tz, dt, sp); };
  G.eigenart = { neu, art, aus: false };
}
