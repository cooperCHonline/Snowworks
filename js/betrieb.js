// Soziales und Wirtschaft: was die Gäste denken, Preise, Nachfrage, Buchungen, Vorschau und Abrechnung
{
  const { PRICE, BASE, COST, WX, WD } = G.werte, clamp = G.clamp; G.feed = []; G.verlauf = []; G.buch = null;
  // Karte vom Kiosk: [Name, Preis, Bild]
  const FEST = [['Tee', 5, 'e_tee'], ['Suppe', 8, 'e_suppe'], ['Wurst', 9, 'e_wurst'], ['Schoggi', 5, 'e_schoggi']];
  G.karte = () => [...FEST, ...G.SHOP.filter(s => s.essen && G.up[s.id]).map(s => [s.essen[0], s.essen[1], s.pic])];
  G.bestellung = q => { const K = G.karte().sort(() => Math.random() - .5), n = Math.random() < .55 ? 1 : Math.random() < .75 ? 2 : 3; return q.best = K.slice(0, Math.min(n, K.length)); };
  // Rückmeldungen: Thema mit der stärksten Wirkung bestimmt den Satz
  const TXT = {
    piste: ['Die Piste war ein Traum, so schön gespurt!', 'Die Piste war zerfahren und holprig.'], warten: ['Kaum gewartet, sofort auf dem Lift.', 'Wir standen ewig an.'], lift: ['Der Lift lief den ganzen Tag ruhig.', 'Der Lift stand einfach still.'],
    kiosk: ['Beim Kiosk gab es genau das Richtige.', 'Am Kiosk ging alles schief.'], sicher: ['Wir haben uns gut aufgehoben gefühlt.', 'Das war uns zu gefährlich.'], preis: ['Fairer Preis für einen ganzen Tag.', 'Viel zu teuer für so einen kleinen Berg.'], spass: ['Die Kinder wollen morgen wieder kommen.', 'Es fehlt etwas, das richtig Spass macht.'] }, MEHR = {
    piste: ['Breite Piste, da hat jeder Platz.', 'Unten lag viel loser Schnee, meine Beine brennen.'], warten: ['Zack, schon wieder oben.', 'Mehr angestanden als gefahren.'], kiosk: ['Die Wurst war super!', 'Ich habe etwas anderes bestellt.'], preis: ['Zu dem Preis kommen wir öfter.', 'Dafür fahre ich lieber woanders hin.'], spass: ['Beste Aussicht im ganzen Tal!', 'Etwas mehr Abwechslung wäre schön.'], sicher: ['Die Patrouille war sofort da.', 'Bei uns ist einer gestürzt, und niemand kam.'], lift: ['Der alte Lift hat Charme.', 'Mitten am Hang blieb der Lift stehen.'] };
  G.rueckmeldung = (g, m) => {
    const w = Object.entries(g.warum || {}).filter(e => TXT[e[0]]), gut = m >= 3.7; let best = null, bv = 0; for (const [k, v] of w) { const x = gut ? v : -v; if (x > bv) { bv = x; best = k; } } best ||= gut ? 'spass' : 'piste'; const T = Math.random() < .5 ? TXT[best] : MEHR[best]; g.kopf ||= g.m?.[0]?.look;
    G.feed.unshift({ n: g.verein || (g.n > 1 ? 'Familie ' + g.name : (Math.random() < .5 ? 'Herr ' : 'Frau ') + g.name), t: T[gut ? 0 : 1], s: Math.round(m * 2) / 2, a: best, d: G.day, h: G.hour }); G.feed.length = Math.min(G.feed.length, 40);
    if (g.bonus) { if (m >= 4) { G.earn(g.bonus, 'tip'); G.toast(`${g.verein} war begeistert und zahlt ${G.chf(g.bonus)} extra.`, 'good'); } else G.toast(`${g.verein} war nicht zufrieden. Kein Bonus.`, 'bad'); G.buch = null; }
    else if (!G.fast && (m < 2.4 || m > 4.8) && !((G.rT || 0) > G.U.uTime.value)) { G.rT = G.U.uTime.value + 40; G.toast(`${G.feed[0].n}: «${G.feed[0].t}»`, m > 4 ? 'good' : 'bad'); }
  };
  // Zufriedenheit je Thema: 0..1, null = noch keine Meinung
  G.THEMA = [['piste', 'Piste'], ['warten', 'Wartezeit'], ['preis', 'Preis'], ['kiosk', 'Kiosk'], ['sicher', 'Sicherheit'], ['spass', 'Spass']]; const GEW = { piste: 1.3, warten: 2.2, preis: 1.1, kiosk: 1.4, sicher: 1.1, spass: 3 };
  G.themen = () => G.THEMA.map(([k, n]) => { const m = G.meinung[k], v = m && m[1] ? clamp(.62 + m[0] / m[1] * GEW[k] * (k === 'preis' ? 1.6 : 1.2), .03, 1) : null; return [k, n, k === 'spass' && v !== null ? clamp(v + G.pistes.reduce((a, p) => a + (p.fun || 0) * .06, 0), 0, 1) : v]; });
  G.laune = () => { const G_ = new Set(G.guests.map(g => g.g)), a = [...G_].map(g => clamp(g.mood, 1, 5)).concat(G.stat.moods); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : G.rep; };
  // Preis: teurer heisst weniger Gäste, billiger mehr. Guter Ruf erlaubt höhere Preise
  G.nachfrage = (p = G.preis) => clamp(p ** -(1.45 - .12 * G.rep), .35, 1.7);
  const proGast = () => { const P = PRICE[G.stage - 1] * G.preis; return (1.65 * P + 1.05 * P * .6) / 2.70; };
  // Vorschau für den laufenden oder den nächsten Tag
  G.vorschau = (morgen = G.phase === 'abend') => { const d = G.day + (morgen ? 1 : 0), wx = morgen ? G.fc || G.next : G.wx, we = (d - 1) % 7 >= 5, laeuft = G.phase === 'betrieb' && !morgen, offen = G.pistes.some((p, i) => G.lifts[i].owned && p.ok); let n = laeuft ? G.want : BASE[G.stage - 1] * WX[wx].m * (.55 + .16 * G.rep) * (we ? 1.3 : 1) * (G.up.licht ? 1.1 : 1) * G.nachfrage() * G.kinderFaktor(); if (d === 1 && !G.frei) n = 14; const b = G.buch && G.buch.ja && G.buch.tag === d ? G.buch : null; if (b && !laeuft) n += b.n;
    const lohn = G.SHOP.reduce((a, s) => a + (s.w && G.staff[s.id] ? s.w : 0), 0), bill = n * (proGast() + (G.up.teppich ? 2.3 : 0) + (G.up.schule ? 3 : 0)) + (b ? b.zahlt - b.n * proGast() : 0), kiosk = G.up.kiosk ? n * .42 * G.karte().reduce((a, k) => a + k[1], 0) / G.karte().length * 1.55 * G.kioskFaktor() * (G.staff.beizer ? 1 : .6) : 0, beiz = G.up.beiz ? 1400 : 0, kosten = COST[G.stage - 1]; return { d, tag: WD[(d - 1) % 7], wx, we, n: Math.round(n), bill, kiosk, beiz, ein: bill + kiosk + beiz, kosten, lohn, aus: kosten + lohn, offen, b }; };
  G.heute = () => { const s = G.stat; return { ein: s.bill + s.kiosk + s.tip + s.beiz, aus: G.phase === 'abend' ? s.kosten + s.lohn : 0 }; };
  G.tagesende = () => { const s = G.stat, e = s.bill + s.kiosk + s.tip + s.beiz, a = s.kosten + s.lohn; G.verlauf.push({ d: G.day, e: Math.round(e), a: Math.round(a), g: s.gaeste, s: +s.av.toFixed(2) }); G.verlauf = G.verlauf.slice(-14); if (G.day >= 2 && Math.random() < .55) angebot(); };
  // Gruppen, die sich für den nächsten Tag anmelden
  const ART = [['Schulklasse 5b', 0, 9, .18, .75, 'Neun Kinder und eine Lehrerin. Sie brauchen eine sanfte, gepflegte Piste.'], ['Skiclub Alpina', 8, 0, .85, 1.0, 'Acht schnelle Fahrer. Sie wollen wenig warten.'], ['Firma Brunner', 9, 0, .5, 1.45, 'Betriebsausflug. Zahlt gut, erwartet guten Service.'], ['Turnverein', 6, 4, .4, .95, 'Gemischte Gruppe mit Familien.'], ['Seniorengruppe', 7, 0, .45, 1.1, 'Gemütliche Fahrer. Sicherheit ist ihnen wichtig.']];
  const angebot = () => { const [n, ad, ch, skill, f, d] = G.pick(ART), P = PRICE[G.stage - 1] * G.preis; G.buch = { verein: n, ad, ch, n: ad + ch, skill, d, zahlt: Math.round((ad + ch * .6) * P * f * 1.15), bonus: Math.round((ad + ch * .7) * PRICE[G.stage - 1] * .7), tag: G.day + 1, ja: false }; };
  G.buchungStart = () => { const b = G.buch; if (!b) return; if (!b.ja || b.tag !== G.day) { G.buch = null; return; } const g = G.spawnGroup({ ad: b.ad, ch: b.ch, skill: b.skill, verein: b.verein, pauschal: b.zahlt, bonus: b.bonus, name: b.verein }); G.want += g.n; G.came += g.n; G.toast(`${b.verein} ist auf dem Parkplatz angekommen.`, 'good'); };
}
