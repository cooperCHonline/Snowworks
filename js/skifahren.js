// Selber Ski fahren: Physik und Tricks. Wird von player.js in jedem Schritt aufgerufen (G.skiTick), die Figur dazu liefert G.skiFigur.
// Die Ski gleiten längs fast ohne Widerstand und halten quer nur bis zur Haftgrenze der Kante: Wer zu schnell zu eng dreht, rutscht weg und verliert Tempo.
// W oder Stick nach vorn: anschieben, ab 12 km/h Hocke (weniger Luftwiderstand, träger). S: bremsen, langsam im Pflug, schnell mit quer gestellten Ski.
// Leertaste halten und loslassen: Sprung, je länger geladen, desto höher. In der Luft: A, D drehen, W, S Salto, Q Grab. Sauber landen gibt Punkte, sonst Sturz
{
  const P = G.player, PI = Math.PI, MERK = 'snowworks.tricks', S = P.sk = { vx: 0, vz: 0, vf: 0, hocke: 0, brems: 0, quer: 0, pflug: 0, art: 0, seite: 1, lade: 0, flip: 0, flipV: 0, zeig: 0, vis: 0, grab: 0, grabT: 0, grabArt: '', sturz: 0, rutsch: 0, pkt: 0 };
  let N, fp, best = 0; try { best = +JSON.parse(localStorage.getItem(MERK))?.best || 0; } catch { }
  const sgn = Math.sign, abs = Math.abs;

  // Anzeige vom Trick, solange man in der Luft ist
  let el, alt = ''; const zeig = t => { if (t === alt) return; alt = t; if (!el) { if (!t) return; el = document.createElement('div'); el.id = 'trick'; el.setAttribute('aria-hidden', 'true'); document.body.append(el); const c = document.createElement('style'); c.textContent = '#trick{position:fixed;left:50%;top:24%;transform:translateX(-50%);z-index:4;pointer-events:none;font:700 clamp(20px,4.4vmin,40px)/1 "Barlow Condensed","Arial Narrow",Arial,sans-serif;text-transform:uppercase;letter-spacing:.02em;color:#fff;text-shadow:0 2px 0 #0b1728,0 0 18px #0b1728aa;white-space:nowrap;opacity:0;transition:opacity .15s}#trick.da{opacity:1}'; document.head.append(c); } if (t) el.textContent = t; el.classList.toggle('da', !!t); };
  const teile = () => { const o = [], sp = Math.round(abs(P.spin) / PI) * 180, sa = Math.round(abs(S.flip) / (2 * PI)); if (sa) o.push((S.flip > 0 ? 'Frontflip' : 'Backflip') + (sa > 1 ? ` × ${sa}` : '')); if (sp >= 180) o.push(`${sp}°`); if (S.grabT > .25) o.push(`${S.grabArt} Grab`); return [o, sp, sa]; };

  let neu = null; const sturz = (x, y, z, v, art = 'kopf', k = 1) => { neu = [art, k]; S.lage = G.angDiff(0, S.flip); /* gerechnet in sturz.js */ S.lade = 0; P.schlag = Math.min(.5, .2 + v / 30); G.puff(x, y + .4, z, 22, 2.2); G.audio?.crash(Math.min(1, .4 + v / 20)); };

  G.skiTick = (dt, ix, iy) => {
    if (S.st) { if (S.sturz > 0 && !G.rett.tow) return G.sturzTick(dt, ix, iy); S.st = null; S.sturz = 0; } const p = P.pos, K = G.keys, U = G.up, tw = G.rett.tow, n = G.normal(p.x, p.z, N ||= new THREE.Vector3(), 1), st = G.snow.at(p.x, p.z), off = st[1], dp = G.snow.depth(p.x, p.z), liegt = S.sturz > 0;
    if (P.v !== S.vf) { S.vx = Math.sin(P.yaw) * P.v; S.vz = Math.cos(P.yaw) * P.v; } /* jemand anders hat das Tempo gesetzt (anhalten, versetzen) */ if (G.paused) S.vx = S.vz = 0; if (liegt) { ix = iy = 0; S.sturz -= dt; }
    P.steer = G.damp(P.steer, ix * (tw ? .8 : 1), tw ? 4 : 6, dt); let vx = S.vx, vz = S.vz; const sp = Math.hypot(vx, vz);
    S.hocke = G.damp(S.hocke, !tw && !P.air && iy > .6 && sp > 3.4 ? 1 : 0, 7, dt); S.brems = G.damp(S.brems, !P.air && iy < -.2 ? Math.min(1, -iy) : 0, 9, dt); { // Wer schnell bremst, stellt die Ski quer und bleibt so bis zum Stillstand. Nur wer schon langsam ist, bremst im Pflug. Nie beides durcheinander
      if (S.brems < .1 || P.air) S.art = 0; else if (!S.art) { S.art = sp > 3.6 && !tw ? 2 : 1; S.seite = abs(P.steer) > .12 ? sgn(P.steer) : S.seite || 1; } const q = S.art === 2 ? S.brems * G.ss(0, .8, sp + S.quer) : 0; S.quer = G.damp(S.quer, q, S.art === 2 ? 7 : 4.5, dt); S.pflug = G.damp(S.pflug, S.art === 1 ? S.brems * G.ss(.25, 1.1, sp) : 0, 7, dt); }
    if (K.Space && !tw && !P.air && !liegt) S.lade = Math.min(1, S.lade + dt / .45);
    let f0 = Math.sin(P.yaw), f1 = Math.cos(P.yaw), vf = vx * f0 + vz * f1;

    if (!P.air) { // ---------- am Boden
      const down = n.x * f0 + n.z * f1; P.yaw -= P.steer * dt * (1.95 / (1 + sp * .055)) * (1 - .5 * S.hocke) * (vf < -.3 ? -1 : 1);
      if (abs(ix) < .1 && sp < 1.5 && abs(down) < .05) { /* steht */ } else if (sp < 5) P.yaw += G.angDiff(P.yaw, Math.atan2(n.x, n.z)) * dt * G.clamp(1 - n.y, 0, .3) * 5 * (1 - abs(ix));
      f0 = Math.sin(P.yaw); f1 = Math.cos(P.yaw); const r0 = f1, r1 = -f0; vf = vx * f0 + vz * f1; let vl = vx * r0 + vz * r1; const gx = 9.02 * n.x, gz = 9.02 * n.z, gf = gx * f0 + gz * f1;
      // Längs: Hangabtrieb, Gleitreibung (im Tiefschnee mehr), Luft, Verlust in der Kurve, Bremse, Anschieben
      let a = gf - sgn(vf) * (.30 + off * (U.ski2 ? .25 : .8) + (1 - st[0]) * .12) * (U.ski1 ? .7 : 1) - (U.ski1 ? .0075 : .011) * (1 - .5 * S.hocke) * vf * abs(vf) - abs(P.steer) * vf * .11 * (1 - .4 * S.hocke);
      if (iy > .2 && vf < 3.4 && !liegt) a += 3.4 * iy; a -= sgn(vf) * S.brems * (tw ? 5 : 4.2 + 4.6 * S.quer) * (1 - .2 * off); if (liegt) a -= sgn(vf) * 8;
      const v0 = vf; vf += a * dt; if ((iy < -.2 || liegt) && v0 * vf < 0) vf = 0; if (abs(vf) < .06 && abs(gf) < .32 && iy <= .2) vf = 0; vf = G.clamp(vf, tw ? 0 : -2, tw ? 17 : (U.ski1 ? 30 : 24) + 6 * S.hocke);
      // Quer: Die Kante hält bis zur Haftgrenze, darüber rutscht man. Auf der Piste mehr Halt als im Tiefschnee
      const halt = liegt ? 4 : tw ? 40 : 15.5 - 6 * off + (U.ski1 ? 1.5 : 0); vl += (gx * r0 + gz * r1) * dt; vl = abs(vl) <= halt * dt ? 0 : vl - sgn(vl) * halt * dt; S.rutsch = G.damp(S.rutsch, Math.min(1, abs(vl) / 3.5), 10, dt);
      vx = f0 * vf + r0 * vl; vz = f1 * vf + r1 * vl; P.md = vf > .5 ? Math.atan2(vx, vz) : P.yaw;
    } else { const d = P.steer * dt * 5.6; P.yaw -= d; P.spin = (P.spin || 0) + d; S.flipV = G.damp(S.flipV, tw ? 0 : iy * 7.4, 5, dt); S.flip += S.flipV * dt; const k = 1 - .006 * sp * dt; vx *= k; vz *= k; // ---------- in der Luft: drehen, Salto, Grab
      if ((K.KeyQ || K.Trick) && !tw) { if (!S.grabArt) S.grabArt = abs(P.steer) > .3 ? 'Mute' : abs(S.flipV) > 1.5 ? 'Tail' : 'Safety'; S.grabT += dt; S.grab = G.damp(S.grab, 1, 12, dt); } else S.grab = G.damp(S.grab, 0, 10, dt); }
    S.vis = G.damp(S.vis, 0, 9, dt); S.zeig = P.air ? S.flip : G.damp(S.zeig, 0, 12, dt);

    // ---------- bewegen, anstossen
    const md = P.md ?? P.yaw, mx = Math.sin(md), mz = Math.cos(md), v1 = Math.hypot(vx, vz), ox = p.x, oz = p.z; p.x += vx * dt; p.z += vz * dt;
    { const h = G.stoss(p, .4); if (h && v1 > 1) { const f = h / Math.max(.02, v1 * dt); if (f > .45) { if (v1 > 6.5 && !liegt && !tw) { sturz(p.x, p.y, p.z, v1, 'hinten', -.22); neu.push(vx, vz); } else if (v1 > 4) { G.puff(p.x, p.y + .4, p.z, 18, 2); G.audio?.crash(Math.min(1, v1 / 12)); P.schlag = Math.min(.5, v1 / 20); } vx *= .08; vz *= .08; } else { const k = 1 - 2 * dt; vx *= k; vz *= k; } } }
    const g = G.height(p.x, p.z), gv = P.gl === undefined || abs(g - P.gl) > 3 ? 0 : (g - P.gl) / Math.max(dt, .001), g0 = gv ? P.gl : g; P.gl = g; const sv = v1 * (g - G.height(p.x - mx * 1.2, p.z - mz * 1.2)) / 1.2; // Tempo der Unterlage nach oben

    // ---------- Absprung: Leertaste loslassen, oder die Schanze wirft dich. Wer an der Kante geladen hat, fliegt höher
    if (!P.air) { const los = !K.Space && S.lade > 0 && !tw && !liegt, ab = v1 > 4.5 && vf > 0 ? G.absprung(p.x, p.z, mx, mz, v1) : 0; if (los || ab) { const hang = v1 * (G.height(p.x + mx * 12, p.z + mz * 12) - G.height(p.x - mx * 12, p.z - mz * 12)) / 24; P.vy = Math.max(-9, Math.min(sv, hang + Math.min(3.5, 1.1 + v1 * .16))) + (los ? 2.0 + 2.5 * S.lade : 2.4 * S.lade); P.wy = g0; P.air = .01; P.airT = 0; P.spin = 0; S.flip = S.flipV = S.grab = S.grabT = 0; S.grabArt = ''; P.jx = p.x; P.jz = p.z; S.lade = 0; G.audio?.step?.(1.2); } else if (!K.Space) S.lade = 0; }
    P.spr = K.Space; P.land = Math.max(0, (P.land || 0) - dt * 2.6);
    if (P.air) { P.vy -= 9.8 * dt; P.wy += P.vy * dt; P.airT += dt; P.air = Math.max(0, P.wy - g);
      if (!P.air) { // ---------- Landung
        const hit = Math.max(0, sv - P.vy), flug = Math.atan2(vx, vz), da = abs(G.angDiff(flug, P.yaw)), rest = abs(G.angDiff(0, S.flip)), w = Math.hypot(p.x - P.jx, p.z - P.jz), [T, spin] = teile(); let pt = 0;
        P.land = Math.min(1, hit / 6); if (hit > 1.2) { G.puff(p.x, g + .1, p.z, 3 + Math.min(16, hit * 2.2), 1.2); G.audio?.thud(G.clamp(hit / 9, .15, .9)); }
        if (!tw && P.airT > .3 && (rest > .95 || hit > 11 || da > .85 && da < 2.3 && v1 > 9)) sturz(p.x, g, p.z, v1, rest > .5 ? G.angDiff(0, S.flip) > 0 ? 'kopf' : 'hinten' : hit > 11 ? 'kopf' : 'seite');
        else { if (da > .85 && da < 2.3) { vx *= .3; vz *= .3; if (P.airT > .5) G.toast('Verkantet!', 'bad'); T.length = 0; } else if (da >= 2.3) { S.vis = G.angDiff(flug, P.yaw); P.yaw = flug; if (T.length) T.push('Switch'); }
          if (T.length) { const sa = Math.round(abs(S.flip) / (2 * PI)); pt = sa * 500 * (sa > 1 ? 1.5 : 1) + (spin >= 180 ? spin / 180 * 100 * (spin >= 720 ? 1.5 : 1) : 0) + (S.grabT > .25 ? 100 + Math.min(400, S.grabT * 300) : 0); pt *= T.length > 1 ? 1 + .2 * T.length : 1; pt = Math.round((pt + P.airT * 60 + w * 4) / 10) * 10; S.pkt = pt;
            const neu = pt > best; if (neu) { best = pt; try { localStorage.setItem(MERK, JSON.stringify({ best: pt, was: T.join(' + ') })); } catch { } } G.toast(`${T.join(' + ')}: ${pt} Punkte${neu ? '. Neuer Rekord!' : ''}`, 'good'); if (pt >= 400 || neu) G.audio?.done();
            /* Wer in der Nähe ist, jubelt */ if (pt >= 300) { let k = 0; for (const o of G.guests) if (k < 6 && o.state !== 'ride' && o.pos.distanceToSquared(p) < 1600) { o.wave = 2.4; o.say?.(.02, 'spass'); k++; } } }
          else if (P.airT > .6) G.toast(`Sprung: ${w.toFixed(0)} m weit`, 'good'); S.zeig = G.angDiff(0, S.flip); }
        S.flip = S.flipV = 0; S.grabT = 0; S.grabArt = ''; } }
    zeig(P.air > .25 && !tw ? teile()[0].join(' · ') : '');

    // ---------- Höhe, Spuren, Schneestaub
    P.rs = G.damp(P.rs || 0, dp * .62, 9, dt); p.y = g + .02 + P.rs + P.air; const yx = Math.sin(P.yaw), yz = Math.cos(P.yaw);
    if (off > .4 && v1 > 3 && Math.random() < dt * 40) G.puff(p.x + (Math.random() - .5) * .5, p.y + .2, p.z + (Math.random() - .5) * .5, 2, .9, vx * .3, vz * .3);
    const m = Math.hypot(p.x - (P.lx ?? ox), p.z - (P.lz ?? oz)); if (m > .9 && !P.air) { if (m < 3) G.snow.track((p.x + P.lx) / 2, (p.z + P.lz) / 2, (p.x - P.lx) / m, (p.z - P.lz) / m, m); G.snow.wear(p.x, p.z, S.quer > .4 ? .9 : .5, 2, S.quer > .4 ? 30 : 15); P.lx = p.x; P.lz = p.z; } else if (m > 4 || P.lx === undefined) { P.lx = p.x; P.lz = p.z; }
    if (!P.air) { if (abs(P.steer) > .3 && v1 > 5) { const s = sgn(P.steer); if (Math.random() < dt * 60 * abs(P.steer)) G.puff(p.x + yz * s * .4, p.y + .05, p.z - yx * s * .4, 1 + (off > .5 ? 2 : 0), 1.1, yz * s * 2.2, -yx * s * 2.2); }
      /* quer gestellte Ski und Wegrutschen werfen eine Schneefahne nach vorn */ const fahne = Math.max(S.quer, S.rutsch * .8) * Math.min(1, v1 / 6); if (fahne > .15 && Math.random() < dt * 90 * fahne) G.puff(p.x + mx * .5 + (Math.random() - .5) * .8, p.y + .08, p.z + mz * .5 + (Math.random() - .5) * .8, 2 + (fahne * 4 | 0), 1.0 + v1 * .05, vx * .45, vz * .45); }

    S.vx = vx; S.vz = vz; P.v = S.vf = P.air ? Math.hypot(vx, vz) : vx * yx + vz * yz; P.kratz = Math.max(S.quer, S.rutsch);
    P.pose = abs(P.v) > 1.2 || P.air || S.lade > .05 || liegt ? 2 : 1; P.bpitch = P.air > .15 ? G.damp(P.bpitch || 0, -.08, 4, dt) : Math.asin(G.clamp(n.x * yx + n.z * yz, -.7, .7)); P.roll = P.steer * .42 * Math.min(1, abs(P.v) / 6); P.moving = v1 > 1; P.kamY = v1 > 2 && (P.air || abs(S.vis) > .02) ? Math.atan2(vx, vz) : undefined;
    if (neu) { const [art, k, ax = vx, az = vz] = neu; neu = null; if (!tw) { G.sturzStart(art, ax * k, az * k); return G.sturzTick(dt, 0, 0); } }
    if (tw) G.rett.zieh(dt); return [tw ? 6.4 : 4.6, 1.9];
  };

  // Eigene Figur von aussen. Der Salto dreht um die Körpermitte, nicht um die Füsse
  const fig = { size: 1.03, nah: true, id: 3, skill: .9 };
  G.skiFigur = () => { fig.spiel = null; fig.look = P.look; if (S.st && S.sturz > 0) { fig.zieht = false; return G.sturzFigur(fig); } const a = S.zeig, liegt = S.sturz > 0, q = liegt ? 0 : S.quer, y = P.yaw + S.vis - q * 1.32 * S.seite; fp ||= new THREE.Vector3(); const s = Math.sin(a) * .85, c = (1 - Math.cos(a)) * .85; fig.pos = a ? fp.set(P.pos.x - Math.sin(y) * s, P.pos.y + c, P.pos.z - Math.cos(y) * s) : P.pos;
    fig.yaw = y; fig.pitch = (liegt ? 0 : P.bpitch * (1 - q)) + a; fig.hang = Math.tan(Math.abs(P.bpitch || 0)); fig.roll = liegt ? .9 * Math.min(1, (1.9 - S.sturz) * 6) * Math.min(1, S.sturz * 3) : P.roll * (1 - q) + q * S.seite * (.10 + .24 * Math.min(1, Math.abs(P.v) / 9)); fig.v = P.v; fig.inAir = P.air > .12; fig.land = P.land; fig.amp = P.pose === 1 && Math.abs(P.v) > .3 ? .5 : 0; fig.phase = G.U.uTime.value * 5; fig.pose = P.pose; fig.zieht = !!G.rett.tow; fig.look = P.look;
    fig.hocke = S.hocke; fig.pflug = S.pflug; fig.halt = q; fig.halt_ = S.seite; fig.duck = P.air ? 0 : S.lade; fig.grab = S.grab; fig.sturz = liegt && S.sturz > .35; return fig; };
  G.trickRekord = () => best;

  // Knöpfe fürs Handy: Sprung (halten und loslassen) und Trick. Nur auf Ski sichtbar
  const knoepfe = () => { if (!G.ui?.tools) return setTimeout(knoepfe, 300); const t = document.getElementById('tools'); if (!t) return; const mk = (id, taste, kbd, text) => { const b = document.createElement('button'); b.id = id; b.hidden = true; b.innerHTML = `<kbd>${kbd}</kbd><span>${text}</span>`; const an = e => { e.preventDefault(); G.keys[taste] = true; b.setAttribute('aria-pressed', 'true'); }, ab = () => { G.keys[taste] = false; b.setAttribute('aria-pressed', 'false'); }; b.addEventListener('pointerdown', an); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(k, ab); b.addEventListener('contextmenu', e => e.preventDefault()); t.append(b); return b; };
    const j = mk('tJump', 'Space', 'Leer', 'Sprung'), q = mk('tGrab', 'Trick', 'Q', 'Trick'), t0 = G.ui.tools; G.ui.tools = function () { t0.call(this); const an = P.mode === 'ski' && !G.rett.tow && !G.park?.on; j.hidden = q.hidden = !an; if (!an) G.keys.Trick = false; }; }; knoepfe();
}
