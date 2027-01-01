// Koop-Event «Es hat geschneit» (Wunsch von Cooper, 1.1.2027): freies Pistenbauen im Team, kein Wettbewerb, keine Punkte.
// Über Nacht hat es so viel geschneit, dass der ganze Berg unberührt ist: keine Pisten, keine Pfosten, keine Tafeln, keine Netze.
// Phase «bau»: ein ganzer Tag, 7 bis 17 Uhr im normalen Tempo. Keine Gäste, keine Angestellten. Danach bleibt die Uhr stehen, bis das Ziel erreicht ist. Jeder hat eigene Fahrzeuge.
// Ziel: Jeder Lift hat mindestens eine eigene Piste. Erst dann kann man in der Hütte schlafen. Schlafen alle, wird es Nacht.
// Phase «wett» (nächster Tag): Sonne, normaler Betrieb mit Gästen auf den gebauten Pisten. Dann «Nochmals beginnen» (Gastgeber) oder «Fertig».
// Spuren, Pfosten, Tafeln und Netze gleicht koop.js ab. Hier dazu: Nummern, Namen und Farben der Pisten (der Gastgeber gibt sie vor, Meldung n; ein Gast, der umbenennt, schickt e).
// raum.x = { l: je Lift 1 = hat eine eigene Piste, n: Anzahl Pisten }. Die Gäste auf dem Berg sind auf jedem Gerät eigene
{
  const K = G.koop && G.koop.innen;
  if (K) {
    const P = G.player, S = G.snow, ui = G.ui, $ = id => document.getElementById(id), ID = 'schnee';
    let takt = 0, netzAlt = '', netzT = 0, tag2 = 0, gezeigt = false, zielDa = false, fremd = false, fertigL = [];
    const an = () => { const r = K.raum(); return !!(r && r.ev === ID && G.koopEv); }, X = () => an() ? K.raum().x : null, ph = () => K.raum()?.ph;
    const name = i => G.lifts[i]?.name || 'Lift', fehlen = x => x.l.map((v, i) => v ? -1 : i).filter(i => i >= 0), ziel = x => !!x && !fehlen(x).length;
    const messen = () => ({ l: G.lifts.map((l, i) => !l.owned || G.pistes[i].ok && G.segs.some(s => s.lift === i) ? 1 : 0), n: G.segs.length });

    // Alles weg: unberührter Schnee, keine Pisten, Pfosten, Tafeln, Netze, Schanzen. Nur die Schleppspuren der Bügellifte sind gezogen, sonst fährt kein Lift
    const allesWeg = () => { const T = G.tafeln; for (const p of G.piles) G.verwehungWeg(p); S.reset();
      for (const l of G.lifts) if (l.owned && l.t < 2) { const o = l.t ? l.o : l.o + .42; for (let s = 0; s < l.L; s += .8) S.spur(l.a.x + l.dir.x * s + l.side.x * o, l.a.z + l.dir.z * s + l.side.z * o, l.dir.x, l.dir.z, 1.05, .8); }
      for (const L of [T.poles, T.signs, T.schilder, T.netze, T.weg, G.parkList]) L.length = 0; T.draw(); T.drawSigns(); T.drawSchilder(); T.drawNetze(); G.park.rebuild(); S.leer(); G.netzLaden([]); G.zu.l = {}; G.zu.p = {}; G.freshAmt = 0; G.nav.all(); G.signal.neu(); G.planNeu(); };
    const gaesteWeg = () => { for (const l of G.lifts) { l.queue.length = 0; l.rider = null; l.broken = false; } G.kasse.length = 0; G.kioskQ.length = 0; G.guests.length = 0; };
    // Jeder sitzt am Morgen im eigenen Pistenfahrzeug, unten bei einem anderen Lift
    const aufstellen = () => { const r = K.raum(), i = Math.max(0, r.sp.findIndex(s => s.id === K.ich)), q = [0, 2, 3, 1][i % 4], Pi = G.pistes[q], a = Pi.at(Pi.len - 16, 0), v = P.veh.cat; v.x = a[0]; v.z = a[1]; v.yaw = Math.atan2(-a[2], -a[3]); v.blade = true; v.lift = 0; v.breit = true; G.rest(v); G.enter('cat'); ui.tools(); try { G.kamera?.sofort?.(); } catch { }
      G.toast(`Du startest bei: ${name(q)}. Zieh vom Ausstieg oben eine Piste bis ins Tal. Wo sie durchgeht, entscheidet ihr.`, 'good'); };

    // ---------- Nummern und Namen der Pisten: Der Gastgeber gibt sie vor
    const netzSenden = () => { const a = JSON.stringify(G.netzPack()), t = performance.now(); if (a === netzAlt && t - netzT < 12000) return; netzAlt = a; netzT = t; if (a.length < 9000) K.sende({ t: 'n', a: JSON.parse(a) }); };
    const netzLesen = a => { if (!Array.isArray(a) || a.length > 60) return; const z = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 9000, o = [];
      for (const q of a) { if (!Array.isArray(q) || typeof q[0] !== 'string' || !/^\d{1,3}(\.\d{1,3})?$/.test(q[0]) || !z(q[2]) || !z(q[3]) || !Array.isArray(q[4]) || q[4].length !== 5 || !q[4].every(p => Array.isArray(p) && z(p[0]) && z(p[1]))) return; const e = [q[0], q[1] ? 1 : 0, q[2], q[3], q[4].map(p => [p[0], p[1]])]; if (q.length > 5) e.push(String(q[5] || '').replace(/[<>&"'`]/g, '').slice(0, 18), Number.isInteger(q[6]) && G.POLE[q[6]] ? q[6] : -1); o.push(e); }
      const s = JSON.stringify(o); if (s === netzAlt) return; netzAlt = s; G.netzLaden(o); G.nummern(); };
    { const f0 = G.pisteSetzen; G.pisteSetzen = (nr, n, c) => { const r = f0(nr, n, c); if (an() && !fremd) { if (K.wirt()) netzT = 0; else { netzAlt = ''; K.sende({ t: 'e', nr: String(nr), n: String(n || '').slice(0, 18), c: Number.isInteger(c) ? c : -1 }); } } return r; }; }
    // Am Betriebstag keine Unfälle und Pannen: Es gibt keine Patrouille, und jedes Gerät hätte andere
    { const e0 = G.event; G.event = (k, o) => an() && k === 'unfall' ? undefined : e0(k, o); }

    // ---------- Takt auf jedem Gerät, einmal pro Sekunde
    const haus = () => { const r = K.raum(), x = X(); if (!r || G.stop) { clearInterval(takt); takt = 0; return; } if (!x || r.st !== 'spiel') return;
      if (K.wirt()) netzSenden();
      if (r.ph === 'bau') { x.l.forEach((v, i) => { if (v && !fertigL[i]) G.toast(`${name(i)} hat eine Piste.`, 'good'); fertigL[i] = v; }); if (!zielDa && ziel(x)) { zielDa = true; G.toast('Ziel erreicht: Jeder Lift hat eine Piste. Baut weiter, oder geht in der Hütte schlafen.', 'good'); try { G.audio.done(); } catch { } } ui.tasks(true); }
      if (r.ph === 'wett' && tag2 && !gezeigt && performance.now() - tag2 > 60000 && !ui.open && P.mode !== 'ride') { gezeigt = true; G.koop.fenster(); } };
    const morgen2 = () => { G.wx = 'sonnig'; if (G.phase === 'morgen') G.oeffnen(); G.t = 1 / 7; G.breakAt = 9; G.unfaelle = []; G.freigabeSetzen(); tag2 = performance.now(); gezeigt = false; };

    const fenster = () => { const x = X(), r = K.raum(); if (!x || !r) { G.freeze = false; return; } const b2 = r.ph === 'wett', w = K.wirt(), L = G.lifts.map((l, i) => l.owned ? `<div class="mz"><b>${K.esc(name(i))}</b><div class="kl"><span class="ks${x.l[i] ? ' an' : ''}">${x.l[i] ? 'Piste da' : 'noch keine Piste'}</span></div></div>` : '').join('');
      ui.panel('arbeit', `<header><h2>${b2 ? 'Ziel erreicht!' : 'Es hat geschneit'}</h2><p>${b2 ? `Der Berg ist wieder offen, mit ${x.n} ${x.n === 1 ? 'Piste' : 'Pisten'} von euch. ${w ? 'Schaut euch um, so lange ihr wollt.' : 'Nochmals beginnen kann nur der Gastgeber.'}` : 'Baut die Pisten neu auf, so wie ihr wollt. Jeder Lift braucht mindestens eine.'}</p></header><div class="mf kp" data-koop="ev">${b2 ? '' : L}<div class="mz"><b>Team</b><div class="kl">${K.spieler()}</div></div><div class="mz"><b>Event</b><div role="group">${b2 && w ? '<button data-kp="neu">Nochmals beginnen</button>' : ''}${b2 ? '<button data-kp="fertig">Fertig</button>' : '<button data-kp="weg">Verlassen</button>'}</div></div></div><footer><button data-x class="main">${b2 ? 'Weiter umschauen' : 'Zurück'}</button></footer>`);
      $('panel').onclick = e => { const k = e.target.closest('button'); if (!k) return; try { G.audio.click(); } catch { } if ('x' in k.dataset) return G.imMenu ? G.modus(false) : ui.close(); if (k.dataset.kp === 'neu') { ui.close(); K.phase('bau'); } else if (k.dataset.kp === 'fertig' || k.dataset.kp === 'weg') K.verlassen(); }; };
    const zu = () => { try { if (G.imMenu) G.modus(false); if (ui.open) ui.close(); } catch { } }, pinO = [];

    G.koop.event(ID, {
      keineRangliste: 1,
      karte: { n: 'Es hat geschneit', kurz: 'Zusammen frei Pisten bauen', bau: 'Der ganze Berg ist verschneit, alle Pisten und Pfosten sind weg.', von: 7, bis: 17, los: 'Baut alles neu auf, so wie ihr wollt.', eigen: 1,
        regeln: ['Über Nacht ist so viel Schnee gefallen, dass alle Pisten, Pfosten und Netze weg sind.', 'Baut den Berg zusammen neu auf: Pisten spuren, Pfosten, Tafeln und Netze setzen. Wo und wie, entscheidet ihr.', 'Ziel: Jeder Lift hat mindestens eine eigene Piste. Mehr ist immer möglich.', 'Heute ist der Berg gesperrt, es kommen keine Gäste. Jeder hat eigene Fahrzeuge.', 'Hat jeder Lift eine Piste, geht ihr in der Hütte schlafen. Liegen alle im Bett, wird es Nacht.', 'Am nächsten Tag scheint die Sonne und die Gäste fahren auf euren Pisten.'] },
      lies(x) { if (!x || !Array.isArray(x.l) || x.l.length !== G.lifts.length) return null; return { l: x.l.map(v => v ? 1 : 0), n: Number.isInteger(x.n) && x.n >= 0 && x.n < 100 ? x.n : 0 }; },
      wirtWelt() { allesWeg(); },
      wirtPhase(p) { if (p === 'bau') K.raum().x = { l: G.lifts.map(l => l.owned ? 0 : 1), n: 0 }; },
      wirt() { const r = K.raum(), x = r.x; if (!x || r.ph !== 'bau') return; const m = messen(); if (JSON.stringify(m) !== JSON.stringify(x)) { r.x = m; K.teilen(); } if (ziel(m) && r.sp.length && r.sp.every(s => s.b)) K.phase('nacht'); },
      start() { zielDa = false; fertigL = []; netzAlt = ''; tag2 = 0; clearInterval(takt); takt = setInterval(() => { try { haus(); } catch (e) { console.warn('Koop', e); } }, 1000); aufstellen(); },
      phase(neu, alt) {
        if (neu === 'nacht') { zu(); if (P.veh[P.mode]) G.exit(); G.freeze = G.paused = true; S.fall(.08, 108); /* ein Hauch Neuschnee, die Pisten bleiben gut */ K.merken(); K.decke('Gute Nacht', 'In der Nacht schneit es noch ein wenig. Morgen öffnet euer Berg.'); return true; }
        if (neu === 'wett') { zu(); K.deckeWeg(); G.freeze = G.paused = false; K.platz(); try { morgen2(); } catch (e) { console.warn('Koop', e); } K.merken(); ui.tasks(true); G.toast('Guten Morgen! Die Sonne scheint, und die ersten Gäste kommen auf eure Pisten.', 'good'); if (!K.touch) G.mausFangen?.(); return true; }
        if (neu === 'bau' && alt) { zu(); K.deckeWeg(); if (P.veh[P.mode]) G.exit(); G.freeze = G.paused = false; gaesteWeg(); G.phase = 'morgen'; G.liftOpen = false; G.schluss = 0; G.t = 0; allesWeg(); K.merken(); this.start(); ui.tasks(true); return true; } },
      tick() { if (ph() === 'wett' && G.t > .85) G.t = .85; /* der Betriebstag hört nicht von selber auf */ },
      auf(von, d) { const r = K.raum(); if (d.t === 'n' && !K.wirt()) { netzLesen(d.a); return; }
        if (d.t === 'e' && K.wirt() && typeof d.nr === 'string' && typeof d.n === 'string' && G.segs.some(s => s.nr === d.nr)) { fremd = true; try { G.pisteSetzen(d.nr, d.n.replace(/[<>&"'`]/g, '').slice(0, 18), d.c >= 0 && G.POLE[d.c] ? d.c : null); G.pistenNeu(); } finally { fremd = false; } netzT = 0; } },
      bett() { const x = X(), f = x ? fehlen(x) : [0]; return { ok: !f.length, was: 'Pisten', gut: `Jeder Lift hat eine Piste, zusammen sind es ${x?.n || 0}.`, text: 'Schlafen alle, wird es Nacht. Morgen öffnet euer Berg, und die Gäste kommen.', fehlt: 'Zuerst braucht jeder Lift mindestens eine eigene Piste.', grund: `Es fehlt noch eine Piste bei: ${f.map(name).join(', ')}.` }; },
      aufgaben() { const x = X(); if (!x) return [['Es hat geschneit', null]]; if (ph() !== 'bau') return [['Ziel erreicht: Der Berg ist offen', true], [`${x.n} ${x.n === 1 ? 'Piste' : 'Pisten'} von euch`, null], [`Nochmals oder fertig: ${K.touch ? 'Tipp oben rechts auf den gelben Haken' : 'Drück J'}`, null]];
        const A = G.lifts.map((l, i) => l.owned ? [`${name(i)}: ${x.l[i] ? 'Piste da' : 'braucht eine Piste'}`, !!x.l[i], '', `Spur mit der Pistenschaufel vom Ausstieg oben ${G.liftDefs[i].mitte ? 'bis zur Mittelstation oder ins Tal' : 'bis ins Tal'}. Der Pflug muss unten sein. Lücken sind auf der Karte orange gestrichelt.`] : null).filter(Boolean);
        A.push(['Pfosten, Tafeln und Netze setzen', false, 'frei', 'Häng den passenden Anhänger an den Schneetöff. Zu Fuss öffnest du sein Inventar.']); const b = K.binBereit(); A.push(ziel(x) ? [b ? 'Du liegst im Bett' : 'Fertig gebaut? In der Hütte schlafen gehen', b, b ? '' : 'frei', 'Schlafen alle, wird es Nacht. Morgen kommen die Gäste.'] : ['Schlafen geht, wenn jeder Lift eine Piste hat', null], [`Im Bett ${K.anzahl()}/${K.raum().sp.length}, Pisten: ${x.n}`, null]); return A; },
      pins(L) { L.length = 0; const x = X(); if (!x || ph() !== 'bau') return; for (const i of fehlen(x)) { const l = G.lifts[i], v = pinO[i] ||= new THREE.Vector3(); v.set(l.b.x, G.surf(l.b.x, l.b.z) + 1, l.b.z); L.push([v, `${name(i)}: Piste ab hier`, 'go', 2.4]); } if (ziel(x) && !K.binBereit() && !G.stubeS?.drin) { const pinH = pinO[9] ||= new THREE.Vector3(); pinH.set(G.home.x, G.surf(G.home.x, G.home.z) + 1, G.home.z); L.push([pinH, 'Schlafen', '', 2.4]); } },
      betrieb: () => ph() === 'wett',
      fenster,
      titel() { return ph() === 'wett' ? 'Euer Berg' : 'Bautag'; }
    });
  }
}
