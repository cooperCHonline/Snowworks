// Koop (Versuch): Zwei bis vier Spieler spielen zusammen ein Event auf dem fertigen Berg. Rahmen und Ablauf sind fest vorgegeben.
// Titelseite → «Koop»: Einer wählt das Event und bekommt einen Code, die anderen treten damit bei. Im Vorraum drückt jeder «Bereit», dann starten alle gleichzeitig.
// Der Berg ist für alle derselbe: Der Gastgeber richtet einen frischen Freispiel-Berg her und schickt ihn allen (G.save()). Anlagen bauen ist aus, Gäste und Angestellte gibt es nicht.
// Niemandes Spielstand wird angefasst (schutz()), am Ende wird nichts gespeichert. Geht der Gastgeber, endet das Event.
// Event 1, Funpark-Wettbewerb: 13 Uhr Bauzeit, bis alle bereit sind oder 17 Uhr. Dann Nacht, dann der Wettbewerbstag (der Wettbewerb selber folgt).
// Gemeinsam sind bis jetzt: wer wo steht oder fährt, Uhrzeit und Ablauf. Pisten, Funpark, Pfosten und die Fahrzeuge folgen in den nächsten Schritten.
// Verbindung: Supabase Realtime (Broadcast) im Kanal «koop-CODE», ohne Anmeldung, mit dem öffentlichen Schlüssel. Alle brauchen dieselbe Version (G.version).
// Nachrichten { a, von, an? }: h Hallo (Name, Figur, Version, Rolle) · r Raum (vom Gastgeber: Event, Stufe, Phase, Uhr, Spieler) · b bereit/geladen · w Welt · p Stand (Figur, Fahrzeug) · e Ende
// Alles, was von aussen kommt, gilt als fremd: Texte werden entschärft (sauber), Zahlen geprüft, Namen gekürzt. Nie THREE beim Laden benutzen, nur in Funktionen.
{
  const P = G.player, ui = G.ui, $ = id => document.getElementById(id), PI = Math.PI, touch = matchMedia('(pointer:coarse)').matches;
  const ORT = 'https://ndygixrhkphwrnmyfufx.supabase.co', SCHL = 'sb_publishable_UpWC4jpFsgeMLwV_uWo1ZQ_UXAlQpYZ'; // öffentlich, dieselben Werte wie in konto.js
  const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', NAME = 'snowworks.koopName', MAXSP = 4 /* Spieler in einem Event, der Gastgeber mitgezählt */;
  const TAKT = 125 /* ms zwischen zwei Standmeldungen */, SPAET = 190 /* ms: so weit hinter der neusten Meldung wird gezeichnet, damit es nicht ruckt */, STILL = 9000 /* ms ohne Meldung: der andere ist weg */, LADEN = 150000 /* so lange darf ein Gerät den Berg laden */, STD = 260000 /* ms für eine Spielstunde, wie im Freispiel */, VON = 13, BIS = 17, WETT = 10 /* Uhrzeiten: Bauzeit von bis, Beginn am Wettbewerbstag */;
  const les = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const ich = Math.random().toString(36).slice(2, 10) || 'x';
  let sb = null, kanal = null, rolle = null /* 'wirt' oder 'gast' */, code = '', wirt = null, wirtZeit = 0, nr = 0;
  let raum = null /* { ev, st: vorraum|laden|spiel, ph: bau|nacht|wett, tg, h, hT, k, sp: [{ id, n, c, b, g }] }: der Gastgeber führt ihn, alle anderen bekommen ihn zugeschickt */, meinB = false, welt = null, weltDa = false, geladen = false, startT = 0, ladeT = 0, ladeStart = 0, rT = 0, bT = 0, wT = 0, abgelehnt = '', heim = null;
  const leute = new Map();

  // ---------- Fremdes entschärfen
  const BOESE = /[<>"'`&]/g;
  const name1 = n => (typeof n === 'string' ? n : '').replace(BOESE, '').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Gast';
  const sauber = (v, t = 0) => { if (t > 14) return null; if (typeof v === 'string') return v.replace(BOESE, ''); if (typeof v === 'number') return Number.isFinite(v) ? v : 0; if (typeof v === 'boolean' || v === null) return v;
    if (Array.isArray(v)) return v.map(x => sauber(x, t + 1)); if (typeof v !== 'object') return null; const o = {}; for (const k of Object.keys(v)) { if (k === '__proto__' || k === 'constructor' || k === 'prototype' || /[<>"'`&]/.test(k)) continue; o[k] = sauber(v[k], t + 1); } return o; };
  const zahl = (x, lo, hi) => typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi;
  const meinName = () => name1(G.kontoName?.() || les(NAME) || 'Gast');

  // ---------- Leitung
  const empfang = m => { if (!m || typeof m !== 'object' || typeof m.von !== 'string' || m.von === ich || m.von.length > 12 || m.an && m.an !== ich) return;
    ({ h: aufHallo, r: aufRaum, b: aufBereit, p: aufStand, w: aufWelt, e: aufEnde })[m.a]?.(m); };
  const verbinde = c => new Promise(ja => { try { sb ||= window.supabase.createClient(ORT, SCHL, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'snowworks.koop' }, realtime: { params: { eventsPerSecond: 20 } } }); } catch { return ja(false); }
    const k = sb.channel('koop-' + c, { config: { broadcast: { self: false, ack: false } } }); k.on('broadcast', { event: 'k' }, m => { try { empfang(m.payload); } catch (e) { console.warn('Koop', e); } });
    const t = setTimeout(() => ja(false), 12000); k.subscribe(s => { if (s === 'SUBSCRIBED') { clearTimeout(t); kanal = k; ja(true); } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') { clearTimeout(t); ja(false); } }); });
  const sende = (a, d) => { try { kanal?.send({ type: 'broadcast', event: 'k', payload: { a, von: ich, ...d } }); } catch { } };
  const trenne = () => { const k = kanal; kanal = null; if (k) setTimeout(() => { try { sb.removeChannel(k); } catch { } }, 300); };
  const hallo = (an, will) => sende('h', { n: meinName(), c: G.charakter?.nr ?? 0, v: G.version, r: rolle === 'wirt' ? 'w' : 'g', an, will: will || undefined });

  // ---------- Meine Figur, so wie die anderen sie sehen (gleiche Werte wie G.playerFigure in player.js und kamera.js, aber unabhängig von der Kamera)
  const ZAHL = ['yaw', 'pitch', 'roll', 'amp', 'phase', 'geht', 'hoch', 'lenk', 'v', 'halt', 'hocke', 'pflug', 'duck', 'grab'], FEST = ['pose', 'seat', 'faehrt', 'size'], JA = ['greift', 'schiebt', 'seil', 'inAir', 'land', 'zieht', 'sturz'], WINKEL = new Set(['yaw', 'pitch', 'roll']);
  const meineFigur = () => { const m = P.mode; if (m === 'ski') return G.skiFigur(); const v = P.veh?.[m];
    if (v && m === 'fraese') { const d = v.gross ? 1.78 : 1.37, x = P.pos.x - Math.sin(P.yaw) * d, z = P.pos.z - Math.cos(P.yaw) * d; return { pos: { x, y: G.height(x, z) + G.snow.depth(x, z) * .85, z }, yaw: P.yaw, pose: 0, amp: Math.min(1, Math.abs(P.v) / 2.6), phase: P.phase * (P.v < 0 ? -1 : 1), schiebt: true, size: 1 }; }
    if (v?.m) { const c = m === 'cat' || m === 'raupe', o = c && v.m.seat || [0, .30, -.50]; v.m.updateMatrixWorld(); const w = new THREE.Vector3(...o).applyMatrix4(v.m.matrixWorld), e = new THREE.Euler().setFromQuaternion(v.m.quaternion, 'YXZ'); return { pos: w, yaw: e.y, pitch: e.x, roll: e.z - (c ? 0 : P.steer * .16), pose: 3, faehrt: c ? 2 : 1, lenk: P.steer, size: 1 }; }
    const b = { pos: P.pos, yaw: P.yaw, size: 1.03, pose: 0, amp: 0, phase: G.U.uTime.value }; if (m === 'walk') { const t = P.gang || { v: 0, h: 0, r: 0 }; b.phase = P.bob || 0; b.geht = t.v; b.amp = .55 * G.ss(.12, 1.1, t.v); b.hoch = t.h > .02 ? t.h : 0; b.roll = t.r; return b; }
    if (m === 'wait') { b.pose = 1; return b; } const l = P.lift; if (!l) return b; return { ...b, yaw: l.yaw + (l.kind === 'gondel' && P.seat >= 4 ? PI : 0), pose: l.t === 2 ? 3 : 4, seil: l.t === 0, seat: P.seat, pitch: l.t === 2 ? 0 : -.05 }; };
  const r3 = x => Math.round(x * 1000) / 1000; let tp, tq, ts;
  const packe = () => { const f = meineFigur(); if (!f?.pos) return null; const o = { p: [r3(f.pos.x), r3(f.pos.y), r3(f.pos.z)] }; for (const k of ZAHL) if (typeof f[k] === 'number' && f[k]) o[k] = r3(f[k]); for (const k of FEST) if (typeof f[k] === 'number' && f[k]) o[k] = f[k]; for (const k of JA) if (f[k]) o[k] = 1;
    const v = P.veh?.[P.mode]; if (v?.m) { tp ||= new THREE.Vector3(); tq ||= new THREE.Quaternion(); ts ||= new THREE.Vector3(); v.m.updateMatrixWorld(); v.m.matrixWorld.decompose(tp, tq, ts); o.f = [P.mode, r3(tp.x), r3(tp.y), r3(tp.z), r3(tq.x), r3(tq.y), r3(tq.z), r3(tq.w)]; } return o; };

  // ---------- Die anderen: Figur, Fahrzeug und Namensschild
  const neuerMensch = (id, n, c) => { const ch = G.CHARAKTER?.[Number.isInteger(c) ? c : 0] || G.CHARAKTER?.[0], look = ch ? ch.mach() : P.look; look.ski = 7; look.schnee = .1;
    const q = { id, name: name1(n), fig: { pos: new THREE.Vector3(0, -999, 0), look, id: 9600 + (nr++ % 90), size: 1.03, pose: 0, amp: 0 }, a: null, b: null, zuletzt: performance.now(), wagen: {}, fz: null, tafel: null }; leute.set(id, q); return q; };
  const weg = (q, still) => { leute.delete(q.id); if (q.tafel) { G.scene.remove(q.tafel); q.tafel.material.map?.dispose(); q.tafel.material.dispose(); } for (const w of Object.values(q.wagen)) G.scene.remove(w.m); if (!still && !G.title) G.toast(`${q.name} ist gegangen.`); };
  const gut = f => f && typeof f === 'object' && Array.isArray(f.p) && f.p.length === 3 && f.p.every(x => zahl(x, -9000, 9000)) && ZAHL.every(k => f[k] === undefined || zahl(f[k], -1e7, 1e7)) && FEST.every(k => f[k] === undefined || zahl(f[k], 0, 99))
    && (f.f === undefined || Array.isArray(f.f) && f.f.length === 8 && typeof f.f[0] === 'string' && f.f[0].length < 12 && f.f.slice(1).every(x => zahl(x, -9000, 9000)));
  // Wer im Raum ist, bekommt beim ersten Stand eine Figur. Fremde werden überhört
  const aufStand = m => { let q = leute.get(m.von); if (!q) { const s = raum?.st === 'spiel' && raum.sp.find(s => s.id === m.von); if (!s) return; q = neuerMensch(s.id, s.n, s.c); } if (!gut(m.f)) return; const t = performance.now(); q.a = q.b; q.b = { t, f: m.f }; q.zuletzt = t; if (m.von === wirt) wirtZeit = t; };
  const lerp = (a, b, u) => a + (b - a) * u;
  const misch = (q, zeit) => { const B = q.b, A = q.a && B.t - q.a.t < 1500 && Math.hypot(B.f.p[0] - q.a.f.p[0], B.f.p[2] - q.a.f.p[2]) < 30 ? q.a : B, u = A === B ? 1 : G.clamp((zeit - A.t) / Math.max(1, B.t - A.t), 0, 1.3), f = q.fig, a = A.f, b = B.f;
    f.pos.set(lerp(a.p[0], b.p[0], u), lerp(a.p[1], b.p[1], u), lerp(a.p[2], b.p[2], u)); for (const k of ZAHL) { const x = a[k] || 0, y = b[k] || 0; f[k] = WINKEL.has(k) ? x + G.angDiff(x, y) * u : lerp(x, y, u); } for (const k of FEST) f[k] = b[k] || 0; f.size ||= 1.03; for (const k of JA) f[k] = !!b[k];
    // Fahrzeug: eine Kopie vom eigenen Modell (teilt Formen und Farben, kostet fast keinen Speicher), ohne Lampen
    const k = b.f?.[0], v = k && P.veh?.[k]?.m; if (q.fz && q.fz.k !== k) { q.fz.m.visible = false; q.fz = null; } if (!v) return;
    let w = q.wagen[k]; if (!w) { try { const c = v.clone(); const L = []; c.traverse(o => { if (o.isLight) L.push(o); }); for (const o of L) o.parent?.remove(o); c.visible = true; G.scene.add(c); w = q.wagen[k] = { k, m: c, q: new THREE.Quaternion(), r: new THREE.Quaternion() }; } catch { return; } }
    q.fz = w; w.m.visible = true; const af = a.f?.[0] === k ? a.f : b.f, bf = b.f; w.m.position.set(lerp(af[1], bf[1], u), lerp(af[2], bf[2], u), lerp(af[3], bf[3], u)); w.q.set(af[4], af[5], af[6], af[7]).normalize(); w.r.set(bf[4], bf[5], bf[6], bf[7]).normalize(); w.m.quaternion.copy(w.q).slerp(w.r, Math.min(1, u)); };
  const schild = q => { if (!q.tafel) { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.font = '600 34px "Barlow Condensed", "Arial Narrow", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 7; x.strokeStyle = 'rgba(8,16,30,.9)'; x.strokeText(q.name, 128, 34); x.fillStyle = '#fff'; x.fillText(q.name, 128, 34);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; q.tafel = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); q.tafel.renderOrder = 5; G.scene.add(q.tafel); }
    const f = q.fig, d = f.pos.distanceTo(G.cam.position), s = G.clamp(d / 12, .5, 3.4); q.tafel.visible = d < 110 && d > 1.2; q.tafel.position.set(f.pos.x, f.pos.y + (q.fz ? 2.5 : f.pose === 3 ? 1.55 : 2.12) + (s - 1) * .18, f.pos.z); q.tafel.scale.set(2.1 * s, .525 * s, 1); };
  const figuren = () => { const out = [], zeit = performance.now() - SPAET; for (const q of leute.values()) { if (!q.b) continue; try { misch(q, zeit); schild(q); out.push(q.fig); } catch (e) { console.warn('Koop', e); } } return out; };
  { const t0 = G.teamLeute; G.teamLeute = () => leute.size ? [...t0(), ...figuren()] : t0(); }
  // ---------- Events: Rahmen und Ablauf sind fest vorgegeben. Weitere Events hängen sich hier ein
  const EVENTS = {
    park: { n: 'Funpark-Wettbewerb', pic: 'park', kurz: 'Zusammen bauen, dann fahren', bau: 'Baut zusammen einen Funpark. Morgen ist der Wettbewerb.', tipp: 'Häng den Funpark-Anhänger an ein Fahrzeug. Zu Fuss öffnest du sein Inventar und stellst Module auf.' },
    rennen: { n: 'Skirennen', pic: 'ski1', folgt: 1 },
    schnee: { n: 'Es hat geschneit', pic: 'cat3', folgt: 1 } };
  const esc = s => String(s ?? '').replace(BOESE, '');
  const mich = () => raum?.sp.find(s => s.id === ich), anzahl = () => raum ? raum.sp.filter(s => s.id === ich && rolle === 'gast' ? meinB : s.b).length : 0;
  // Die gemeinsame Uhr: Der Gastgeber gibt sie vor, dazwischen läuft sie auf jedem Gerät gleich schnell weiter
  const uhrzeit = () => { if (!raum || raum.st !== 'spiel') return VON; if (raum.ph === 'nacht') return 21.5; return Math.min(raum.ph === 'wett' ? 16 : BIS, raum.h + (performance.now() - raum.hT) / STD); };

  // ---------- Der eigene Spielstand bleibt unberührt: Solange ein Event läuft, schreibt und löscht niemand die Spielstände auf diesem Gerät
  let geschuetzt = false;
  const schutz = () => { if (geschuetzt) return; geschuetzt = true; const S = Storage.prototype, s0 = S.setItem, r0 = S.removeItem, RE = /^(buegellift\.v1|cooper\.frei\.v1|snowworks\.(plaetze|notfall))/;
    S.setItem = function (k, v) { if (this === localStorage && RE.test(k)) return; return s0.call(this, k, v); }; S.removeItem = function (k) { if (this === localStorage && RE.test(k)) return; return r0.call(this, k); }; };
  { const b0 = G.buy; G.buy = (...a) => G.besuch ? void G.toast('Im Koop-Event ist der Berg fertig gebaut.') : b0(...a); const s0 = G.sleep; G.sleep = (...a) => G.besuch ? void G.toast('Im Koop-Event geht es gemeinsam in die Nacht, sobald alle bereit sind.') : s0(...a);
    const u0 = ui.summary; ui.summary = (...a) => { if (!G.besuch) return u0.apply(ui, a); };
    const o0 = G.openDay; G.openDay = (...a) => G.koopEv ? void G.toast('Im Koop-Event bleibt das Skigebiet für Gäste geschlossen.') : o0(...a); const c0 = G.closeDay; G.closeDay = (...a) => G.koopEv ? undefined : c0(...a); }

  // ---------- Decke über allem: Laden, Nacht und Meldungen
  { const c = document.createElement('style'); c.textContent = '#koopV{position:fixed;inset:0;z-index:70;background:#050b18;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px;text-align:center;font:500 clamp(16px,2.4vh,20px)/1.4 Barlow,Arial,sans-serif}#koopV b{font:700 clamp(26px,5vh,44px)/1 "Barlow Condensed","Arial Narrow",Arial,sans-serif;text-transform:uppercase;letter-spacing:.03em}#koopV p{margin:0;max-width:30em}#koopV button{font:600 18px/1 Barlow,Arial,sans-serif;color:#0b1728;background:#ffc933;border:0;border-radius:0;min-height:48px;padding:0 26px;cursor:pointer}'
      + '.kp{display:flex;flex-direction:column;gap:clamp(6px,1.4vh,14px)}.kp .kc{font:700 clamp(40px,9vh,76px)/1 "Barlow Condensed","Arial Narrow",Arial,sans-serif;letter-spacing:.16em;color:#ffc933}.kf{color:#ff9d8a;margin:0;font:600 clamp(14px,1.9vh,17px)/1.35 Barlow,Arial,sans-serif}.kp .kl{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.kp .ks{font:600 clamp(14px,1.9vh,18px)/1 Barlow,Arial,sans-serif;color:#c3cfde;background:#22344f;padding:10px 12px}.kp .ks.an{background:#ffc933;color:#12263f}.kp .ks.an::after{content:" \\2713"}.kp .kw{color:#c3cfde;font:500 clamp(14px,1.9vh,17px)/1.4 Barlow,Arial,sans-serif}'
      + '#panel.arbeit .jobs.kj{grid-template-columns:repeat(3,minmax(0,1fr))}#panel.arbeit .jobs.kj button:disabled{opacity:.42!important;cursor:default}#panel.arbeit .jobs.kj button:disabled img{filter:grayscale(.7)}#panel.arbeit footer.kfu{flex-wrap:wrap;gap:8px 10px}#panel.arbeit footer.kfu input{font:600 17px/1 Barlow,Arial,sans-serif;color:#fff;background:#0b1728;border:2px solid #3a4d6b;border-radius:0;min-height:44px;padding:0 10px;width:8.5em;max-width:34vw;box-sizing:border-box}#panel.arbeit footer.kfu input[name=code]{text-transform:uppercase;letter-spacing:.16em;width:6.2em}#panel.arbeit footer.kfu .kr{margin-left:auto;display:flex;align-items:center;gap:8px;flex-wrap:wrap}'
      + 'body[data-koop] #berg [data-a=buero],body[data-koop] #berg [data-a=gaeste],body[data-koop] #berg [data-a=geldM],body[data-koop] #berg [data-a=charak]{display:none!important}'; document.head.append(c); }
  const decke = (titel, text, knopf) => { let e = $('koopV'); if (!e) { e = document.createElement('div'); e.id = 'koopV'; e.setAttribute('role', 'alertdialog'); document.body.append(e); } e.textContent = ''; /* am PC hält das Spiel die Maus gefangen: freigeben, sonst lässt sich der Knopf nicht anklicken */ const frei = () => { try { if (document.pointerLockElement) document.exitPointerLock(); } catch { } }; frei(); setTimeout(frei, 300); const b = document.createElement('b'), p = document.createElement('p'); b.textContent = titel; p.textContent = text; e.append(b, p);
    if (knopf) { const k = document.createElement('button'); k.textContent = knopf; k.onclick = () => location.reload(); e.append(k); k.focus(); } };
  // Solange die Decke da ist, gehen keine Tasten ans Spiel
  addEventListener('keydown', e => { if ($('koopV') && !e.target.matches?.('#koopV button')) { e.stopImmediatePropagation(); if (e.code !== 'F5' && e.code !== 'F11' && e.code !== 'F12') e.preventDefault(); } }, true);

  // ---------- Ende und Abschied
  const GRUND = { zu: 'Der Gastgeber hat das Event beendet.', voll: 'In diesem Raum sind schon vier Spieler.', laeuft: 'Dieses Event läuft schon. Beitreten geht nur im Vorraum.', langsam: 'Dein Gerät hat zu lange geladen. Das Event hat ohne dich begonnen.', still: 'Die Verbindung ist abgebrochen.' };
  const ende = text => { const imSpiel = weltDa; if (rolle) sende('e', { g: rolle === 'wirt' ? 'zu' : 'weg' }); rolle = null; raum = null; wirt = null; clearTimeout(startT); startT = 0; clearInterval(ladeT); ladeT = 0; trenne(); for (const q of [...leute.values()]) weg(q, true);
    if (imSpiel) { G.stop = true; try { G.player.frei = false; if (G.audio?.isOn?.()) G.audio.mute(true); } catch { } return decke('Koop', text || 'Das Event ist zu Ende.', 'Zurück zum Titel'); }
    $('koopV')?.remove(); code = ''; if (G.title) menu(text); };
  const verlassen = () => { if (!rolle) return; if (weltDa) { sende('e', { g: rolle === 'wirt' ? 'zu' : 'weg' }); rolle = null; G.stop = true; return setTimeout(() => location.reload(), 150); } ende(''); };
  addEventListener('pagehide', () => { if (kanal && rolle) sende('e', { g: rolle === 'wirt' ? 'zu' : 'weg' }); });

  // ---------- Gastgeber: Raum führen
  const raumSenden = an => { if (rolle !== 'wirt' || !raum) return; rT = performance.now(); sende('r', { an, ev: raum.ev, st: raum.st, ph: raum.ph, tg: raum.tg, k: raum.k, h: r3(uhrzeit()), sp: raum.sp.map(s => [s.id, s.n, s.c, s.b ? 1 : 0, s.g ? 1 : 0]) }); neuMalen(); };
  const eindeutig = n => { let m = n, i = 2; while (raum.sp.some(s => s.n === m)) m = `${n.slice(0, 13)} ${i++}`; return m; };
  const raus = (s, grund) => { if (!raum) return; raum.sp = raum.sp.filter(q => q !== s); if (grund) sende('e', { an: s.id, g: grund }); const q = leute.get(s.id); if (q) weg(q, true); if (!G.title && raum.st === 'spiel') G.toast(`${s.n} ist gegangen.`); raumSenden(); pruefe(); };
  const phase = (ph, alt = { ...raum }) => { raum.ph = ph; raum.k++; for (const s of raum.sp) s.b = 0; meinB = false; raum.tg = ph === 'wett' ? 2 : 1; raum.h = ph === 'wett' ? WETT : VON; raum.hT = performance.now(); raumSenden(); wechsel(alt); if (ph === 'nacht') setTimeout(() => { if (rolle === 'wirt' && raum?.ph === 'nacht') phase('wett'); }, 7000); };
  const laden = () => { const alt = { ...raum }; raum.st = 'laden'; raum.k++; const t = performance.now(); for (const s of raum.sp) { s.b = s.g = 0; s.zuletzt = t; } meinB = false; ladeStart = t; raumSenden(); wechsel(alt); weltStart(null); };
  const pruefe = () => { if (rolle !== 'wirt' || !raum) return; const sp = raum.sp, alle = () => raum.sp.length >= 2 && raum.sp.every(s => s.b);
    if (raum.st === 'vorraum') { if (alle()) { if (!startT) { startT = setTimeout(() => { startT = 0; if (rolle === 'wirt' && raum?.st === 'vorraum' && alle()) laden(); }, 2500); neuMalen(); } } else if (startT) { clearTimeout(startT); startT = 0; neuMalen(); } return; }
    if (raum.st === 'laden') { if (sp.every(s => s.g)) { const alt = { ...raum }; raum.st = 'spiel'; phase('bau', alt); } return; }
    if (raum.ph === 'bau' && (sp.every(s => s.b) || uhrzeit() >= BIS)) phase('nacht'); };
  const eroeffnen = async ev => { if (rolle || !EVENTS[ev] || EVENTS[ev].folgt || G.title === false || weltDa) return false; code = Array.from({ length: 5 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join(''); rolle = 'wirt'; if (!await verbinde(code)) { rolle = null; code = ''; return false; }
    raum = { ev, st: 'vorraum', ph: 'bau', tg: 1, h: VON, hT: performance.now(), k: 0, sp: [{ id: ich, n: meinName(), c: G.charakter?.nr ?? 0, b: 0, g: 0, zuletzt: 0 }] }; meinB = false; return true; };

  // ---------- Nachrichten
  const aufHallo = m => { const n = name1(m.n), c = Number.isInteger(m.c) && m.c >= 0 && m.c < 20 ? m.c : 0;
    if (rolle === 'wirt' && raum) { if (m.r !== 'g') return; const s = raum.sp.find(s => s.id === m.von), t = performance.now();
      if (!s) { if (String(m.v) !== String(G.version)) return sende('e', { an: m.von, g: 'version', v: String(G.version).slice(0, 12) }); if (raum.st !== 'vorraum') return sende('e', { an: m.von, g: 'laeuft' }); if (raum.sp.length >= MAXSP) return sende('e', { an: m.von, g: 'voll' }); raum.sp.push({ id: m.von, n: eindeutig(n), c, b: 0, g: 0, zuletzt: t }); hallo(m.von); raumSenden(); return pruefe(); }
      s.zuletzt = t; hallo(m.von); raumSenden(); if (raum.st === 'laden' && welt && m.will) sende('w', { an: m.von, sv: welt }); return; }
    if (rolle === 'gast' && m.r === 'w' && (!wirt || wirt === m.von)) { wirt = m.von; wirtZeit = performance.now(); } };
  const aufBereit = m => { if (rolle !== 'wirt' || !raum) return; const s = raum.sp.find(s => s.id === m.von); if (!s) return; s.zuletzt = performance.now(); if (m.k !== raum.k) return; const b = m.b ? 1 : 0, g = m.g || s.g ? 1 : 0; if (s.b !== b || s.g !== g) { s.b = b; s.g = g; raumSenden(); pruefe(); } };
  const aufRaum = m => { if (rolle !== 'gast' || wirt && m.von !== wirt || !Array.isArray(m.sp) || m.sp.length > MAXSP || !EVENTS[m.ev] || EVENTS[m.ev].folgt || !['vorraum', 'laden', 'spiel'].includes(m.st)) return;
    const sp = []; for (const s of m.sp) { if (!Array.isArray(s) || typeof s[0] !== 'string' || s[0].length > 12) return; sp.push({ id: s[0], n: name1(s[1]), c: Number.isInteger(s[2]) && s[2] >= 0 && s[2] < 20 ? s[2] : 0, b: s[3] ? 1 : 0, g: s[4] ? 1 : 0 }); }
    if (!sp.some(s => s.id === ich)) { if (raum) ende('Du bist nicht mehr im Raum.'); return; }
    wirt = m.von; wirtZeit = performance.now(); const alt = raum, k = Number.isInteger(m.k) ? m.k : 0; if (!alt || alt.k !== k) meinB = false;
    raum = { ev: m.ev, st: m.st, ph: ['bau', 'nacht', 'wett'].includes(m.ph) ? m.ph : 'bau', tg: m.tg === 2 ? 2 : 1, k, h: zahl(m.h, 0, 24) ? m.h : VON, hT: performance.now(), sp };
    for (const q of [...leute.values()]) if (!sp.some(s => s.id === q.id)) { weg(q, true); if (!G.title) G.toast(`${q.name} ist gegangen.`); }
    wechsel(alt); neuMalen(); };
  const aufWelt = m => { if (rolle !== 'gast' || m.von !== wirt || weltDa || raum?.st !== 'laden' || !m.sv || typeof m.sv !== 'object') return; let sv = null; try { if (JSON.stringify(m.sv).length > 900000) throw 0; const karte = m.sv.karte; sv = sauber({ ...m.sv, karte: undefined }); if (!sv || !(sv.v >= 4)) throw 0; sv.frei = 1;
      if (typeof karte === 'string' && karte.length < 400000 && /^[\x20-\x7e]*$/.test(karte)) sv.karte = karte; /* die Schneekarte ist dicht gepackt und enthält Sonderzeichen. Sie wird nur entpackt, nie als Text gezeigt */ } catch { return ende('Der Berg liess sich nicht laden.'); }
    weltStart(sv); };
  const aufEnde = m => { if (rolle === 'wirt' && raum) { const s = raum.sp.find(s => s.id === m.von); if (s) raus(s); return; }
    if (rolle !== 'gast') return; if (m.an === ich && !raum && ['version', 'voll', 'laeuft'].includes(m.g)) { abgelehnt = m.g === 'version' ? `Ihr braucht beide dieselbe Version. Du hast ${G.version}, der Gastgeber ${name1(String(m.v || '?'))}. Ladet beide die Seite neu.` : GRUND[m.g]; rolle = null; trenne(); return; }
    if (m.von === wirt && (!m.an || m.an === ich)) ende(GRUND[m.g] || GRUND.zu); };

  // ---------- Beitreten
  const beitreten = async c => { c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!/^[A-Z2-9]{5}$/.test(c)) return 'Der Code hat fünf Zeichen, zum Beispiel K7M2P.'; if (rolle || G.title === false || weltDa) return 'Du bist schon in einem Raum.';
    rolle = 'gast'; code = c; wirt = null; raum = null; meinB = false; abgelehnt = ''; if (!await verbinde(c)) { rolle = null; code = ''; return 'Keine Verbindung. Prüf das Internet und versuch es nochmals.'; }
    return new Promise(ja => { let n = 0; const ruf = () => { if (rolle !== 'gast') return ja(abgelehnt || 'Das hat nicht geklappt.'); if (raum) return ja(''); if (n++ > 5) { rolle = null; code = ''; trenne(); return ja('Unter diesem Code ist gerade kein Raum offen.'); } hallo(undefined, 1); setTimeout(ruf, 1200); }; ruf(); }); };
  const setzBereit = v => { if (!raum) return; v = !!v; if (rolle === 'wirt') { const s = mich(); if (s) s.b = v ? 1 : 0; raumSenden(); pruefe(); } else { meinB = v; bT = performance.now(); sende('b', { b: v ? 1 : 0, g: geladen ? 1 : 0, k: raum.k }); neuMalen(); } try { ui.tasks(true); } catch { } };

  // ---------- Der Berg: Der Gastgeber richtet einen frischen Freispiel-Berg her und schickt ihn allen. Jeder lädt ihn unter der Decke
  const weltStart = sv => { if (weltDa) return; weltDa = true; decke('Koop', 'Der Berg wird vorbereitet …'); G.besuch = { koop: 1 }; G.koopEv = { id: raum.ev, still: 1 }; schutz();
    setTimeout(() => { try { G.freiStart(sv); G.staff = {}; /* keine Angestellten: Die Spieler sind das Team */ } catch (e) { console.warn('Koop', e); return ende('Der Berg liess sich nicht laden.'); }
      if (rolle === 'wirt') { try { welt = G.save(); } catch { } sende('w', { sv: welt }); }
      ladeT = setInterval(() => { if (G.warmlauf?.decke?.()) return; try { if (G.anflug?.an?.()) G.anflug.aus(); } catch { } clearInterval(ladeT); ladeT = 0; try { if (G.imMenu) G.modus(false); if (ui.open) ui.close(); } catch { } G.freeze = G.paused = true; geladen = true; if (rolle === 'wirt') { const s = mich(); if (s) s.g = 1; raumSenden(); pruefe(); } else if (raum) sende('b', { b: 0, g: 1, k: raum.k }); }, 250); }, 80); };
  const anzeige = () => { document.body.dataset.koop = '1'; const h = $('hinweis'), b = $('bBau'); if (b) b.textContent = 'Bereit'; else if (h) h.innerHTML = '<kbd>J</kbd>Bereit melden<kbd class="z">Esc</kbd>Karte und Menü'; /* Handy und Tablet: Der Hammer oben rechts (ecken.js) wird zum Knopf fürs Event */ const k = document.querySelector('#ecken [data-k=bau]'); if (k) { k.setAttribute('aria-label', 'Koop-Event, bereit melden'); k.title = 'Koop-Event'; k.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.3" fill="#ffc721"/><path d="M7.6 12.4l3 3 5.8-6.4"/></svg>'; } };
  const platz = () => { try { if (!heim) heim = [P.pos.x, P.pos.z, P.yaw]; const i = Math.max(0, raum.sp.findIndex(s => s.id === ich)), n = raum.sp.length; G.zuFuss(heim[0] + (i - (n - 1) / 2) * 1.8, heim[1], heim[2]); G.kamera?.sofort?.(); } catch (e) { console.warn('Koop', e); } };
  // Alle Geräte reagieren gleich auf einen Wechsel: Der Gastgeber ruft es selber auf, die anderen, wenn der neue Raum ankommt
  const wechsel = alt => { if (!raum) return; const a = alt || {};
    if (raum.st === 'laden' && a.st !== 'laden') { try { if (ui.open) ui.close(); } catch { } if (!weltDa) decke('Koop', 'Der Berg wird vorbereitet …'); wT = performance.now(); }
    if (raum.st === 'spiel' && a.st !== 'spiel') { if (!weltDa || !geladen) return; try { if (G.imMenu) G.modus(false); if (ui.open) ui.close(); } catch { } $('koopV')?.remove(); G.koopEv.still = 0; G.freeze = G.paused = false; platz(); try { $('toasts').textContent = ''; } catch { } anzeige(); ui.top(); ui.tasks(true); G.toast(`Es ist ${VON} Uhr. ${EVENTS[raum.ev].bau} Bauzeit bis ${BIS} Uhr.`, 'good'); if (!touch) G.mausFangen?.(); return; }
    if (raum.st === 'spiel' && a.ph !== raum.ph) { if (raum.ph === 'nacht') { try { if (G.imMenu) G.modus(false); if (ui.open) ui.close(); } catch { } G.freeze = G.paused = true; decke('Gute Nacht', 'Der Tag ist vorbei. Morgen ist der Wettbewerb.'); }
      if (raum.ph === 'wett') { try { if (G.imMenu) G.modus(false); if (ui.open) ui.close(); } catch { } $('koopV')?.remove(); G.freeze = G.paused = false; platz(); ui.tasks(true); G.toast('Guten Morgen! Heute ist der Wettbewerb.', 'good'); if (!touch) G.mausFangen?.(); } } };

  // ---------- Im Event: eigene Uhr, keine Gäste, keine Angestellten, kein Bauen von Anlagen
  { const f0 = G.freiTick; G.freiTick = dt => { if (!G.koopEv) return f0(dt); G.cash = 1e6; for (const l of G.lifts) l.running = l.owned && !G.zu.l[l.i]; if (raum) { G.hour = uhrzeit(); if (G.day !== raum.tg) { G.day = raum.tg; ui._d = null; } } };
    const l0 = ui.list; ui.list = () => { if (!G.koopEv || !raum) return l0.call(ui); const E = EVENTS[raum.ev], N = raum.sp.length, n = anzahl(), b = rolle === 'gast' ? meinB : !!mich()?.b, K = touch ? 'Tipp auf «Bereit»' : 'Drück J';
      if (raum.ph === 'wett') return [['Wettbewerbstag', false, '', 'Der Wettbewerb selber folgt im nächsten Schritt. Bis dahin könnt ihr den Park zusammen ausprobieren.'], [`${N} Spieler am Berg`, null]];
      return [[`${E.n}: zusammen bauen`, false, '', E.tipp], [b ? 'Du bist bereit' : 'Fertig gebaut? Melde dich bereit', b, b ? '' : 'frei', `${K}. Sind alle bereit, geht es in die Nacht.`], [`Bereit ${n}/${N}, Bauzeit bis ${BIS} Uhr`, null]]; };
    const t0 = ui.tasks; ui.tasks = f => { t0.call(ui, f); if (G.koopEv && raum) $('phase').textContent = raum.ph === 'wett' ? 'Wettbewerb' : 'Bauzeit'; };
    const o0 = ui.top; ui.top = () => { o0.call(ui); if (G.koopEv) $('cash').textContent = 'Koop'; };
    const a0 = ui.arbeit; ui.arbeit = (...a) => G.koopEv ? G.koopEv.still ? undefined : evFenster() : a0.apply(ui, a);
    const s0 = ui.shop; ui.shop = (...a) => G.koopEv ? G.koopEv.still ? undefined : evFenster() : s0.apply(ui, a);
    const b = $('berg'); if (b) new MutationObserver(() => { if (!G.koopEv) return; const k = b.querySelector('[data-a=arbeit] b'), e = b.querySelector('[data-a=titel]'); if (k && k.textContent !== 'Koop-Event') k.textContent = 'Koop-Event'; if (e && e.textContent !== 'Event verlassen') e.textContent = 'Event verlassen'; const g = b.querySelector('.geld b'); if (g && g.textContent !== 'Koop') g.textContent = 'Koop'; }).observe(b, { childList: true, subtree: true, characterData: true }); }

  // ---------- Takt: Raum senden (Gastgeber), sich melden (alle anderen), Stand senden, Stille bemerken
  let letzter = '', gesendet = 0, tick = 0;
  setInterval(() => { if (!kanal || !rolle) return; const t = performance.now(); if (t - tick > 2500) { /* die Seite stand still (Laden, anderer Tab, Handy gesperrt): Die Stille der anderen zählt erst ab jetzt */ for (const q of leute.values()) q.zuletzt = Math.max(q.zuletzt, t - 2000); if (raum) for (const s of raum.sp) s.zuletzt = Math.max(s.zuletzt || 0, t - 2000); wirtZeit = Math.max(wirtZeit, t - 2000); } tick = t;
    if (rolle === 'wirt' && raum) { for (const s of [...raum.sp]) if (s.id !== ich && t - s.zuletzt > (raum.st === 'laden' && !s.g ? LADEN : STILL)) raus(s, raum.st === 'laden' && !s.g ? 'langsam' : 'still'); if (!raum) return; if (t - rT > 2000) raumSenden(); pruefe(); }
    if (rolle === 'gast') { if (wirt && raum && t - wirtZeit > STILL + 6000) return ende('Die Verbindung zum Gastgeber ist abgebrochen.'); if (raum && t - bT > 2000) { bT = t; sende('b', { b: meinB ? 1 : 0, g: geladen ? 1 : 0, k: raum.k }); } if (raum?.st === 'laden' && !weltDa && t - wT > 4000) { wT = t; hallo(wirt, 1); } }
    if (!raum || raum.st !== 'spiel' || !geladen || G.title || G.stop) return;
    let f = null; try { f = packe(); } catch { } if (f) { const s = JSON.stringify(f); if (s !== letzter || t - gesendet > 1000) { letzter = s; gesendet = t; sende('p', { f }); } } }, TAKT);

  // ---------- Fenster: Koop-Menü und Vorraum auf der Titelseite, Event-Fenster im Spiel. Alle im blauen Stil der anderen Fenster
  const offen = () => ui.open === 'arbeit' ? $('panel')?.querySelector('[data-koop]')?.dataset.koop : null;
  let gemalt = ''; const sig = () => JSON.stringify([raum.st, raum.ph, raum.sp.map(s => [s.id, s.n, s.b ? 1 : 0, s.g ? 1 : 0]), meinB, !!startT, rolle]);
  const neuMalen = () => { if (G.koopEv && raum && !G.title && !G.stop) { try { ui.tasks(); } catch { } } const k = offen(); if (!k || k === 'menu') return; if (!raum) return; const s = sig(); if (s === gemalt) return; if (k === 'vorraum') vorraum(); else if (k === 'ev') evFenster(); };
  const spieler = () => raum.sp.map(s => `<span class="ks${(s.id === ich && rolle === 'gast' ? meinB : s.b) ? ' an' : ''}">${esc(s.n)}${s.id === ich ? ' (du)' : ''}</span>`).join('');
  const merkName = () => { const n = $('panel')?.querySelector('[name=name]'); if (n) { try { localStorage.setItem(NAME, name1(n.value)); } catch { } } };
  const menu = hinweis => { G.freeze = true; ui.panel('arbeit', `<header><h2>Koop</h2><p>Spielt zu zweit bis zu viert ein Event auf dem fertigen Berg. Noch ein Versuch. Alle brauchen dieselbe Version (${esc(G.version)}).</p></header><ul class="jobs kj" data-koop="menu">${Object.entries(EVENTS).map(([k, E]) => `<li><button data-ev="${k}" ${E.folgt ? 'disabled' : ''}><img alt="" ${G.pics?.[E.pic] ? `src="${G.pics[E.pic]}"` : ''}><b>${E.n}</b><span>${E.folgt ? 'Folgt' : E.kurz}</span></button></li>`).join('')}</ul>${hinweis ? `<p class="kf" role="alert">${esc(hinweis)}</p>` : ''}<footer class="kfu"><button data-x class="main">Zurück</button><div class="kr">${G.kontoName?.() ? '' : `<input name="name" maxlength="16" autocomplete="off" value="${esc(les(NAME) || '')}" placeholder="Dein Name" aria-label="Dein Name">`}<input name="code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="CODE" aria-label="Code von einem Freund"><button data-kp="hin">Beitreten</button></div></footer>`);
    $('panel').onclick = async e => { const b = e.target.closest('button'); if (!b || b.disabled) return; try { G.audio.start(); G.audio.click(); } catch { } if ('x' in b.dataset) return ui.close(); merkName();
      if (b.dataset.ev) { b.disabled = true; const ok = await eroeffnen(b.dataset.ev); if (offen() === 'menu') ok ? vorraum() : menu('Das hat nicht geklappt. Prüf das Internet und versuch es nochmals.'); }
      if (b.dataset.kp === 'hin') { b.disabled = true; b.textContent = 'Verbinde …'; const f = await beitreten($('panel').querySelector('[name=code]')?.value); if (offen() === 'menu') f ? menu(f) : vorraum(); } }; };
  const vorraum = hinweis => { if (!raum) return menu(hinweis); G.freeze = true; const E = EVENTS[raum.ev], N = raum.sp.length, n = anzahl(), b = rolle === 'gast' ? meinB : !!mich()?.b; gemalt = sig();
    ui.panel('arbeit', `<header><h2>Vorraum</h2><p>${E.n}. ${rolle === 'wirt' ? 'Gib den Code deinen Freunden. ' : ''}Sind alle bereit, startet das Event für alle gleichzeitig. Zwei bis vier Spieler.</p></header><div class="mf kp" data-koop="vorraum"><div class="mz"><b>Code</b><span class="kc">${esc(code)}</span></div><div class="mz"><b>Spieler</b><div class="kl">${spieler()}</div></div><div class="mz"><b>Bereit ${n}/${N}</b><div role="group"><span class="kw">${N < 2 ? 'Warte auf Mitspieler' : n === N ? 'Alle bereit, es geht los …' : ''}</span><button data-kp="bereit" class="${b ? 'an' : ''}">${b ? 'Ich bin bereit' : 'Bereit'}</button></div></div>${hinweis ? `<p class="kf" role="alert">${esc(hinweis)}</p>` : ''}</div><footer><button data-kp="weg" class="main">Verlassen</button></footer>`);
    $('panel').onclick = e => { const k = e.target.closest('button')?.dataset.kp; if (!k) return; try { G.audio.start(); G.audio.click(); } catch { } if (k === 'bereit') setzBereit(!(rolle === 'gast' ? meinB : mich()?.b)); if (k === 'weg') verlassen(); }; };
  const evFenster = () => { if (!raum) return; G.freeze = true; const E = EVENTS[raum.ev], N = raum.sp.length, n = anzahl(), b = rolle === 'gast' ? meinB : !!mich()?.b, bau = raum.ph === 'bau'; gemalt = sig();
    ui.panel('arbeit', `<header><h2>Koop-Event</h2><p>${E.n}. ${bau ? `${E.bau} Bauzeit bis ${BIS} Uhr, oder bis alle bereit sind.` : 'Wettbewerbstag. Der Wettbewerb selber folgt im nächsten Schritt.'}</p></header><div class="mf kp" data-koop="ev"><div class="mz"><b>Spieler</b><div class="kl">${spieler()}</div></div>${bau ? `<div class="mz"><b>Bereit ${n}/${N}</b><div role="group"><button data-kp="bereit" class="${b ? 'an' : ''}">${b ? 'Ich bin bereit' : 'Bereit'}</button></div></div>` : ''}<div class="mz"><b>Event</b><div role="group"><button data-kp="weg">Verlassen</button></div></div></div><footer><button data-x class="main">Zurück</button></footer>`);
    $('panel').onclick = e => { const k = e.target.closest('button'); if (!k) return; G.audio?.click?.(); if ('x' in k.dataset) return G.imMenu ? G.modus(false) : ui.close(); if (k.dataset.kp === 'bereit') setzBereit(!(rolle === 'gast' ? meinB : mich()?.b)); if (k.dataset.kp === 'weg') verlassen(); }; };
  // Eingabe im Code-Feld: Enter tritt bei (sonst schlösse Enter das Fenster, siehe player.js)
  addEventListener('keydown', e => { const k = e.target; if (offen() !== 'menu' || !k.matches?.('input')) return; if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.stopImmediatePropagation(); e.preventDefault(); if (k.name === 'code') $('panel').querySelector('[data-kp=hin]')?.click(); else $('panel').querySelector('[name=code]')?.focus(); } }, true);
  // Titelseite: ein eigener Eintrag unter dem Freispiel
  { const f = $('frei'); if (f) { const k = document.createElement('button'); k.id = 'koopK'; k.innerHTML = 'Koop<small>Zusammen mit Freunden, ein Versuch</small>'; k.onclick = () => { try { G.audio.start(); } catch { } menu(); }; f.after(k); } }

  G.koop = { rolle: () => rolle, code: () => code, raum: () => raum && { ...raum, h: uhrzeit(), sp: raum.sp.map(s => ({ ...s, b: s.id === ich && rolle === 'gast' ? (meinB ? 1 : 0) : s.b })) }, leute: () => [...leute.values()].map(q => ({ name: q.name, x: q.fig.pos.x, y: q.fig.pos.y, z: q.fig.pos.z, fahrzeug: q.fz?.k || '', pose: q.fig.pose })), eroeffnen, beitreten, bereit: setzBereit, verlassen, menu, fenster: () => G.koopEv ? evFenster() : raum ? vorraum() : menu() };
}
