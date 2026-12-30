// Tagesablauf: langsamer Morgen mit zwei Weckzeiten, Öffnung um 09:00 im Zeitraffer und die Schlusskontrolle nach dem Liftschluss um 16:00
{
  const ui = G.ui, P = G.player, $ = id => document.getElementById(id), uhr = h => `${String(Math.floor(h + 1e-6)).padStart(2, '0')}:${String(Math.floor((h + 1e-6) % 1 * 60)).padStart(2, '0')}`;

  // ---------- Morgen: Die Pisten sind die Hauptarbeit, darum läuft die Uhr langsam. Je grösser der Berg, desto mehr Zeit
  // Fertig? Dann springt man mit «Skigebiet öffnen» direkt auf 09:00 und wartet nie
  G.WECKER = [[5, '05:00', 'Früh: noch dunkel, doppelt so viel Zeit'], [7, '07:00', 'Normal: genug Zeit für alles']];
  G.weck = () => (G.wake || 7) < 6 ? 5 : 7;
  G.morgenStunde = () => G.frei ? 250 : [480, 600, 720, 840][G.stage - 1]; // echte Sekunden für eine Stunde im Spiel
  let tag = 0, da = {}, zT = 0; const einmal = (k, f) => { if (!da[k]) { da[k] = 1; f(); } };
  G.morgenTick = dt => { const h0 = G.hour; G.hour = Math.min(13, h0 + dt / G.morgenStunde()); if (G.frei || G.fast) return; if (tag !== G.day) { tag = G.day; da = {}; zT = 0; if (h0 > 8.5) da.halb = 1; if (h0 > 9) da.neun = 1; }
    if ((zT += dt) > 1.5) { zT = 0; if (G.bereit && G.hour < 8.9) einmal('bereit', () => { G.toast('Alles bereit! Öffne das Skigebiet in der Zentrale. Du musst nicht bis 09:00 warten.', 'good'); G.audio.done?.(); }); }
    if (G.hour >= 8.5) einmal('halb', () => { if (!G.bereit) G.toast('Es ist halb neun. Noch eine halbe Stunde bis zur Öffnung.'); });
    if (G.hour >= 9) einmal('neun', () => { G.toast('09:00. Die ersten Gäste warten schon. Öffne das Skigebiet, sobald alles bereit ist.', 'bad'); G.audio.bell(2); }); };

  // Zeitraffer bis 09:00: Die Sonne geht auf, die Uhr läuft gross im Bild, danach geht es los
  const st = document.createElement('style'); st.textContent = '#zeitr{position:fixed;inset:0;z-index:30;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.6vh;pointer-events:none;opacity:0;transition:opacity .3s;background:radial-gradient(60vmax 34vmax at 50% 50%,#0b1728b8,#0b172800 72%);color:#fff;text-align:center}#zeitr.da{opacity:1}#zeitr b{font:700 clamp(74px,25vmin,230px)/.9 "Barlow Condensed","Arial Narrow",Arial,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.01em}#zeitr span{font:600 clamp(17px,4.2vmin,34px)/1.2 Barlow,Arial,sans-serif;color:#ffc933}'; document.head.append(st);
  G.aufNeun = fertig => { const h0 = G.hour; if (G.fast || h0 > 8.97) return fertig(); let e = $('zeitr'); if (!e) { e = document.createElement('div'); e.id = 'zeitr'; e.setAttribute('role', 'status'); document.body.append(e); } e.innerHTML = '<b></b><span>Das Skigebiet öffnet</span>'; const b = e.firstChild, T = 1000 * G.clamp(1.3 + (9 - h0) * .7, 1.6, 3.6), t0 = performance.now(); b.textContent = uhr(h0); requestAnimationFrame(() => e.classList.add('da')); G.freeze = true;
    const lauf = () => { const q = G.clamp((performance.now() - t0) / T, 0, 1), s = q * q * (3 - 2 * q); G.freeze = true; G.hour = G.lerp(h0, 9, s); const u = G.hour >= 8.995 ? 9 : Math.floor(G.hour * 12) / 12; b.textContent = uhr(u); if (q < 1) return requestAnimationFrame(lauf); G.hour = 9; setTimeout(() => e.classList.remove('da'), 550); fertig(); }; requestAnimationFrame(lauf); };

  // ---------- Schlusskontrolle: Nach dem Liftschluss einmal zum obersten Punkt und als Letzter hinunter ins Dorf, egal womit. Dann ist Feierabend
  // Wer die Pistenrettung angestellt hat, kann es Nina überlassen: Sie fährt die Runde auf Ski
  let K = null; const tal = () => P.pos.z > -16 && P.pos.y < 9, hilft = () => !!G.frei || !!G.staff.patrouille /* im Freispiel macht es immer Nina */, pv = {};
  const offeneLifte = () => { const L = G.lifts.filter(l => l.owned && !G.zu.l[l.i]); return L.length ? L : G.lifts.filter(l => l.owned); };
  // Ninas Weg: die Piste vom obersten Lift, von der Mittelstation weiter ins Tal
  const weg = i => { const O = [], nimm = p => { const r = p?.routes?.[0]; if (!r) return; for (let s = 3; s < r.len - 1; s += 3) { const q = r.at(s, Math.sin(s / 11) * 1.6); O.push([q[0], q[1]]); } }; nimm(G.pistes[i]); if (O.length && O.at(-1)[1] < -40 && i) nimm(G.pistes[0]); return O.length > 5 ? G.resample(O) : null; };
  const zustand = () => { const L = offeneLifte().filter(l => { const p = G.pistes[l.i]; return p.ok && p.q < .5; }).map(l => l.name), n = L.length; return !n ? 'Die Pisten sind noch gut.' : n > 2 ? `Zerfahren sind die Pisten von ${n} Liften.` : `Zerfahren: Pisten beim Lift «${L.join('» und «')}».`; };
  G.kontrolle = {
    start() { const l = offeneLifte().reduce((a, b) => b.b.y > a.b.y ? b : a); K = { l, oben: false, unten: false, ohne: false, t: 0, nina: null, nd: false, leer: false }; },
    ende() { K = null; }, ohne() { if (K) K.ohne = true; }, get ausgelassen() { return !!K?.ohne; }, get nina() { return K?.nina?.f; }, hilft,
    // Dieser Lift muss noch laufen, damit man hinaufkommt
    braucht(l) { return !!K && !K.oben && !K.ohne && (l === K.l || K.l.i === 1 && l.i === 0) && !(K.nd && P.mode !== 'wait'); },
    // Gibt true zurück, wenn die Kontrolle gemacht ist
    tick(dt, leer) { if (!K) this.start(); K.t += dt; const b = K.l.b;
      if (!K.oben && P.mode !== 'ride' && Math.hypot(P.pos.x - b.x, P.pos.z - b.z) < 26) { K.oben = true; G.audio.done(); G.toast('Ganz oben! Jetzt als Letzter hinunter ins Dorf. Schau unterwegs, ob noch jemand da ist.', 'good'); ui.tasks(true); }
      if (K.oben && !K.unten && P.mode !== 'ride' && P.mode !== 'wait' && tal()) { K.unten = true; G.audio.done(); G.toast(`Schlusskontrolle gemacht. ${zustand()}`, 'good'); ui.tasks(true); }
      if (hilft() && !K.nd && K.t > 5) { let n = K.nina; if (!n) { const w = weg(K.l.i); if (!w) K.nd = true; else n = K.nina = { w, s: 0, v: 0, f: { pos: new THREE.Vector3(w[0][0], 0, w[0][1]), yaw: 0, look: G.uniform(0xc62f28, 0xc62f28, 0x22262e, 0xf4f4f2, 1 + 16 + 32, 3), id: 34, size: 1, skis: true, skill: .95, amp: 0, v: 0 } }; }
        if (n) { n.v = Math.min(9.5, n.v + dt * 2.2); n.s += n.v * dt; if (n.s >= n.w.length - 2) { K.nd = true; K.nina = null; if (!K.oben) G.toast(`Nina hat die Schlusskontrolle gemacht. ${zustand()}`, 'good'); ui.tasks(true); } else { const a = G.lineAt(n.w, n.s), f = n.f, h = Math.atan2(a[2], a[3]); f.yaw += G.angDiff(f.yaw, h) * Math.min(1, dt * 6); f.pos.set(a[0], G.surf(a[0], a[1]) + .02, a[1]); f.v = n.v; } } }
      const gut = K.ohne || K.oben && K.unten || hilft() && K.nd && !K.oben && P.mode !== 'ride' && P.mode !== 'wait';
      if (leer && !K.leer) { K.leer = true; if (!gut && !hilft()) G.toast(K.oben ? 'Alle Gäste sind unten. Fahr noch als Letzter ins Dorf.' : 'Alle Gäste sind unten. Jetzt fehlt nur noch die Schlusskontrolle.'); ui.tasks(true); }
      return gut; },
    aufgaben(t, n) { if (!K) return; const h = hilft() && !K.oben;
      t.push([`Schlusskontrolle: fahr ganz hinauf`, K.oben || K.ohne || K.nd && h, '', h ? 'Nina ist unterwegs und macht sie für dich. Du kannst auch selber fahren.' : `Zum Ausstieg oben beim Lift «${K.l.name}». Mit dem Lift, auf dem Töff oder im Pistenfahrzeug. Der Lift läuft für dich noch.`]);
      if (!h) t.push(['Als Letzter zurück ins Dorf', K.unten || K.ohne, '', 'Fahr über die Piste hinunter und schau, ob noch jemand am Berg ist.']);
      t.push([n ? `Liftschluss: noch ${n} am Berg` : 'Alle Gäste sind unten', !n, 'frei', 'Die letzten Gäste fahren hinunter.']); t.push(['Danach ist Feierabend', null]); },
    // Zeichen im Bild und auf der Karte
    pins(L) { if (!K || K.ohne || K.unten || K.nd && !K.oben) return; const b = K.l.b; if (K.oben) { (pv.d ||= new THREE.Vector3()).set(-20, G.surf(-20, 4) + .5, 4); return L.push([pv.d, 'Ins Dorf', 'go']); } if (hilft() && P.mode !== 'ride') return; L.push([b, 'Schlusskontrolle', 'go', 3.5, 4]); if (P.mode === 'walk' || P.mode === 'ski') { const u = K.l.i === 1 && P.pos.y < 40 ? G.lifts[0] : K.l; if (P.mode !== 'ride' && u.running) L.push([u.loadPos, 'Mit dem Lift hinauf', '']); } },
    orte(o) { if (!K || K.unten || K.ohne) return; o.push(K.oben ? [-20, 4, 'Ins Dorf', 'go'] : [K.l.b.x, K.l.b.z, 'Schlusskontrolle', 'go']); }
  };
  { const t0 = G.teamLeute; G.teamLeute = () => { const o = t0(), f = G.schluss && G.kontrolle.nina; if (f) o.push(f); return o; }; }
  { const a0 = G.aufgabenOrte; G.aufgabenOrte = () => { const o = a0(); if (!G.title && G.schluss) G.kontrolle.orte(o); return o; }; }
}
