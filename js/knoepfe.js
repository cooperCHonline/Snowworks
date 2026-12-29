// Knöpfe unten: bei jedem Fahrzeug die gleichen festen Plätze, immer mit Symbol. Von links nach rechts:
// Inventar (R), an- und abkuppeln (X), wechseln (T: Anhänger, Pflugbreite, Auswurf), arbeiten (2: heben und senken, Schnecke, Pfosten), aussteigen (E). Das Tempo steht darüber.
// Was ein Knopf tut, bestimmen game.js, player.js und fraese.js. Hier kommen nur Platz, Symbol und kurzer Text dazu. Aussehen: css/knoepfe.css
{
  const $ = id => document.getElementById(id), ui = G.ui, b = document.body, dock = $('dock'), touch = matchMedia('(pointer:coarse)').matches;
  // f = Fläche in der Farbe vom Gerät, k = dicker Strich
  const Z = {
    piste: '<path d="M12 2.500v5"/><path class="f" d="M3.500 7.500h17v5h-17z"/><path d="M5.500 16v5M9.800 16v5M14.200 16v5M18.500 16v5"/>',
    liftspur: '<path d="M12 2.500v5M7.500 7.500h9"/><path class="f" d="M8.500 12h7l3 9.500h-13z"/><path d="M11 12l-1 9.500M13 12l1 9.500"/>',
    pfosten: '<path d="M3 21h18"/><path class="a k" d="M6.500 3.500V21M17.500 3.500V21"/><path d="M6.500 8c3 3.400 8 3.400 11 0"/>',
    tafeln: '<path class="f" d="M3.500 4h13.500l3.500 4-3.500 4H3.500z"/><path d="M11 12v9.500M7 21.500h8"/>',
    rettung: '<path class="f" d="M4 4.500h16v10H4z"/><path class="w" d="M12 6.500v6M9 9.500h6"/><path d="M7 14.500v4M17 14.500v4M2.500 18.500h16c1.700 0 3-1.200 3-2.800"/>',
    park: '<path class="f" d="M2.500 20.500c8 0 12.500-3.500 14.500-11.500h4.500v11.500z"/><path d="M4 11c1.500-4.300 4.500-6.500 8.500-7M9.500 2.500l3.500 1.400-2 3.200"/>',
    holen: '<path class="f" d="M7.500 9.500h13v7h-13z"/><path d="M2.500 16.500h5"/><circle cx="14" cy="18.500" r="2.200" class="p"/><path d="M14 2v5M11.500 4.500h5"/>',
    schmal: '<path class="f" d="M7.500 14.500h9V20h-9z"/><path d="M2 7h6.500M6 4.200 8.800 7 6 9.800M22 7h-6.500M18 4.200 15.200 7 18 9.800"/>',
    breit: '<path class="f" d="M2 14.500h20V20H2z"/><path d="M9.500 7H2.500M5.300 4.200 2.500 7l2.800 2.800M14.500 7h7M18.700 4.200 21.500 7l-2.800 2.800M7.500 14.500V20M16.500 14.500V20"/>',
    rechts: '<path class="f" d="M2.500 15.500h8v5.500h-8z"/><path d="M6.500 15.500V11c0-3.300 2.200-5.500 5.500-5.500h8.500M17 2l3.500 3.500L17 9"/>',
    links: '<path class="f" d="M13.500 15.500h8v5.500h-8z"/><path d="M17.500 15.500V11c0-3.300-2.200-5.500-5.500-5.500H3.500M7 2 3.500 5.500 7 9"/>',
    vorne: '<path class="f" d="M8 15.500h8v5.500H8z"/><path d="M12 15.500V3M8 6.800 12 2.800l4 4"/>',
    unten: '<path d="M12 2.500v9M8.300 8 12 11.800 15.700 8"/><path class="a k" d="M3.500 16h17"/><path d="M5.500 18.500v3M9.800 18.500v3M14.200 18.500v3M18.500 18.500v3"/>',
    oben: '<path class="a k" d="M3.500 14h17"/><path d="M12 11V2.500M8.300 6 12 2.200 15.700 6M2.500 21h19"/>',
    setzen: '<path class="a k" d="M5 3.500v10M12 3.500v10M19 3.500v10"/><path d="M4 19h15M15.700 15.700 19.200 19l-3.500 3.300"/>',
    schnecke: '<path d="M2 12h20"/><path class="a k" d="M5 5.500l3.500 13M10.300 5.500l3.500 13M15.600 5.500l3.500 13"/>',
    ab: '<g transform="rotate(-45 12 12)"><rect class="f" x="-2" y="8" width="10.500" height="8" rx="4"/><rect class="f" x="15.500" y="8" width="10.500" height="8" rx="4"/></g><path d="M7.500 3v3.200M3 7.500h3.200M16.500 21v-3.200M21 16.500h-3.200"/>',
    an: '<g transform="rotate(-45 12 12)"><rect class="f" x="-.5" y="8" width="14" height="8" rx="4"/><rect x="10.500" y="8" width="14" height="8" rx="4"/></g>',
    kiste: '<path class="f" d="M3.200 7.800 12 3.500l8.800 4.300v8.700L12 21l-8.800-4.500z"/><path d="M3.200 7.800 12 12.200l8.800-4.400M12 12.200V21"/>',
    raus: '<path d="M12.500 4H4.500v16h8"/><path class="k" d="M9.500 12H21M17 7.800 21.200 12 17 16.200"/>',
    rein: '<path d="M11.500 4h8v16h-8"/><path class="k" d="M2.500 12H14M10 7.800 14.200 12 10 16.200"/>',
    garage: '<path class="f" d="M2.500 10.500 12 3.500l9.500 7V21h-19z"/><path d="M7 21v-7h10v7M7 17.500h10"/>',
    ski: '<path class="k a" d="M3.500 21.500 13.300 5.700c.9-1.500 2.100-2.400 3.700-2.700M10.500 21.500 18.700 8.300c.7-1.200 1.700-1.900 3-2.200"/><path d="M3 3.500 8 11.500M2.700 7l2.900-1.800"/>',
    werkzeug: '<path class="f" d="M20.700 7.300a5 5 0 0 1-6.500 5.900l-6.500 6.500a2.300 2.300 0 0 1-3.300-3.300l6.500-6.500a5 5 0 0 1 5.900-6.500L13.900 6.300l.6 3.200 3.200.6z"/>',
    hammer: '<path class="f" d="M5 4.500h10l4 3.500-4 1.500H5z"/><path class="k" d="M10 9.500v12"/>',
    lift: '<path d="M2.500 5.500 21.500 3M12 4.300V9"/><path class="f" d="M5.500 9h13v11h-13z"/><path d="M5.500 14.500h13M12 9v11"/>',
    bett: '<path d="M2.500 20V6M21.500 20v-6M2.500 17h19"/><path class="f" d="M9.500 10h8a4 4 0 0 1 4 4v3h-12z"/><path d="M4.800 13.500h2.500"/>',
    becher: '<path class="f" d="M4.500 8.500h12v8a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4z"/><path d="M16.500 10.500h1.500a2.700 2.700 0 0 1 0 5.500h-1.500M8 2.500v3M13 2.500v3"/>',
    plan: '<path class="f" d="M3 6l6-2.500L15 6l6-2.500V18l-6 2.500L9 18l-6 2.500z"/><path d="M9 3.500V18M15 6v14.500"/>',
    schalter: '<path class="f" d="M5 3h14v18H5z"/><path d="M12 7v5M8.500 16.500h7"/>',
    hand: '<circle cx="12" cy="12" r="9"/><circle class="f" cx="12" cy="12" r="3.500"/>',
    drehen: '<path d="M20 12a8 8 0 1 1-2.600-5.900M20.500 2.500v5h-5"/>', aendern: '<path class="f" d="M4 20l1-5L16 4l4 4L9 19z"/>', weg: '<path d="M5 5l14 14M19 5 5 19"/>', fertig: '<path class="k" d="M4 12.500l5.500 5.500L20.500 6.500"/>'
  }, KIT = ['piste', 'liftspur', 'pfosten', 'tafeln', 'rettung', 'park'];
  G.symbol = k => `<i class="sym" data-k="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${Z[k] || Z.hand}</svg></i>`;
  const sym = (id, k) => { const i = $(id).querySelector('.sym'); if (i.dataset.k !== k) i.outerHTML = G.symbol(k); }, text = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  // Jeder Knopf: Taste in der Ecke, Symbol, Text darunter
  dock.classList.add('kn'); for (const [id, k] of [['act', 'hand'], ['tPark', 'hand'], ['tForm', 'rechts'], ['tPut', 'kiste'], ['tKit', 'piste'], ['tHitch', 'ab'], ['tBlade', 'unten'], ['tSki', 'ski']]) { const e = $(id); let t = e.querySelector('span'); if (!t) { const n = [...e.childNodes].find(q => q.nodeType === 3 && q.data.trim()); t = document.createElement('span'); t.textContent = n.data.trim(); n.replaceWith(t); } t.insertAdjacentHTML('beforebegin', G.symbol(k)); }
  $('act').insertAdjacentHTML('beforeend', '<span id="actK"></span>');

  // ---------- Grosser gelber Knopf: Symbol passend zur Handlung, im Fahrzeug ein kurzer Text
  const TAT = [[/^Aussteigen|abstellen$/, 'raus'], [/Garage versorgen|^Garage|rausholen/, 'garage'], [/hochfahren|mitfahren/, 'lift'], [/steigen$|nehmen$/, 'rein'], [/Sanität|Verletz|Schlitten/i, 'rettung'], [/Eis/, 'hammer'], [/Zentrale|Schaltschrank|steuerung/, 'schalter'], [/plan/, 'plan'], [/Inventar/, 'kiste'], [/Bett|Ausruhen/, 'bett'], [/Kiosk|Runde/, 'becher'], [/prüfen|reparieren|Antrieb|Motor|Seil/, 'werkzeug']], KURZ = { 'In der Garage versorgen': 'Versorgen', 'Schneefräse abstellen': 'Abstellen', 'Rettungsschlitten abstellen': 'Schlitten abstellen' };
  const tat = () => { const l = $('actT').textContent; sym('act', TAT.find(q => q[0].test(l))?.[1] || 'hand'); text($('actK'), KURZ[l] || l); $('act').classList.toggle('lang', l.length > 21 && !KURZ[l]); }; new MutationObserver(tat).observe($('actT'), { childList: true, characterData: true, subtree: true });

  // ---------- Feste Plätze. Was gerade nicht geht, bleibt blass stehen, damit nichts verrutscht
  const t0 = ui.tools, geist = (id, an) => { const e = $(id); e.classList.toggle('geist', an); if (an) { e.hidden = false; e.setAttribute('aria-disabled', 'true'); e.setAttribute('aria-pressed', 'false'); } else e.removeAttribute('aria-disabled'); }, heisst = (id, t) => { const e = $(id); e.setAttribute('aria-label', t); e.title = touch ? '' : t; };
  ui.tools = () => { t0.call(ui); const P = G.player, v = P.veh[P.mode], T = !!G.rett.tow, kt = v?.drag ? v.kit : -1, z = v?.hitch, K = $('tKit'); if (v) b.dataset.fz = P.mode; else delete b.dataset.fz;
    K.style.setProperty('--akz', K.style.color || ''); K.style.color = K.style.borderColor = ''; geist('tHitch', !!z && $('tHitch').hidden); geist('tBlade', !!z && $('tBlade').hidden); tat(); if (!v) { heisst('tSki', P.mode === 'ski' ? 'Ski ausziehen' : 'Ski anziehen'); return; }
    if (z) { const n = T ? 'rettung' : KIT[kt] || 'holen'; sym('tKit', n); if (n === 'holen') text($('tKitT'), 'Anhänger\nholen'); heisst('tKit', n === 'holen' ? 'Anhänger holen' : `Anhänger wechseln, jetzt ${$('tKitT').textContent}`); const an = T || kt >= 0; sym('tHitch', an ? 'ab' : 'an'); if ($('tHitch').classList.contains('geist')) text($('tHitchT'), 'Ankuppeln'); heisst('tHitch', $('tHitchT').textContent); text($('tHitchT'), $('tHitchT').textContent.replace('Schlitten ', 'Schlitten\n')); heisst('tPut', 'Inventar öffnen'); }
    if (P.mode === 'cat') { sym('tKit', v.breit ? 'breit' : 'schmal'); heisst('tKit', `Pflugbreite, jetzt ${$('tKitT').textContent}`); text($('tKitT'), $('tKitT').textContent.replace(' ', '\n')); }
    const fr = P.mode === 'fraese'; text($('tForm').querySelector('kbd'), fr ? 'T' : '4'); if (fr) { const r = ['rechts', 'vorne', 'links'][G.fraese.r]; sym('tForm', r); text($('tFormT'), 'Auswurf\n' + r); heisst('tForm', `Auswurf drehen, jetzt ${r}`); }
    if ($('tBlade').classList.contains('geist')) { sym('tBlade', 'unten'); text($('tBladeT'), 'Unten'); heisst('tBlade', 'Heben und senken, geht hier nicht'); } else if (fr) { sym('tBlade', 'schnecke'); heisst('tBlade', 'Schnecke ein und aus'); text($('tBladeT'), P.blade ? 'Schnecke\nein' : 'Schnecke\naus'); } else if (kt > 1) { sym('tBlade', 'setzen'); heisst('tBlade', 'Beim Fahren von selbst Pfosten setzen, ein und aus'); text($('tBladeT'), P.auto ? 'Pfosten\nein' : 'Pfosten\naus'); } else { sym('tBlade', P.blade ? 'unten' : 'oben'); heisst('tBlade', P.blade ? 'Unten, antippen zum Heben' : 'Oben, antippen zum Senken'); } };
  // Blasse Knöpfe sagen, warum es nicht geht
  // Ein Tipp gilt nur, wenn er auf dem gleichen Knopf angefangen hat: beim Aussteigen rutscht sonst der Ski-Knopf unter den Finger
  let anfang = null; addEventListener('pointerdown', e => { anfang = e.target.closest?.('button'); }, true);
  dock.addEventListener('click', e => { const k = e.target.closest('button'); if (k && e.detail && k !== anfang) { e.stopImmediatePropagation(); e.preventDefault(); return; } const q = e.target.closest('.geist'); if (!q) return; e.stopImmediatePropagation(); e.preventDefault(); q.blur(); const P = G.player, v = P.veh[P.mode]; G.toast(q.id === 'tHitch' ? 'Hier steht kein Anhänger. Mit «Anhänger holen» kommt einer.' : G.rett.tow ? 'Am Rettungsschlitten gibt es nichts zu heben.' : v?.drag ? 'Dafür nimmst du das Inventar.' : 'Dafür braucht es einen Anhänger, zum Beispiel die Pistenschaufel.'); }, true);
  // Taste T wechselt überall, bei der Fräse den Auswurf (4 geht weiterhin)
  const k0 = G.nextKit; G.nextKit = () => G.player.mode === 'fraese' ? G.formNext() : k0();

  // ---------- Hilfe: die Knöpfe mit Symbol erklärt
  const h0 = ui.help; ui.help = () => { h0.call(ui); const d = $('panel').querySelector('dl'); if (!d) return; for (const r of [...d.children]) if (/^(Anhänger|Ab- und ankuppeln|Inventar vom|Schneefräse|Aussteigen)/.test(r.firstElementChild?.textContent || '')) r.remove(); const L = [['kiste', 'R', 'Inventar', 'Pfosten, Tafeln oder Module auswählen'], ['ab', 'X', 'Kuppeln', 'Anhänger stehen lassen oder anhängen'], ['piste', 'T', 'Wechseln', 'Anderer Anhänger, Pflugbreite oder Auswurf'], ['unten', '2', 'Arbeiten', 'Heben und senken, Schnecke ein und aus. Dunkel heisst: an'], ['raus', 'E', 'Aussteigen', 'Bei der Garage: versorgen']]; d.insertAdjacentHTML('beforebegin', `<h3>Knöpfe in jedem Fahrzeug</h3><ul class="knH">${L.map(([s, t, n, w]) => `<li>${G.symbol(s)}<div><b>${n}${touch ? '' : ` <kbd>${t}</kbd>`}</b><span>${w}</span></div></li>`).join('')}</ul>`); };
  if (G.player.veh) ui.tools();
}
