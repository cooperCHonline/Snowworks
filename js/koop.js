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
    ({ h: aufHallo, r: aufRaum, b: aufBereit, p: aufStand, w: aufWelt, e: aufEnde, s: aufBau, q: aufBauFrage, a: aufBauAlles, t: aufTrick, k: aufSchnee, v: aufFz, o: aufLos })[m.a]?.(m); };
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
  const r3 = x => Math.round(x * 1000) / 1000;
  const packe = () => { const f = meineFigur(); if (!f?.pos) return null; const o = { p: [r3(f.pos.x), r3(f.pos.y), r3(f.pos.z)] }; for (const k of ZAHL) if (typeof f[k] === 'number' && f[k]) o[k] = r3(f[k]); for (const k of FEST) if (typeof f[k] === 'number' && f[k]) o[k] = f[k]; for (const k of JA) if (f[k]) o[k] = 1;
    const v = P.veh?.[P.mode]; if (v?.m) o.f = [P.mode, r3(P.pos.x), r3(P.pos.z), r3(P.yaw), v.drag ? v.kit : -1, v.blade === false ? 0 : 1]; return o; };

  // ---------- Gemeinsame Flotte
  const FZ = ['alt', 'toeff', 'raupe', 'cat', 'fraese'];
  const setzKit = (v, k) => { k = Number.isInteger(k) && k >= 0 && G.KITS?.[k] && v.hitch ? k : -1; if ((v.drag ? v.kit : -1) === k) return; try { if (v.drag) { v.m.remove(v.drag); v.drag = null; } v.kit = k; if (k >= 0) { v.dy = v.yaw; G.setDrag(v, Math.max(0, v.wide || 0)); } G.tafeln.depot(); } catch (e) { console.warn('Koop', e); } };
  const fzFrei = (k, id) => { const v = P.veh?.[k]; if (v && v.fern === id) v.fern = null; };
  const fzStand = k => { const v = P.veh[k]; return [k, r3(v.x), r3(v.z), r3(v.yaw), v.drag ? v.kit : -1, v.blade === false ? 0 : 1]; };
  const fzOk = a => Array.isArray(a) && a.length >= 6 && FZ.includes(a[0]) && a.slice(1, 6).every(x => zahl(x, -9000, 9000));
  const fzSetz = a => { const v = P.veh[a[0]]; v.x = a[1]; v.z = a[2]; v.yaw = a[3]; v.blade = !!a[5]; setzKit(v, a[4]); try { G.rest(v); } catch { } };
  // Jemand ist ausgestiegen: Das Fahrzeug steht genau dort, wo er es abgestellt hat
  const aufFz = m => { if (raum?.st !== 'spiel' || !mitglied(m.von) || !fzOk(m.f)) return; const k = m.f[0], v = P.veh[k]; if (P.mode === k || v.fern && v.fern !== m.von) return; v.fern = null; const q = leute.get(m.von); if (q?.fz === k) q.fz = null; fzSetz(m.f); };
  // Abgestellte Anhänger
  let losAlt = '';
  const aufLos = m => { if (raum?.st !== 'spiel' || !mitglied(m.von) || !Array.isArray(m.l) || m.l.length > 12) return; const a = m.l.filter(e => Array.isArray(e) && e.length === 4 && Number.isInteger(e[0]) && G.KITS?.[e[0]] && e.slice(1).every(x => zahl(x, -9000, 9000))); try { G.los.load(a); G.tafeln.depot(); losAlt = JSON.stringify(G.los.pack()); } catch (e) { console.warn('Koop', e); } };
  { const e0 = G.enter; G.enter = k => { if (G.koopEv && raum?.st === 'spiel') { const v = P.veh?.[k], q = v?.fern && leute.get(v.fern); if (q) return void G.toast(`${q.name} fährt schon damit.`); } return e0(k); }; }

  // ---------- Die anderen: Figur, Fahrzeug und Namensschild
  const neuerMensch = (id, n, c) => { const ch = G.CHARAKTER?.[Number.isInteger(c) ? c : 0] || G.CHARAKTER?.[0], look = ch ? ch.mach() : P.look; look.ski = 7; look.schnee = .1;
    const q = { id, name: name1(n), fig: { pos: new THREE.Vector3(0, -999, 0), look, id: 9600 + (nr++ % 90), size: 1.03, pose: 0, amp: 0 }, a: null, b: null, zuletzt: performance.now(), fz: null, tafel: null }; leute.set(id, q); return q; };
  const weg = (q, still) => { leute.delete(q.id); if (q.tafel) { G.scene.remove(q.tafel); q.tafel.material.map?.dispose(); q.tafel.material.dispose(); } if (q.fz) fzFrei(q.fz, q.id); if (!still && !G.title) G.toast(`${q.name} ist gegangen.`); };
  const gut = f => f && typeof f === 'object' && Array.isArray(f.p) && f.p.length === 3 && f.p.every(x => zahl(x, -9000, 9000)) && ZAHL.every(k => f[k] === undefined || zahl(f[k], -1e7, 1e7)) && FEST.every(k => f[k] === undefined || zahl(f[k], 0, 99))
    && (f.f === undefined || Array.isArray(f.f) && f.f.length === 6 && FZ.includes(f.f[0]) && f.f.slice(1).every(x => zahl(x, -9000, 9000)));
  // Wer im Raum ist, bekommt beim ersten Stand eine Figur. Fremde werden überhört
  const aufStand = m => { let q = leute.get(m.von); if (!q) { const s = raum?.st === 'spiel' && raum.sp.find(s => s.id === m.von); if (!s) return; q = neuerMensch(s.id, s.n, s.c); } if (!gut(m.f)) return; const t = performance.now(); q.a = q.b; q.b = { t, f: m.f }; q.zuletzt = t; if (m.von === wirt) wirtZeit = t; };
  const lerp = (a, b, u) => a + (b - a) * u;
  const misch = (q, zeit) => { const B = q.b, A = q.a && B.t - q.a.t < 1500 && Math.hypot(B.f.p[0] - q.a.f.p[0], B.f.p[2] - q.a.f.p[2]) < 30 ? q.a : B, u = A === B ? 1 : G.clamp((zeit - A.t) / Math.max(1, B.t - A.t), 0, 1.3), f = q.fig, a = A.f, b = B.f;
    f.pos.set(lerp(a.p[0], b.p[0], u), lerp(a.p[1], b.p[1], u), lerp(a.p[2], b.p[2], u)); for (const k of ZAHL) { const x = a[k] || 0, y = b[k] || 0; f[k] = WINKEL.has(k) ? x + G.angDiff(x, y) * u : lerp(x, y, u); } for (const k of FEST) f[k] = b[k] || 0; f.size ||= 1.03; for (const k of JA) f[k] = !!b[k];
    // Gemeinsame Flotte: Jedes Fahrzeug gibt es einmal. Fährt ein anderer, folgt das Fahrzeug hier seinem Stand
    const k = b.f?.[0]; if (q.fz && q.fz !== k) { fzFrei(q.fz, q.id); q.fz = null; } const v = k && P.veh?.[k]; if (!v) return;
    if (P.mode === k) { if (q.id < ich) { /* beide gleichzeitig eingestiegen: Einer gibt nach */ try { G.exit(); } catch { } G.toast(`${q.name} war schneller.`); } else return; }
    q.fz = k; v.fern = q.id; const af = a.f?.[0] === k ? a.f : b.f, bf = b.f; v.x = lerp(af[1], bf[1], u); v.z = lerp(af[2], bf[2], u); v.yaw = af[3] + G.angDiff(af[3], bf[3]) * u; v.blade = !!bf[5]; setzKit(v, bf[4]); try { G.rest(v); } catch { } };
  const schild = q => { if (!q.tafel) { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.font = '600 34px "Barlow Condensed", "Arial Narrow", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 7; x.strokeStyle = 'rgba(8,16,30,.9)'; x.strokeText(q.name, 128, 34); x.fillStyle = '#fff'; x.fillText(q.name, 128, 34);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; q.tafel = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); q.tafel.renderOrder = 5; G.scene.add(q.tafel); }
    const f = q.fig, d = f.pos.distanceTo(G.cam.position), s = G.clamp(d / 12, .5, 3.4); q.tafel.visible = d < 110 && d > 1.2; q.tafel.position.set(f.pos.x, f.pos.y + (q.fz ? 2.5 : f.pose === 3 ? 1.55 : 2.12) + (s - 1) * .18, f.pos.z); q.tafel.scale.set(2.1 * s, .525 * s, 1); };
  const figuren = () => { const out = [], zeit = performance.now() - SPAET; for (const q of leute.values()) { if (!q.b) continue; try { misch(q, zeit); schild(q); out.push(q.fig); } catch (e) { console.warn('Koop', e); } } return out; };
  { const t0 = G.teamLeute; G.teamLeute = () => leute.size ? [...t0(), ...figuren()] : t0(); }
  // ---------- Events: Rahmen und Ablauf sind fest vorgegeben. Weitere Events hängen sich hier ein
  const EVENTS = {
    park: { n: 'Funpark-Wettbewerb', pic: 'park', kurz: 'Zusammen bauen, dann fahren', bau: 'Baut zusammen einen Funpark. Morgen ist der Wettbewerb.', tipp: 'Häng den Funpark-Anhänger an ein Fahrzeug. Zu Fuss öffnest du sein Inventar und stellst Module auf.' },
    rennen: { n: 'Skirennen', pic: 'ski1', folgt: 1 },
    schnee: { n: 'Es hat geschneit', pic: 'cat3', folgt: 1 },
    rettung: { n: 'Rettungstag', pic: 'ambulanz', folgt: 1 } };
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
      + '.kp{display:flex;flex-direction:column;gap:clamp(6px,1.4vh,14px)}.kp .kc{font:700 clamp(40px,9vh,76px)/1 "Barlow Condensed","Arial Narrow",Arial,sans-serif;letter-spacing:.16em;color:#ffc933}.kf{color:#ff9d8a;margin:0;font:600 clamp(14px,1.9vh,17px)/1.35 Barlow,Arial,sans-serif}.kp .kl{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.kp .ks{font:600 clamp(14px,1.9vh,18px)/1 Barlow,Arial,sans-serif;color:#c3cfde;background:#22344f;padding:10px 12px}.kp .ks.an{background:#ffc933;color:#12263f}.kp .ks.an::after{content:" \\2713"}.kp .ks.kb::after{content:""}.kp .mz.k1>b{color:#ffc933}.kp .kw{color:#c3cfde;font:500 clamp(14px,1.9vh,17px)/1.4 Barlow,Arial,sans-serif}'
      + '#modal.arbeit #panel.arbeit .kg .jobs.kj{grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(72px,1fr)}#panel.arbeit .jobs.kj button:disabled{opacity:.42!important;cursor:default}#panel.arbeit .jobs.kj button:disabled img{filter:grayscale(.7)}#panel.arbeit .kg{flex:1 1 0;min-height:0;display:flex;gap:clamp(8px,1.4vw,20px);width:100%}#modal.arbeit #panel.arbeit .mf.kv{flex:0 0 clamp(250px,36%,420px);width:auto;max-width:none}#panel.arbeit .kg .jobs.kj{flex:1 1 0;min-width:0}#panel.arbeit .kv input{font:600 17px/1 Barlow,Arial,sans-serif;color:#fff;background:#0b1728;border:2px solid #3a4d6b;border-radius:0;min-height:44px;padding:0 10px;width:8.5em;max-width:100%;box-sizing:border-box}#panel.arbeit .kv input[name=code]{text-transform:uppercase;letter-spacing:.16em;width:5.6em}#panel.arbeit .kv .kw,#panel.arbeit .kv .kf{margin:2px 2px 0}#panel.arbeit .jobs.kj button.an{outline:3px solid #ffc933;outline-offset:-3px;opacity:1!important}#panel.arbeit .jobs.kj button.an img{filter:none}@media (orientation:portrait) and (max-width:699px){#panel.arbeit .kg{flex-direction:column}#modal.arbeit #panel.arbeit .mf.kv{flex:0 0 auto}}'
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
  const raumSenden = an => { if (rolle !== 'wirt' || !raum) return; rT = performance.now(); sende('r', { an, ev: raum.ev, st: raum.st, ph: raum.ph, tg: raum.tg, k: raum.k, h: r3(uhrzeit()), sp: raum.sp.map(s => [s.id, s.n, s.c, s.b ? 1 : 0, s.g ? 1 : 0]), bh: bekannt ? bauH : undefined, fl: bekannt ? FZ.map(k => [...fzStand(k), P.mode === k ? ich : P.veh[k].fern || '']) : undefined, wk: raum.wk ? { o: raum.wk.o, i: raum.wk.i, f: raum.wk.f, res: raum.wk.res, l: raum.wk.l } : undefined }); for (const s of raum.sp) namen[s.id] = s.n; neuMalen(); };
  const eindeutig = n => { let m = n, i = 2; while (raum.sp.some(s => s.n === m)) m = `${n.slice(0, 13)} ${i++}`; return m; };
  const raus = (s, grund) => { if (!raum) return; raum.sp = raum.sp.filter(q => q !== s); if (grund) sende('e', { an: s.id, g: grund }); const q = leute.get(s.id); if (q) weg(q, true); if (!G.title && raum.st === 'spiel') G.toast(`${s.n} ist gegangen.`); const w = raum.wk; if (w && !w.f && !mitglied(wkDran(w))) return wkWeiter(); raumSenden(); pruefe(); };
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
    raum = { ev: m.ev, st: m.st, ph: ['bau', 'nacht', 'wett'].includes(m.ph) ? m.ph : 'bau', tg: m.tg === 2 ? 2 : 1, k, h: zahl(m.h, 0, 24) ? m.h : VON, hT: performance.now(), sp, wk: wkLies(m.wk) }; for (const s of sp) namen[s.id] = s.n;
    if (bekannt && Array.isArray(m.fl)) for (const a of m.fl.slice(0, 8)) { if (!fzOk(a) || a[6]) continue; const k = a[0], v = P.veh[k]; if (v.fern || P.mode === k) { flF[k] = 0; continue; } if (Math.hypot(v.x - a[1], v.z - a[2]) < .7 && (v.drag ? v.kit : -1) === a[4]) { flF[k] = 0; continue; } if ((flF[k] = (flF[k] || 0) + 1) >= 2) { flF[k] = 0; fzSetz(a); } }
    if (bekannt && typeof m.bh === 'string') { if (m.bh === bauH) bauFalsch = 0; else if (++bauFalsch >= 3 && performance.now() - bauFrage > 6000) { bauFrage = performance.now(); sende('q', {}); } }
    for (const q of [...leute.values()]) if (!sp.some(s => s.id === q.id)) { weg(q, true); if (!G.title) G.toast(`${q.name} ist gegangen.`); }
    wechsel(alt); wkLokal(); neuMalen(); };
  const aufWelt = m => { if (rolle !== 'gast' || m.von !== wirt || weltDa || raum?.st !== 'laden' || !m.sv || typeof m.sv !== 'object') return; let sv = null; try { if (JSON.stringify(m.sv).length > 900000) throw 0; const karte = m.sv.karte; sv = sauber({ ...m.sv, karte: undefined }); if (!sv || !(sv.v >= 4)) throw 0; sv.frei = 1;
      if (typeof karte === 'string' && karte.length < 400000 && /^[\x20-\xff]*$/.test(karte)) sv.karte = karte; /* die Schneekarte ist dicht gepackt und enthält Sonderzeichen. Sie wird nur entpackt, nie als Text gezeigt */ } catch { return ende('Der Berg liess sich nicht laden.'); }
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
  const anzeige = () => { document.body.dataset.koop = '1'; const h = $('hinweis'), b = $('bBau'), w = raum?.ph === 'wett'; if (b) b.textContent = w ? 'Rangliste' : 'Bereit'; else if (h) h.innerHTML = `<kbd>J</kbd>${w ? 'Rangliste' : 'Bereit melden'}<kbd class="z">Esc</kbd>Karte und Menü`; /* Handy und Tablet: Der Hammer oben rechts (ecken.js) wird zum Knopf fürs Event */ const k = document.querySelector('#ecken [data-k=bau]'); if (k) { k.setAttribute('aria-label', 'Koop-Event, bereit melden'); k.title = 'Koop-Event'; k.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.3" fill="#ffc721"/><path d="M7.6 12.4l3 3 5.8-6.4"/></svg>'; } };
  const platz = () => { try { if (!heim) heim = [P.pos.x, P.pos.z, P.yaw]; const i = Math.max(0, raum.sp.findIndex(s => s.id === ich)), n = raum.sp.length; G.zuFuss(heim[0] + (i - (n - 1) / 2) * 1.8, heim[1], heim[2]); G.kamera?.sofort?.(); } catch (e) { console.warn('Koop', e); } };
  // Alle Geräte reagieren gleich auf einen Wechsel: Der Gastgeber ruft es selber auf, die anderen, wenn der neue Raum ankommt
  const wechsel = alt => { if (!raum) return; const a = alt || {};
    if (raum.st === 'laden' && a.st !== 'laden') { try { if (ui.open) ui.close(); } catch { } if (!weltDa) decke('Koop', 'Der Berg wird vorbereitet …'); wT = performance.now(); }
    if (raum.st === 'spiel' && a.st !== 'spiel') { if (!weltDa || !geladen) return; try { if (G.imMenu) G.modus(false); if (ui.open) ui.close(); } catch { } $('koopV')?.remove(); G.koopEv.still = 0; G.freeze = G.paused = false; platz(); try { $('toasts').textContent = ''; } catch { } try { bauMerk(packAlles()); schneeMerk(); losAlt = JSON.stringify(G.los.pack()); } catch (e) { console.warn('Koop', e); } anzeige(); ui.top(); ui.tasks(true); G.toast(`Es ist ${VON} Uhr. ${EVENTS[raum.ev].bau} Bauzeit bis ${BIS} Uhr.`, 'good'); if (!touch) G.mausFangen?.(); return; }
    if (raum.st === 'spiel' && a.ph !== raum.ph) { if (raum.ph === 'nacht') { try { if (G.imMenu) G.modus(false); if (ui.open) ui.close(); } catch { } G.freeze = G.paused = true; decke('Gute Nacht', 'Der Tag ist vorbei. Morgen ist der Wettbewerb.'); }
      if (raum.ph === 'wett') { try { if (G.imMenu) G.modus(false); if (ui.open) ui.close(); } catch { } $('koopV')?.remove(); G.freeze = G.paused = false; platz(); anzeige(); ui.tasks(true); G.toast('Guten Morgen! Heute ist der Wettbewerb. Gleich geht es los.', 'good'); if (!touch) G.mausFangen?.(); if (rolle === 'wirt') setTimeout(wkStart, 6000); } } };

  // ---------- Im Event: eigene Uhr, keine Gäste, keine Angestellten, kein Bauen von Anlagen
  { const f0 = G.freiTick; G.freiTick = dt => { if (!G.koopEv) return f0(dt); G.cash = 1e6; for (const l of G.lifts) l.running = l.owned && !G.zu.l[l.i]; if (raum) { G.hour = uhrzeit(); if (G.day !== raum.tg) { G.day = raum.tg; ui._d = null; } }
      const Z = meinZug; if (Z && !Z.zu) { const S = P.sk, t = performance.now() - Z.t0; if (t > 1500 && S && P.mode === 'ski') { if (!(S.sturz > 0)) Z.klar = true; /* ein Sturz von vorher zählt nicht */ if (S.pkt > 0 && !P.air) melde(S.pkt); else if (S.sturz > 1.5 && Z.klar) melde(0); } if (!Z.zu && t > FRIST) melde(0); } };
    const l0 = ui.list; ui.list = () => { if (!G.koopEv || !raum) return l0.call(ui); const E = EVENTS[raum.ev], N = raum.sp.length, n = anzahl(), b = rolle === 'gast' ? meinB : !!mich()?.b, K = touch ? 'Tipp auf «Bereit»' : 'Drück J';
      if (raum.ph === 'wett') { const w = raum.wk, J = touch ? 'Tipp oben rechts auf den gelben Haken' : 'Drück J'; if (!w) return [['Der Wettbewerb beginnt gleich', null]]; const R = wkRang(w).map((q, i) => [`${i + 1}. ${q.n}${q.id === ich ? ' (du)' : ''}: ${q.best} Punkte`, null]); if (w.f) return [['Der Wettbewerb ist vorbei', true], ...R, [`Rangliste: ${J}`, null]];
        const id = wkDran(w), r = wkRunde(w), rest = Math.max(0, Math.ceil((FRIST - (performance.now() - (id === ich && meinZug ? meinZug.t0 : wkT))) / 1000)); return [id === ich ? [`Du bist dran: Versuch ${r} von 3`, false, '', `Fahr über eine Schanze und zeig einen Trick: drehen mit A und D, Salto mit W und S, Grab mit Q. Sauber landen! Noch ${rest} s.`] : [`${namen[id] || 'Jemand'} fährt: Versuch ${r} von 3`, false, 'frei', `Schau beim Funpark zu. Noch höchstens ${rest} s.`], ...R]; }
      return [[`${E.n}: zusammen bauen`, false, '', E.tipp], [b ? 'Du bist bereit' : 'Fertig gebaut? Melde dich bereit', b, b ? '' : 'frei', `${K}. Sind alle bereit, geht es in die Nacht.`], [`Bereit ${n}/${N}, Bauzeit bis ${BIS} Uhr`, null]]; };
    const t0 = ui.tasks; ui.tasks = f => { t0.call(ui, f); if (G.koopEv && raum) $('phase').textContent = raum.ph === 'wett' ? 'Wettbewerb' : 'Bauzeit'; };
    const o0 = ui.top; ui.top = () => { o0.call(ui); if (G.koopEv) $('cash').textContent = 'Koop'; };
    const a0 = ui.arbeit; ui.arbeit = (...a) => G.koopEv ? G.koopEv.still ? undefined : evFenster() : a0.apply(ui, a);
    const s0 = ui.shop; ui.shop = (...a) => G.koopEv ? G.koopEv.still ? undefined : evFenster() : s0.apply(ui, a);
    // Wegpunkte: «Skigebiet öffnen» gibt es im Event nicht, am Wettbewerbstag zeigt einer zum Funpark
    let pinV = null; const p0 = G.auftraege.pins; G.auftraege.pins = L => { p0.call(G.auftraege, L); if (!G.koopEv) return; for (let i = L.length - 1; i >= 0; i--) if (L[i][1] === 'Skigebiet öffnen') L.splice(i, 1); if (raum?.ph === 'wett' && raum.wk && !raum.wk.f) { const m = parkMitte(); if (m && Math.hypot(m[0] - P.pos.x, m[1] - P.pos.z) > 30) { (pinV ||= new THREE.Vector3()).set(m[0], G.surf(m[0], m[1]), m[1]); L.push([pinV, 'Funpark', 'go', 2.4]); } } };
    const b = $('berg'); if (b) new MutationObserver(() => { if (!G.koopEv) return; const k = b.querySelector('[data-a=arbeit] b'), e = b.querySelector('[data-a=titel]'); if (k && k.textContent !== 'Koop-Event') k.textContent = 'Koop-Event'; if (e && e.textContent !== 'Event verlassen') e.textContent = 'Event verlassen'; const g = b.querySelector('.geld b'); if (g && g.textContent !== 'Koop') g.textContent = 'Koop'; }).observe(b, { childList: true, subtree: true, characterData: true }); }

  // ---------- Gemeinsam bauen: Funpark-Module, Pfosten, Tafeln, Wegweiser und Netze. Jedes Gerät meldet, was bei ihm dazukam oder wegfiel, die anderen führen es nach
  const SAMM = {
    park: { liste: () => G.parkList, neu: a => ({ t: a[0], x: a[1], z: a[2], a: a[3], c: a[4] || 0 }), gut: a => typeof a[0] === 'string' && !!G.PARK?.[a[0]] && a.length <= 5 && a.slice(1).every(x => typeof x === 'number'), max: () => 160, mal: () => G.park.rebuild() },
    p: { liste: () => G.tafeln.poles, neu: a => ({ c: a[0], x: a[1], z: a[2], n: a[3] ?? undefined }), gut: a => a.length <= 4 && typeof a[1] === 'number' && typeof a[2] === 'number', max: () => G.tafeln.MAX || 2000, mal: () => G.tafeln.draw() },
    n: { liste: () => G.tafeln.schilder, neu: a => ({ n: a[0] ?? -1, x: a[1], z: a[2], a: a[3], s: a[4] || undefined, c: a[5] || 0 }), gut: a => a.length <= 6 && typeof a[1] === 'number' && typeof a[2] === 'number' && typeof a[3] === 'number', max: () => 300, mal: () => G.tafeln.drawSchilder() },
    f: { liste: () => G.tafeln.netze, neu: a => a, gut: a => a.every(x => typeof x === 'number'), max: () => 300, mal: () => G.tafeln.drawNetze() },
    w: { liste: () => G.tafeln.weg, neu: a => ({ x: a[0], z: a[1], a: a[2] }), gut: a => a.length === 3 && a.every(x => typeof x === 'number'), max: () => 300, mal: () => G.signal.neu() },
    s: { liste: () => G.tafeln.signs, neu: a => ({ t: a[0], x: a[1], z: a[2], a: a[3], s: a[4] || undefined, c: a[5] || 0 }), gut: a => a.length <= 6 && typeof a[1] === 'number' && typeof a[2] === 'number' && typeof a[3] === 'number', max: () => 300, mal: () => G.tafeln.drawSigns() } };
  const packAlles = () => { const t = G.tafeln.pack(); return { park: G.park.pack(), p: t.p, n: t.n, f: t.f, w: t.w, s: t.s }; };
  const rein = a => a.map(x => typeof x === 'string' ? x.replace(BOESE, '') : x), schl = a => JSON.stringify(rein(a));
  const tupelOk = a => Array.isArray(a) && a.length >= 2 && a.length <= 12 && a.every(x => x === null || typeof x === 'number' && Number.isFinite(x) && Math.abs(x) < 9000 || typeof x === 'string' && x.length <= 40);
  let bekannt = null, bauH = '', bauFalsch = 0, bauFrage = 0; const flF = {};
  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h; };
  const bauMerk = z => { bekannt = {}; let h = ''; for (const c in SAMM) { const K = z[c].map(schl); bekannt[c] = new Set(K); let q = 0; for (const k of K) q = (q + hash(k)) >>> 0; h += `${K.length}.${q.toString(36)} `; } bauH = h; };
  // Eigene Änderungen finden und melden
  const bauAbgleich = () => { if (!bekannt) return; const z = packAlles(); let neu = false; for (const c in SAMM) { const jetzt = new Map(z[c].map(a => [schl(a), a])), alt = bekannt[c], plus = [], minus = []; for (const [k, a] of jetzt) if (!alt.has(k)) plus.push(rein(a)); for (const k of alt) if (!jetzt.has(k)) minus.push(k); if (!plus.length && !minus.length) continue; neu = true; for (let i = 0; i < Math.max(plus.length, minus.length); i += 60) sende('s', { c, plus: plus.slice(i, i + 60), minus: minus.slice(i, i + 60) }); } if (neu) bauMerk(z); };
  // Fremde Änderungen nachführen
  const wende = (c, plus, minus) => { const D = SAMM[c], L = D.liste(), K = packAlles()[c].map(schl); let neu = false; const fort = new Set(minus);
    if (fort.size) for (let i = L.length - 1; i >= 0; i--) if (fort.has(K[i])) { L.splice(i, 1); K.splice(i, 1); neu = true; }
    const da = new Set(K); for (const a0 of plus) { if (!tupelOk(a0)) continue; const a = rein(a0), k = schl(a); if (da.has(k) || L.length >= D.max() || !D.gut(a)) continue; try { L.push(D.neu(a)); da.add(k); neu = true; } catch { } }
    if (neu) { try { D.mal(); G.snow.nav = true; } catch (e) { console.warn('Koop', e); } } return neu; };
  const mitglied = id => !!raum?.sp.some(s => s.id === id);
  const aufBau = m => { if (!bekannt || raum?.st !== 'spiel' || !mitglied(m.von) || !Object.hasOwn(SAMM, m.c)) return; bauAbgleich(); if (wende(m.c, (Array.isArray(m.plus) ? m.plus : []).slice(0, 80), (Array.isArray(m.minus) ? m.minus : []).filter(k => typeof k === 'string').slice(0, 80))) bauMerk(packAlles()); };
  // Passt etwas nicht mehr zusammen (eine Meldung ging verloren), gilt der Stand des Gastgebers
  const aufBauFrage = m => { if (rolle !== 'wirt' || !bekannt || !mitglied(m.von)) return; bauAbgleich(); sende('a', { an: m.von, z: packAlles() }); };
  const aufBauAlles = m => { if (rolle !== 'gast' || m.von !== wirt || !bekannt || !m.z || typeof m.z !== 'object') return; bauAbgleich(); const z = packAlles(); for (const c in SAMM) { const soll = (Array.isArray(m.z[c]) ? m.z[c] : []).filter(tupelOk).slice(0, 4500), S = new Set(soll.map(schl)), ist = new Set(z[c].map(schl)); wende(c, soll.filter(a => !ist.has(schl(a))), [...ist].filter(k => !S.has(k))); } bauMerk(packAlles()); bauFalsch = 0; };

  // ---------- Gemeinsame Schneekarte: Was rund um mich anders wird (spuren, räumen, fräsen, Skifahren), geht Feld für Feld an die anderen
  // Je Feld 10 Bytes: Nummer (3), Pistenqualität, Rille, Schanzenschnee, lockerer Schnee, präpariert, Liftspur (2). Verglichen wird mit einer Kopie vom letzten Mal
  let sD = null, sM = null, sL = null, sOrt = null;
  const schneeMerk = () => { const S = G.snow; sD = S.data.slice(); sM = S.mask.slice(); sL = S.lt.slice(); sOrt = null; };
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 8000)); return btoa(s); };
  const schneeSchau = (x, z, r, out) => { const S = G.snow, W = S.W, D = S.data, M = S.mask, L = S.lt, i0 = Math.max(0, Math.floor((x - r - S.x0) / S.C)), i1 = Math.min(W - 1, Math.ceil((x + r - S.x0) / S.C)), j0 = Math.max(0, Math.floor((z - r - S.z0) / S.C)), j1 = Math.min(S.H - 1, Math.ceil((z + r - S.z0) / S.C));
    for (let j = j0; j <= j1; j++) for (let i = i0, m = j * W + i0; i <= i1; i++, m++) { const k = m * 4, l = m * 2; if (D[k] === sD[k] && D[k + 1] === sD[k + 1] && D[k + 2] === sD[k + 2] && D[k + 3] === sD[k + 3] && M[m] === sM[m] && L[l] === sL[l] && L[l + 1] === sL[l + 1]) continue;
      sD[k] = D[k]; sD[k + 1] = D[k + 1]; sD[k + 2] = D[k + 2]; sD[k + 3] = D[k + 3]; sM[m] = M[m]; sL[l] = L[l]; sL[l + 1] = L[l + 1]; out.push(m & 255, m >> 8 & 255, m >> 16, D[k], D[k + 1], D[k + 2], D[k + 3], M[m], L[l], L[l + 1]); } };
  const schneeAbgleich = () => { if (!sD) return; const out = [], x = P.pos.x, z = P.pos.z; if (sOrt && Math.hypot(sOrt[0] - x, sOrt[1] - z) > 20) schneeSchau(sOrt[0], sOrt[1], 24, out); schneeSchau(x, z, 24, out); sOrt = [x, z]; for (let i = 0; i < out.length; i += 6000) sende('k', { d: b64(Uint8Array.from(out.slice(i, i + 6000))) }); };
  const aufSchnee = m => { if (!sD || raum?.st !== 'spiel' || !mitglied(m.von) || typeof m.d !== 'string' || m.d.length > 9000) return; let u; try { u = atob(m.d); } catch { return; } const S = G.snow, W = S.W, N = W * S.H, D = S.data, M = S.mask, L = S.lt; let i0 = W, i1 = -1, j0 = S.H, j1 = -1, nav = false, lt = false, park = false;
    for (let q = 0; q + 9 < u.length; q += 10) { const c = i => u.charCodeAt(q + i), e = c(0) | c(1) << 8 | c(2) << 16; if (e >= N) continue; const k = e * 4, l = e * 2, a = c(6), ms = c(7), l0 = c(8); if (!M[e] !== !ms || D[k + 3] < 120 !== a < 120 || !L[l] !== !l0) nav = true; if (L[l] !== l0 || L[l + 1] !== c(9)) lt = true; if (c(5)) park = true;
      D[k] = sD[k] = c(3); D[k + 1] = sD[k + 1] = c(4); D[k + 2] = sD[k + 2] = c(5); D[k + 3] = sD[k + 3] = a; M[e] = sM[e] = ms; L[l] = sL[l] = l0; L[l + 1] = sL[l + 1] = c(9); const i = e % W, j = e / W | 0; if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j; }
    if (i1 < 0) return; /* die geänderten Zeilen zur Grafikkarte schicken: wear mit 0 ändert nichts, merkt aber die Fläche vor */ const cx = S.x0 + (i0 + i1 + 1) / 2 * S.C, cz = S.z0 + (j0 + j1 + 1) / 2 * S.C; S.wear(cx, cz, Math.hypot(i1 - i0 + 1, j1 - j0 + 1) / 2 * S.C + .5, 0, 0); if (lt) S.ltDirty = true; if (nav) S.nav = true; if (park) S.park = true; };

  // ---------- Wettbewerb: einer nach dem anderen, drei Runden reihum. Der Gastgeber führt die Liste, jedes Gerät wertet den eigenen Trick
  const FRIST = 100000 /* ms pro Versuch */, namen = {};
  let meinZug = null, wkGesehen = null, wkT = 0;
  const wkDran = w => w && !w.f && w.o.length ? w.o[w.i % w.o.length] : null, wkRunde = w => Math.min(3, Math.floor(w.i / Math.max(1, w.o.length)) + 1), wkBest = (w, id) => Math.max(0, ...(w.res[id] || [0]));
  const wkRang = w => w.o.filter(id => id !== '__proto__').map(id => ({ id, n: namen[id] || 'Gast', best: wkBest(w, id), alle: w.res[id] || [], summe: (w.res[id] || []).reduce((a, b) => a + b, 0) })).sort((a, b) => b.best - a.best || b.summe - a.summe);
  const startOrt = () => { const L = (G.parkList || []).filter(e => !G.PARK[e.t]?.steht); if (!L.length) { const p = G.pistes[0], a = p.at(p.len * .3, 0); return [a[0], a[1], Math.atan2(a[2], a[3])]; }
    let top = L[0]; for (const e of L) if (G.height(e.x, e.z) > G.height(top.x, top.z)) top = e; let b = null;
    // auf der Piste, die am obersten Modul vorbeiführt, 60 m weiter oben. So hat man Anlauf und fährt direkt auf den Park zu
    try { for (const p of G.pistes) { if (!(p.len > 20)) continue; for (let q = 2; q < p.len - 2; q += 4) { const a = p.at(q, 0), d = Math.hypot(a[0] - top.x, a[1] - top.z); if (!b || d < b.d) b = { d, p, q }; } }
      if (b && b.d < 45) { const ort = q => { const a = b.p.at(G.clamp(q, 2, b.p.len - 2), 0); return [G.height(a[0], a[1]), a]; }, o = ort(b.q - 60), u = ort(b.q + 60), a = (o[0] > u[0] ? o : u)[1]; return [a[0], a[1], Math.atan2(top.x - a[0], top.z - a[1])]; } } catch { }
    return [top.x - Math.sin(top.a) * 55, top.z - Math.cos(top.a) * 55, top.a]; /* abseits der Pisten: gegen die Fahrtrichtung des obersten Moduls */ };
  const zumStart = () => { try { const [x, z, a] = startOrt(); G.zuFuss(x, z, a); if (P.mode === 'walk') G.toggleSki(); if (P.sk) { P.sk.pkt = 0; P.sk.sturz = 0; } G.kamera?.sofort?.(); } catch (e) { console.warn('Koop', e); } };
  const parkMitte = () => { const L = (G.parkList || []).filter(e => !G.PARK[e.t]?.steht); if (!L.length) return null; let x = 0, z = 0, dx = 0, dz = 0; for (const e of L) { x += e.x; z += e.z; dx += Math.sin(e.a); dz += Math.cos(e.a); } const l = Math.hypot(dx, dz) || 1; return [x / L.length, z / L.length, dx / l, dz / l]; };
  // Wer zuschaut, steht zu Beginn neben dem Park und sieht hinauf
  const zumZuschauen = () => { try { const m = parkMitte(); if (!m) return; const i = Math.max(0, raum.sp.findIndex(s => s.id === ich)), seite = i % 2 ? -1 : 1, x = m[0] + m[3] * 12 * seite + m[2] * (10 + i * 1.6), z = m[1] - m[2] * 12 * seite + m[3] * (10 + i * 1.6); G.zuFuss(x, z, Math.atan2(m[0] - m[2] * 3 - x, m[1] - m[3] * 3 - z)); G.kamera?.sofort?.(); } catch (e) { console.warn('Koop', e); } };
  const wkLokal = () => { const w = raum?.wk; if (!w) return; const key = w.f ? 'f' : w.i; if (key === wkGesehen) return; wkGesehen = key; wkT = performance.now(); try { if (w.l && namen[w.l[0]] && w.l[0] !== ich) G.toast(`${namen[w.l[0]]}: ${w.l[1] ? `${w.l[1]} Punkte` : 'kein Trick gewertet'}`); } catch { }
    if (w.f) { meinZug = null; const R = wkRang(w); try { G.audio.done?.(); } catch { } G.toast(R[0] ? `${R[0].id === ich ? 'Du hast' : `${R[0].n} hat`} den Wettbewerb gewonnen!` : 'Der Wettbewerb ist vorbei.', 'good'); ui.tasks(true); return setTimeout(() => { if (raum?.wk?.f && !ui.open && !G.stop) evFenster(); }, 2500); }
    const id = wkDran(w), r = wkRunde(w); if (id === ich) { if (ui.open) { try { G.imMenu ? G.modus(false) : ui.close(); } catch { } } zumStart(); meinZug = { i: w.i, t0: performance.now(), zu: false }; try { G.audio.bell?.(2); } catch { } G.toast(`Du bist dran! Versuch ${r} von 3: Fahr über eine Schanze, zeig einen Trick und lande sauber.`, 'good'); } else { meinZug = null; if (w.i === 0) zumZuschauen(); G.toast(`${namen[id] || 'Jemand'} ist dran: Versuch ${r} von 3.`); } ui.tasks(true); };
  const wkWeiter = () => { const w = raum.wk, N = w.o.length; let i = w.i; do { i++; } while (i < N * 3 && !mitglied(w.o[i % N])); if (i >= N * 3 || !N) w.f = 1; w.i = i; w.t0 = performance.now(); raumSenden(); wkLokal(); };
  const wkEintrag = (id, p) => { const w = raum.wk; (w.res[id] ||= []).push(p); w.l = [id, p]; wkWeiter(); };
  const wkStart = () => { if (rolle !== 'wirt' || !raum || raum.ph !== 'wett' || raum.wk) return; const o = raum.sp.map(s => s.id); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } raum.wk = { o, i: -1, res: {}, f: 0, t0: 0, l: null }; wkWeiter(); };
  const aufTrick = m => { const w = raum?.wk; if (rolle !== 'wirt' || !w || w.f || m.von !== wkDran(w) || m.i !== w.i) return; wkEintrag(m.von, zahl(m.p, 0, 20000) ? Math.round(m.p) : 0); };
  const melde = p => { if (!meinZug || meinZug.zu) return; meinZug.zu = true; if (P.sk) P.sk.pkt = 0; if (!p) G.toast('Dieser Versuch zählt nicht.', 'bad'); if (rolle === 'wirt') { if (raum?.wk && wkDran(raum.wk) === ich) wkEintrag(ich, p); } else sende('t', { i: meinZug.i, p }); };
  const wkLies = w => { if (!w || typeof w !== 'object' || !Array.isArray(w.o) || w.o.length > MAXSP || !w.o.every(x => typeof x === 'string' && x.length <= 12 && x !== '__proto__') || !Number.isInteger(w.i)) return null; const res = {}; for (const id of w.o) { const a = w.res && Object.hasOwn(w.res, id) ? w.res[id] : null; if (Array.isArray(a)) res[id] = a.slice(0, 3).map(p => zahl(p, 0, 20000) ? Math.round(p) : 0); }
    return { o: w.o, i: w.i, f: w.f ? 1 : 0, res, l: Array.isArray(w.l) && typeof w.l[0] === 'string' ? [w.l[0], zahl(w.l[1], 0, 20000) ? Math.round(w.l[1]) : 0] : null }; };

  // ---------- Takt: Raum senden (Gastgeber), sich melden (alle anderen), Stand senden, Stille bemerken
  let letzter = '', gesendet = 0, tick = 0, bauT = 0, schneeT = 0, fzIn = '';
  setInterval(() => { if (!kanal || !rolle) return; const t = performance.now(); if (t - tick > 2500) { /* die Seite stand still (Laden, anderer Tab, Handy gesperrt): Die Stille der anderen zählt erst ab jetzt */ for (const q of leute.values()) q.zuletzt = Math.max(q.zuletzt, t - 2000); if (raum) for (const s of raum.sp) s.zuletzt = Math.max(s.zuletzt || 0, t - 2000); wirtZeit = Math.max(wirtZeit, t - 2000); } tick = t;
    if (rolle === 'wirt' && raum) { for (const s of [...raum.sp]) if (s.id !== ich && t - s.zuletzt > (raum.st === 'laden' && !s.g ? LADEN : STILL)) raus(s, raum.st === 'laden' && !s.g ? 'langsam' : 'still'); if (!raum) return; if (t - rT > 2000) raumSenden(); pruefe(); }
    if (rolle === 'gast') { if (wirt && raum && t - wirtZeit > STILL + 6000) return ende('Die Verbindung zum Gastgeber ist abgebrochen.'); if (raum && t - bT > 2000) { bT = t; sende('b', { b: meinB ? 1 : 0, g: geladen ? 1 : 0, k: raum.k }); } if (raum?.st === 'laden' && !weltDa && t - wT > 4000) { wT = t; hallo(wirt, 1); } }
    if (!raum || raum.st !== 'spiel' || !geladen || G.title || G.stop) return;
    if (t - schneeT > 400) { schneeT = t; try { schneeAbgleich(); } catch (e) { console.warn('Koop', e); } }
    if (t - bauT > 500) { bauT = t; try { bauAbgleich(); const l = JSON.stringify(G.los.pack()); if (l !== losAlt) { losAlt = l; sende('o', { l: G.los.pack() }); } } catch (e) { console.warn('Koop', e); } if (raum.ph === 'wett') { const w = raum.wk; if (rolle === 'wirt' && w && !w.f && t - w.t0 > FRIST + 8000) wkEintrag(wkDran(w), 0); try { ui.tasks(); } catch { } } }
    { const k = FZ.includes(P.mode) ? P.mode : ''; if (fzIn && fzIn !== k) { try { sende('v', { f: fzStand(fzIn) }); } catch { } } fzIn = k; }
    let f = null; try { f = packe(); } catch { } if (f) { const s = JSON.stringify(f); if (s !== letzter || t - gesendet > 1000) { letzter = s; gesendet = t; sende('p', { f }); } } }, TAKT);

  // ---------- Fenster: Koop-Menü und Vorraum auf der Titelseite, Event-Fenster im Spiel. Alle im blauen Stil der anderen Fenster
  const offen = () => ui.open === 'arbeit' ? $('panel')?.querySelector('[data-koop]')?.dataset.koop : null;
  let gemalt = ''; const sig = () => JSON.stringify([raum.st, raum.ph, raum.sp.map(s => [s.id, s.n, s.b ? 1 : 0, s.g ? 1 : 0]), meinB, !!startT, rolle, raum.wk ? [raum.wk.i, raum.wk.f] : 0]);
  const neuMalen = () => { if (G.koopEv && raum && !G.title && !G.stop) { try { ui.tasks(); } catch { } } const k = offen(); if (!k || k === 'menu') return; if (!raum) return; const s = sig(); if (s === gemalt) return; if (k === 'vorraum') vorraum(); else if (k === 'ev') evFenster(); };
  const spieler = () => raum.sp.map(s => `<span class="ks${(s.id === ich && rolle === 'gast' ? meinB : s.b) ? ' an' : ''}">${esc(s.n)}${s.id === ich ? ' (du)' : ''}</span>`).join('');
  const merkName = () => { const n = $('panel')?.querySelector('[name=name]'); if (n) { try { localStorage.setItem(NAME, name1(n.value)); } catch { } } };
  // Ein einziges Fenster: links der Vorraum (beitreten oder Code, Spieler, Bereit), rechts die Events
  const bildFehlt = {};
  const menu = hinweis => { G.freeze = true; const drin = !!raum, N = drin ? raum.sp.length : 0, n = anzahl(), b = rolle === 'gast' ? meinB : !!mich()?.b; if (drin) gemalt = sig();
    const links = drin ? `<div class="mz"><b>Code</b><span class="kc">${esc(code)}</span></div><div class="mz"><b>Spieler</b><div class="kl">${spieler()}</div></div><div class="mz"><b>Bereit ${n}/${N}</b><div role="group"><button data-kp="bereit" class="${b ? 'an' : ''}">${b ? 'Ich bin bereit' : 'Bereit'}</button></div></div><p class="kw">${N < 2 ? (rolle === 'wirt' ? 'Gib den Code deinen Freunden. Es braucht mindestens zwei Spieler.' : 'Warte auf Mitspieler.') : n === N ? 'Alle bereit, es geht los …' : 'Sind alle bereit, startet das Event für alle gleichzeitig.'}</p>`
      : `${G.kontoName?.() ? '' : `<div class="mz"><b>Name</b><input name="name" maxlength="16" autocomplete="off" value="${esc(les(NAME) || '')}" placeholder="Dein Name" aria-label="Dein Name"></div>`}<div class="mz"><b>Code</b><div role="group"><input name="code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="CODE" aria-label="Code von einem Freund"><button data-kp="hin">Beitreten</button></div></div><p class="kw">Hast du einen Code? Dann tritt hier bei. Sonst wähl rechts ein Event, und du bekommst einen Code für deine Freunde.</p>`;
    ui.panel('arbeit', `<header><h2>Koop</h2><p>Zwei bis vier Spieler, ein Event auf dem fertigen Berg. Noch ein Versuch, alle brauchen Version ${esc(G.version)}.</p></header><div class="kg"><div class="mf kp kv" data-koop="${drin ? 'vorraum' : 'menu'}">${links}${hinweis ? `<p class="kf" role="alert">${esc(hinweis)}</p>` : ''}</div><ul class="jobs kj">${Object.entries(EVENTS).map(([k, E]) => `<li><button data-ev="${k}" class="${drin && raum.ev === k ? 'an' : ''}" ${E.folgt || drin ? 'disabled' : ''}><img alt="" ${bildFehlt[k] ? G.pics?.[E.pic] ? `src="${G.pics[E.pic]}"` : '' : `src="img/koop/${k}.webp"`} data-ev="${k}" data-pic="${E.pic}"><b>${E.n}</b><span>${E.folgt ? 'Folgt' : E.kurz}</span></button></li>`).join('')}</ul></div><footer><button data-${drin ? 'kp="weg"' : 'x'} class="main">${drin ? 'Verlassen' : 'Zurück'}</button></footer>`);
    for (const b of $('panel').querySelectorAll('.kj img')) b.onerror = () => { b.onerror = null; bildFehlt[b.dataset.ev] = 1; const q = G.pics?.[b.dataset.pic]; if (q) b.src = q; else b.removeAttribute('src'); }; /* eigenes Bild in img/koop/ fehlt: Vorschaubild aus dem Spiel */
    $('panel').onclick = async e => { const k = e.target.closest('button'); if (!k || k.disabled) return; try { G.audio.start(); G.audio.click(); } catch { } if ('x' in k.dataset) return ui.close(); merkName();
      if (k.dataset.kp === 'bereit') return setzBereit(!(rolle === 'gast' ? meinB : mich()?.b)); if (k.dataset.kp === 'weg') return verlassen();
      if (k.dataset.ev) { k.disabled = true; const ok = await eroeffnen(k.dataset.ev); if (offen()) menu(ok ? '' : 'Das hat nicht geklappt. Prüf das Internet und versuch es nochmals.'); }
      if (k.dataset.kp === 'hin') { k.disabled = true; k.textContent = 'Verbinde …'; const f = await beitreten($('panel').querySelector('[name=code]')?.value); if (offen()) menu(f); } }; };
  const vorraum = menu;
  const evFenster = () => { if (!raum) return; G.freeze = true; const E = EVENTS[raum.ev], N = raum.sp.length, n = anzahl(), b = rolle === 'gast' ? meinB : !!mich()?.b, bau = raum.ph === 'bau'; gemalt = sig();
    ui.panel('arbeit', `<header><h2>${raum.wk?.f ? 'Rangliste' : 'Koop-Event'}</h2><p>${E.n}. ${bau ? `${E.bau} Bauzeit bis ${BIS} Uhr, oder bis alle bereit sind.` : raum.wk?.f ? 'Der Wettbewerb ist vorbei. Es zählt der beste Trick, bei Gleichstand die Summe.' : 'Wettbewerb: einer nach dem anderen, drei Runden. Es zählt der beste Trick.'}</p></header><div class="mf kp" data-koop="ev">${bau || !raum.wk ? `<div class="mz"><b>Spieler</b><div class="kl">${spieler()}</div></div>` : wkRang(raum.wk).map((q, i) => `<div class="mz${i ? '' : ' k1'}"><b>${i + 1}. ${esc(q.n)}${q.id === ich ? ' (du)' : ''}</b><div class="kl">${q.alle.map(p => `<span class="ks">${p}</span>`).join('')}<span class="ks an kb">${q.best} Punkte</span></div></div>`).join('')}${bau ? `<div class="mz"><b>Bereit ${n}/${N}</b><div role="group"><button data-kp="bereit" class="${b ? 'an' : ''}">${b ? 'Ich bin bereit' : 'Bereit'}</button></div></div>` : ''}<div class="mz"><b>Event</b><div role="group"><button data-kp="weg">Verlassen</button></div></div></div><footer><button data-x class="main">Zurück</button></footer>`);
    $('panel').onclick = e => { const k = e.target.closest('button'); if (!k) return; G.audio?.click?.(); if ('x' in k.dataset) return G.imMenu ? G.modus(false) : ui.close(); if (k.dataset.kp === 'bereit') setzBereit(!(rolle === 'gast' ? meinB : mich()?.b)); if (k.dataset.kp === 'weg') verlassen(); }; };
  // Eingabe im Code-Feld: Enter tritt bei (sonst schlösse Enter das Fenster, siehe player.js)
  addEventListener('keydown', e => { const k = e.target; if (offen() !== 'menu' || !k.matches?.('#panel input')) return; if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.stopImmediatePropagation(); e.preventDefault(); if (k.name === 'code') $('panel').querySelector('[data-kp=hin]')?.click(); else $('panel').querySelector('[name=code]')?.focus(); } }, true);
  // Titelseite: ein eigener Eintrag unter dem Freispiel
  { const f = $('frei'); if (f) { const k = document.createElement('button'); k.id = 'koopK'; k.innerHTML = 'Koop<small>Zusammen mit Freunden, ein Versuch</small>'; k.onclick = () => { try { G.audio.start(); } catch { } menu(); }; f.after(k); } }

  G.koop = { rolle: () => rolle, code: () => code, raum: () => raum && { ...raum, h: uhrzeit(), sp: raum.sp.map(s => ({ ...s, b: s.id === ich && rolle === 'gast' ? (meinB ? 1 : 0) : s.b })) }, leute: () => [...leute.values()].map(q => ({ name: q.name, x: q.fig.pos.x, y: q.fig.pos.y, z: q.fig.pos.z, fahrzeug: q.fz || '', pose: q.fig.pose })), eroeffnen, beitreten, bereit: setzBereit, verlassen, menu, bau: () => bauH, fenster: () => G.koopEv ? evFenster() : raum ? vorraum() : menu() };
}
