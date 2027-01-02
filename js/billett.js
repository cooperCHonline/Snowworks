// Billettpreis und Gästezahl.
// Was eine Tageskarte wert ist, hängt vom Berg ab: Lifte, offene Pisten und Extras. Wächst der Berg, schlägt das Spiel vor dem Tagesstart einen neuen Preis vor.
// G.billett = Preis in Franken, G.wert() = fairer Preis, G.preis = Verhältnis davon (1 = fair). Der faire Preis bringt am meisten ein
// Gäste: Gezählt wird unabhängig davon, wie viele man sieht. Jeder sichtbare Gast steht für G.kopf Gäste. So verdient man auf dem Handy gleich viel wie am PC
{
  const ui = G.ui, $ = id => document.getElementById(id), clamp = G.clamp, ALT = [15, 20, 30, 45]; // ALT: feste Preise bis Version 9.8, nur noch für alte Spielstände
  const LIFT = [{ seil: 15, teller: 17, buegel: 18 }, { teller: 6, buegel: 7 }, { sessel2: 11, sessel4: 15 }, { gondel: 18 }];
  const EXTRA = [['park', 'Funpark', 2], ['teppich', 'Kinderland', 1], ['schule', 'Kinderskischule', 1], ['licht', 'Flutlicht', 1], ['kanonen', 'Schneekanonen', 2], ['apres', 'Schirmbar', 1], ['kasse3', 'Kassenhalle', 1], ['kasse4', 'Neue Talstation', 2], ['lodge', 'Bergrestaurant', 3], ['gipfel', 'Gipfelkiosk', 1], ['beiz', 'Gipfelbeiz', 3], ['zentrale2', 'Digitaler Leitstand', 2], ['zentrale3', 'Sanität und Büros', 3]];
  G.billett = 15; G.pisTage = []; G.preisNein = 0; G.preisStand = null; G.kopf = 1; G.sicht = 0;
  // Offene Pisten. Drei Tage zählt der beste Wert, damit eine verschneite Nacht den Preis nicht gleich verdirbt
  const offen = () => G.segs.filter(s => G.lifts[s.lift]?.owned && !G.zu.p[s.nr] && !G.zu.l[s.lift]).length, pisten = () => Math.max(1, offen(), ...G.pisTage);
  const pw = n => { const k = Math.min(n, 14) - 1; return Math.min(k, 5) * 1.5 + Math.max(0, k - 5); }; // die ersten Pisten zählen am meisten
  const teile = () => { const T = {}; for (const l of G.lifts) if (l.owned) T['l' + l.i] = LIFT[l.i][G.kindOf(l.i)] ?? 0; T.p = pw(pisten()); for (const [k, , v] of EXTRA) if (G.up[k]) T[k] = v; return T; };
  G.wert = () => Math.round(Object.values(teile()).reduce((a, b) => a + b, 0)); G.pistenZahl = pisten;
  Object.defineProperty(G, 'preis', { configurable: true, get: () => G.frei ? 1 : G.billett / G.wert(), set: v => { G.billett = Math.round(G.wert() * v); } });
  G.tageskarte = () => G.frei ? G.wert() : G.billett;
  G.preisDreh = d => { const w = G.wert(); G.billett = clamp(G.billett + d * (w >= 40 ? 2 : 1), Math.ceil(w * .5), Math.round(w * 2)); G.preisNein = w; G.preisStand = { p: pisten(), ...teile() }; G.preisTafel(); };
  G.preisFair = () => { G.billett = G.wert(); G.preisNein = 0; G.preisStand = { ...teile(), n: pisten() }; G.preisTafel(); };
  G.billettPack = () => ({ p: G.billett, t: G.pisTage, nein: G.preisNein, s: G.preisStand });
  G.billettLaden = sv => { const b = sv?.billett; G.pisTage = b?.t || (sv ? [clamp(sv.netz?.length || 1, 1, 14)] : []); G.preisNein = b?.nein || 0; G.preisStand = b?.s || null; G.billett = b?.p ?? (sv ? Math.round(ALT[G.stage - 1] * (sv.preis || 1)) : G.wert()); if (!sv) G.preisStand = { ...teile(), n: 1 }; };

  // Der Reihe nach: billiger lockt etwas mehr Leute, teurer schreckt stark ab. Ein guter Ruf verzeiht einen etwas höheren Preis
  G.nachfrage = (p = G.preis) => clamp(p < 1 ? p ** -.45 : p ** -(1.9 - .14 * G.rep), .35, 1.4);

  // ---------- Gezählte und sichtbare Gäste
  const SICHT = [75, 110, 145, 170]; // so viele Leute sieht man höchstens an einem Tag, sonst wird es zu voll. Bezahlt wird für alle (G.kopf)
  G.sichtbar = n => { const v = Math.min(n, SICHT[G.stage - 1], G.low ? 140 : 170); return [Math.round(v), Math.max(1, n / Math.max(1, v))]; };
  // Bessere Bahnen und grosse Gebäude ziehen mehr Leute an
  G.ausbauFaktor = () => 1 + (G.kindOf(0) === 'buegel' ? .04 : 0) + (G.up.lift1 && G.kindOf(1) === 'buegel' ? .04 : 0) + (G.up.lift2 && G.kindOf(2) === 'sessel4' ? .14 : 0) + (G.up.kasse4 ? .08 : 0) + (G.up.lodge ? .08 : 0);
  // Am Kiosk stehen bei weniger Figuren weniger Leute an, darum zählt ein Gast dort nicht ganz so viel wie an der Kasse. So bleiben die Einnahmen gleich
  G.kioskKopf = () => { const n = G.want || 1, a = Math.max(1, n / Math.min(n, [75, 150, 230, 320][G.stage - 1], G.low ? 210 : 320)); return (a + .3 * Math.max(0, G.kopf - a)) * (G.stage > 2 ? 1.25 : 1); }; // wer ansteht, ist weniger am Kiosk
  G.gaesteDa = () => Math.round(G.guests.length * G.kopf);

  // ---------- Vorschlag vor dem Tagesstart
  const NAME = k => k[0] === 'l' && k.length === 2 ? G.KIND[G.kindOf(+k[1])].n + (k === 'l1' ? ' oben' : '') : EXTRA.find(e => e[0] === k)?.[1];
  G.preisVorschlag = () => { if (G.frei) return null; const neu = G.wert(), alt = G.billett, d = neu - alt; if (Math.abs(d) < 2 || Math.abs(d) < alt * .06 || d < 0 && alt < neu * 1.12 || G.preisNein && Math.abs(neu - G.preisNein) < 2) return null;
    const T = teile(), S = G.preisStand || {}, n = pisten(), g = []; if (G.preisStand) for (const k in T) if (k !== 'p' && T[k] > (S[k] || 0)) g.push([NAME(k), T[k] - (S[k] || 0)]); { const a = T.p - (S.p || 0), m = n - (S.n || 1); if (a > 0 && G.preisStand) g.push([S.p === undefined || m <= 0 ? `${n} Pisten` : m === 1 ? 'Eine neue Piste' : `${m} neue Pisten`, a]); }
    return { neu, alt, n, g: d > 0 ? g.sort((a, b) => b[1] - a[1]).slice(0, 4) : [] }; };
  const ein = p => { const a = G.billett; G.billett = p; const v = G.vorschau(false).bill; G.billett = a; return v; };
  G.preisfrage = weiter => { if (G.day === 1 && !G.frei) G.preisFair(); /* am ersten Tag stimmt der Preis von selbst */ const v = G.preisVorschlag(); if (!v) return weiter(); const rauf = v.neu > v.alt, mehr = Math.round((ein(v.neu) - ein(v.alt)) / 10) * 10, zahl = x => x % 1 ? x.toFixed(2) : x + '.–';
    G.freeze = true; ui.panel('preisf', `${ui.fbild('kasse' + (G.up.kasse4 ? 4 : G.up.kasse3 ? 3 : G.up.kasse2 ? 2 : 1))}<div class="ftext"><h2>${rauf ? 'Dein Berg ist mehr wert' : 'Weniger offen als sonst'}</h2><p>${rauf ? 'Es gibt mehr zu erleben. Dafür zahlen die Gäste gerne mehr.' : `Heute sind es noch ${v.n} Pisten. Zu teuer verärgert die Gäste.`}</p><div class="pf"><span><small>Tageskarte</small>${v.alt}.–</span><i>›</i><strong><small>Vorschlag</small>${v.neu}.–</strong></div>${v.g.length ? `<ul>${v.g.map(([n, x]) => `<li>${n}<b>+${zahl(x)}</b></li>`).join('')}</ul>` : ''}${rauf && mehr > 0 ? `<p class="plus">Bringt heute etwa <b>${G.chf(mehr)}</b> mehr.</p>` : ''}<div class="zeile"><button class="main" data-pf>Auf ${v.neu}.– ${rauf ? 'erhöhen' : 'senken'}</button><button class="zw" data-pb>Bei ${v.alt}.– bleiben</button></div></div>`);
    $('panel').onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('pf' in b.dataset) { G.preisFair(); G.audio.coin(); } else { G.preisNein = v.neu; G.audio.click(); } ui.close(); weiter(); }; };

  // ---------- Tagesstart: zuerst der Preis, dann die Gäste
  const o0 = G.openDay; G.openDay = () => { G.pisTage = [...G.pisTage, offen()].slice(-3); o0(); };
  // Im Büro: fairer Preis und woraus er besteht
  G.preisFairText = () => { const w = G.wert(); return G.frei ? '' : `<p class="fair">${G.billett === w ? 'Das ist der faire Preis.' : `Fair wären <b>${w}.–</b> <button data-pf>Übernehmen</button>`}</p>`; };
  G.preisText = () => { const w = G.wert(), T = teile(), l = Object.keys(T).filter(k => /^l\d$/.test(k)).reduce((a, k) => a + T[k], 0), r = x => Math.round(x); return `<p class="aus">Fairer Preis ${w}.–: Lifte ${l}, ${pisten()} ${pisten() === 1 ? 'Piste' : 'Pisten'} ${r(T.p)}, Extras ${w - l - r(T.p)}. Jede neue Piste und jeder Lift macht deinen Berg mehr wert.</p>`; };
}
