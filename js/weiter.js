// Weiterspielen genau dort, wo man aufgehört hat: Uhrzeit, Gäste, Kasse, Lifte, Schneehaufen, Fahrzeug und eigener Platz. Dazu das Datum: Tag 1 ist der 1. Dezember (Kalender der Saison: saison.js)
{
  const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'], LANG = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], TAG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  G.datum = (tag = G.day, lang = false) => { let m = 11, d = (tag - 1) % 119 + 1; /* ein Winter dauert 119 Tage, dann beginnt wieder der 1. Dezember (saison.js) */ while (d > LANG[m]) { d -= LANG[m]; m = (m + 1) % 12; } const w = TAG[(tag - 1) % 7]; return `${lang ? w : w.slice(0, 2)}, ${d}. ${MON[m]}`; };

  const f = (v, n = 2) => +(+v).toFixed(n), P = G.player;
  G.jetztRaus = () => { if (G.title || !P.pos) return undefined; const S = G.stat, dr = G.garage?.draussen?.(), v = dr && P.veh[dr], da = P.mode === 'ride' || P.mode === 'wait' ? P.lift.loadPos : P.pos;
    return { tag: G.day, ph: G.phase, sl: f(G.schluss || 0, 1), h: f(G.hour, 3), t: f(G.t || 0, 4), want: G.want, came: G.came, sicht: G.sicht, kopf: f(G.kopf, 3), bricht: f(G.breakAt ?? 9, 3), brach: G.broke ? 1 : 0, unf: G.unfaelle, stau: G.stauDay, schl: G.schlangeDay, nacht: G.nacht, fc: G.fc, mein: G.meinung,
      stat: { ...S, moods: S.moods.map(q => f(q)) }, gaeste: G.phase === 'betrieb' ? G.gaesteRaus() : [],
      lifte: G.lifts.map(l => [l.running ? 1 : 0, l.broken ? 1 : 0, l.aus ? 1 : 0, l.not ? 1 : 0, l.checks.map(c => (c.on ? 1 : 0) + (c.done ? 2 : 0))]),
      haufen: G.verwehungRaus(), fraes: G.snow.fein.raus(),
      ich: [f(da.x), f(da.z), f(P.yaw), P.mode === 'ski' ? 1 : 0], fz: v ? [dr, f(v === P.veh[P.mode] ? P.pos.x : v.x), f(v === P.veh[P.mode] ? P.pos.z : v.z), f(v === P.veh[P.mode] ? P.yaw : v.yaw), P.mode === dr ? 1 : 0] : null }; };

  G.jetztRein = o => { if (!o || o.tag !== G.day) return; const abend = o.ph === 'abend', auf = o.ph === 'betrieb';
    G.phase = o.ph; G.schluss = auf && o.sl > 0 ? o.sl : 0; /* mitten im Liftschluss: nicht nochmals um 16 Uhr anfangen */ G.hour = o.h; G.t = o.t; G.want = o.want; G.sicht = o.sicht ?? o.want; G.kopf = o.kopf || 1; G.came = o.came; G.breakAt = o.bricht; G.broke = !!o.brach; if (o.unf) G.unfaelle = o.unf; else G.unfallPlan(o.t); G.stauDay = o.stau || {}; G.schlangeDay = o.schl || {}; G.nacht = o.nacht; if (o.fc) G.fc = o.fc; G.meinung = o.mein || {}; Object.assign(G.stat, o.stat); G.liftOpen = auf && !G.schluss;
    G.lifts.forEach((l, i) => { const q = o.lifte?.[i]; if (!q) return; l.running = !!q[0] && l.owned; l.broken = !!q[1]; l.bt = 0; l.aus = !!q[2]; l.not = !!q[3]; l.checks.forEach((c, j) => { const b = q[4][j] || 0; c.on = !!(b & 1); c.done = !!(b & 2); }); });
    G.verwehungRein(o.haufen, o.fraes);
    if (auf) { G.nav.all(); G.gaesteRein(o.gaeste); G.led.neu(); }
    // Fahrzeug, das draussen steht, und eigener Platz
    if (o.fz && P.veh[o.fz[0]]) { const [k, x, z, yaw, drauf] = o.fz, v = P.veh[k]; v.drin = false; v.x = x; v.z = z; v.yaw = yaw; if (v.hitch) v.dy = yaw; G.rest(v); G.garage.ordnen(); if (drauf) G.enter(k); }
    if (o.ich && !P.veh[P.mode]) { P.mode = o.ich[3] ? 'ski' : 'walk'; P.pos.set(o.ich[0], 0, o.ich[1]); P.pos.y = G.boden(o.ich[0], o.ich[1]) ?? G.surf(o.ich[0], o.ich[1]); P.yaw = o.ich[2]; P.v = 0; P.pitch = -.03; }
    G.toast(`Weiter am ${G.datum()}, ${String(Math.floor(o.h)).padStart(2, '0')}:${String(Math.floor(o.h % 1 * 6) * 10).padStart(2, '0')} Uhr${abend ? '. Pisten auffrischen, einkaufen, schlafen.' : '.'}`); };

  // Von selbst sichern: jede Minute und wenn man das Fenster verlässt
  const sichern = () => { if (G.ready && G.title === false && !G.fast && !new URLSearchParams(location.search).has('test')) G.save(); };
  setInterval(sichern, 60000); addEventListener('pagehide', sichern); document.addEventListener('visibilitychange', () => { if (document.hidden) sichern(); });
}
