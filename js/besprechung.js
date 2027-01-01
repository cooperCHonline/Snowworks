// Teambesprechung: Sobald man Angestellte hat, wartet das Team jeden Morgen vor der Zentrale auf den Chef.
// Hingehen und E drücken, dann schwärmen alle aus (kurzer Film). Wer bis 09:00 oder bis zur Öffnung nicht kommt:
// Das Team geht von selbst los und arbeitet an dem Tag langsamer (Störungen und Rettungen dauern länger).
// Gilt nur im normalen Spiel, nicht im Freispiel und nicht im Koop
{
  const PI = Math.PI, ui = G.ui, P = G.player, TEST = new URLSearchParams(location.search).has('test'), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ss = (a, b, x) => { x = G.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const ORT = [-18.9, 33.7], DAUER = 5.4, REDE = 1.7, TEMPO = 1.7, BERUFE = ['technik', 'patrouille', 'fahrer', 'beizer'];
  // Wohin die Berufe gehen: Technik und Patrouille zum Lift, Fahrer zur Garage, Kiosk zum Kiosk. Nur die Richtung zählt
  const richtung = id => { const l = G.lifts.find(l => l.owned)?.b, z = id === 'fahrer' ? [-30, 44] : id === 'beizer' ? [-10, 22] : l ? [l.x, l.z] : [-6, 10]; return Math.atan2(z[0] - ORT[0], z[1] - ORT[1]); };
  const anz = () => BERUFE.reduce((a, id) => a + (id === 'beizer' ? Math.min(2, Number(G.staff.beizer) || 0) : G.team(id)), 0);
  const gilt = () => !G.frei && !G.koopEv && !G.besuch && !G.title && anz() > 0, offen = () => gilt() && G.phase === 'morgen' && G.hour < 9 && G.briefTag !== G.day && G.briefFehlt !== G.day;
  // ---------- Das Team vor der Zentrale: im Halbkreis, Blick zur Mitte
  let T = [], tSig = '', F = null, a_, b_;
  const team = () => { if (F) return F.M; const L = []; for (const id of BERUFE) { const n = id === 'beizer' ? Math.min(2, Number(G.staff.beizer) || 0) : G.team(id); for (let k = 0; k < n; k++) { if (id === 'fahrer' && G.cats[k]?.m.visible) continue; /* sitzt noch im Pistenfahrzeug */ L.push([id, k]); } }
    const sig = L.map(q => q.join('')).join(); if (sig === tSig) return T; tSig = sig; const N = L.length;
    T = L.map(([id, k], i) => { const w = N > 1 ? -1.25 + 2.5 * i / (N - 1) : 0, r = 2.1 + (i % 2) * .55, x = ORT[0] + Math.cos(w) * r, z = ORT[1] + Math.sin(w) * r * .9; return { beruf: id, x0: x, z0: z, pos: V(x, G.surf(x, z), z), look: G.TEAMLOOK[id][k](), id: 600 + i * 7, size: 1, yaw: Math.atan2(ORT[0] - 1.2 - x, ORT[1] - z), pose: 0, amp: 0, phase: i * 1.7, nah: true, geht: 0 }; }); return T; };
  const boden = (x, z) => G.boden?.(x, z) ?? G.surf(x, z);
  const l0 = G.teamLeute; G.teamLeute = () => { const o = l0(); if (F || offen()) for (const m of team()) o.push(m); return o; };

  // ---------- Film: kurze Ansage, dann gehen alle los
  const css = document.createElement('style'); css.textContent = '#bspr{position:fixed;inset:0;z-index:58;cursor:pointer}#bspr[hidden]{display:none}#bspr i{position:absolute;left:0;right:0;height:9vh;background:#0a0f17}#bspr i:first-child{top:0}#bspr i:nth-child(2){bottom:0}#bspr p{position:absolute;left:0;right:0;bottom:calc(9vh + 14px);margin:0;padding:0 20px;text-align:center;color:#fff;font:600 clamp(17px,2.2vw,24px)/1.25 Barlow,Arial,sans-serif;text-shadow:0 1px 3px #000c,0 0 16px #0009}#bspr b{position:absolute;right:max(16px,env(safe-area-inset-right));bottom:calc(4.5vh - 10px);color:#ffffffc4;font:600 15px/20px Barlow,Arial,sans-serif}#bspr u{position:absolute;inset:0;background:#0a0f17;opacity:1;pointer-events:none}'; document.head.append(css);
  const el = document.createElement('div'); el.id = 'bspr'; el.hidden = true; el.innerHTML = '<i></i><i></i><p></p><b>Überspringen ›</b><u></u>'; document.body.append(el); const dunkel = el.querySelector('u'), text = el.querySelector('p');
  const fertig = () => { G.briefTag = G.day; G.briefFehlt = 0; tSig = ''; T = []; G.toast(anz() > 1 ? 'Das Team ist unterwegs. Heute wissen alle, was zu tun ist.' : 'Dein Helfer ist unterwegs und weiss, was zu tun ist.', 'good'); G.audio.done?.(); ui.tasks(true); };
  const start = () => { if (!offen() || F) return; if (G.fast || TEST && !G.filmTest) return fertig(); a_ ||= V(); b_ ||= V(); const c = G.cam, M = team();
    M.forEach((m, i) => { m.ziel = richtung(m.beruf) + (i - (M.length - 1) / 2) * .16; m.ab = REDE + i * .16; });
    F = { t: 0, fov: c.fov, t0: performance.now(), blick: V(ORT[0], G.surf(ORT[0], ORT[1]) + 1, ORT[1]), toast: [], M }; P.v = 0; for (const k in G.keys) G.keys[k] = false; ui.close(); G.paused = true; ui.open = 'film'; document.body.classList.add('film'); text.textContent = 'Guten Morgen zusammen! Heute öffnen wir pünktlich.'; el.hidden = false; dunkel.style.opacity = 1; G.audio.click?.(); stell(0); };
  const stell = dt => { const t = F.t;
    for (const m of F.M) { const g = Math.max(0, t - m.ab), d = g * TEMPO, x = m.x0 + Math.sin(m.ziel) * d, z = m.z0 + Math.cos(m.ziel) * d; m.pos.set(x, boden(x, z) + .02, z); if (g > 0) { m.yaw += G.angDiff(m.yaw, m.ziel) * (1 - Math.exp(-7 * dt)); m.geht = TEMPO; m.amp = .5; m.phase += dt * 6.4; } else { m.geht = 0; m.amp = 0; } }
    if (t > REDE - .1 && !F.los) { F.los = 1; text.textContent = 'Alle wissen, was zu tun ist. An die Arbeit!'; G.audio.bell?.(1); }
    const c = G.cam, p = ss(REDE - .3, DAUER, t), h = innerWidth / innerHeight; a_.set(G.lerp(-23.4, -25.6, p), 0, G.lerp(30.2, 27.6, p)); a_.y = G.surf(a_.x, a_.z) + G.lerp(1.9, 4.6, p); b_.set(ORT[0] + G.lerp(.6, 2.2, p), G.surf(ORT[0], ORT[1]) + G.lerp(1.25, .9, p), ORT[1] - G.lerp(0, 2.4, p)); F.blick.copy(b_); c.position.copy(a_); const f = h < .8 ? 78 : G.lerp(48, 56, p); if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); } c.lookAt(b_); c.updateMatrixWorld();
    dunkel.style.opacity = Math.max(1 - t / .45, G.clamp((t - DAUER + .45) / .45, 0, 1), 0).toFixed(3); };
  const ende = () => { if (!F) return; const f = F, c = G.cam; F = null; c.fov = f.fov; c.updateProjectionMatrix(); document.body.classList.remove('film'); el.hidden = true; ui.open = null; G.paused = G.freeze = false; for (const a of f.toast) G.toast(...a); fertig(); ui.top(); ui.tools?.(); };
  const s0 = G.sim; G.sim = dt => { if (!F) return s0(dt); F.t += dt; if (F.t > DAUER + .1) { ende(); return s0(dt); } for (const l of G.lifts) l.update(dt); G.updateGuests(dt); stell(dt); };
  const t0 = G.setTime; G.setTime = (h, o, r) => t0(h, F ? F.blick : o, r);
  const p0 = G.playerFigure; G.playerFigure = () => F ? null : p0();
  const o0 = G.toast; G.toast = (...a) => F ? void F.toast.push(a) : o0(...a);
  const weiter = e => { if (!F || performance.now() - F.t0 < 350) return; e?.preventDefault?.(); e?.stopImmediatePropagation?.(); F.t = Math.max(F.t, DAUER - .3); };
  el.addEventListener('click', weiter); addEventListener('click', e => { if (F && document.pointerLockElement) weiter(e); }, true); document.addEventListener('pointerlockchange', e => { if (F && !document.pointerLockElement) weiter(e); });
  addEventListener('keydown', e => { if (F && ['Escape', 'Enter', 'Space', 'KeyE'].includes(e.code)) weiter(e); else if (F) { e.stopImmediatePropagation(); } }, true);

  // ---------- Einhängen: Aktion, Aufgabe, Karte, Wegpunkt
  const g0 = G.gipfelAktion; G.gipfelAktion = add => { g0(add); if (offen() && !F) add(ORT[0] - 1.2, ORT[1], 3.4, 'Teambesprechung halten', start, { pr: -.2 }); };
  const li0 = ui.list; ui.list = () => { const L = li0.call(ui); if (!Array.isArray(L) || G.phase !== 'morgen' || !gilt()) return L; const da = G.briefTag === G.day, weg = G.briefFehlt === G.day; if (weg) return L;
    const z = [da ? 'Teambesprechung gehalten' : 'Teambesprechung vor 09:00', da, da ? '' : 'frei', 'Dein Team wartet auf dem Platz vor der Zentrale. Geh hin und drück E. Ohne Besprechung arbeitet es heute langsamer.'], i = L.findIndex(q => /^Starte den Tag/.test(q?.[0] || '')); i < 0 ? L.push(z) : L.splice(i, 0, z); return L; };
  const a0 = G.aufgabenOrte; G.aufgabenOrte = () => { const o = a0(); if (offen()) o.push([ORT[0], ORT[1], 'Teambesprechung', 'go']); return o; };
  { const A = G.auftraege, q0 = A.pins; let pin = null; A.pins = function (L) { q0.call(this, L); if (offen() && Math.hypot(P.pos.x - ORT[0], P.pos.z - ORT[1]) > 6) { (pin ||= V()).set(ORT[0], G.surf(ORT[0], ORT[1]) + 1.2, ORT[1]); L.push([pin, 'Team', 'go', 2.4]); } }; }

  // ---------- Verpasst: Das Team geht von selbst los und ist an dem Tag halb so schnell
  const verpasst = () => { G.briefFehlt = G.day; tSig = ''; T = []; G.toast('Keine Teambesprechung: Dein Team ist von selbst losgegangen und arbeitet heute langsamer.', 'bad'); ui.tasks(true); };
  const od = G.openDay; G.openDay = (...a) => { if (offen()) verpasst(); return od(...a); };
  const pt = G.personalTick; G.personalTick = dt => { pt(dt); if (G.phase === 'morgen') { if (gilt() && G.hour >= 9 && G.briefTag !== G.day && G.briefFehlt !== G.day) verpasst(); return; }
    if (G.phase !== 'betrieb' || G.briefFehlt !== G.day || !gilt()) return; /* die Uhren der Helfer laufen halb so schnell */
    if (G.staff.technik) for (const l of G.lifts) if (l.broken && l.bt > 0) l.bt = Math.max(0, l.bt - dt * .5);
    if (G.staff.patrouille && G.injured?.state === 'fall' && !G.rett.pat && !G.rett.tow && G.medT > 0) G.medT = Math.max(0, G.medT - dt * .5); };
  G.besprechung = { an: () => !!F, offen, start, ende, ort: ORT, zeit(t) { F.t = t; stell(.05); } };
}
