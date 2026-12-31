// Wie Gäste Ski fahren: Jeder hat seinen Stil, und das Tempo kommt aus dem Hang statt aus einer festen Zahl.
// Typen: 0 Pflug (Anfänger, breite langsame Bögen), 1 Geniesser, 2 Carver (grosse Bögen, viel Schräglage), 3 Rennfahrer (Kurzschwung oder Schuss in der Hocke).
// Schwerkraft zieht nach der echten Neigung der gefahrenen Linie, dagegen stehen Gleiten, Luft und das Bremsen. Wer über sein Wohlfühltempo kommt, bremst (Anfänger im Pflug),
// im Flachen wird gerader gefahren, in die Hocke gegangen oder mit den Stöcken geschoben. Familien fahren in der Spur hintereinander, und am Pistenrand wird angehalten und gewartet.
// Rechenzeit: Nach anderen Leuten wird nur jedes vierte Mal geschaut, der Schnee jedes vierte Mal gelesen, und wer weit weg ist, wird nur jedes zweite Mal gerechnet
{
  const PI = Math.PI, hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, DIFF = [.1, .25, .45, .7], RAST = [.8, .5, .25, .08];

  G.gastStart = (g, weiter) => { const h = hash(g.id), h2 = hash(g.id + 17), sk = g.skill; let typ = sk < .28 ? 0 : sk < .55 ? 1 : sk < .8 ? (h < .65 ? 2 : 1) : h < .5 ? 3 : 2; if (g.child) typ = Math.min(typ, sk < .45 ? 0 : 1);
    g.typ = typ; g.stil = h2; g.vc = (3.9 + 6.9 * sk + (typ === 3 ? 2.0 : 0)) * (.92 + .16 * h) * (g.child ? .9 : 1);
    if (typ === 0) { g.wl = 9 + 4 * h2; g.aw = .85 + .15 * h; } else if (typ === 1) { g.wl = 12 + 6 * h2; g.aw = .5 + .3 * h; } else if (typ === 2) { g.wl = 18 + 9 * h2; g.aw = .7 + .3 * h; } else if (h2 < .5) { g.wl = 7 + 4 * h2; g.aw = .20 + .12 * h; } else { g.wl = 24 + 8 * h2; g.aw = .32; }
    g.wk = g.ak = 1; g.ph = Math.random() * 6.3; g.gr = .15; g.brk = 0; g.hocke = 0; g.pflug = typ ? 0 : .7; g.rast = 0; g.rastS = (weiter ? g.s : 0) + (50 + 200 * Math.random()) * (.6 + sk); g.ausZ = 0; g.brZ = 1; g.dtA = 0; g.cnt = g.id & 15; g.yl = undefined; g.st0 = undefined; g.fern = false; g.dl = 0;
    if (!weiter) { g.v = 2; g.lat = 0; g.sq = g.sn = 0; }
    // Familie: in der Spur der Person davor, mit gleichen Bögen
    g.folgt = null; const m = g.g?.m; if (m && m.length > 1 && !G.fast) { let b = null; for (const o of m) if (o !== g && o.state === 'ski' && o.P === g.P && o.R && o.typ !== undefined && o.s > (g.s0 || 3) + 2 && o.s < 110 && (!b || o.s < b.s)) b = o; if (b) { g.folgt = b; g.R = b.R; g.lane = b.lane; g.wl = b.wl; g.aw = b.aw * .9; } } };

  // Am Pistenrand stehen. Gibt true zurück, solange die Person steht
  const stehen = (g, dt, R) => { const p = g.pos, L = g.folgt; g.rt -= dt; g.v = 0; g.dl = 0; let warten = false;
    if (L && L.state === 'ski' && L.R === R) warten = L.rast > 0 || g.rt > 0; else { const m = g.g?.m; g.rw = (g.rw || 0) + dt; if (m && g.rw < 14) for (const o of m) if (o.folgt === g && o.state === 'ski' && o.rast !== 2 && o.s < g.s) warten = true; if (g.rt > 0) warten = true; }
    if (!warten) { g.rast = 0; g.rw = 0; g.rastS = g.s + 110 + 260 * Math.random(); g.v = 1.2; return false; }
    const a = R.at(g.s, g.lat), tal = Math.atan2(a[2], a[3]); g.yaw += G.angDiff(g.yaw, tal - g.rSeite * 1.15) * Math.min(1, dt * 3); p.set(a[0], G.surf(a[0], a[1]) + .02, a[1]); g.pose = 1; g.amp = 0; g.steht = true; g.roll = G.damp(g.roll || 0, 0, 6, dt); g.pitch = 0; g.hub = 0; g.halt = 0; g.lehn = 0; g.inAir = false; g.hocke = 0; g.sn += dt; g.sq += (g.st0 ?? .7) * dt; return true; };

  G.gastSki = (g, dt) => {
    if (g.typ === undefined) G.gastStart(g, true); const R = g.R, p = g.pos, c = ++g.cnt;
    if ((c & 15) === 0) g.fern = !G.fast && p.distanceToSquared(G.cam.position) > 40000; if (g.fern && (c & 1)) { g.dtA += dt; return; } if (g.dtA) { dt += g.dtA; g.dtA = 0; }
    if (g.rast === 2 && stehen(g, dt, R)) return;
    const i_ = G.pistes.indexOf(g.P), sk = g.skill, typ = g.typ, lim = R.lim(g.s), l0 = lim[0], l1 = lim[1], wide = l1 - l0; if ((c & 3) === 0 || g.st0 === undefined) g.st0 = G.snow.at(p.x, p.z)[0]; const st0 = g.st0, ctl = G.clamp(sk - DIFF[i_] + .75, .25, 1);
    let L = g.folgt; if (L && (L.state !== 'ski' || L.R !== R || L.gone || L.s < g.s - 2)) L = g.folgt = null;

    // ---------- Schauen: andere Leute und deine Maschine. Wer steht oder liegt, bekommt mehr Abstand
    if ((c & 3) === 1 && !G.fast) { let aus = 0, br = 1; const weit = 5 + g.v * .9; for (const o of g.P.sk || []) { if (o === g || o === L || o.R !== R) continue; const ds = o.s - g.s; if (ds <= 0 || ds > weit) continue; const dl = o.lat - g.lat, a = Math.abs(dl), fest = o.state === 'fall' || o.rast === 2, m = fest ? 2.6 : 1.7; if (a < m) { aus -= (dl > 0 || (dl === 0 && g.id % 2) ? 1 : -1) * (m - a) * (1 - ds / (weit + 2)); const zu = g.v - (fest ? 0 : o.v); if (a < (fest ? 1.5 : .9) && zu > 0) br = Math.min(br, G.clamp((ds - 1.4) / (zu * 1.1 + 1), .12, 1)); } }
      const Pl = G.player; if (Pl.mode !== 'ride' && Pl.mode !== 'wait') { const a = R.at(g.s, g.lat), dx = Pl.pos.x - a[0], dz = Pl.pos.z - a[1], v = dx * a[2] + dz * a[3], q = -dx * a[3] + dz * a[2], w = Pl.veh[Pl.mode] ? 2.9 : 1.6; if (v > -1 && v < 15 && Math.abs(q) < w) { aus -= (q > 0 ? 1 : -1) * (w - Math.abs(q)) * 1.25; if (v < 5) br = Math.min(br, Math.max(.06, (v - 1.6) * .18)); } } g.ausZ = aus; g.brZ = br; }

    // ---------- Anhalten am Rand: allein nach Lust, in der Familie dort, wo die vordere Person steht
    if (!g.rast) { if (L && L.rast && L.s - g.s < 16) { g.rast = 1; g.rSeite = L.rSeite; g.rt = .5 + hash(g.id + c) * .9; } else if (!L && g.s > g.rastS) { if (R.len - g.s > 45 && wide > 5.5 && !G.fast && !g.wy && Math.random() < RAST[typ]) { g.rast = 1; g.rSeite = g.lat > (l0 + l1) / 2 ? 1 : -1; g.rt = 3 + Math.random() * 6 * (1.3 - sk); g.rw = 0; } else g.rastS = g.s + 90 + 200 * Math.random(); } }

    // ---------- Wunschtempo
    let vz = g.vc * (.72 + .4 * st0) * (i_ ? 1 : .8) * Math.min(1, .62 + wide * .05) * Math.min(1, (R.len - g.s) / 14 + .25) * g.brZ; if (L && !g.rast) vz = Math.min(vz * 1.25, Math.max(.8, L.v + (L.s - g.s - 4.5) * .7));
    const e = Math.min(.55, wide * .3), lo = l0 + e, hi = l1 - e; let rand = 0; if (g.rast === 1) { rand = g.rSeite > 0 ? hi - .25 : lo + .25; const rest = L && L.rast ? Math.max(0, L.s - 2.2 - g.s) : Math.abs(rand - g.lat); vz = Math.min(vz, rest * .9 + .25); if (rest < .45 || (!L && g.v < .5 && Math.abs(rand - g.lat) < 1.2) || (L && !L.rast)) { if (L && !L.rast) g.rast = 0; else { g.rast = 2; g.lat = G.clamp(g.lat, lo, hi); return void stehen(g, 0, R); } } }

    // ---------- Kräfte längs der gefahrenen Linie
    const v = g.v, b = G.clamp((v - vz) / 1.2, 0, 1); g.brk = G.damp(g.brk, b, 6, dt); g.hocke = G.damp(g.hocke, typ >= 2 && b === 0 && v < vz * .92 && g.gr > .02 && g.s > 14 && !g.rast ? 1 : 0, 4, dt);
    let a = 9.8 * g.gr - .30 - (.011 - .005 * g.hocke) * v * v - g.brk * (3.4 + 3.8 * ctl), schiebt = false; if (v < vz * .62 && a < 1.3 && !g.rast) { a = 1.3; schiebt = v < 3.2; } /* im Flachen: Stöcke */ g.v = Math.max(g.rast ? .15 : .5, v + a * dt);

    // ---------- Schwung: jeder Bogen etwas anders lang und breit. Zu langsam: gerader. Zu schnell: weiter ausholen
    const sw = Math.sin(g.ph), wl = Math.min(g.wl * g.wk, 5 + wide * 1.6) * 2.2, om = g.v * 6.283 / wl, ph0 = g.ph; g.ph += dt * om; if (Math.floor(g.ph / PI) !== Math.floor(ph0 / PI) && !L) { g.wk = .78 + Math.random() * .5; g.ak = .7 + Math.random() * .45; }
    if (L) g.ph = L.ph - (L.s - g.s) * 6.283 / wl; /* gleiche Spur wie die Person davor */
    const amK = g.rast ? 0 : G.clamp(.3 + .7 * g.v / Math.max(vz, 1), .3, 1) * (1 + .25 * g.brk), am = Math.min((hi - lo) / 2, Math.min(5.5, (hi - lo) / 2) * g.aw * g.ak * amK), mi = G.lerp(lo + am, hi - am, g.lane); g.aus = G.damp(g.aus || 0, g.ausZ, 3.5, dt);
    const an = Math.min(1, g.s / 14), tl0 = g.rast ? rand : G.clamp(mi + sw * am * an + g.aus, lo, hi), tl = G.snow.park && !g.rast ? G.park.lenk(g, R, tl0, l0, l1, dt) : tl0, dl = G.clamp((tl - g.lat) * (3.5 + 3.5 * sk), -g.v * .75, g.v * .75); g.lat += dl * dt; g.dl = dl;
    const fwd = Math.sqrt(Math.max(g.v * g.v - Math.min(dl * dl, g.v * g.v * .8), .05)); g.s += fwd * dt; let q = R.at(g.s, g.lat); for (let n = 0; n < 5 && !G.snow.isPiste(q[0], q[1]); n++) { g.lat *= .6; q = R.at(g.s, g.lat); }
    const nx = q[0], nz = q[1], weg = Math.hypot(nx - p.x, nz - p.z), h = Math.atan2(nx - p.x, nz - p.z), lean = Math.min(.78, Math.atan(am * om * om / 9.8) * (.55 + .55 * sk) * (typ === 2 ? 1.2 : 1)) * an, halt = G.ss(9, 2, R.len - g.s) * (sk > .3 ? 1 : 0) + (g.rast === 1 && typ ? G.ss(2.5, .6, Math.abs(rand - g.lat)) * .8 : 0);
    if (weg > .003) g.yaw += G.angDiff(g.yaw, h + halt * 1.25 * (g.rast ? -g.rSeite : g.id % 2 ? 1 : -1)) * Math.min(1, dt * 9);
    { const gy = G.surf(nx, nz) + .02; if (g.yl !== undefined && weg > .02 && !(g.wy > 0)) g.gr = G.damp(g.gr, G.clamp((g.yl - gy) / weg, -.25, .7), 5, dt); g.yl = gy; // Neigung der Linie, die gerade gefahren wird
      // Sprung gibt es nur an gebauten Schanzen und Wellen, mit echter Flugbahn
      if (!(g.wy > 0) && g.v > 4.2 && G.snow.park && (g.pause = (g.pause || 0) - dt) < 0) { const vy = G.absprung(nx, nz, Math.sin(h), Math.cos(h), g.v, .10); if (vy > .4 && G.park.ueber(nx, nz) > .12) { g.vy = Math.min(2.7 + sk * .9, g.v * .36, vy); g.wy = .001; g.py = gy; g.flug = 0; } }
      if (g.wy > 0) { g.vy -= 9.8 * dt; g.py += g.vy * dt; g.flug += dt; g.wy = Math.min(1.6, g.py - gy); if (g.wy <= 0) { g.wy = 0; g.pause = .6; g.land = g.flug > .25 ? Math.min(1, g.flug) : 0; if (g.land) g.say(sk > .3 ? .05 : -.02, 'spass'); } } g.land = Math.max(0, (g.land || 0) - dt * 2.6); p.set(nx, gy + (g.wy || 0), nz); g.inAir = g.wy > .12; }

    // ---------- Haltung
    const side = g.rast ? -g.rSeite : g.id % 2 ? 1 : -1; if (schiebt) { g.pose = 1; g.amp = .7; g.phase = g.s * 1.5; g.schlurf = false; } else { g.pose = 2; g.amp = 0; } g.hub = Math.exp(-((sw / .34) ** 2)); g.halt = halt; g.lehn = lean; g.pflug = typ === 0 ? .6 + .4 * g.brk : sk < .5 ? g.brk * .8 : g.rast === 1 ? .5 * (1 - halt) : 0;
    g.roll = G.damp(g.roll || 0, schiebt ? 0 : -Math.sign(dl || sw) * Math.min(1, Math.abs(dl) / Math.max(g.v * .45, .5)) * lean * (1 - halt) + halt * .20 * -side, 9, dt); g.pitch = G.clamp(g.gr * fwd / Math.max(g.v, .5), -.5, .6);
    g.sq += st0 * dt; g.sn += dt; const m = Math.hypot(nx - g.last[0], nz - g.last[1]);
    if (m > .75) { if (m < 4 && !G.fast && g.id % 4 === 0) G.snow.track((nx + g.last[0]) / 2, (nz + g.last[1]) / 2, (nx - g.last[0]) / m, (nz - g.last[1]) / m, m); g.last[0] = nx; g.last[1] = nz; G.snow.wear(nx, nz, .75, (G.up.kanonen ? 1.3 : 2.4) * (G.up.cfein ? .8 : 1) * [1, .8, .6, .45][G.stage - 1] * (1 + .5 * g.brk), 8);
      if (!G.low && !g.fern && (g.v > 4 && Math.abs(g.roll) > .16 || halt > .3 && g.v > 1 || g.brk > .5 && g.v > 3) && p.distanceToSquared(G.cam.position) < 1400) { const o = Math.sign(g.roll) * -1, fx = Math.sin(g.yaw), fz = Math.cos(g.yaw); G.puff(nx - fx * .4, p.y + .06, nz - fz * .4, 2 + ((Math.abs(g.roll) + g.brk * .3) * 7 | 0), .55 + g.v * .05, fz * o * -1.6 + fx * g.v * .25, fx * o * 1.6 + fz * g.v * .25); } }
    // Sturz: schlechter Schnee, zu wenig Können, und wer viel schneller ist, als er es im Griff hat
    const verletzt = !g.rast && G.unfallJetzt(g, R); /* Verletzte kommen nach Plan, siehe rettung.js: abwechselnd einmal und zweimal am Tag */ if (verletzt || !g.rast && Math.random() < dt * .012 * (1.5 - st0) ** 2 * (1.35 - ctl) * (g.P.safe ?? 1) * (1 + Math.max(0, g.v - vz * 1.3) * .25)) { g.state = 'fall'; g.t = 0; g.hocke = 0; g.hurt = verletzt; if (g.hurt) { G.injured = g; G.event('unfall', g); } }
    if (g.s >= R.len - 1) { const z = g.sq / Math.max(g.sn, .1); g.say((z - .55) * .85 + G.clamp((R.w - 3.5) * .02, -.05, .16), 'piste'); g.hocke = 0; g.rast = 0; g.folgt = null; if (R.mitte) g.weiter(g.runs > 0 ? .7 : 0); else g.choose(); }
  };
}
