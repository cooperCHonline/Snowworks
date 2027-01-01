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
  const helfer = () => { const g = schnitt(), o = []; for (const id of ['technik', 'patrouille', 'fahrer']) { const s = von(id), [wer, was, selber] = HILFT[id], da = G.team(id) || G.freitage?.heute(id), q = M.bedarf(s), ab = r10(s.w / TEIL); o.push({ id, s, wer, was, selber, da, q, ab, geht: !da && !q && g >= ab, teil: g > 0 ? s.w / g : 9 }); } return o; };

  // ---------- Vorschläge sammeln: Zweck, Grund und wie dringend. Ein Vorschlag je Zweck
  const wirkung = q => { const n = Math.round(q.n), g = r10(q.g), T = []; if (n >= 1) T.push(`${n} ${n === 1 ? 'Gast' : 'Gäste'}`); if (g >= 10) T.push(G.chf(g)); return T.length ? `Bringt etwa ${T.join(' und ')} mehr am Tag.` : ''; };
  const satz = t => /[.!?]$/.test(t) ? t : t + '.';
  const vorschlaege = () => {
    const o = [], P = S.potenzial(), E = S.engpass(), T = Object.fromEntries(G.themen().map(t => [t[0], t[2]])), schwach = k => T[k] != null && T[k] < .45, wirk = s => { const q = P.L.find(q => q.s === s); return q ? ' ' + wirkung(q) : ''; }, add = (zweck, titel, s, grund, w) => { if (kaufbar(s)) o.push({ zweck, titel, s, grund: grund.trim(), w, p: G.price(s), g: P.L.find(q => q.s === s)?.g || 0 }); };
    // Engpässe von heute
    const TITEL = { Kasse: 'Weniger Stau an der Kasse', Lifte: 'Weniger Anstehen am Lift', Kiosk: 'Weniger Stau am Kiosk' };
    for (const e of E.L) if (e.da && e.v >= .65 && TITEL[e.n]) add(e.n, TITEL[e.n], e.s, (e.n === 'Kasse' ? `Heute warteten Gäste bis zu ${e.t.match(/\d+/)?.[0]} Sekunden auf ihr Billett.` : e.n === 'Kiosk' ? `Heute standen ${e.t.replace(/ in der Schlange.*/, '').replace('Bis ', 'bis zu ')} am Kiosk an.` : satz(e.t)) + wirk(e.s), 60 + 40 * Math.min(1.5, e.v));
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
    G.sparziel = null; let ziel = null; const w = null, erreicht = !ziel && w && kaufbar(w) && G.price(w) <= G.cash ? w : null; if (!ziel && !erreicht) { ziel = R[0] || null; }
    if (erreicht) { const v = V.L.find(q => q.s === w) || { zweck: 'Ziel', s: w, grund: w.d, p: G.price(w) }, i = jetzt.findIndex(q => q.s === w || q.zweck === v.zweck); if (i >= 0) jetzt.splice(i, 1); jetzt.unshift({ ...v, titel: 'Sparziel erreicht!', erreicht: 1 }); jetzt.length = Math.min(2, jetzt.length); }
    return { V, g, H, jetzt, ziel, R, gr: gratis(V) };
  };
  G.berater = { waehle, vorschlaege, helfer, schnitt };

  // ---------- Dein Tag in einem Satz
  const urteil = (s, B, net) => { const V = G.verlauf, vor = V.slice(0, -1), n = s.gaeste, l = (s.av - 1) / 4; if (!n) return 'Heute war niemand da.'; if (vor.length > 1 && n > Math.max(...vor.map(v => v.g))) return 'Rekord! So viele Gäste hattest du noch nie.'; if (net < 0) return 'Heute hast du mehr ausgegeben als verdient.'; if (l > .7) return 'Ein super Tag, die Gäste sind begeistert.'; if (l > .5) return 'Ein guter Tag am Berg.'; return 'Ein schwieriger Tag, viele waren unzufrieden.'; };
  const bild = s => { const p = s.pic || s.id, u = G.katalog?.[p] || G.pics[p]; return `<img alt="" data-pic="${p}" ${u ? `src="${u}"` : ''}>`; };
  // Wenig auf einmal (Wunsch von Cooper): links der Tag in drei Zahlen, einem Balken und einem Satz, rechts höchstens drei Tipps mit Erklärung. Einzelheiten stehen im Baumenü und unter «Finanzen»
  const tipp = (z, b, titel, unter, ok) => `<button class="tp${ok ? ' ok' : ''}" ${z}>${b}<span><b>${titel}</b><small>${unter}</small></span><i aria-hidden="true">›</i></button>`;
  // Was man bekommt (erster Satz aus dem Baumenü) und warum es sich lohnt
  const erklaer = q => { const d = (q.s.d || '').match(/^.*?[.!?](?=\s|$)/)?.[0] || ''; return q.s.g === 'Antrieb' ? `${q.grund} So stehen weniger Leute an, und es haben mehr Gäste Platz.` : q.grund.length > 95 || d.length > 95 ? q.grund : q.zweck === 'Kasse' || q.zweck === 'Kiosk' ? `${q.grund} ${d}` : `${d} ${q.grund}`; };
  // Alles gekauft? Der Berg läuft weiter: jeden Abend zwei andere Ideen, die nichts kosten
  const IDEEN = [['Neue Piste ziehen', 'Fahr mit dem Pflug eine neue Linie vom Ausstieg ins Tal. Mehr Pisten bringen Abwechslung, und die alten sind weniger voll.'], ['Pisten taufen', 'Gib deinen Pisten auf der Karte eigene Namen und Farben. Die Tafeln am Berg passen sich an.'], ['Funpark umbauen', 'Stell die Schanzen neu auf und probier eine längere Linie. Das mögen vor allem die Jungen.'], ['Aufträge sammeln', 'Mit jedem Auftrag bekommst du Sterne. Die Übersicht findest du im Menü unter «Aufträge».'], ['Rekord knacken', 'Frische Pisten und kurze Schlangen: So kommen morgen noch mehr Gäste.'], ['Selber Ski fahren', 'Nimm dir morgen Zeit für ein paar Abfahrten und schau, wo es noch holpert.']];
  const weiter = () => { const alles = !SHOP.some(q => !q.w && !q.base && !G.has(q) && !(q.site !== undefined && G.lifts[q.site].owned)); if (!alles) return '<p>Heute gibt es nichts, was sich lohnt. Spar weiter.</p>'; const L = IDEEN.filter(e => e[0] !== 'Funpark umbauen' || G.up.park), i = G.day * 2 % L.length; return [L[i], L[(i + 1) % L.length]].map(e => `<div class="tp id"><span><b>${e[0]}</b><small>${e[1]}</small></span></div>`).join(''); };
  const neu = () => {
    G.freeze = true; const s = G.stat, B = s.bilanz || G.bilanz(), W = waehle(), { jetzt, ziel, H, gr } = W, gest = G.verlauf.length > 1 ? G.verlauf.at(-2) : null, sum = s.bill + s.kiosk + s.tip + s.beiz + (s.foerd || 0), raus = s.kosten + s.lohn, net = sum - raus, bu = G.buch?.tag === G.day + 1 ? G.buch : null, dg = gest ? s.gaeste - gest.g : 0;
    const nr = (t, w, k, c = '') => `<div class="${c}"><span>${t}</span><strong>${w}</strong><small>${k}</small></div>`;
    // Woher das Geld kam: ein Balken mit höchstens drei Teilen
    const T = [['Billette', s.bill, 'a'], ['Kiosk', s.kiosk + s.beiz, 'b'], ['Übriges', s.tip + (s.foerd || 0), 'c']].filter(e => e[1] > 0);
    const sl = B.gr.find(e => !e[1]), gut = B.gr.find(e => e[1]), e = B.bleibt > 0 && sl || gut || sl, satzS = e ? `${e[1] ? 'Gut' : 'Gestört hat'}: ${['warten', 'spass', 'sicher'].includes(e[0]) ? '' : G.GRUND[e[0]][0] + ' '}${G.GRUND[e[0]][e[1] ? 1 : 2]}` : '', l = s.gaeste ? (s.av - 1) / 4 : .5;
    const hj = H.filter(h => h.geht).sort((a, b) => a.teil - b.teil)[0], K = jetzt.map(q => tipp(`data-z="${q.s.id}"`, bild(q.s), q.titel, `${erklaer(q)} <strong>${heisst(q.s)}, ${G.chf(q.p)}</strong>`));
    if (hj) K.splice(jetzt[0]?.w >= 88 || jetzt[0]?.erreicht ? 1 : 0, 0, tipp(`data-z="${hj.id}"`, bild(hj.s), `${hj.wer} anstellen`, `${hj.wer} ${hj.was}. Der Lohn ist nur ${Math.max(1, Math.round(hj.teil * 100))} % von deinem Gewinn. <strong>${G.chf(hj.s.w)} pro Tag</strong>`));
    if (gr && K.length < 3) K.push(gr.preis ? tipp('data-p', '<em>%</em>', gr.titel, `${gr.grund} Das kostet dich nichts.`) : `<div class="tp">${'<em>!</em>'}<span><b>${gr.titel}</b><small>${gr.grund}</small></span></div>`);
    if (!K.length && ziel) K.push(tipp(`data-z="${ziel.s.id}"`, bild(ziel.s), 'Jetzt lohnt sich Sparen', `${ziel.grund} Dir fehlen noch ${chf(ziel.p - G.cash)}. <strong>${heisst(ziel.s)}, ${G.chf(ziel.p)}</strong>`));
    const AL = (G.abend?.liste() || []).filter(q => !q.ok);
    { const st = G.saison?.tipp?.(); if (st) K.unshift(tipp('data-sa', st.bild, st.titel, st.text)); } // Vorwarnung vor vollen Tagen (saison.js)
    ui.panel('sum', `<div id="fab"><header><div><h2>Feierabend, Tag ${G.day}</h2><p>${urteil(s, B, net)}${G.saison?.abendZeile() ? ` <b class="sa">${G.saison.abendZeile()}</b>` : ''}</p></div><button class="main" data-x>Weiter</button></header>
      <div class="sp2"><section class="tag"><div class="nr">${nr('Gäste', s.gaeste, gest ? dg ? `${mehr(dg)} als gestern` : 'wie gestern' : '', dg < 0 ? 'm' : dg > 0 ? 'p' : '')}${nr('Einnahmen', chf(sum), '')}${nr('Gewinn', chf(net), `Ausgaben ${G.chf(raus)}`, net < 0 ? 'mm' : '')}</div>
        ${T.length ? `<div class="bal" aria-hidden="true">${T.map(q => `<i class="${q[2]}" style="flex:${Math.round(q[1])}"></i>`).join('')}</div><p class="leg3">${T.map(q => `<span class="${q[2]}">${q[0]} <b>${G.chf(q[1])}</b></span>`).join('')}</p>` : ''}
        ${s.gaeste ? `<div class="sti">${G.gesicht(l, 40)}<p><b>${B.wieder} von ${s.gaeste} kommen wieder</b>${satzS}</p></div>` : ''}
        ${bu ? `<div class="sti bu2"><p><b>${bu.verein} möchte morgen kommen</b>${bu.n} Leute, ${chf(bu.zahlt)}</p>${bu.ja ? '<em>Zugesagt</em>' : '<button data-ja>Ja</button><button data-nein>Nein</button>'}</div>` : ''}
        ${G.freitage?.abend() || ''}
        ${AL.length ? `<p class="abe"><b>Heute Abend noch möglich</b>${AL.map(q => q.n).join(', ')}</p>` : ''}</section>
      <section class="rat"><h3>Tipps</h3>${K.length ? K.slice(0, 3).join('') : weiter()}</section></div></div>`);
    $('panel').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset, nochmal = () => { const y = roll(); neu(); roll(y); };
      if ('x' in d) { G.audio.click(); G.save(); return ui.close(); } if ('ja' in d) { G.buch.ja = true; G.audio.done(); G.save(); return nochmal(); } if ('nein' in d) { G.buch = null; G.audio.click(); G.save(); return nochmal(); }
      if ('p' in d) { G.audio.click(); warte = true; return ui.shop('Finanzen'); }
      if (d.z) { G.audio.click(); ansehen(d.z); } };
  };
  const roll = y => { const p = $('panel'); if (y !== undefined) p.scrollTop = y; return p.scrollTop; };
  ui.summary = () => G.frei ? alt.call(ui) : neu();

  // ---------- Ins Baumenü und wieder zurück: Nach dem Kauf (und dem kurzen Film) rechnet der Berater neu
  let warte = false; const zu0 = ui.close; ui.close = (...a) => { const bau = ui.open === 'shop'; zu0.apply(ui, a); if (!warte || !bau) return; const schau = () => { if (!warte) return; if (G.phase !== 'abend' || G.title) { warte = false; return; } if (G.film?.an() || ui.open) return void setTimeout(schau, 150); warte = false; neu(); }; setTimeout(schau, 60); };
  const ansehen = id => { warte = true; const f = document.createElement('button'); f.dataset.z = id; const el = $('bau'); ui.shop('Lifte'); f.hidden = true; el.append(f); f.click(); f.remove(); };
}
