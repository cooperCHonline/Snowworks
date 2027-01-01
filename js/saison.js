// Saison: Der Winter hat einen Kalender, und die Leute im Dorf erzählen davon. Tag 1 ist der 1. Dezember (weiter.js).
// Ablauf eines besonderen Tages: am Vorabend eine Zeile im Gute-Nacht-Fenster (nacht.js), in der Nacht steht der Name beim Datum, am Morgen erzählt
// jemand davon (einleitung.js), von 09:00 bis Feierabend steht die Person auf dem Platz und lässt sich ansprechen, am Feierabend eine Zeile (feierabend.js).
// Regel: nie ein Fenster mitten in der Arbeit. Gewöhnliche Tage kosten nichts: Figuren und Schmuck entstehen erst, wenn sie gebraucht werden.
// Test: G.saison.test(6) stellt den Tag auch im Freispiel ein, G.saison.test(null) hebt es auf.
{
  const $ = id => document.getElementById(id), ui = G.ui, P = G.player, PI = Math.PI;
  const LEUTE = {
    samichlaus: { n: 'Samichlaus', u: 'Kommt einmal im Jahr aus dem Wald' },
    schmutzli: { n: 'Schmutzli', u: 'Trägt den Sack und führt den Esel' },
    anna: { n: 'Anna', u: 'Wirtin in der Beiz' } };
  // f: so viel mehr Gäste. vor: Zeile am Vorabend. nach: Zeile am Feierabend (# = Gäste mehr als sonst). m: Morgenfenster. wer: steht auf dem Platz. rede: was sie sagen
  const advent = (n, nr, t, l, rede) => ({ n: `${nr} Advent`, f: 1.1, vor: `Morgen ist der ${nr.toLowerCase()} Advent. Am Sonntag kommen etwas mehr Leute.`, nach: `${nr} Advent: ${n}`, wer: ['anna'], m: { k: 'anna', t, l: [...l, ['Anna beim Tannenbaum', 'Ab 09:00 auf dem Platz. Du kannst sie ansprechen']] }, rede: { anna: rede } });
  const ALT = { n: 'Altjahrswoche', f: 1.35, vor: 'Morgen bleibt es voll: Altjahrswoche.', nach: 'Altjahrswoche: rund # Gäste mehr als sonst.' };
  const TAGE = {
    6: { n: 'Samichlaus', f: 1.25, vor: 'Morgen ist Samichlaus. Es kommen mehr Familien.', nach: 'Samichlaus war da: rund # Gäste mehr als sonst.', wer: ['samichlaus', 'schmutzli'],
      m: { k: 'samichlaus', t: 'Heute komme ich mit Schmutzli und dem Esel zu euch auf den Platz. Wir bleiben bis zum Feierabend.', l: [['Mehr Familien', 'Etwa ein Viertel mehr Gäste als an einem gewöhnlichen Samstag'], ['Samichlaus auf dem Platz', 'Ab 09:00 beim Tannenbaum. Geh hin und sprich ihn an'], ['Sonst wie immer', 'Lift einstellen, Piste ziehen, Skigebiet öffnen']] },
      rede: { samichlaus: ['Grüss dich. Wir sind mit dem Esel durch den Wald heruntergekommen. Schön, dass hier wieder ein Lift läuft.', 'Heute kommen viele Kinder. Schau, dass die Piste unten gut gepflügt ist, dann gibt es keine Tränen.', 'Im Sack hat es Nüsse, Mandarinen und Lebkuchen. Nimm dir etwas, du hast es verdient.'],
        schmutzli: ['Ich rede nicht viel. Das macht der Chlaus.', 'Der Esel heisst Fridolin. Er mag Rüebli und hat es nicht gern, wenn der Schneetöff zu nah vorbeifährt.'] } },
    7: advent('der Baum auf dem Platz leuchtet.', 'Zweiter', 'Ich habe heute früh den Tannenbaum auf dem Platz geschmückt. Wenn es dunkel wird, brennen die Lichter.', [['Christbaum auf dem Platz', 'Mit Lichterkette und Stern. Am Abend sieht man ihn am besten'], ['Etwas mehr Gäste', 'Am Adventssonntag bleiben die Leute länger']],
      ['Schau ihn dir am Abend an, bevor du ins Bett gehst. Dann brennen die Lichter.', 'An den Adventssonntagen kommen mehr Leute als sonst. Viele wollen nur Punsch und die Aussicht.']),
    14: advent('jetzt hängen Lichterketten über dem Platz.', 'Dritter', 'Jetzt hängen auch die Lichterketten über dem Platz. Reto hat den halben Samstag dafür gebraucht.', [['Lichterketten über dem Platz', 'Vom Tannenbaum zu den Masten. Neu seit heute'], ['Etwas mehr Gäste', 'Am Adventssonntag bleiben die Leute länger']],
      ['Reto hat geflucht, bis die letzte Birne brannte. Sag ihm, dass es schön aussieht.', 'Noch zehn Tage bis Weihnachten. Langsam merkt man es an den Gästen.']),
    21: advent('der ganze Platz leuchtet.', 'Vierter', 'In drei Tagen ist Heiligabend. Der ganze Platz leuchtet, mehr Lichter haben wir nicht.', [['Der Platz ist fertig geschmückt', 'Mehr Lichterketten und kleine Tannen mit Lichtern'], ['Etwas mehr Gäste', 'Am Adventssonntag bleiben die Leute länger']],
      ['An Heiligabend wird es ruhig. Danach kommt die Altjahrswoche, und dann ist hier alles voll.', 'Überleg dir vorher, ob deine Lifte das schaffen. Ich sage es nur.']),
    24: { n: 'Heiligabend', f: .75, vor: 'Morgen ist Heiligabend. Es wird ruhig, viele feiern zu Hause.', nach: 'Heiligabend: ein ruhiger Tag. Frohe Weihnachten!' },
    25: { n: 'Weihnachten', f: 1.15, vor: 'Morgen ist Weihnachten. Nach dem Essen kommen die Familien auf die Piste.', nach: 'Weihnachten: rund # Gäste mehr als sonst.' },
    26: { n: 'Stephanstag', f: 1.3, vor: 'Morgen ist Stephanstag. Alle haben frei, es wird voll.', nach: 'Stephanstag: rund # Gäste mehr als sonst.' },
    27: { ...ALT, vor: 'Morgen beginnt die Altjahrswoche. Das sind die vollsten Tage im Jahr.' }, 28: ALT, 29: ALT, 30: ALT,
    31: { n: 'Silvester', f: 1.4, vor: 'Morgen ist Silvester, der letzte und vollste Tag im Jahr.', nach: 'Silvester: rund # Gäste mehr als sonst. Guten Rutsch!' },
    32: { n: 'Neujahr', f: .8, vor: 'Morgen ist Neujahr. Am Vormittag schlafen alle aus.', nach: 'Neujahr: ein ruhiger Start ins neue Jahr.' } };

  let zw = null; const S = { t: {} }; // zw: Tag für Tests. S.t: wen man getroffen hat, Name -> Tag
  const heute = () => zw ?? G.day, an = () => zw != null || (!G.frei && !G.title), tag = (d = heute()) => an() ? TAGE[d] || null : null;
  const stufe = (d = heute()) => !an() || d > 37 ? 0 : d >= 21 ? 3 : d >= 14 ? 2 : d >= 7 ? 1 : 0; // Adventsschmuck, bleibt bis Dreikönig
  const folgende = n => { const L = []; for (let d = heute() + 1; d < heute() + 60 && L.length < n; d++) if (TAGE[d] && TAGE[d].n !== TAGE[d - 1]?.n) L.push([d, TAGE[d]]); return L; };

  // ---------- Mehr oder weniger Gäste. Ab Stufe 3 gilt weiter, was die Lifte schaffen (andrang.js)
  { const e0 = G.erwartet; G.erwartet = (d, wx) => { const n = e0(d, wx), q = !G.frei && TAGE[d]; if (!q || q.f === 1) return n; const m = Math.round(n * q.f); return q.f > 1 && G.stage > 2 && G.maxGaeste ? Math.max(n, Math.min(m, Math.max(60, G.maxGaeste()))) : m; }; }

  // ---------- Figuren: Körper aus dem Figurenbaukasten (people.js), Kutte, Bart und Kapuze als eigene Teile darüber
  const ROT = 0xa3201c, PELZ = 0xf3f1ea, BRAUN = 0x4b3626, JUTE = 0x9b7a4c, GOLD = 0xd2a02a, DUNKEL = 0x2b211b;
  let mat = null; const stoff = () => mat ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93, metalness: 0, side: THREE.DoubleSide });
  const netz = B => { const m = new THREE.Mesh(B.geo(), stoff()); m.castShadow = !G.mini; m.receiveShadow = true; return m; };
  // Gewand mit Falten: Drehkörper (Naht hinten), dessen Radius rundum leicht schwingt, unten stärker. von/bogen lassen vorn eine Öffnung frei
  const welle = (w, k, n, a) => 1 + a * k * k * (Math.cos(n * w) * .7 + Math.cos((n + 4) * w + 1.3) * .3);
  const gewand = (prof, { n = 9, a = .055, seg = 40, von = PI, bogen = PI * 2 } = {}) => { const g = new THREE.LatheGeometry(prof.map(q => new THREE.Vector2(q[0], q[1])), seg, von, bogen), p = g.attributes.position, y1 = prof[0][1], y0 = prof[prof.length - 1][1];
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), w = Math.atan2(x, z), k = G.clamp((y1 - p.getY(i)) / (y1 - y0), 0, 1), f = welle(w, k, n, a); p.setX(i, x * f); p.setZ(i, z * f); } g.computeVertexNormals(); return g; };
  const ROCK = [[.185, 1.37], [.2, 1.2], [.205, 1.06], [.22, .92], [.262, .6], [.315, .3], [.355, .07], [.357, .03]];
  const bart = (B, c, k = 1, b = 1) => { B.add(G.geo.lathe([[.001, 1.565 - .34 * k], [.03, 1.565 - .31 * k], [.062, 1.565 - .22 * k], [.086, 1.565 - .11 * k], [.094, 1.535], [.086, 1.565], [.06, 1.578]], 18), c, 0, 0, .07, 0, 0, 0, b, 1, .6 * b);
    for (const s of [-1, 1]) B.add(G.geo.ball(.04, .015, .019, 10, 8), c, s * .032, 1.582, .122, 0, 0, s * -.3); };
  const TEILE = {
    samichlaus: () => { const B = new G.Builder(), W = 0xf1efe8, O = .44, MA = [[.10, 1.50], [.17, 1.476], [.236, 1.41], [.262, 1.30], [.27, 1.1], [.30, .8], [.345, .5], [.392, .15], [.397, .11]];
      B.add(gewand(ROCK), W).add(gewand(MA, { von: O, bogen: PI * 2 - O * 2, n: 8, a: .07 }), ROT); // weisses Untergewand, roter Mantel, vorn offen
      const rand = (w, r, y) => { const q = (r + .004) * welle(w, (1.5 - y) / 1.39, 8, .07); return [Math.sin(w) * q, y, Math.cos(w) * q]; }; for (const s of [-1, 1]) B.add(G.geo.tube(MA.map(([r, y]) => rand(s * O, r, y)), .013, 24, 6), GOLD); B.add(G.geo.tube(Array.from({ length: 49 }, (_, i) => rand(O + (PI * 2 - O * 2) * i / 48, .397, .11)), .013, 96, 6), GOLD); // Goldborte an Kanten und Saum
      B.add(G.geo.ball(.026, .026, .016, 10, 8), GOLD, 0, 1.43, .232); bart(B, PELZ, 1.3, 1.14); B.add(G.geo.loft([[1.38, 0, -.075, .105, .05], [1.5, 0, -.062, .132, .082], [1.63, 0, -.055, .131, .09], [1.735, 0, -.03, .112, .1]], { seg: 16 }), PELZ); // langer Bart, lange Haare
      B.add(G.geo.loft([[1.735, 0, -.005, .108, .118], [1.78, 0, -.005, .117, .112], [1.86, 0, -.005, .112, .084], [1.95, 0, -.005, .078, .054], [2.03, 0, -.005, .03, .028], [2.062, 0, -.005, .003, .003]], { seg: 20 }), ROT); // Mitra
      B.add(new THREE.TorusGeometry(.114, .012, 6, 24), GOLD, 0, 1.752, -.005, PI / 2, 0, 0, 1, 1.03, 1).add(G.geo.rbox(.017, .12, .01, .004), GOLD, 0, 1.875, .079, -.31).add(G.geo.rbox(.064, .017, .01, .004), GOLD, 0, 1.892, .074, -.31);
      B.cyl(0x7a5a32, .017, .019, 1.98, -.35, .99, .13).add(G.geo.tube([[-.35, 1.97, .13], [-.35, 2.08, .13], [-.32, 2.165, .13], [-.25, 2.195, .13], [-.185, 2.155, .13], [-.175, 2.085, .13], [-.215, 2.04, .13], [-.255, 2.06, .13]], .016, 28, 8), GOLD).add(G.geo.ball(.03), GOLD, -.35, 1.97, .13); // Stab
      B.add(G.geo.loft([[.02, .56, .06, .17, .16], [.1, .56, .06, .235, .215], [.3, .56, .06, .225, .205], [.44, .56, .06, .13, .12], [.5, .56, .06, .075, .07], [.56, .56, .06, .1, .095], [.6, .56, .06, .085, .08]], { seg: 16 }), JUTE).add(new THREE.TorusGeometry(.079, .012, 6, 16), ROT, .56, .5, .06, PI / 2); return netz(B); }, // Sack
    schmutzli: () => { const B = new G.Builder(), R = 0x33241a; B.add(gewand(ROCK), BRAUN).add(gewand([[.09, 1.50], [.155, 1.476], [.218, 1.41], [.243, 1.32], [.236, 1.30]], { a: .02 }), BRAUN); bart(B, DUNKEL, .6);
      B.add(new THREE.SphereGeometry(.14, 20, 12, 0, PI * 2, 0, 2.1), BRAUN, 0, 1.645, -.01, -1.05).add(new THREE.ConeGeometry(.055, .15, 12), BRAUN, 0, 1.72, -.145, -1.5).add(new THREE.TorusGeometry(.121, .011, 6, 24), R, 0, 1.61, .0515, .5236); // Kapuze
      B.add(new THREE.TorusGeometry(.212, .015, 8, 24), 0xcdb98a, 0, 1.06, 0, PI / 2).cyl(0xcdb98a, .013, .013, .3, .09, .92, .214, .12);
      for (let i = 0; i < 7; i++) { const a = i * .9; B.cyl(0x5a4630, .006, .009, .78 + (i % 3) * .05, -.31 + Math.cos(a) * .018, 1.16, .2 + Math.sin(a) * .018, -.55 + Math.sin(a) * .07, 0, Math.cos(a) * .07, 6); } B.add(new THREE.TorusGeometry(.03, .008, 6, 12), ROT, -.31, .95, .07, PI / 2 - .55); return netz(B); } };
  const esel = () => { const B = new G.Builder(), F = 0x8a7e73, H = 0xe4ddd0, D = 0x3d3631, lz = (S, c, o) => B.add(G.geo.loft(S, { axis: 'z', seg: 18, ...o }), c);
    lz([[-.58, 0, .98, .10, .12], [-.50, 0, .97, .21, .23], [-.25, 0, .95, .25, .27], [.05, 0, .93, .265, .285], [.30, 0, .95, .245, .27], [.46, 0, 1.0, .19, .23], [.56, 0, 1.06, .12, .16]], F); lz([[-.42, 0, .79, .16, .10], [-.1, 0, .75, .2, .125], [.25, 0, .78, .17, .10]], H, { seg: 14 });
    B.add(G.geo.loft([[1.0, 0, .42, .135, .18], [1.18, 0, .55, .118, .148], [1.34, 0, .67, .108, .128], [1.48, 0, .76, .10, .112]], { seg: 16 }), F);
    lz([[.63, 0, 1.49, .088, .105], [.74, 0, 1.495, .118, .138], [.87, 0, 1.44, .112, .128], [1.0, 0, 1.35, .09, .10], [1.11, 0, 1.285, .078, .082], [1.165, 0, 1.25, .054, .058]], F); lz([[.995, 0, 1.353, .093, .103], [1.11, 0, 1.285, .082, .086], [1.172, 0, 1.248, .056, .06]], H, { seg: 16 });
    for (const s of [-1, 1]) { B.add(G.geo.loft([[1.57, s * .078, .71, .036, .021], [1.69, s * .1, .69, .05, .024], [1.82, s * .118, .67, .033, .016], [1.91, s * .127, .66, .006, .005]], { seg: 10 }), F); B.add(G.geo.ball(.019, .019, .019, 8, 6), 0x14110f, s * .109, 1.478, .815); B.add(G.geo.ball(.013, .009, .011, 6, 5), D, s * .03, 1.245, 1.172);
      B.cyl(F, .076, .056, .52, s * .13, .68, .36, 0, 0, 0, 10).cyl(F, .05, .042, .40, s * .13, .26, .36, 0, 0, 0, 10).cyl(D, .047, .056, .085, s * .13, .042, .36, 0, 0, 0, 10); B.cyl(F, .082, .058, .52, s * .14, .68, -.40, 0, 0, 0, 10).cyl(F, .052, .042, .40, s * .14, .26, -.42, 0, 0, 0, 10).cyl(D, .047, .056, .085, s * .14, .042, -.42, 0, 0, 0, 10);
      B.add(G.geo.loft([[.72, s * .315, -.02, .125, .18], [.86, s * .33, -.02, .14, .2], [1.0, s * .30, -.02, .09, .13], [1.04, s * .29, -.02, .1, .14]], { seg: 12 }), JUTE); }
    B.add(G.geo.tube([[0, 1.08, .33], [0, 1.27, .45], [0, 1.43, .58], [0, 1.565, .685]], .034, 12, 6), D).add(G.geo.ball(.042, .034, .058, 8, 6), D, 0, 1.585, .745); // Mähne
    B.add(G.geo.tube([[0, 1.0, -.57], [0, .9, -.66], [0, .68, -.68]], .018, 8, 6), F).add(G.geo.ball(.034, .09, .034, 8, 6), D, 0, .6, -.68);
    const decke = (r, l, z, c) => B.add(new THREE.CylinderGeometry(r, r, l, 18, 1, true, PI / 2 + .3, PI - .6), c, 0, .945, z, PI / 2, 0, 0, .95, 1, 1); decke(.292, .46, -.02, ROT); decke(.297, .05, .185, GOLD); decke(.297, .05, -.225, GOLD);
    B.add(new THREE.TorusGeometry(.096, .011, 6, 16), ROT, 0, 1.33, 1.03, .58); const m = netz(B); m.scale.setScalar(.88); return m; };

  // ---------- Wer heute wo steht: [x, z]. Blick zum Platz, wer näher als 9 m kommt, wird angeschaut
  const ORT = { samichlaus: [-4.0, 45.0], schmutzli: [-5.9, 45.8], anna: [-1.4, 46.3] }, BLICK = -1.98, ESEL = [-8.2, 46.5, -2.25];
  const LOOK = { samichlaus: () => ({ ...G.uniform(ROT, ROT, ROT, ROT, 0, 0), g: [.93, .93, .92] }), schmutzli: () => G.uniform(BRAUN, BRAUN, BRAUN, BRAUN, 0, 0), anna: () => G.uniform(0xb3261f, 0xf4f1ea, 0x22262e, 0xb3261f, 16, 5) };
  let F = null; // { tag, leute: [{ k, fig, teil }], esel }
  const weg = () => { if (!F) return; for (const q of F.leute) if (q.teil) { G.scene.remove(q.teil); q.teil.geometry.dispose(); } if (F.esel) { G.scene.remove(F.esel); F.esel.geometry.dispose(); } F = null; };
  const da = () => { const q = tag(), ok = q?.wer && G.phase === 'betrieb' && !G.title; if (!ok) { if (F) weg(); return null; } if (F?.tag === heute()) return F; weg();
    F = { tag: heute(), leute: q.wer.map((k, i) => { const [x, z] = ORT[k], gr = k === 'anna' ? .97 : k === 'samichlaus' ? 1.06 : 1.03, fig = { pos: new THREE.Vector3(x, G.height(x, z), z), yaw: BLICK, look: LOOK[k](), id: 9101 + i, size: gr, pose: 0, amp: 0 }, teil = TEILE[k]?.() || null;
      if (teil) { teil.position.copy(fig.pos); teil.scale.setScalar(gr); G.scene.add(teil); } return { k, fig, teil }; }), esel: null };
    F.hart = F.leute.map(q => [q.fig.pos.x, q.fig.pos.z, .5, 0]); if (q.wer.includes('schmutzli')) { const e = F.esel = esel(), [x, z, a] = ESEL; e.position.set(x, G.height(x, z), z); e.rotation.y = a; G.scene.add(e); for (const s of [-.35, .4]) F.hart.push([x + Math.sin(a) * s, z + Math.cos(a) * s, .55, 0]); } return F; };
  const figuren = dt => { const f = da(); if (!f) return []; for (const q of f.leute) { const dx = P.pos.x - q.fig.pos.x, dz = P.pos.z - q.fig.pos.z, nah = dx * dx + dz * dz < 81 && P.mode !== 'ride'; q.fig.yaw += G.angDiff(q.fig.yaw, nah ? Math.atan2(dx, dz) : BLICK) * Math.min(1, 3 * (dt || .016)); if (q.teil) q.teil.rotation.y = q.fig.yaw; } return f.leute.map(q => q.fig); };
  { const t0 = G.teamLeute; let tz = 0; G.teamLeute = () => { const t = G.U.uTime.value, dt = G.clamp(t - tz, 0, .1); tz = t; return [...t0(), ...figuren(dt)]; }; }
  { const h0 = G.hart; G.hart = () => { const L = h0(); if (F && !L.includes(F.hart[0])) L.push(...F.hart); return L; }; }
  { const p0 = G.auftraege.pins; G.auftraege.pins = L => { p0.call(G.auftraege, L); if (F && !R) for (const q of F.leute) L.push([q.fig.pos, LEUTE[q.k].n, 'nah', 2.12 * q.fig.size, .5]); }; }

  // ---------- Gespräch: blaue Leiste unten, das Spiel läuft weiter. Wer weggeht, beendet es
  let R = null, rT = 0; const bar = document.createElement('div'); bar.id = 'rede'; bar.hidden = true; bar.setAttribute('role', 'dialog'); document.body.append(bar);
  const zeig = () => { const L = LEUTE[R.k], T = R.text, letzte = R.i >= T.length - 1; bar.setAttribute('aria-label', `${L.n} spricht`); bar.innerHTML = `${G.kopfBild(R.k, 112)}<div><b>${L.n}</b><p>${T[R.i]}</p></div><button class="main">${letzte ? 'Tschüss' : 'Weiter'}</button>${T.length > 1 ? `<i>${R.i + 1}/${T.length}</i>` : ''}`; bar.hidden = false; rT = performance.now(); };
  const schluss = () => { if (!R) return; R = null; bar.hidden = true; document.body.classList.remove('rede'); };
  const weiter = () => { if (!R || performance.now() - rT < 280) return; G.audio.click?.(); if (R.i >= R.text.length - 1) return schluss(); R.i++; zeig(); };
  const reden = q => { const T = tag()?.rede?.[q.k]; if (!T || R) return; R = { k: q.k, q, i: 0, text: T }; S.t[q.k] ||= heute(); G.audio.click?.(); for (const k in G.keys) G.keys[k] = false; document.body.classList.add('rede'); zeig(); if (!zw) G.save?.(); };
  bar.onclick = e => { if (e.target.closest('button')) weiter(); };
  { const t0 = G.auftraege.tick; G.auftraege.tick = dt => { if (!R) t0.call(G.auftraege, dt); }; } // solange jemand spricht, kommt kein neuer Auftrag dazwischen
  { const g0 = G.gipfelAktion; G.gipfelAktion = add => { g0(add); if (!F || P.mode === 'ride') return; if (R) { const p = R.q.fig.pos; add(p.x, p.z, 7, 'Weiter', weiter, { pr: -9 }); return; } for (const q of F.leute) if (tag()?.rede?.[q.k]) add(q.fig.pos.x, q.fig.pos.z, 3.1, `${LEUTE[q.k].n} ansprechen`, () => reden(q), { pr: -.3 }); }; }
  { const f0 = G.frame; G.frame = dt => { if (R) { const p = R.q.fig.pos, dx = p.x - P.pos.x, dz = p.z - P.pos.z, d = Math.hypot(dx, dz); if (!F || d > 6.5 || ui.open || G.paused || G.phase !== 'betrieb') schluss(); else if (!G.freeze) { const k = Math.min(1, dt * 5); P.yaw += G.angDiff(P.yaw, Math.atan2(dx, dz)) * k; P.pitch += (.02 - P.pitch) * k; /* Kamera geht dabei in die Augen: arbeit() in kamera.js */ } } f0(dt); }; }

  // ---------- Adventsschmuck: Lichter am Tannenbaum (3, 47), jede Woche etwas mehr. Ein Netz für alle Birnen, eines für den Schein in der Dämmerung
  const BAUM = [3, 47, 8.1, 1.45], KLEIN = [-14, 45, 5.7, 1.05]; let SM = null, sz = -1;
  const schmuckWeg = () => { if (!SM) return; G.scene.remove(SM.g); SM.g.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose?.(); }); SM = null; };
  const schmuckBau = s => { schmuckWeg(); if (!s) return; const g = new THREE.Group(), Q = [], C = [], D = [], WARM = [1, .8, .42], ROTL = [1, .2, .12], birne = (x, y, z, c = WARM) => { Q.push(x, y, z); C.push(...c); };
    const kegel = ([bx, bz, h, r], n, rund, bunt) => { const y0 = G.height(bx, bz); for (let i = 0; i < n; i++) { const t = i / (n - 1), y = 1.15 + t * (h - 1.8), rr = r * (1 - (y - 1) / (h - 1)) + .07, a = t * rund * PI * 2 + (i % 3) * .21; birne(bx + Math.cos(a) * rr, y0 + y + (i % 2) * .07, bz + Math.sin(a) * rr, bunt && i % 5 === 2 ? ROTL : WARM); } return y0; };
    const y0 = kegel(BAUM, s > 2 ? 124 : 88, s > 2 ? 9 : 7, s > 1), [bx, bz, bh] = BAUM;
    { const f = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, r = i % 2 ? .135 : .34; f[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const st = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: .07, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color: 0xffd24d })); st.position.set(bx, y0 + bh + .26, bz); st.rotation.y = BLICK; st.translateZ(-.035); g.add(st); birne(bx, y0 + bh + .26, bz, [1, .85, .4]); }
    if (s > 1) { const L = (G.lampen?.orte || []).map(o => [o, Math.hypot(o[0] - bx, o[2] - bz)]).filter(q => q[0][3] >= 1 && q[1] > 7 && q[1] < 16).sort((a, b) => a[1] - b[1]).slice(0, 3); // Lichterketten vom Baum zu den drei Laternen am Platz, in der letzten Woche doppelt
      for (const [o, d, zwei] of s > 2 ? [...L, ...L.map(q => [...q, 1])] : L) { const A = [bx, y0 + (zwei ? 4.6 : 5.7), bz], E = [o[0], o[1] - (zwei ? .5 : .12), o[2]], n = Math.round(d / .55), sag = zwei ? .2 + d * .03 : .35 + d * .055; let v = null; for (let i = 0; i <= n; i++) { const t = i / n, p = [0, 1, 2].map(k => A[k] + (E[k] - A[k]) * t); p[1] -= sag * 4 * t * (1 - t); if (v) D.push(...v, ...p); v = p; if (i > 1 && i < n) birne(p[0], p[1] - .05, p[2], i % 4 === 1 ? ROTL : WARM); } } }
    if (s > 2) kegel(KLEIN, 48, 5, true);
    const n = Q.length / 3, im = new THREE.InstancedMesh(new THREE.SphereGeometry(.058, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), n), m4 = new THREE.Matrix4(), c = new THREE.Color(); for (let i = 0; i < n; i++) { im.setMatrixAt(i, m4.makeTranslation(Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2])); im.setColorAt(i, c.setRGB(C[i * 3], C[i * 3 + 1], C[i * 3 + 2])); } im.frustumCulled = false; g.add(im);
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(.25, '#ffffffb0'); gr.addColorStop(1, '#fff0'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); pg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const sch = new THREE.Points(pg, new THREE.PointsMaterial({ size: .95, map: new THREE.CanvasTexture(cv), vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true })); sch.frustumCulled = false; sch.visible = false; g.add(sch);
    if (D.length) { const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(D, 3)); const li = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x20242a })); li.frustumCulled = false; g.add(li); }
    G.scene.add(g); SM = { g, sch, n }; };
  const schmuck = h => { const s = stufe(); if (s !== sz) { sz = s; schmuckBau(s); } if (!SM) return; const d = h > 16.2 ? G.clamp((h - 16.2) / 1.2, 0, 1) : h < 8.3 ? G.clamp((8.3 - h) / .8, 0, 1) : 0; SM.sch.visible = d > .02; SM.sch.material.opacity = d * .9; };
  { const s0 = G.setTime; G.setTime = (h, ...a) => { schmuck(h); return s0(h, ...a); }; }

  // ---------- Fenster «Saison»: was kommt, und wen man im Dorf getroffen hat
  const css = document.createElement('style'); css.textContent = `#rede{--g:#ffc933;position:fixed;z-index:46;left:50%;bottom:max(12px,env(safe-area-inset-bottom));transform:translateX(-50%);box-sizing:border-box;width:min(760px,calc(100vw - 24px - env(safe-area-inset-left) - env(safe-area-inset-right)));display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:0 clamp(12px,2vw,20px);padding:clamp(10px,2vh,16px) clamp(12px,2vw,20px);background:#0b1728f2;color:#fff;box-shadow:0 6px 28px #0008;animation:rede .22s ease-out both}
  #rede[hidden]{display:none}#rede .kopf{width:clamp(56px,15vh,96px);height:clamp(56px,15vh,96px);box-shadow:0 0 0 2px #ffffff40}#rede b{display:block;font:700 clamp(19px,4.6vh,27px)/1 "Barlow Condensed","Arial Narrow",Arial,sans-serif;text-transform:uppercase;color:var(--g);margin-bottom:4px}
  #rede p{margin:0;font:500 clamp(14.5px,3.7vh,18px)/1.32 Barlow,Arial,sans-serif;color:#eef3f9;text-wrap:pretty}#rede button{border:0;cursor:pointer;background:var(--g);color:#12263f;min-width:0;min-height:46px;padding:.5em 1em .54em;font:700 clamp(19px,4.6vh,24px)/1 "Barlow Condensed","Arial Narrow",Arial,sans-serif;text-transform:uppercase}
  #rede i{position:absolute;right:clamp(12px,2vw,20px);top:6px;font:600 12px/1 Barlow,Arial,sans-serif;color:#9db0c6;font-style:normal}#rede button:focus-visible{outline:3px solid #fff;outline-offset:2px}@keyframes rede{from{opacity:0;transform:translate(-50%,14px)}}
  body.rede #act,body.rede #tasks,body.rede #toasts,body.rede #stick,body.rede #dock{visibility:hidden}@media(hover:hover){#rede button:hover{background:#fff}}@media(prefers-reduced-motion:reduce){#rede{animation:none}}
  .mo figcaption em.sa{display:block;margin-top:5px;color:#ffc933;font-style:normal;font-weight:700}#nightT span.sa{color:#ffc933}#fab header p b.sa{color:#ffc933!important;font-weight:700}
  #einl.sa h2{font-size:clamp(40px,13.5vh,112px)}#einl small{display:block;margin-bottom:.5em;font:700 clamp(13.5px,3.4vh,19px)/1.2 Barlow,Arial,sans-serif;color:var(--g)}#einl .wer{display:flex;align-items:center;gap:clamp(12px,2vw,22px);margin:clamp(12px,3.4vh,26px) 0 clamp(14px,4vh,32px)}#einl .wer .kopf{flex:none;width:clamp(64px,19vh,120px);height:clamp(64px,19vh,120px);box-shadow:0 0 0 2px #ffffff40}#einl .wer p{margin:0}#einl .wer cite{display:block;margin-top:5px;font:700 clamp(15px,3.8vh,21px)/1 var(--bc);font-style:normal;text-transform:uppercase;color:var(--g)}
  @media(orientation:portrait){#einl.sa h2{font-size:clamp(44px,14vw,92px)}#einl .wer{order:1;margin:14px 0 18px}#einl small{order:0}}
  .auftr .sal{list-style:none;margin:0 0 clamp(14px,2.6vh,24px);padding:0;width:min(27em,calc(100vw - 2 * max(clamp(16px,4vw,72px),env(safe-area-inset-left))))}.auftr .sal li{display:grid;grid-template-columns:clamp(84px,12vw,124px) 1fr;gap:2px 14px;padding:9px 0;border-top:1px solid #ffffff2b}.auftr .sal time{grid-row:span 2;font:700 clamp(17px,2.5vh,22px)/1.1 var(--bc);color:var(--g);text-transform:uppercase}.auftr .sal time small{display:block;margin:2px 0 0;font:600 13px/1.2 Barlow,Arial,sans-serif;color:#9db0c6;text-transform:none}.auftr .sal b{font:700 clamp(19px,2.8vh,25px)/1.05 var(--bc);color:#fff}.auftr .sal span{font-size:14.5px;line-height:1.3;color:var(--tx)}.auftr .sal .heute b{color:var(--g)}
  .auftr .sap{list-style:none;margin:0 0 clamp(14px,2.6vh,24px);padding:0;display:flex;flex-direction:column;gap:12px}.auftr .sap li{display:flex;align-items:center;gap:11px;min-width:210px}.auftr .sap .kopf{width:60px;height:60px;box-shadow:0 0 0 2px #ffffff40}.auftr .sap b{display:block;font:700 21px/1 var(--bc);color:#fff;text-transform:uppercase}.auftr .sap span{font-size:13.5px;line-height:1.25;color:var(--tx)}.auftr .sap .zu .kopf{filter:grayscale(1) brightness(.45)}.auftr .sap .zu b{color:#8fa1b6}`; document.head.append(css);
  const kurz = d => { const [w, r] = G.datum(d, true).split(/,\s*/); return `${r}<small>${w}, Tag ${d}</small>`; };
  const fenster = () => { G.freeze = true; const q = tag(), L = folgende(q ? 3 : 4), bek = Object.keys(LEUTE);
    const zeile = (d, t, kl = '') => `<li class="${kl}"><time>${kl ? 'Heute' : kurz(d)}</time><b>${t.n}</b><span>${kl ? (t.m ? t.m.l[0][1] : t.f > 1 ? 'Mehr Gäste als sonst' : 'Weniger Gäste als sonst') : t.f > 1.2 ? 'Viel mehr Gäste als sonst' : t.f > 1 ? 'Etwas mehr Gäste als sonst' : 'Ein ruhiger Tag'}</span></li>`;
    ui.panel('auftr', `<div class="in"><div class="fu"><button class="main" data-x>Zurück</button></div><small>${G.frei && zw == null ? 'Die Saison gibt es nur in der Karriere' : `${G.datum(heute(), true)}, Tag ${heute()}`}</small><h2>Saison</h2>
      <div class="gr"><section><h3>Besondere Tage</h3>${q || L.length ? `<ul class="sal">${q ? zeile(heute(), q, 'heute') : ''}${L.map(([d, t]) => zeile(d, t)).join('')}</ul>` : '<p class="hin">In den nächsten Wochen steht nichts an.</p>'}</section>
      <section><h3>Leute im Dorf</h3><ul class="sap">${bek.map(k => `<li class="${S.t[k] ? '' : 'zu'}">${G.kopfBild(k, 60)}<div><b>${S.t[k] ? LEUTE[k].n : 'Noch nicht getroffen'}</b><span>${S.t[k] ? LEUTE[k].u : 'Kommt an einem besonderen Tag auf den Platz'}</span></div></li>`).join('')}</ul></section></div></div>`);
    $('panel').classList.add('alle'); $('panel').onclick = e => { if (e.target.closest('button')) { G.audio.click(); ui.close(); } }; };

  G.saison = {
    name: d => tag(d)?.n || '', stufe, fenster, redet: () => !!R, figuren: () => F,
    kurz: () => { const q = tag(), L = folgende(1)[0]; return q ? q.n : L ? `${L[1].n} in ${L[0] - heute()} ${L[0] - heute() === 1 ? 'Tag' : 'Tagen'}` : ''; },
    morgenZeile: d => { const q = tag(d); return q?.vor ? `<em class="sa">${q.vor}</em>` : ''; },
    morgen: d => { const q = tag(d); return q?.m ? { titel: q.n, t: q.m.t, b: 'Aufstehen', kopf: q.m.k, wer: LEUTE[q.m.k].n, h3: 'Heute besonders', l: q.m.l } : null; },
    abendZeile: () => { const q = tag(); if (!q?.nach) return ''; const w = G.want || 0, n = Math.round((w - w / q.f) / 5) * 5; return n >= 5 ? q.nach.replace('#', n) : q.nach.replace('rund # Gäste mehr', 'etwas mehr Gäste'); },
    pack: () => ({ t: S.t }), load: o => { S.t = { ...(o?.t || {}) }; schluss(); weg(); },
    schmuck: () => SM, rede: k => { const q = da()?.leute.find(q => q.k === k); if (q) reden(q); return !!R; }, weiter, test: d => { zw = d; schluss(); weg(); sz = -1; } };
}
