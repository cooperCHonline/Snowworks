// Feierabend: links dein Tag (Gäste, Einnahmen, Gründe), rechts der Berater: Was macht jetzt Sinn, worauf sparst du, und ab wann lohnt sich ein Helfer?
{
  const ui = G.ui, $ = i => document.getElementById(i), SHOP = G.SHOP, M = G.menueTeile, S = G.strategie, { clamp } = G, von = id => SHOP.find(s => s.id === id), alt = ui.summary;
  const chf = v => (v < 0 ? '−' : '') + G.chf(Math.abs(Math.round(v))), mehr = v => `${v > 0 ? '+' : v < 0 ? '−' : '±'}${Math.abs(v)}`, r10 = v => Math.round(v / 10) * 10, tage = n => n <= 1 ? 'morgen Abend' : `etwa ${n} Tage`;
  const t0 = G.tagesende; G.tagesende = (...a) => { t0(...a); const v = G.verlauf.at(-1); if (v) v.f = Math.round(G.stat.foerd || 0); };
  // Gewinn an einem gewöhnlichen Tag: Schnitt der letzten drei Tage ohne Fördergeld
  const schnitt = () => { const V = G.verlauf.slice(-3); return V.length ? V.reduce((a, v) => a + v.e - v.a - (v.f || 0), 0) / V.length : 0; };
  const heisst = s => s.site === 1 ? `Verlängerung mit ${s.n}` : s.site === 0 ? `${s.n} am alten Platz` : s.n; // «Tellerlift» gibt es zweimal
  const kaufbar = s => s && !s.w && !G.has(s) && !M.bedarf(s);

  // ---------- Helfer: Ein Lohn bis zu einem Viertel vom Gewinn ist gut tragbar. Vorher sagt der Berater, ab wann es so weit ist
  const TEIL = .25, HILFT = { technik: ['Reto', 'macht am Morgen den Kontrollgang und repariert Störungen', 'Kontrollgang und Störungen machst du noch selber'], patrouille: ['Nina', 'holt Verletzte vom Berg und macht am Abend die Schlusskontrolle', 'Verletzte holst du noch selber ab'], fahrer: ['Sepp', 'präpariert in der Nacht deine Pisten, am Morgen ist alles frisch', 'Die Pisten fährst du noch selber'] };
  const helfer = () => { const g = schnitt(), o = []; for (const id of ['technik', 'patrouille', 'fahrer']) { const s = von(id), [wer, was, selber] = HILFT[id], da = G.team(id), q = M.bedarf(s), ab = r10(s.w / TEIL); o.push({ id, s, wer, was, selber, da, q, ab, geht: !da && !q && g >= ab, teil: g > 0 ? s.w / g : 9 }); } return o; };

  // ---------- Vorschläge sammeln: Zweck, Grund und wie dringend. Ein Vorschlag je Zweck
  const wirkung = q => { const n = Math.round(q.n), g = r10(q.g), T = []; if (n >= 1) T.push(`${n} ${n === 1 ? 'Gast' : 'Gäste'}`); if (g >= 10) T.push(G.chf(g)); return T.length ? `Bringt etwa ${T.join(' und ')} mehr am Tag.` : ''; };
  const satz = t => /[.!?]$/.test(t) ? t : t + '.';
  const vorschlaege = () => {
    const o = [], P = S.potenzial(), E = S.engpass(), T = Object.fromEntries(G.themen().map(t => [t[0], t[2]])), schwach = k => T[k] != null && T[k] < .45, wirk = s => { const q = P.L.find(q => q.s === s); return q ? ' ' + wirkung(q) : ''; }, add = (zweck, titel, s, grund, w) => { if (kaufbar(s)) o.push({ zweck, titel, s, grund: grund.trim(), w, p: G.price(s), g: P.L.find(q => q.s === s)?.g || 0 }); };
    // Engpässe von heute
    const TITEL = { Kasse: 'Weniger Stau an der Kasse', Lifte: 'Weniger Anstehen am Lift', Kiosk: 'Weniger Stau am Kiosk' };
    for (const e of E.L) if (e.da && e.v >= .65 && TITEL[e.n]) add(e.n, TITEL[e.n], e.s, satz(e.t) + wirk(e.s), 60 + 40 * Math.min(1.5, e.v));
    if (G.day > 1) { const mot = G.lifts.map((l, i) => l.owned ? von('motor' + i) : null).find(kaufbar); add('Lifte', 'Den Lift schneller machen', mot, `Damit fährt er 45 % schneller.${mot ? wirk(mot) : ''}`, schwach('warten') ? 84 : 46); }
    // Arbeit sparen
    add('Pflügen', 'Am Morgen schneller fertig', von('walze'), 'Mehr als doppelt so breit wie deine Schaufel. Zweimal fahren, und die Piste ist gemacht.', 88);
    add('Pflügen', 'Pisten schneller präparieren', von('cat'), 'Für zwei Lifte lohnt sich ein richtiges Pistenfahrzeug. Danach kann Sepp für dich fahren.', schwach('piste') ? 86 : 64);
    if (schwach('piste')) add('Pisten', 'Die Pisten halten länger', kaufbar(von('pak_cat')) ? von('pak_cat') : von('kanonen'), 'Heute waren viele mit der Piste nicht zufrieden.', 68);
    if (schwach('sicher')) add('Sicherheit', 'Sicherer für deine Gäste', kaufbar(von('pak_sicher')) ? von('pak_sicher') : von('ambulanz'), 'Heute fühlten sich nicht alle Gäste sicher.', 72);
    if (schwach('spass')) add('Spass', 'Mehr erleben am Berg', von('park'), 'Heute war den Gästen zu wenig los.', 66);
    // Was sich am schnellsten bezahlt macht
    const NAME = s => s.g === 'Kiosk' || s.g === 'Karte vom Kiosk' ? ['Kiosk', 'Mehr Einnahmen am Kiosk'] : s.site !== undefined ? s.site && !G.up['lift' + s.site] ? ['Berg', 'Den Berg vergrössern'] : ['Lifte', 'Den Lift ausbauen'] : s.g === 'Kasse' ? ['Kasse', 'Die Kasse ausbauen'] : s.g === 'Antrieb' ? ['Lifte', 'Den Lift schneller machen'] : s.g === 'Kinderland' ? ['Familien', 'Familien anlocken'] : ['Gäste', 'Mehr Gäste anlocken'];
    for (const q of P.L) { const [z, t] = NAME(q.s), a = q.s; add(z, t, a, `${a.site && z === 'Berg' ? 'Ein neuer Lift ist der grösste Schritt. ' : ''}${wirkung(q)}${q.zeit < 60 ? ` Bezahlt sich in ${q.zeit === 1 ? 'einem Tag' : q.zeit + ' Tagen'}.` : ''}`, z === 'Berg' ? 90 : 62 - Math.min(40, q.zeit * 1.5)); }
    return { L: o.sort((a, b) => b.w - a.w), P, E, T };
  };
  // Kostet nichts: Billettpreis und Pisten
  const gratis = V => { const w = G.wert(), b = G.billett, e = V.E.L.find(q => q.n === 'Pisten'); if (b < w) return { titel: 'Billett ist zu günstig', grund: `Du verlangst ${G.chf(b)}. Für dein Gebiet sind ${G.chf(w)} angemessen.`, preis: w }; if (b > w && V.T.preis != null && V.T.preis < .45) return { titel: 'Billett ist zu teuer', grund: `Du verlangst ${G.chf(b)}. Mit ${G.chf(w)} sind die Gäste zufriedener.`, preis: w }; if (e?.da && e.v >= .8) return { titel: 'Piste verbreitern', grund: 'Am vollsten Moment war es eng. Zieh morgen eine Spur daneben.' }; if (V.T.piste != null && V.T.piste < .45) return { titel: 'Piste frisch halten', grund: 'Viele fanden die Piste zerfahren. Spure morgen die ganze Breite.' }; return null; };
  const waehle = () => {
    const V = vorschlaege(), g = Math.max(1, schnitt()), H = helfer(), da = new Set(), jetzt = [];
    // Nur empfehlen, was das Sparen nicht ausbremst: neuer Lift, kleine Beträge, Arbeitsersparnis im Rahmen, oder in zehn Tagen wieder verdient
    const lohnt = v => v.zweck === 'Berg' || v.p <= g * 1.5 || v.zweck === 'Pflügen' && v.p <= g * 6 || v.g > 0 && v.p / v.g <= 10;
    for (const v of V.L) { if (v.p > G.cash || jetzt.length > 1 || da.has(v.zweck) || !lohnt(v)) continue; da.add(v.zweck); jetzt.push(v); }
    // Sparziele: der nächste Lift zuerst, wenn er in Reichweite ist. Sonst etwas, das früher geht
    const Z = [], zd = new Set(); for (const v of V.L) { if (v.p <= G.cash || zd.has(v.s.id) || !lohnt(v) && v.s.id !== G.sparziel) continue; zd.add(v.s.id); Z.push({ ...v, tage: Math.max(1, Math.ceil((v.p - G.cash) / g)) }); }
    const berg = Z.filter(z => z.zweck === 'Berg').sort((a, b) => a.p - b.p), rest = Z.filter(z => z.zweck !== 'Berg').sort((a, b) => a.tage - b.tage || b.w - a.w), R = [...berg.filter(z => z.tage <= 12), ...rest.filter(z => z.tage <= 12).slice(0, 4), ...berg.filter(z => z.tage > 12).slice(0, 1), ...rest.filter(z => z.tage > 12).slice(0, 1)];
    let ziel = Z.find(z => z.s.id === G.sparziel); const w = von(G.sparziel), erreicht = !ziel && w && kaufbar(w) && G.price(w) <= G.cash ? w : null; if (!ziel && !erreicht) { ziel = R[0] || null; G.sparziel = ziel?.s.id || null; }
    if (erreicht) { const v = V.L.find(q => q.s === w) || { zweck: 'Ziel', s: w, grund: w.d, p: G.price(w) }, i = jetzt.findIndex(q => q.s === w || q.zweck === v.zweck); if (i >= 0) jetzt.splice(i, 1); jetzt.unshift({ ...v, titel: 'Sparziel erreicht!', erreicht: 1 }); jetzt.length = Math.min(2, jetzt.length); }
    return { V, g, H, jetzt, ziel, R, gr: gratis(V) };
  };
  G.berater = { waehle, vorschlaege, helfer, schnitt };

  // ---------- Dein Tag in einem Satz
  const urteil = (s, B, net) => { const V = G.verlauf, vor = V.slice(0, -1), n = s.gaeste, l = (s.av - 1) / 4; if (!n) return 'Heute war niemand da.'; if (vor.length > 1 && n > Math.max(...vor.map(v => v.g))) return 'Rekord! So viele Gäste hattest du noch nie.'; if (net < 0) return 'Heute hast du mehr ausgegeben als verdient.'; if (l > .7) return 'Ein super Tag, die Gäste sind begeistert.'; if (l > .5) return 'Ein guter Tag am Berg.'; return 'Ein schwieriger Tag, viele waren unzufrieden.'; };
  const bild = s => { const p = s.pic || s.id, u = G.katalog?.[p] || G.pics[p]; return `<img alt="" data-pic="${p}" ${u ? `src="${u}"` : ''}>`; };
  const zeile = (n, k, v, mx, c) => `<div class="z ${c || ''}"><span>${n}${k ? `<small>${k}</small>` : ''}</span><i style="--w:${mx ? Math.max(2, Math.round(Math.abs(v) / mx * 100)) : 0}%"></i><b>${chf(v)}</b></div>`;
  const neu = () => {
    G.freeze = true; const s = G.stat, B = s.bilanz || G.bilanz(), v = G.vorschau(true), W = waehle(), { jetzt, ziel, H, gr, g } = W, gest = G.verlauf.length > 1 ? G.verlauf.at(-2) : null;
    const ein = [['Billette', '', s.bill], ['Kiosk', s.portionen ? `${s.portionen} Bestellungen` : '', s.kiosk], ['Trinkgeld und Bonus', '', s.tip], ['Gipfelbeiz', '', s.beiz], ['Förderung', '', s.foerd || 0]].filter((e, i) => !i || e[2] > 0), sum = ein.reduce((a, e) => a + e[2], 0), bau = s.lohnBau ?? 0, aus = [['Strom und Unterhalt', '', s.kosten], ['Personal in den Bauten', '', bau], ['Deine Helfer', '', s.lohn - bau]].filter((e, i) => !i || e[2] > 0), raus = s.kosten + s.lohn, net = sum - raus, mx = Math.max(sum, 1), bu = G.buch?.tag === G.day + 1 ? G.buch : null, GR = G.GRUND;
    const nr = (t, w, k, c = '') => `<div class="${c}"><span>${t}</span><strong>${w}</strong><small>${k}</small></div>`, dg = gest ? s.gaeste - gest.g : 0;
    const gut = B.gr.filter(e => e[1])[0], sl = B.gr.filter(e => !e[1])[0], grund = (e, t, c) => e ? `<p class="${c}"><b>${t}</b>${GR[e[0]][0]}, ${GR[e[0]][e[1] ? 1 : 2]}</p>` : '';
    const karte = q => `<article class="${q.erreicht ? 'ok' : ''}">${bild(q.s)}<div><h4>${q.titel}</h4><p><b>${heisst(q.s)}.</b> ${q.grund}</p></div><button data-z="${q.s.id}"><b>${G.chf(q.p)}</b><small>Ansehen</small></button></article>`;
    const hk = h => `<article>${bild(h.s)}<div><h4>${h.wer} anstellen lohnt sich jetzt</h4><p>${h.wer} ${h.was}. Das kostet ${Math.max(1, Math.round(h.teil * 100))} % von deinem Gewinn.</p></div><button data-h="${h.id}"><b>${G.chf(h.s.w)}</b><small>pro Tag anstellen</small></button></article>`;
    const hj = H.filter(h => h.geht).sort((a, b) => (b.id === 'technik') * (G.broke ? 1 : .5) - (a.id === 'technik') * (G.broke ? 1 : .5) || a.teil - b.teil)[0], grK = gr ? `<article class="gr"><i>Gratis</i><div><h4>${gr.titel}</h4><p>${gr.grund}</p></div>${gr.preis ? `<button data-p><b>${G.chf(gr.preis)}</b><small>Preis setzen</small></button>` : ''}</article>` : '';
    const stand = H.map(h => h === hj ? '' : h.da ? `<li class="da"><b>${h.wer}</b>hilft dir schon</li>` : h.q ? `<li><b>${h.wer}</b>später, zuerst ${h.q}</li>` : h.geht ? `<li class="ja"><b>${h.wer}</b>lohnt sich auch<button data-h="${h.id}">${G.chf(h.s.w)} pro Tag</button></li>` : `<li><b>${h.wer}</b>lohnt sich ab ${G.chf(h.ab)} Gewinn am Tag</li>`).join('');
    const K = [...jetzt.map(karte)]; if (hj) K.splice(jetzt[0]?.w >= 88 || jetzt[0]?.erreicht ? 1 : 0, 0, hk(hj)); if (grK) K.push(grK);
    const AL = G.abend?.liste() || [], abendT = AL.length ? `<h3>Heute Abend noch möglich</h3><ul class="hst abe">${AL.map(e => `<li class="${e.ok ? 'da' : ''}"><b>${e.n}</b>${e.ok ? 'erledigt' : `bringt ${G.chf(e.geld)}`}</li>`).join('')}</ul>` : '';
    ui.panel('sum', `<div id="fab"><header><div><h2>Feierabend, Tag ${G.day}</h2><p>${urteil(s, B, net)}</p></div><button class="main" data-x>Weiter</button></header>
      <div class="sp2"><section class="tag"><div class="nr">${nr('Gäste', s.gaeste, gest ? dg ? `${mehr(dg)} als gestern` : 'gleich wie gestern' : 'dein erster Tag', dg < 0 ? 'm' : dg > 0 ? 'p' : '')}${nr('Einnahmen', chf(sum), s.gaeste ? `${chf(sum / s.gaeste)} pro Gast` : '')}${nr('Gewinn', chf(net), `du hast ${chf(G.cash)}`, net < 0 ? 'mm' : '')}</div>
        <div class="stim">${[[.95, B.wieder, 'kommen wieder'], [.5, B.viel, 'vielleicht'], [.04, B.bleibt, 'bleiben weg']].map(([l, n, t]) => `<div class="${n ? '' : 'leer'}">${G.gesicht(l, 26)}<b>${n}</b><span>${t}</span></div>`).join('')}</div><div class="wa">${grund(gut, 'Gut', 'g')}${grund(sl, 'Schlecht', 's')}</div>
        <div class="geldz"><h3>Das kam herein</h3>${ein.map(e => zeile(...e, mx)).join('')}<h3>Das ging hinaus</h3>${aus.map(e => zeile(e[0], e[1], -e[2], mx, 'r')).join('')}</div>
        <div class="morg">${M.wetter(v.wx, 34)}<p><b>Morgen, ${v.tag}: etwa ${v.n} Gäste</b><span>${B.lern ? 'Wer zufrieden ist, bringt Freunde mit.' : B.diff > 0 ? `${B.diff} mehr dank zufriedener Gäste` : B.diff < 0 ? `${-B.diff} weniger wegen verärgerter Gäste` : 'Gleich beliebt wie gestern'}</span></p></div>
        ${bu ? `<div class="morg bu2"><p><b>${bu.verein}</b><span>${bu.n} Leute wollen morgen kommen, zahlen ${chf(bu.zahlt)}</span></p>${bu.ja ? '<em>Zugesagt</em>' : '<button data-ja>Ja</button><button data-nein>Nein</button>'}</div>` : ''}${abendT}</section>
      <section class="rat"><h3>Das macht jetzt Sinn</h3>${K.length ? K.slice(0, 4).join('') : '<p class="nix2">Im Moment kannst du nichts Sinnvolles kaufen. Spar weiter.</p>'}
        ${ziel ? `<h3>Darauf sparst du</h3><div class="zielk">${bild(ziel.s)}<div><h4>${heisst(ziel.s)}</h4><p>${ziel.grund}</p><i style="--w:${Math.round(clamp(G.cash / ziel.p, 0, 1) * 100)}%"></i><p class="zl"><b>${chf(G.cash)} von ${chf(ziel.p)}</b><span>${ziel.tage > 60 ? 'ein langes Ziel' : `noch ${tage(ziel.tage)}`}</span></p></div>${W.R.length > 1 ? '<button data-anders>Anderes Ziel</button>' : ''}</div>` : ''}
        ${stand ? `<h3>Helfer</h3><ul class="hst">${stand}</ul>` : ''}</section></div></div>`);
    $('panel').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset, nochmal = () => { const y = roll(); neu(); roll(y); };
      if ('x' in d) { G.audio.click(); G.save(); return ui.close(); } if ('ja' in d) { G.buch.ja = true; G.audio.done(); G.save(); return nochmal(); } if ('nein' in d) { G.buch = null; G.audio.click(); G.save(); return nochmal(); }
      if (d.h) { G.buy(von(d.h), 1); G.audio.done(); G.toast(`${HILFT[d.h][0]} fängt morgen an und ${HILFT[d.h][1]}.`, 'good'); G.save(); ui.top(); return nochmal(); }
      if ('p' in d) { G.preisFair(); G.audio.coin(); G.save(); return nochmal(); }
      if ('anders' in d) { const i = W.R.findIndex(z => z.s.id === G.sparziel); G.sparziel = W.R[(i + 1) % W.R.length].s.id; G.audio.click(); G.save(); return nochmal(); }
      if (d.z) { G.audio.click(); ansehen(d.z); } };
  };
  const roll = y => { const p = $('panel'); if (y !== undefined) p.scrollTop = y; return p.scrollTop; };
  ui.summary = () => G.frei ? alt.call(ui) : neu();

  // ---------- Ins Baumenü und wieder zurück: Nach dem Kauf (und dem kurzen Film) rechnet der Berater neu
  let warte = false; const zu0 = ui.close; ui.close = (...a) => { const bau = ui.open === 'shop'; zu0.apply(ui, a); if (!warte || !bau) return; const schau = () => { if (!warte) return; if (G.phase !== 'abend' || G.title) { warte = false; return; } if (G.film?.an() || ui.open) return void setTimeout(schau, 150); warte = false; neu(); }; setTimeout(schau, 60); };
  const ansehen = id => { warte = true; const f = document.createElement('button'); f.dataset.z = id; const el = $('bau'); ui.shop('Lifte'); f.hidden = true; el.append(f); f.click(); f.remove(); };

  // ---------- Das Sparziel bleibt am nächsten Tag in der Aufgabenliste stehen
  const l0 = ui.list; ui.list = (...a) => { const L = l0.apply(ui, a), s = !G.frei && G.sparziel && von(G.sparziel); if (s && kaufbar(s) && !G.schluss) { const p = G.price(s), f = p - G.cash; L.push([f > 0 ? `Sparziel ${heisst(s)}: noch ${G.chf(f)}` : `Sparziel erreicht: ${heisst(s)}`, null]); } return L; };
}
