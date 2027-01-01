// Koop-Event «Es hat geschneit» (Wunsch von Cooper): Über Nacht ist viel Schnee gefallen. Alle räumen und spuren ZUSAMMEN, bis das Skigebiet um 9 Uhr öffnet.
// Ablauf: eine einzige Phase «bau» von 6 bis 9 Uhr (6 Minuten echte Zeit), dann «schluss». Zwei gemeinsame Ziele: die vorgegebenen Pisten spuren und die Schneehaufen auf den Wegen im Dorf räumen.
// Sind beide Ziele erreicht, ist sofort Schluss («Geschafft!», die übrige Zeit zählt). Sonst ist um 9 Uhr Schluss mit dem erreichten Stand.
// Gastgeber: lässt vor dem Verschicken vom Berg Neuschnee fallen und Verwehungen entstehen (wirtWelt), misst jede Sekunde den Fortschritt aus seinem abgeglichenen Schnee und verteilt ihn in raum.x.
// Jedes Gerät: zählt die Fläche, die es selber gespurt hat, und die Haufen, die es selber geräumt hat, und meldet das dem Gastgeber (sende). Der Gastgeber führt die Liste x.b.
// raum.x = { n: Spieler beim Start (2 bis 4), p: Pisten in Prozent vom Ziel, v: zwölf Zeichen, eines je Verwehung ('-' keine, '0' liegt noch, '1' geräumt), b: { id: [m² gespurt, Wege geräumt] }, f: 0 läuft, 1 geschafft, 2 Zeit um, r: übrige Sekunden beim Schluss }
// Nichts rechnet in jedem Bild: Alles läuft zweimal pro Sekunde in einem eigenen Takt (haus), der Gastgeber zusätzlich einmal pro Sekunde in wirt().
{
  const K = G.koop && G.koop.innen;
  if (K) {
    const P = G.player, S = G.snow, ui = G.ui, $ = id => document.getElementById(id), ich = K.ich;
    const ID = 'schnee', VON = 6, BIS = 9, STD = 120000 /* ms für eine Spielstunde: 6 bis 9 Uhr sind 6 Minuten */;
    const FALL = .8 /* Neuschnee wie in einer Sturmnacht (G.snow.fall): Alle Pisten liegen darunter */;
    // Welche Pisten zählen: [Piste, Linie] in G.pistes[…].linien. Mehr Spieler, mehr Fläche: zu zweit Bügellift, Sesselbahn und Bügellift oben, zu dritt dazu die eine Piste der Gondelbahn, zu viert der ganze Berg. Dazu 6, 9 oder 12 Schneehaufen im Dorf
    // Geschätzt (nicht mit echten Spielern gemessen): Jede Linie braucht mit dem breiten Pflug zwei Fahrten (hinauf und hinunter). Ein geübtes Team ist nach gut der Hälfte der Zeit fertig, ein ungeübtes schafft es knapp nicht. Zu schwer oder zu leicht? Hier ANZ und SOLL ändern
    const LINIEN = [[0, 0], [0, 1], [2, 0], [2, 1], [1, 0], [1, 1], [3, 0], [3, 1]], ANZ = { 2: 6, 3: 7, 4: 8 }, HAUFEN = { 2: 6, 3: 9, 4: 12 };
    const SOLL = .85 /* so viel von der Breite muss gespurt sein, dann sind es 100 % */, SCHRITT = 3 /* m zwischen zwei Stichproben längs */, SPALTEN = 7 /* Stichproben quer über die Piste */, STUECK = 45 /* m: so lang ist ein Stück Piste für die Wegpunkte */, NAH = 35 /* m: Was so nah bei meinem Fahrzeug neu gespurt ist, habe ich gespurt */;
    const FARBE = ['#f2c21a', '#1f6fd0', '#2fa85a', '#f4f4f2'] /* Helmfarben der Plätze wie in koop.js */, SPURT = { cat: 1, toeff: 1, alt: 1, raupe: 1 };
    let nWelt = 0, Q = null, meinM = 0, meldT = 0, neuX = false, wT = 0, takt = 0, pinL = [], hud = null, hudAlt = '', fenAlt = '', endeDa = false, platzDa = false, warn1 = false, zielP = false, zielW = false;
    let lokal = [], gesehen = [], gemeldet = [], ohne = [], wegAlt = {};

    const X = () => { const r = K.raum(); return r && r.ev === ID ? r.x : null; };
    const zeit = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, qm = v => String(Math.round(v / 10) * 10).replace(/\B(?=(\d{3})+$)/g, '’');
    const rest = () => { const r = K.raum(); return r && r.st === 'spiel' && r.ph === 'bau' ? Math.max(0, (BIS - K.uhr()) * STD / 1000) : 0; };
    const wege = x => { let f = 0, n = 0; for (const c of x.v) { if (c === '-') continue; n++; if (c === '1') f++; } return [f, n]; };
    const anzahl = () => G.clamp(K.raum()?.sp.length || 2, 2, 4);

    // ---------- Aussehen: kleine Anzeige oben (Handy und Tablet, dort ist die Aufgabenliste zugeklappt), Ansage in der Bildmitte, Farbpunkt im Fenster
    { const c = document.createElement('style'); c.textContent = '#schneeH{position:absolute;left:50%;top:calc(max(8px,var(--oben,env(safe-area-inset-top))) + 1px);transform:translateX(-50%);z-index:2;pointer-events:none;display:grid;grid-template-columns:auto 58px auto auto;grid-template-rows:auto auto;align-items:center;gap:4px 7px;padding:6px 11px 6px 10px;font:600 12.5px/1 var(--schild,Barlow,Arial,sans-serif);white-space:nowrap}#schneeH i{display:block;height:7px;background:#d5dae0;border-radius:4px;overflow:hidden}#schneeH u{display:block;height:100%;width:0;background:#ffc721;border-radius:4px;transition:width .5s}#schneeH u.ok{background:#1f8a4c}#schneeH b{font-weight:700;font-variant-numeric:tabular-nums;min-width:2.3em;text-align:right}#schneeH em{grid-column:4;grid-row:1/3;font:700 19px/1 var(--schild,Barlow,Arial,sans-serif);font-style:normal;font-variant-numeric:tabular-nums;padding-left:9px;margin-left:2px;border-left:1px solid #c9cfd6;align-self:stretch;display:flex;align-items:center}#schneeH.eil em{color:#c62f28}#schneeH[hidden],body:not(.klein) #schneeH,body[data-menu] #schneeH{display:none}'
        + '#schneeB{position:fixed;left:50%;top:24%;transform:translateX(-50%);z-index:8;pointer-events:none;text-align:center;color:#fff;background:#0b1728e6;padding:12px 26px 13px;border-bottom:4px solid #ffc933;max-width:92vw;transition:opacity .4s}#schneeB b{display:block;font:700 clamp(26px,6.4vh,56px)/1 "Barlow Condensed","Arial Narrow",Arial,sans-serif;text-transform:uppercase;letter-spacing:.02em}#schneeB.g b{color:#ffc933}#schneeB span{display:block;margin-top:5px;font:600 clamp(14px,2.3vh,19px)/1.2 Barlow,Arial,sans-serif;color:#dfe8f3}#schneeB[hidden]{display:none}'
        + '#modal.arbeit #panel.arbeit .kp .mz b .sf{display:inline-block;width:.62em;height:.62em;margin-right:.45em;border-radius:50%;box-shadow:0 0 0 2px #0b172899;vertical-align:.04em}'; document.head.append(c); }
    // Grosse Ansage in der Bildmitte, gleiches Aussehen wie die Ansagen von koop.js
    const ansage = (gross, klein, gelb) => { let e = $('schneeB'); if (!e) { e = document.createElement('div'); e.id = 'schneeB'; e.setAttribute('role', 'status'); document.body.append(e); } e.textContent = ''; const b = document.createElement('b'), t = document.createElement('span'); b.textContent = gross; t.textContent = klein; e.append(b, t); e.className = gelb ? 'g' : ''; e.hidden = false; e.style.opacity = 1; clearTimeout(ansage.t); ansage.t = setTimeout(() => { e.style.opacity = 0; ansage.t = setTimeout(() => { e.hidden = true; }, 450); }, gelb ? 4200 : 3000); };

    // ---------- Stichproben auf den Pisten: alle 3 m längs, 7 quer. Jedes Gerät baut dieselbe Liste (sie hängt nur von den festen Pistenlinien ab)
    const baue = n => { const m = [], xs = [], zs = [], sg = [], fl = [], segN = [], segO = [], da = new Set(); let s0 = 0;
      for (const [p, l] of LINIEN.slice(0, ANZ[n] || ANZ[2])) { const Pi = G.pistes[p], Ln = Pi && Pi.linien && Pi.linien[l]; if (!Ln) continue; const len = Ln.length - 1, b = Pi.w - 1.5, f = SCHRITT * (Pi.w - 1) * 2 / SPALTEN /* m² je Stichprobe */, ns = Math.max(1, Math.ceil((len - 12) / STUECK));
        for (let k = 0; k < ns; k++) { const a = G.lineAt(Ln, Math.min(len - 6, 6 + (k + .5) * STUECK)); segN.push(0); segO.push([a[0], a[1]]); }
        for (let s = 6; s <= len - 6; s += SCHRITT) { const g = s0 + Math.min(ns - 1, Math.floor((s - 6) / STUECK));
          for (let c = 0; c < SPALTEN; c++) { const a = G.lineAt(Ln, s, (c / (SPALTEN - 1) * 2 - 1) * b), i = Math.floor((a[0] - S.x0) / S.C), j = Math.floor((a[1] - S.z0) / S.C); if (i < 0 || j < 0 || i >= S.W || j >= S.H) continue; const e = j * S.W + i; if (da.has(e)) continue; /* wo zwei Linien zusammenlaufen, zählt jedes Feld einmal */ da.add(e); m.push(e); xs.push(a[0]); zs.push(a[1]); sg.push(g); fl.push(f); segN[g]++; } }
        s0 += ns; }
      Q = { fuer: n, n: m.length, m: Int32Array.from(m), x: Float32Array.from(xs), z: Float32Array.from(zs), sg: Uint16Array.from(sg), fl: Float32Array.from(fl), da: new Uint8Array(m.length), cnt: 0, segN, segG: segN.map(() => 0), segO }; };
    // Gespurt ist, wo präpariert wurde und kein Neuschnee mehr darüber liegt (wie G.snow.isPiste, aber ohne die festen Plätze)
    const gespurt = e => S.mask[e] > 0 && S.data[e * 4 + 3] < 120;
    // Alle Stichproben ansehen (ein paar tausend Felder, zweimal pro Sekunde). Was neu gespurt ist und nah bei meinem Fahrzeug liegt, zählt zu meiner Fläche
    const scan = still => { const q = Q; if (!q) return; const mit = !still && !!SPURT[P.mode], px = P.pos.x, pz = P.pos.z;
      for (let i = 0; i < q.n; i++) { if (q.da[i] || !gespurt(q.m[i])) continue; q.da[i] = 1; q.cnt++; q.segG[q.sg[i]]++; if (mit) { const dx = q.x[i] - px, dz = q.z[i] - pz; if (dx * dx + dz * dz < NAH * NAH) meinM += q.fl[i]; } } };
    const prozent = () => Q && Q.n ? Math.min(100, Math.floor(Q.cnt / Q.n / SOLL * 100 + 1e-6)) : 0;

    // ---------- Verwehungen auf den Wegen (G.piles aus schneise.js, wie im Auftrag «Sturmnacht»)
    // Zusammensacken wie im Spiel nach dem Pflug: Was vom Haufen noch steht, geht auf den Schnee davor zurück
    const sacken = p => { for (const a of p.alt || []) if (S.data[a[0]] > a[1]) S.data[a[0]] = a[1]; p.alt = p.o = null; p.hp = p.f = 0; p.kern = []; p.m.visible = false; S.wear(p.x, p.z, 9, 0, 0); /* ändert nichts, schickt aber die Fläche neu zur Grafikkarte */ };
    // Gastgeber: Ein Weg ist frei. id = wer ihn geräumt hat ('' = unbekannt)
    const wegFrei = (id, i) => { const x = X(); if (!K.wirt() || !x || x.f || !Number.isInteger(i) || i < 0 || i > 11 || x.v[i] !== '0') return; x.v = x.v.slice(0, i) + '1' + x.v.slice(i + 1); if (id && id !== '__proto__') { const b = x.b[id] || (x.b[id] = [0, 0]); b[1]++; } neuX = true; };
    const beitrag = (id, m) => { const x = X(); if (!K.wirt() || !x || x.f || typeof m !== 'number' || !(m >= 0) || m > 1e6 || id === '__proto__') return; const b = x.b[id] || (x.b[id] = [0, 0]); m = Math.round(m); if (m > b[0]) { b[0] = m; neuX = true; } };
    const haufenTakt = x => { try { G.verwehungPruefen(); } catch { } const t = performance.now(), fz = !!P.veh[P.mode];
      G.piles.forEach((p, i) => { const soll = x.v[i];
        if (p.hp > 0) { gesehen[i] = 1; if (soll !== '0') { /* jemand anders hat ihn geräumt (zum Beispiel mit der Fräse, das sieht man hier sonst nicht) */ const nah = Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 90; sacken(p); lokal[i] = 1; if (soll === '1' && nah) try { G.puff(p.x, G.surf(p.x, p.z) + .4, p.z, 14, 1.4); } catch { } } return; }
        if (!lokal[i]) lokal[i] = gesehen[i] && fz && Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 45 ? P.mode === 'fraese' ? 3 : 2 : 1; /* 1 nicht von mir, 2 von mir mit dem Pflug, 3 von mir mit der Fräse */
        if (p.alt && lokal[i] !== 3) sacken(p); /* bei der Fräse bleiben die geschnittenen Wände stehen, wie sonst im Spiel */
        if (soll !== '0') return; // Der Gastgeber weiss es noch nicht:
        if (lokal[i] > 1) { if (K.wirt()) wegFrei(ich, i); else if (t - (gemeldet[i] || 0) > 1500) { gemeldet[i] = t; K.sende({ t: 'w', i }); } }
        else if (K.wirt() && gesehen[i]) { ohne[i] = ohne[i] || t; if (t - ohne[i] > 4000) wegFrei('', i); /* die Meldung ging verloren: Der Weg zählt trotzdem */ } }); };

    // ---------- Derselbe Berg für alle
    // Gast: Der Spielstand trägt nur Pisten und Verwehungen. Den Neuschnee auf dem Dorfplatz legt jedes Gerät selber nach, mit derselben Rechnung wie G.snow.fall beim Gastgeber (fester Platz: 45 über dem Grundschnee, Bach und Hallen bleiben frei)
    const platzSchnee = () => { const D = S.data, M = S.mask, L = S.lt, PAD = S.pad, B = S.base, N = S.W * S.H, H = new Map(); for (const p of G.piles) if (p.alt) for (const a of p.alt) H.set(a[0], a);
      for (let m = 0; m < N; m++) { if (!PAD[m] || M[m] || L[m * 2]) continue; const k = m * 4 + 3, v = (B[m] + 45) & 255, a = H.get(k); if (a) { a[1] = v; /* darauf sackt die Verwehung später zusammen */ if (D[k] < v) D[k] = v; } else D[k] = v; } G.natur.offen(); S.leer(); S.all(); };
    // ---------- Gastgeber: einmal pro Sekunde messen, den Stand verteilen und prüfen, ob Schluss ist
    const wirtTakt = () => { const r = K.raum(), x = r && r.x; if (!x || r.st !== 'spiel' || r.ph !== 'bau' || x.f) return; const t = performance.now(); if (t - wT < 1000) return; wT = t;
      if (!Q || Q.fuer !== x.n) { baue(x.n); scan(true); } else scan(); const p = prozent(); if (p !== x.p) { x.p = p; neuX = true; } beitrag(ich, meinM);
      const [wf, wn] = wege(x); if (p >= 100 && wf >= wn) { x.f = 1; x.r = Math.round(rest()); return K.phase('schluss'); } if (K.uhr() >= BIS) { x.f = 2; x.r = 0; return K.phase('schluss'); }
      if (neuX) { neuX = false; K.teilen(); } };

    // ---------- Jedes Gerät: Start, Takt, Schluss
    // Niemand muss zuerst laufen: Der zweite Spieler sitzt auf dem Schneetöff mit Pistenschaufel im Dorf (zuerst die Wege), alle anderen im Pistenfahrzeug unten an einer Piste: Bügellift, Sesselbahn, Gondelbahn. Wechseln kann jeder (die anderen Fahrzeuge stehen im Depot)
    const aufstellen = i => { const V = P.veh;
      if (i !== 1) { const Pi = G.pistes[i === 2 ? 2 : i === 3 ? 3 : 0], a = Pi.at(Pi.len - 16, 0), v = V.cat; v.x = a[0]; v.z = a[1]; v.yaw = Math.atan2(-a[2], -a[3]); v.blade = true; v.lift = 0; v.breit = true; G.rest(v); G.enter('cat'); G.toast(`Du fährst das Pistenfahrzeug. Spur die Piste ${i === 2 ? 'bei der Sesselbahn' : i === 3 ? 'bei der Gondelbahn' : 'beim Bügellift'}: hinauf und hinunter, in der ganzen Breite.`, 'good'); }
      else { const v = V.toeff, x = P.pos.x, z = P.pos.z; if (v.kit !== 0 || !v.drag) { v.kit = 0; v.dy = P.yaw; G.setDrag(v, Math.max(0, v.wide || 0)); try { G.tafeln.depot(); } catch { } } v.x = x; v.z = z; v.yaw = P.yaw; v.blade = true; v.lift = 0; G.rest(v); G.enter('toeff'); G.toast('Du fährst den Schneetöff mit Pflug. Räum zuerst die Schneehaufen auf den Wegen im Dorf, dann hilf beim Spuren.', 'good'); }
      ui.tools(); try { G.kamera?.sofort?.(); } catch { } };
    const reihe = x => { const r = K.raum(), ids = r.sp.map(s => s.id).concat(Object.keys(x.b).filter(id => !K.mitglied(id))), L = ids.map(id => ({ id, n: K.namen[id] || 'Gast', f: r.sp.find(s => s.id === id)?.f, m: x.b[id]?.[0] || 0, w: x.b[id]?.[1] || 0 })); if (x.f) L.sort((a, b) => b.m + b.w * 300 - a.m - a.w * 300); return L; };
    const werte = x => { const [wf, wn] = wege(x), o = [[`Pisten ${x.p} %`, x.p >= 100], [`Wege ${wf} von ${wn}`, wf >= wn]]; for (const q of reihe(x)) o.push([`${qm(q.m)} m² gespurt`, false], [`${q.w} ${q.w === 1 ? 'Weg' : 'Wege'} geräumt`, false]); return o; };
    const fensterOffen = () => ui.open === 'arbeit' ? $('panel')?.querySelector('[data-sn]') : null;
    const fenster = () => { const x = X(), r = K.raum(); if (!x || !r) { G.freeze = false; return; } /* ohne Stand kein Fenster: Das Spiel darf dann nicht stehen bleiben */ const R = reihe(x), W = werte(x), chip = i => `<span class="ks${W[i][1] ? ' an' : ''}" data-sw>${W[i][0]}</span>`; fenAlt = `${x.f}|${R.map(q => q.id).join()}`;
      ui.panel('arbeit', `<header><h2>${x.f === 1 ? 'Geschafft!' : x.f === 2 ? 'Nicht ganz' : 'Es hat geschneit'}</h2><p>${x.f === 1 ? `Der Berg öffnet pünktlich. Ihr hattet noch ${zeit(x.r)} Minuten Zeit.` : x.f === 2 ? 'Um 9 Uhr war noch nicht alles bereit. Beim nächsten Mal klappt es!' : 'Räumt die Wege im Dorf und spurt die Pisten. Um 9 Uhr öffnet das Skigebiet.'}</p></header><div class="mf kp" data-koop="ev" data-sn="${K.esc(fenAlt)}"><div class="mz${x.f === 1 ? ' k1' : ''}"><b>Zusammen</b><div class="kl">${chip(0)}${chip(1)}</div></div>${R.map((q, i) => `<div class="mz"><b><i class="sf" style="background:${FARBE[((q.f | 0) % 4 + 4) % 4]}"></i>${K.esc(q.n)}${q.id === ich ? ' (du)' : ''}</b><div class="kl">${chip(2 + i * 2)}${chip(3 + i * 2)}</div></div>`).join('')}<div class="mz"><b>Event</b><div role="group"><button data-kp="weg">Verlassen</button></div></div></div><footer><button data-x class="main">Zurück</button></footer>`);
      $('panel').onclick = e => { const k = e.target.closest('button'); if (!k) return; try { G.audio.click(); } catch { } if ('x' in k.dataset) return G.imMenu ? G.modus(false) : ui.close(); if (k.dataset.kp === 'weg') K.verlassen(); }; try { $('panel').querySelector('[data-x]').focus({ preventScroll: true }); } catch { } /* Enter soll nicht auf «Verlassen» liegen */ };
    // Offenes Fenster nachführen: nur die Texte, damit kein Knopf unter dem Finger verschwindet
    const fensterNeu = x => { const e = fensterOffen(); if (!e) return; const s = `${x.f}|${reihe(x).map(q => q.id).join()}`; if (s !== e.dataset.sn) return fenster(); const W = werte(x); e.querySelectorAll('[data-sw]').forEach((c, i) => { const w = W[i]; if (!w) return; if (c.textContent !== w[0]) c.textContent = w[0]; c.classList.toggle('an', w[1]); }); };
    const hudMal = (x, lauf) => { if (!hud) { hud = document.createElement('div'); hud.id = 'schneeH'; hud.className = 'plate'; hud.setAttribute('aria-hidden', 'true'); hud.innerHTML = '<span>Pisten</span><i><u></u></i><b></b><em></em><span>Wege</span><i><u></u></i><b></b>'; ($('hud') || document.body).append(hud); }
      const [wf, wn] = wege(x), rs = rest(), t = x.f === 1 ? '✓' : x.f ? '9:00' : zeit(rs), s = `${x.p}|${wf}|${wn}|${t}`; if (hud.hidden) hud.hidden = false; if (s === hudAlt) return; hudAlt = s; const B = hud.querySelectorAll('b'), U = hud.querySelectorAll('u'); B[0].textContent = `${x.p} %`; B[1].textContent = `${wf}/${wn}`; U[0].style.width = `${x.p}%`; U[1].style.width = `${wn ? wf / wn * 100 : 100}%`; U[0].className = x.p >= 100 ? 'ok' : ''; U[1].className = wf >= wn ? 'ok' : ''; hud.querySelector('em').textContent = t; hud.classList.toggle('eil', lauf && rs <= 60); };
    // Wegpunkte: die zwei nächsten Schneehaufen und die zwei nächsten Stücke Piste, die noch nicht gespurt sind
    const vek = [], pinsNeu = (x, lauf) => { const L = []; if (lauf && Q) { const px = P.pos.x, pz = P.pos.z, H = [], O = []; let n = 0; G.piles.forEach((p, i) => { if (p.hp > 0 && x.v[i] === '0') H.push([Math.hypot(p.x - px, p.z - pz), p]); }); H.sort((a, b) => a[0] - b[0]); for (const h of H.slice(0, 2)) L.push([h[1].m.position, P.mode === 'fraese' ? 'Schnee fräsen' : 'Schnee im Weg', 'go', 2.4]);
        if (P.mode === 'walk') { const c = P.veh.cat, t = P.veh.toeff, d = v => Math.hypot(v.x - px, v.z - pz), v = d(c) < d(t) ? c : t; if (d(v) > 4) L.push([v.m.position, v === c ? 'Pistenfahrzeug' : 'Schneetöff', '', 2.4]); } /* ausgestiegen: zurück zum nächsten eigenen Fahrzeug */
        if (x.p < 100) { for (let g = 0; g < Q.segN.length; g++) if (Q.segN[g] && Q.segG[g] < Q.segN[g] * SOLL) { const o = Q.segO[g], d = Math.hypot(o[0] - px, o[1] - pz); if (d > 14) O.push([d, o]); /* das Stück, auf dem ich gerade stehe, braucht keinen Wegpunkt */ } O.sort((a, b) => a[0] - b[0]); for (const o of O.slice(0, 2)) { const v = vek[n] || (vek[n] = new THREE.Vector3()); n++; v.set(o[1][0], G.surf(o[1][0], o[1][1]), o[1][1]); L.push([v, 'Hier spuren', 'go', 2.4]); } } } pinL = L; };
    const schlussLokal = () => { const x = X(); if (!x || !x.f || endeDa) return; endeDa = true; const [wf, wn] = wege(x); try { x.f === 1 ? G.audio.done?.() : G.audio.horn?.(1); if (x.f === 1) G.audio.bell?.(2); } catch { }
      ansage(x.f === 1 ? 'Geschafft!' : 'Nicht ganz', x.f === 1 ? `Der Berg öffnet pünktlich. Ihr hattet noch ${zeit(x.r)} Minuten Zeit.` : `Es ist 9 Uhr: Pisten ${x.p} %, Wege ${wf} von ${wn}.`, x.f === 1); try { ui.tasks(true); } catch { }
      setTimeout(() => { if (X()?.f && !ui.open && !G.stop) try { G.koop.fenster(); } catch { } }, 3800); };
    const haus = () => { const r = K.raum(), x = X(); if (!r || G.stop) { clearInterval(takt); takt = 0; if (hud) hud.hidden = true; return; } if (!x || r.st !== 'spiel') return; const lauf = r.ph === 'bau' && !x.f, t = performance.now();
      if (!Q || Q.fuer !== x.n) { baue(x.n); scan(true); }
      if (lauf) { scan(); haufenTakt(x); const m = Math.round(meinM); if (!K.wirt() && m > (x.b[ich]?.[0] || 0) && t - meldT > 2000) { meldT = t; K.sende({ t: 'b', m }); } if (K.wirt() && neuX && t - wT > 300) { neuX = false; K.teilen(); }
        for (const id of Object.keys(x.b)) { const w = x.b[id][1]; if (w > (wegAlt[id] || 0) && id !== ich) G.toast(`${K.namen[id] || 'Jemand'} hat einen Weg geräumt.`, 'good'); wegAlt[id] = w; }
        const [wf, wn] = wege(x); if (!zielP && x.p >= 100) { zielP = true; if (wf < wn) ansage('Pisten fertig!', 'Jetzt noch die Schneehaufen auf den Wegen im Dorf.'); } if (!zielW && wn && wf >= wn) { zielW = true; if (x.p < 100) ansage('Wege frei!', 'Jetzt noch die Pisten spuren.'); }
        if (!warn1 && rest() <= 60 && rest() > 0) { warn1 = true; ansage('Noch 1 Minute', 'Um 9 Uhr öffnet das Skigebiet.'); try { G.audio.bell?.(1); } catch { } } }
      else if (x.f) schlussLokal();
      pinsNeu(x, lauf); hudMal(x, lauf); fensterNeu(x); };
    const lies = x => { // Gast: was vom Gastgeber kommt, gilt als fremd
      if (!platzDa && K.rolle() === 'gast' && G.koopEv?.id === ID && G.koopEv.still && G.title === false) { platzDa = true; try { platzSchnee(); } catch (e) { console.warn('Koop', e); } } /* vor dem Start, bevor koop.js sich den Schnee merkt: Sonst gingen all diese Felder als «geändert» an die anderen */
      if (!x || typeof x !== 'object') return null; const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi ? v : lo, o = { n: int(x.n, 2, 4), p: int(x.p, 0, 100), v: typeof x.v === 'string' && /^[-01]{12}$/.test(x.v) ? x.v : '------------', b: {}, f: int(x.f, 0, 2), r: int(x.r, 0, 3600) };
      if (x.b && typeof x.b === 'object') for (const id of Object.keys(x.b).slice(0, 8)) { const a = x.b[id]; if (id === '__proto__' || id === 'constructor' || id === 'prototype' || id.length > 12 || !Array.isArray(a)) continue; o.b[id] = [int(Math.round(+a[0] || 0), 0, 999999), int(a[1], 0, 12)]; } return o; };

    G.koop.event(ID, {
      karte: { n: 'Es hat geschneit', kurz: 'Zusammen gegen die Uhr', bau: 'Räumt die Wege im Dorf und spurt die Pisten.', von: VON, bis: BIS, std: STD, los: 'Um 9 Uhr öffnet das Skigebiet. Ihr habt 6 Minuten.', eigen: 1, ohneBett: 1,
        regeln: ['Über Nacht ist viel Schnee gefallen. Um 9 Uhr öffnet das Skigebiet: Ihr habt 6 Minuten (im Spiel 6 bis 9 Uhr).', 'Ihr arbeitet zusammen. Jeder sitzt schon in einem Fahrzeug, der Pflug ist unten.', 'Pisten spuren: Fahr über die verschneiten Pisten, hinauf und hinunter. Es zählt die ganze Breite.', 'Wege räumen: Fahr im Dorf mit dem Pflug durch die Schneehaufen.', 'Die Wegpunkte zeigen, wo noch Arbeit ist. Ist alles vor 9 Uhr fertig, habt ihr es geschafft.'] },
      lies,
      wirtWelt() { nWelt = anzahl(); for (const p of G.piles) G.verwehungWeg(p); /* die Verwehungen vom Morgen spurlos weg, sonst bleiben unter dem Neuschnee Dellen */ G.freshAmt = FALL; /* geht mit dem Spielstand mit: So liegt bei allen gleich viel Schnee auf den Pisten */ S.fall(FALL, 255); S.leer(); /* unter den Hallendächern liegt nie Schnee */ G.verwehungen(HAUFEN[nWelt]); try { G.verwehungPruefen(); } catch { } for (const p of G.piles) if (!(p.hp > 0) && p.alt) sacken(p); },
      wirtPhase(ph) { const r = K.raum(); if (ph === 'bau') { const n = nWelt || anzahl(); r.x = { n, p: 0, v: G.piles.slice(0, 12).map(p => p.hp > 0 ? '0' : '-').join('').padEnd(12, '-'), b: {}, f: 0, r: 0 }; neuX = false; wT = 0; } else if (ph === 'schluss' && r.x && !r.x.f) r.x.f = 2; },
      wirt() { wirtTakt(); },
      start() { const r = K.raum(), x = X(); if (!r || !x) return; meinM = 0; endeDa = warn1 = zielP = zielW = false; lokal = []; gesehen = []; gemeldet = []; ohne = []; wegAlt = {}; baue(x.n); scan(true); /* was jetzt schon gespurt ist, zählt niemandem */
        try { aufstellen(Math.max(0, r.sp.findIndex(s => s.id === ich))); } catch (e) { console.warn('Koop', e); } clearInterval(takt); takt = setInterval(() => { try { haus(); } catch (e) { console.warn('Koop', e); } }, 500); try { haus(); } catch (e) { console.warn('Koop', e); } },
      phase(neu) { if (neu !== 'schluss') return; try { haus(); } catch { } schlussLokal(); return true; },
      auf(von, d) { if (!K.wirt()) return; if (d.t === 'b') beitrag(von, d.m); else if (d.t === 'w') wegFrei(von, d.i); if (neuX && performance.now() - wT > 300 && K.raum()?.ph === 'bau') { neuX = false; K.teilen(); } },
      aufgaben() { const x = X(), T = K.touch; if (!x) return [['Es hat geschneit', null]]; const [wf, wn] = wege(x), A = [[`Pisten gespurt: ${x.p} %`, x.p >= 100, '', 'Fahr mit dem Pistenfahrzeug oder mit dem Schneetöff und der Pistenschaufel über die verschneiten Pisten. Der Pflug muss unten sein. Es zählt die ganze Breite.'], [`Wege im Dorf frei: ${wf} von ${wn}`, wf >= wn, '', 'Fahr mit dem Pflug durch die Schneehaufen auf den Wegen. Mit der Schneefräse geht es auch.']];
        if (x.f) return [[x.f === 1 ? 'Geschafft! Der Berg öffnet pünktlich' : 'Es ist 9 Uhr: nicht ganz geschafft', x.f === 1 ? true : null], ...A.map(a => [a[0], a[1] ? true : null]), [`Ergebnis: ${T ? 'Tipp oben rechts auf den gelben Haken' : 'Drück J'}`, null]];
        return [...A, [`Öffnung um 9 Uhr: noch ${zeit(rest())}`, null]]; },
      pins(L) { L.length = 0; for (const p of pinL) L.push(p); },
      fenster,
      titel() { return 'Es hat geschneit'; }
    });
    // Zum Prüfen ohne zweites Gerät (siehe AGENTEN.md): die Gast-Seite von Hand füttern
    G.koopSchnee = { lies, stell: i => aufstellen(i), platzSchnee, stand: () => ({ n: Q?.n, da: Q?.cnt, m: Math.round(meinM), offen: Q ? Q.segN.filter((n, g) => n && Q.segG[g] < n * SOLL).length : 0, pins: pinL.map(p => p[1]) }) };
  }
}
