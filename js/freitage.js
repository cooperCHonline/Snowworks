// Freie Tage (Wunsch von Cooper): alle 2 bis 4 Tage hat ein Team frei, selten zwei gleichzeitig. Am Abend vorher steht es auf der Feierabend-Seite, am Tag selber in den Aufgaben, und du übernimmst die Arbeit.
// Technik: Die Gruppe fehlt den ganzen Tag bis zum Schlafengehen. Ihre Zahl liegt so lange in «weg» und G.staff[id] steht auf 0. So kommen alle Aufgaben von selbst wieder zu dir, und für den Tag fällt kein Lohn an.
{
  const ui = G.ui, ARBEIT = { technik: 'Lifte einstellen und Störungen beheben', patrouille: 'Verletzte holen und die Schlusskontrolle', fahrer: 'am Abend die Pisten präparieren', beizer: 'den Kiosk bedienen' };
  const neu = () => ({ tag: 0, heute: [], morgen: null, naechst: 0, letzt: '' }), und = L => L.length < 2 ? L[0] || '' : `${L.slice(0, -1).join(', ')} und ${L.at(-1)}`; let F = neu(), weg = {}, gesagt = 0, wt = 0;
  const aus = () => !!(G.frei || G.koopEv || G.besuch), zahl = id => G.team(id) || Math.min(weg[id] || 0, G.TEAM[id].length), namen = ids => ids.flatMap(id => G.TEAM[id].slice(0, zahl(id)));
  // Der Kiosk nur, solange man ihn alleine schafft
  const moeglich = () => ['technik', 'patrouille', 'fahrer', 'beizer'].filter(id => zahl(id) > 0 && (id !== 'fahrer' || G.up.cat) && (id !== 'beizer' || G.kioskStufe() < 3 && !G.up.gipfel));
  const zurueck = () => { for (const id in weg) if (!G.staff[id]) G.staff[id] = weg[id]; weg = {}; }, anwenden = () => { weg = {}; if (aus()) return; for (const id of F.heute) { const n = G.team(id); if (n) { weg[id] = n; G.staff[id] = 0; } } };
  const planen = () => { F.morgen = null; if (aus()) return; const m = G.day + 1, K = moeglich(); if (!K.length) { F.naechst = 0; return; } if (!F.naechst) F.naechst = m + 1 + Math.floor(Math.random() * 2); if (m < F.naechst || G.auftraege?.morgen) return; /* vor einem grossen Ereignis bleiben alle da */
    const A = K.length > 1 ? K.filter(k => k !== F.letzt) : K, a = A[Math.random() * A.length | 0], R = K.filter(k => k !== a), L = [a]; if (R.length > 1 && Math.random() < .25) L.push(R[Math.random() * R.length | 0]); F.morgen = { tag: m, ids: L }; F.letzt = a; F.naechst = m + 2 + Math.floor(Math.random() * 3); };
  const satz = (ids, wann) => { const N = namen(ids); return N.length ? `${wann} ${N.length > 1 ? 'haben' : 'hat'} ${und(N)} frei` : ''; }, arbeit = ids => `Du übernimmst: ${ids.map(id => ARBEIT[id]).join(', ')}.`, kommt = () => F.morgen?.tag === G.day + 1 ? F.morgen.ids.filter(id => zahl(id)) : [];
  G.freitage = { get F() { return F; }, heute: id => !!weg[id], planen,
    // Am Morgen vor allem andern (game.js, morning): Wer gestern frei hatte, ist wieder da, und wer heute frei hat, fehlt
    wechsel() { zurueck(); if (F.tag !== G.day) { F.heute = F.morgen?.tag === G.day ? F.morgen.ids : []; F.tag = G.day; F.morgen = null; } anwenden(); },
    personal: () => ({ ...G.staff, ...weg }), pack: () => ({ ...F }), load(o) { weg = {}; gesagt = 0; F = Object.assign(neu(), o || {}); F.heute = (F.heute || []).filter(id => ARBEIT[id]); if (F.morgen) F.morgen.ids = (F.morgen.ids || []).filter(id => ARBEIT[id]); },
    // Zeile auf der Feierabend-Seite
    abend() { const ids = kommt(); if (!ids.length) return ''; return `<div class="sti fri"><span>${namen(ids).slice(0, 3).map(n => G.kopfBild(n, 44)).join('')}</span><p><b>${satz(ids, 'Morgen')}</b>${arbeit(ids)}</p></div>`; } };
  { const t0 = G.tagesende; G.tagesende = (...a) => { t0(...a); planen(); }; }
  { const k0 = G.kioskTeam; G.kioskTeam = () => { k0(); if (weg.beizer) { weg.beizer = G.staff.beizer; G.staff.beizer = 0; } }; }
  { const b0 = G.buy; G.buy = (s, dir) => { if (s?.w && weg[s.id]) { G.toast(`${und(namen([s.id]))} ${namen([s.id]).length > 1 ? 'haben' : 'hat'} heute frei. Morgen kannst du das Team wieder ändern.`); return; } return b0(s, dir); }; }
  { const h0 = G.helferText; G.helferText = s => weg[s.id] ? `${satz([s.id], 'Heute')}, du machst es selber` : h0(s); }
  // In den Aufgaben: wer heute fehlt und was du dafür tust, am Abend auch wer morgen fehlt
  { const l0 = ui.list; ui.list = (...a) => { const L = l0.apply(ui, a); if (aus() || G.title) return L; const abend = G.phase === 'abend', H = Object.keys(weg).filter(id => !abend || id === 'fahrer'); L.unshift(...H.map(id => [`${satz([id], 'Heute')}. Du übernimmst: ${ARBEIT[id]}`, null, 'fri'])); if (abend) { const m = satz(kommt(), 'Morgen'); if (m) L.push([m, null, 'fri']); } return L; }; }
  // Am Morgen einmal sagen
  { const m0 = G.morgenTick; G.morgenTick = dt => { m0(dt); if (gesagt === G.day || G.title || G.fast || ui.open || (wt += dt) < 2.5) return; wt = 0; gesagt = G.day; const ids = Object.keys(weg); if (ids.length) G.toast(`${satz(ids, 'Heute')}. ${arbeit(ids)}`); }; }
  const css = document.createElement('style'); css.textContent = '#fab .fri>span{flex:none;display:flex}#fab .fri .kopf{width:44px;height:44px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 2px #0b1728}#fab .fri .kopf+.kopf{margin-left:-14px}#tasks li.fri{color:#ffc933}'; document.head.append(css);
}
