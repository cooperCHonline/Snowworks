// Zusammen spielen (Versuch, Etappe 1): Ein Freund besucht deinen Berg mit einem Code, und ihr seht einander.
// Gastgeber: Einstellungen → «Zusammen spielen» → «Meinen Berg öffnen». Er spielt ganz normal weiter und bekommt einen Code mit fünf Zeichen.
// Besucher: gibt den Code ein. Sein Spiel wird gespeichert, die Seite lädt neu und holt den Berg des Gastgebers (dessen Spielstand, wie G.save() ihn liefert).
// Der Besucher spielt auf einer KOPIE: Gäste, Aufgaben und Geld rechnet jedes Gerät für sich. Gemeinsam sind nur: wer wo steht oder fährt, Uhrzeit und Wetter (vom Gastgeber).
// Der eigene Spielstand des Besuchers bleibt unberührt (schutz()), kaufen, schlafen und Feierabend gibt es für ihn nicht. Ein neuer Tag beim Gastgeber beendet den Besuch.
// Verbindung: Supabase Realtime (Broadcast) im Kanal «koop-CODE», ohne Anmeldung, mit dem öffentlichen Schlüssel. Beide brauchen dieselbe Version (G.version).
// Nachrichten { a, von, an? }: h Hallo (Name, Figur, Version, Rolle) · w Welt (Spielstand, nur an einen) · p Stand (Figur, Fahrzeug) · z Zeit (Tag, Uhr, Wetter) · e Ende
// Alles, was von aussen kommt, gilt als fremd: Texte werden entschärft (sauber), Zahlen geprüft, Namen gekürzt. Nie THREE beim Laden benutzen, nur in Funktionen.
{
  const P = G.player, ui = G.ui, $ = id => document.getElementById(id), PI = Math.PI;
  const ORT = 'https://ndygixrhkphwrnmyfufx.supabase.co', SCHL = 'sb_publishable_UpWC4jpFsgeMLwV_uWo1ZQ_UXAlQpYZ'; // öffentlich, dieselben Werte wie in konto.js
  const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', MERK = 'snowworks.besuch', NAME = 'snowworks.koopName', MAXGAST = 3;
  const TAKT = 125 /* ms zwischen zwei Standmeldungen */, SPAET = 190 /* ms: so weit hinter der neusten Meldung wird gezeichnet, damit es nicht ruckt */, STILL = 9000 /* ms ohne Meldung: der andere ist weg */, LADEN = 150000 /* so lange darf ein Besucher den Berg laden, bevor er sich zum ersten Mal meldet */;
  const les = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const ich = Math.random().toString(36).slice(2, 10) || 'x';
  let sb = null, kanal = null, rolle = null /* 'wirt' oder 'gast' */, code = '', bereit = false, wirt = null, wirtName = '', wirtZeit = 0, nr = 0, uhr = 0, zUhr = 0;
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
    ({ h: aufHallo, p: aufStand, w: aufWelt, z: aufZeit, e: aufEnde })[m.a]?.(m); };
  const verbinde = c => new Promise(ja => { try { sb ||= window.supabase.createClient(ORT, SCHL, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'snowworks.koop' }, realtime: { params: { eventsPerSecond: 20 } } }); } catch { return ja(false); }
    const k = sb.channel('koop-' + c, { config: { broadcast: { self: false, ack: false } } }); k.on('broadcast', { event: 'k' }, m => { try { empfang(m.payload); } catch (e) { console.warn('Koop', e); } });
    const t = setTimeout(() => ja(false), 12000); k.subscribe(s => { if (s === 'SUBSCRIBED') { clearTimeout(t); kanal = k; ja(true); } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') { clearTimeout(t); ja(false); } }); });
  const sende = (a, d) => { try { kanal?.send({ type: 'broadcast', event: 'k', payload: { a, von: ich, ...d } }); } catch { } };
  const trenne = () => { try { if (kanal) sb.removeChannel(kanal); } catch { } kanal = null; };
  const hallo = (an, will, frag) => sende('h', { n: meinName(), c: G.charakter?.nr ?? 0, v: G.version, r: rolle === 'wirt' ? 'w' : 'g', an, will: will || undefined, frag: frag || undefined });
  const warDa = new Set(); // wer schon einmal hier war: kommt nach einem Unterbruch still zurück
  const fensterNeu = () => { if (ui.open === 'arbeit' && $('panel')?.querySelector('.kp [data-kp=zu], .kp [data-kp=ende]')) fenster(); };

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
  const weg = (q, still) => { leute.delete(q.id); setTimeout(fensterNeu, 0); if (q.tafel) { G.scene.remove(q.tafel); q.tafel.material.map?.dispose(); q.tafel.material.dispose(); } for (const w of Object.values(q.wagen)) G.scene.remove(w.m); if (!still && !G.title) G.toast(`${q.name} ist gegangen.`); };
  const gut = f => f && typeof f === 'object' && Array.isArray(f.p) && f.p.length === 3 && f.p.every(x => zahl(x, -9000, 9000)) && ZAHL.every(k => f[k] === undefined || zahl(f[k], -1e7, 1e7)) && FEST.every(k => f[k] === undefined || zahl(f[k], 0, 99))
    && (f.f === undefined || Array.isArray(f.f) && f.f.length === 8 && typeof f.f[0] === 'string' && f.f[0].length < 12 && f.f.slice(1).every(x => zahl(x, -9000, 9000)));
  const aufStand = m => { const q = leute.get(m.von); if (!q) { const t = performance.now(); if (bereit && t - uhr > 3000) { uhr = t; hallo(m.von, 0, 1); } return; } if (!gut(m.f)) return; const t = performance.now(); q.a = q.b; q.b = { t, f: m.f }; q.zuletzt = t; if (m.von === wirt) wirtZeit = t; };
  const lerp = (a, b, u) => a + (b - a) * u;
  const misch = (q, zeit) => { const B = q.b, A = q.a && B.t - q.a.t < 1500 && Math.hypot(B.f.p[0] - q.a.f.p[0], B.f.p[2] - q.a.f.p[2]) < 30 ? q.a : B, u = A === B ? 1 : G.clamp((zeit - A.t) / Math.max(1, B.t - A.t), 0, 1.3), f = q.fig, a = A.f, b = B.f;
    f.pos.set(lerp(a.p[0], b.p[0], u), lerp(a.p[1], b.p[1], u), lerp(a.p[2], b.p[2], u)); for (const k of ZAHL) { const x = a[k] || 0, y = b[k] || 0; f[k] = WINKEL.has(k) ? x + G.angDiff(x, y) * u : lerp(x, y, u); } for (const k of FEST) f[k] = b[k] || 0; f.size ||= 1.03; for (const k of JA) f[k] = !!b[k];
    // Fahrzeug: eine Kopie vom eigenen Modell (teilt Formen und Farben, kostet fast keinen Speicher), ohne Lampen
    const k = b.f?.[0], v = k && P.veh?.[k]?.m; if (q.fz && q.fz.k !== k) { q.fz.m.visible = false; q.fz = null; } if (!v) return;
    let w = q.wagen[k]; if (!w) { try { const c = v.clone(); const L = []; c.traverse(o => { if (o.isLight) L.push(o); }); for (const o of L) o.parent?.remove(o); c.visible = true; G.scene.add(c); w = q.wagen[k] = { k, m: c, q: new THREE.Quaternion(), r: new THREE.Quaternion() }; } catch { return; } }
    q.fz = w; w.m.visible = true; const af = a.f?.[0] === k ? a.f : b.f, bf = b.f; w.m.position.set(lerp(af[1], bf[1], u), lerp(af[2], bf[2], u), lerp(af[3], bf[3], u)); w.q.set(af[4], af[5], af[6], af[7]).normalize(); w.r.set(bf[4], bf[5], bf[6], bf[7]).normalize(); w.m.quaternion.copy(w.q).slerp(w.r, Math.min(1, u)); };
  const schild = q => { if (!q.tafel) { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.font = '600 34px "Barlow Condensed", "Arial Narrow", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 7; x.strokeStyle = 'rgba(8,16,30,.9)'; x.strokeText(q.name, 128, 34); x.fillStyle = '#fff'; x.fillText(q.name, 128, 34);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; q.tafel = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); q.tafel.renderOrder = 5; G.scene.add(q.tafel); }
    const f = q.fig, d = f.pos.distanceTo(G.cam.position), s = G.clamp(d / 12, 1, 3.4); q.tafel.visible = d < 110 && d > 1.2; q.tafel.position.set(f.pos.x, f.pos.y + (q.fz ? 2.5 : f.pose === 3 ? 1.55 : 2.12) + (s - 1) * .18, f.pos.z); q.tafel.scale.set(2.1 * s, .525 * s, 1); };
  const figuren = () => { const out = [], zeit = performance.now() - SPAET; for (const q of leute.values()) { if (!q.b) continue; try { misch(q, zeit); schild(q); out.push(q.fig); } catch (e) { console.warn('Koop', e); } } return out; };
  { const t0 = G.teamLeute; G.teamLeute = () => leute.size ? [...t0(), ...figuren()] : t0(); }

  // ---------- Takt: Stand senden, Zeit senden (Gastgeber), Stille bemerken
  let letzter = '', gesendet = 0;
  let tick = 0;
  setInterval(() => { if (!kanal || !bereit) return; const t = performance.now(); if (t - tick > 2500) { /* die Seite stand still (Laden, anderer Tab, Handy gesperrt): Die Stille der anderen zählt erst ab jetzt */ for (const q of leute.values()) q.zuletzt = Math.max(q.zuletzt, t - 2000); wirtZeit = Math.max(wirtZeit, t - 2000); } tick = t;
    for (const q of [...leute.values()]) if (t - q.zuletzt > (q.b ? STILL : LADEN)) { if (rolle === 'gast' && q.id === wirt) return besuchEnde('Die Verbindung zum Berg ist abgebrochen.'); weg(q); }
    if (rolle === 'gast' && wirt && t - wirtZeit > STILL + 6000) return besuchEnde('Die Verbindung zum Berg ist abgebrochen.'); if (G.title || G.stop) return;
    let f = null; try { f = packe(); } catch { } if (f) { const s = JSON.stringify(f); if (s !== letzter || t - gesendet > 1000) { letzter = s; gesendet = t; sende('p', { f }); } }
    if (rolle === 'wirt' && t - zUhr > 3000) { zUhr = t; const w = G.weatherT; sende('z', { d: G.day, h: r3(G.hour), w: w && [r3(w.cloud), r3(w.fog), r3(w.snow)] }); } }, TAKT);
  addEventListener('pagehide', () => { if (kanal) sende('e', { g: rolle === 'wirt' ? 'zu' : 'weg' }); });

  // ---------- Hallo, Welt, Zeit, Ende
  const aufHallo = m => { const n = name1(m.n), c = Number.isInteger(m.c) && m.c >= 0 && m.c < 20 ? m.c : 0, bekannt = leute.get(m.von); if (m.frag && bereit) hallo(m.von);
    if (rolle === 'wirt') { if (m.r !== 'g') return; if (String(m.v) !== String(G.version)) return sende('e', { an: m.von, g: 'version', v: String(G.version).slice(0, 12) }); if (!bekannt && leute.size >= MAXGAST) return sende('e', { an: m.von, g: 'voll' });
      const zurueck = warDa.has(m.von); if (!bekannt) { neuerMensch(m.von, n, c); if (!zurueck) G.toast(`${n} besucht deinen Berg.`, 'good'); warDa.add(m.von); fensterNeu(); } if (!bekannt && !zurueck || m.will) { hallo(m.von); let sv = null; try { sv = G.save(); } catch { } sende('w', { an: m.von, n: meinName(), sv }); zUhr = 0; } return; }
    if (rolle !== 'gast') return; if (m.r === 'w') { wirt = m.von; wirtName = n; wirtZeit = performance.now(); } if (!bekannt) { neuerMensch(m.von, n, c); if (m.r === 'g' && bereit && !m.frag) { if (!warDa.has(m.von)) { hallo(m.von); if (!G.title) G.toast(`${n} ist auch zu Besuch.`); } warDa.add(m.von); } fensterNeu(); } };
  const aufWelt = m => { if (rolle !== 'gast' || bereit || !m.sv || typeof m.sv !== 'object') return; let sv = null; try { if (JSON.stringify(m.sv).length > 900000) throw 0; const karte = m.sv.karte; sv = sauber({ ...m.sv, karte: undefined }); if (!sv || !(sv.v >= 4)) throw 0;
      if (typeof karte === 'string' && karte.length < 400000 && /^[\x20-\x7e]*$/.test(karte)) sv.karte = karte; /* die Schneekarte ist dicht gepackt und enthält Sonderzeichen. Sie wird nur entpackt, nie als Text gezeigt */ } catch { return melde('Der Berg liess sich nicht laden.', true); }
    wirt = m.von; wirtName = name1(m.n); wirtZeit = performance.now(); if (!leute.has(wirt)) neuerMensch(wirt, wirtName, 0); bereit = true; G.besuch = { code, wirt: wirtName }; schutz(); $('koopV')?.remove();
    try { if (sv.frei) G.freiStart(sv); else G.begin(sv); } catch (e) { console.warn('Koop', e); return melde('Der Berg liess sich nicht laden.', true); }
    G.toast(`Du besuchst den Berg von ${wirtName}. Dein eigener Spielstand bleibt unberührt.`, 'good'); };
  const aufZeit = m => { if (rolle !== 'gast' || m.von !== wirt || !bereit || G.title) return; wirtZeit = performance.now(); if (Number.isInteger(m.d) && m.d !== G.day) return besuchEnde('Auf dem Berg hat ein neuer Tag begonnen. Der Besuch ist zu Ende.');
    if (zahl(m.h, 0, 24) && Math.abs(m.h - G.hour) > .03) G.hour = m.h; if (Array.isArray(m.w) && m.w.length === 3 && m.w.every(x => zahl(x, 0, 1)) && G.weatherT) Object.assign(G.weatherT, { cloud: m.w[0], fog: m.w[1], snow: m.w[2] }); };
  const GRUND = { zu: 'Der Berg wurde geschlossen. Der Besuch ist zu Ende.', voll: 'Auf diesem Berg sind schon genug Besucher.', weg: '' };
  const aufEnde = m => { if (rolle === 'gast' && (m.von === wirt || !bereit && m.an === ich)) return m.g === 'version' ? melde(`Ihr braucht beide dieselbe Version. Du hast ${G.version}, der Gastgeber ${name1(String(m.v || '?'))}. Ladet beide die Seite neu.`, true) : besuchEnde(GRUND[m.g] || GRUND.zu); const q = leute.get(m.von); if (q) weg(q); };

  // ---------- Besucher: der eigene Spielstand bleibt unberührt. Solange der Besuch läuft, schreibt und löscht niemand die Spielstände auf diesem Gerät
  const schutz = () => { const S = Storage.prototype, s0 = S.setItem, r0 = S.removeItem, RE = /^(buegellift\.v1|cooper\.frei\.v1|snowworks\.(plaetze|notfall))/;
    S.setItem = function (k, v) { if (this === localStorage && RE.test(k)) return; return s0.call(this, k, v); }; S.removeItem = function (k) { if (this === localStorage && RE.test(k)) return; return r0.call(this, k); }; };
  { const b0 = G.buy; G.buy = (...a) => G.besuch ? void G.toast('Als Besucher kannst du hier nichts kaufen.') : b0(...a); const s0 = G.sleep; G.sleep = (...a) => G.besuch ? void G.toast('Als Besucher kannst du hier nicht schlafen. Beende den Besuch in den Einstellungen.') : s0(...a);
    const u0 = ui.summary; ui.summary = (...a) => { if (!G.besuch) return u0.apply(ui, a); if (!G.besuch.feier) { G.besuch.feier = 1; G.toast('Feierabend auf dem Berg. Du kannst noch bleiben oder den Besuch in den Einstellungen beenden.'); } }; }

  // ---------- Ladebild für den Besucher (über der Titelseite) und Meldungen
  { const c = document.createElement('style'); c.textContent = '#koopV{position:fixed;inset:0;z-index:70;background:#050b18;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px;text-align:center;font:500 clamp(16px,2.4vh,20px)/1.4 Barlow,Arial,sans-serif}#koopV b{font:700 clamp(26px,5vh,44px)/1 "Barlow Condensed","Arial Narrow",Arial,sans-serif;text-transform:uppercase;letter-spacing:.03em}#koopV p{margin:0;max-width:30em}#koopV button{font:600 18px/1 Barlow,Arial,sans-serif;color:#0b1728;background:#ffc933;border:0;border-radius:0;min-height:48px;padding:0 26px;cursor:pointer}'
      + '.kp{display:flex;flex-direction:column;gap:clamp(6px,1.4vh,14px)}.kp p{margin:0;color:#c3cfde;font:500 clamp(14px,1.9vh,17px)/1.4 Barlow,Arial,sans-serif;max-width:46em}.kp input{font:600 18px/1 Barlow,Arial,sans-serif;color:#fff;background:#0b1728;border:2px solid #3a4d6b;border-radius:0;min-height:44px;padding:0 12px;width:9.5em;max-width:100%;box-sizing:border-box}.kp input[name=code]{text-transform:uppercase;letter-spacing:.18em;width:7.5em}.kp .kc{font:700 clamp(40px,9vh,76px)/1 "Barlow Condensed","Arial Narrow",Arial,sans-serif;letter-spacing:.16em;color:#ffc933}.kp .kf{color:#ff9d8a}.mz small{font-weight:500;opacity:.6;margin-left:.5em}'; document.head.append(c); }
  const decke = (titel, text, knopf) => { let e = $('koopV'); if (!e) { e = document.createElement('div'); e.id = 'koopV'; e.setAttribute('role', 'alertdialog'); document.body.append(e); } e.textContent = ''; /* am PC hält das Spiel die Maus gefangen: freigeben, sonst lässt sich der Knopf nicht anklicken */ const frei = () => { try { if (document.pointerLockElement) document.exitPointerLock(); } catch { } }; frei(); setTimeout(frei, 300); const b = document.createElement('b'), p = document.createElement('p'); b.textContent = titel; p.textContent = text; e.append(b, p);
    if (knopf) { const k = document.createElement('button'); k.textContent = knopf; k.onclick = () => location.reload(); e.append(k); k.focus(); } };
  const melde = (text, knopf) => { rolle = null; bereit = false; trenne(); decke('Besuch', text, knopf ? 'Zurück zum Titel' : ''); };
  const besuchEnde = text => { if (rolle !== 'gast') return; sende('e', { g: 'weg' }); G.stop = true; try { G.player.frei = false; if (G.audio?.isOn?.()) G.audio.mute(true); } catch { } melde(text || 'Der Besuch ist zu Ende.', true); };
  const besuchStart = c => { rolle = 'gast'; code = c; bereit = false; decke('Besuch', 'Verbinde mit dem Berg …'); verbinde(c).then(ok => { if (!ok) return melde('Keine Verbindung. Prüf das Internet und versuch es nochmals.', true);
    let n = 0; const ruf = () => { if (bereit || rolle !== 'gast') return; if (n++ > 6) return melde('Unter diesem Code ist gerade kein Berg offen.', true); hallo(undefined, 1); setTimeout(ruf, 2000); }; ruf(); }); };
  // Steht ein Besuch an (nach dem Neuladen)? Dann gleich verbinden, sobald das Spiel bereit ist
  { let c = null; try { c = sessionStorage.getItem(MERK); sessionStorage.removeItem(MERK); } catch { } if (c && /^[A-Z2-9]{5}$/.test(c)) { decke('Besuch', 'Verbinde mit dem Berg …'); const w = setInterval(() => { if (G.ready !== true) return; clearInterval(w); besuchStart(c); }, 200); } }

  // ---------- Gastgeber
  const oeffnen = async () => { if (rolle) return rolle === 'wirt'; if (G.title !== false || G.stop) return false; code = Array.from({ length: 5 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join(''); rolle = 'wirt'; if (!await verbinde(code)) { rolle = null; code = ''; return false; } bereit = true; zUhr = 0; return true; };
  const schliessen = () => { if (rolle !== 'wirt') return; sende('e', { g: 'zu' }); for (const q of [...leute.values()]) weg(q, true); setTimeout(trenne, 300); rolle = null; bereit = false; code = ''; };
  const besuchen = c => { c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!/^[A-Z2-9]{5}$/.test(c)) return false; if (rolle === 'wirt') schliessen(); try { if (G.title === false && !G.besuch && !G.stop) G.save(); /* nur im laufenden eigenen Spiel sichern: Auf der Titelseite gäbe es nichts Echtes zu speichern */ sessionStorage.setItem(MERK, c); } catch { return false; } location.reload(); return true; };

  // ---------- Fenster, erreichbar über die Einstellungen (bewusst unauffällig)
  const fenster = hinweis => { G.freeze = true; const esc = s => String(s).replace(BOESE, ''), L = [...leute.values()].map(q => esc(q.name));
    const inhalt = rolle === 'wirt' ? `<p>Dein Berg ist offen. Gib diesen Code einem Freund. Er braucht dieselbe Version wie du (${esc(G.version)}). Bleib im Spiel, solange jemand zu Besuch ist.</p><div class="mz"><b>Code</b><span class="kc">${code}</span></div><div class="mz"><b>Zu Besuch</b><span>${L.length ? L.join(', ') : 'noch niemand'}</span></div><div class="mz"><b>Berg</b><div role="group"><button data-kp="zu">Schliessen</button></div></div>`
      : rolle === 'gast' ? `<p>Du besuchst den Berg von ${esc(wirtName)}. Dein eigener Spielstand bleibt unberührt.</p><div class="mz"><b>Auch hier</b><span>${L.join(', ') || '–'}</span></div><div class="mz"><b>Besuch</b><div role="group"><button data-kp="ende">Beenden</button></div></div>`
      : `<p>Ein Versuch: Ein Freund kann deinen Berg besuchen, und ihr seht einander beim Laufen, Skifahren und Fahren. Gäste, Aufgaben und Geld sind noch nicht gemeinsam. Beide brauchen dieselbe Version (${esc(G.version)}).</p>` + (G.kontoName?.() ? '' : `<div class="mz"><b>Dein Name</b><input name="name" maxlength="16" autocomplete="off" value="${esc(les(NAME) || '')}" placeholder="Gast"></div>`) + `<div class="mz"><b>Meinen Berg öffnen</b><div role="group"><button data-kp="auf">Öffnen</button></div></div><div class="mz"><b>Einen Berg besuchen</b><div role="group"><input name="code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="CODE" aria-label="Code"><button data-kp="hin">Besuchen</button></div></div>`;
    ui.panel('arbeit', `<header><h2>Zusammen spielen</h2></header><div class="mf kp">${inhalt}${hinweis ? `<p class="kf" role="alert">${esc(hinweis)}</p>` : ''}</div><footer><button data-x class="main">Zurück</button></footer>`);
    $('panel').onclick = async e => { const b = e.target.closest('button'); if (!b) return; G.audio?.click?.(); if ('x' in b.dataset) return ui.einstellungen(); const k = b.dataset.kp, n = $('panel').querySelector('[name=name]'); if (n) { try { localStorage.setItem(NAME, name1(n.value)); } catch { } }
      if (k === 'auf') { b.disabled = true; b.textContent = 'Verbinde …'; const ok = await oeffnen(); if (ui.open === 'arbeit') fenster(ok ? '' : 'Das hat nicht geklappt. Prüf das Internet und versuch es nochmals.'); }
      if (k === 'zu') { schliessen(); fenster(); } if (k === 'ende') besuchEnde('Du hast den Besuch beendet.'); if (k === 'hin') { if (!besuchen($('panel').querySelector('[name=code]').value)) fenster('Der Code hat fünf Zeichen, zum Beispiel K7M2P.'); } }; };
  { const e0 = ui.einstellungen; ui.einstellungen = (...a) => { e0.apply(ui, a); const mf = $('panel')?.querySelector('.mf'); if (mf && !mf.querySelector('[data-koop]')) mf.insertAdjacentHTML('beforeend', `<div class="mz"><b>Zusammen spielen<small>Versuch</small></b><div role="group"><button data-koop>${rolle ? 'Läuft' : 'Öffnen'}</button></div></div>`); };
    addEventListener('click', e => { if (e.target.closest?.('#panel [data-koop]')) { e.stopPropagation(); G.audio?.click?.(); fenster(); } }, true); }

  G.koop = { rolle: () => rolle, code: () => code, leute: () => [...leute.values()].map(q => ({ name: q.name, x: q.fig.pos.x, y: q.fig.pos.y, z: q.fig.pos.z, fahrzeug: q.fz?.k || '', pose: q.fig.pose })), oeffnen, schliessen, besuchen, fenster };
}
