// Beschriftungen in der Landschaft: Der Name erscheint nur, wenn man die Stelle wirklich sieht. Häuser, Bäume und Hügel verdecken ihn.
// Sonst zeigt ein kleiner Pfeil, wo etwas zu tun ist. Alle Aufgaben sind auf der Karte markiert
// Ob etwas verdeckt ist, sagt die Grafikkarte: ein unsichtbarer Punkt an der Stelle, von dem man erfährt, ob er zu sehen wäre
{
  const $ = id => document.getElementById(id), pins = [], proben = new Map(), EBENE = 7; let gl = null, v, w; // three.js ist beim Laden noch nicht da
  const PFEIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l8 7-8 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const probe = key => { let p = proben.get(key); if (p) return p; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ size: 9, sizeAttenuation: false, transparent: true, colorWrite: false, depthWrite: false, fog: false }));
    p = { o, q: gl?.createQuery?.() || null, lauf: false, offen: false, frei: null, zu: 0, zeit: 0 }; o.layers.set(EBENE); o.renderOrder = 60; o.frustumCulled = false; o.visible = false; if (p.q) { o.onBeforeRender = () => { if (p.offen || p.lauf) return; gl.beginQuery(gl.ANY_SAMPLES_PASSED, p.q); p.lauf = true; }; o.onAfterRender = () => { if (!p.lauf) return; gl.endQuery(gl.ANY_SAMPLES_PASSED); p.lauf = false; p.offen = true; }; } G.scene.add(o); proben.set(key, p); return p; };
  // Sieht man den Punkt? nah = so weit rückt er zur Kamera, damit das eigene Haus nicht im Weg steht
  const sicht = (key, pos, nah) => { const p = probe(key), t = G.U.uTime.value; if (!p.q) return true; if (p.offen && gl.getQueryParameter(p.q, gl.QUERY_RESULT_AVAILABLE)) { const da = !!gl.getQueryParameter(p.q, gl.QUERY_RESULT); p.offen = false; p.zu = da ? 0 : p.zu + 1; if (da) p.frei = true; else if (p.frei === null || p.zu > 5) p.frei = false; }
    w.copy(G.cam.position).sub(pos); const d = w.length(); if (d < nah + 1.2) { p.o.visible = false; p.frei = true; return true; } p.o.position.copy(pos).addScaledVector(w, nah / d); p.o.visible = true; p.o.updateMatrixWorld(); p.zeit = t; return p.frei === true; };

  // L: [Ort, Text, Art, Höhe über dem Ort, Abstand zur Kamera]
  G.zieleZeichnen = L => {
    if (!gl) { gl = G.ren.getContext(); v = new THREE.Vector3(); w = new THREE.Vector3(); G.cam.layers.enable(EBENE); } const W = innerWidth, H = G.bildH || innerHeight, P = G.player.pos, t = G.U.uTime.value, zahl = {}, klein = document.body.classList.contains('klein'), R = $('right').getClientRects()[0];
    for (let i = 0; i < Math.max(L.length, pins.length); i++) {
      let e = pins[i]; if (!e) { e = document.createElement('span'); e.className = 'pin'; $('pins').append(e); pins.push(e); } const m = L[i]; if (!m) { e.hidden = true; continue; }
      const nh = m[2] === 'nah', d = m[0].distanceTo(P); if (!nh && d < 2.6) { e.hidden = true; continue; }
      const name = m[1].replace(/[\d, ]+$/, ''), key = name + (zahl[name] = (zahl[name] || 0) + 1); v.set(m[0].x, m[0].y + (m[3] ?? (nh ? 1.5 : 2.4)), m[0].z); const frei = sicht(key, v, m[4] ?? (nh ? .5 : 1.7));
      w.copy(v).applyMatrix4(G.cam.matrixWorldInverse); const hinten = w.z > -.2; v.project(G.cam); const x = (v.x * .5 + .5) * W, y = (-v.y * .5 + .5) * H, drin = !hinten && x > 16 && x < W - 16 && y > 60 && y < H - 16;
      if (nh && !(frei && drin)) { e.hidden = true; continue; }
      e.hidden = false; if (frei && drin) { // Name
        const s = `${m[1]}${d > 6 && !nh ? ' ' + Math.round(d) + ' m' : ''}`; if (e._s !== s) { e.textContent = e._s = s; e._b = e.offsetWidth; } e.className = 'pin ' + m[2]; const b = (e._b || 80) / 2 + 8; e.style.transform = `translate(${G.clamp(x, b, W - b).toFixed(1)}px,${Math.max(y, 74).toFixed(1)}px) translate(-50%,-100%)`; continue; }
      // Pfeil: verdeckt zeigt er auf die Stelle, ausserhalb des Bildes an den Rand
      let px = x, py = y, a = Math.PI / 2; if (!drin) { let dx = w.x, dy = -w.y; if (hinten) dy = Math.abs(w.z) * .35 + Math.abs(dy) * .2; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; const rx = W / 2 - (klein ? 24 : 32), o = H / 2 - (klein ? 64 : 104), u = H / 2 - (klein ? 74 : 92), k = Math.min(Math.abs(dx) > .001 ? rx / Math.abs(dx) : 1e9, Math.abs(dy) > .001 ? (dy < 0 ? o : u) / Math.abs(dy) : 1e9); px = W / 2 + dx * k; py = H / 2 + dy * k; a = Math.atan2(dy, dx); }
      if (R && R.width && px > R.left - 18 && py < R.bottom + 16) { if (px - R.left < R.bottom - py) px = R.left - 20; else py = R.bottom + 20; }
      if (e._s !== '>') { e.innerHTML = PFEIL; e._s = '>'; } e.className = 'pin pfeil ' + m[2]; e.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-50%) rotate(${a.toFixed(2)}rad)`; e.title = m[1];
    }
    for (const [k, p] of proben) if (t - p.zeit > .6) p.o.visible = false;
  };

  // Alles, was heute noch zu tun ist, für die Karte: [x, z, Text, Art]
  const mitte = L => L[Math.floor(L.length / 2)];
  G.aufgabenOrte = () => { const o = [], P = G.player, R = G.rett, add = (p, t, a = '') => o.push([p.x, p.z, t, a]); if (G.title) return o;
    if (G.injured) { if (R.tow?.g) add(R.ziel, 'Sanität', 'go'); else add(G.injured.pos, 'Verletzt', 'bad'); } for (const l of G.lifts) if (l.broken) add(l.repairPos, 'Störung', 'bad');
    if (G.phase === 'morgen') { for (const l of G.lifts) if (l.owned) for (const c of l.checks) if (!c.done) add(c.at, c.ice ? 'Eis' : 'Schaltschrank'); for (const p of G.piles) if (p.hp > 0) add(p.m.position, 'Verwehung'); let zu = o.length;
      G.lifts.forEach((l, i) => { if (!l.owned) return; const q = G.pistes[i]; if (!q.ok) { zu++; const T = (q.tipp || []).filter(a => !a[2]), a = q.miss > 45 ? null : T.length ? mitte(T) : null; if (a) o.push([a[0], a[1], 'Lücke', 'spur']); else o.push([l.b.x, l.b.z, 'Neue Piste', 'spur']); } if (l.t < 2 && !l.spurOk && l.spurGap?.length) { zu++; const a = mitte(l.spurGap); o.push([a[0], a[1], 'Liftspur', 'lift']); } }); if (!zu) add(G.panel, 'Lift einschalten', 'go'); }
    if (G.phase === 'betrieb') { if (G.lifts.some(l => l.owned && (l.sturz > 0 || l.not || l.aus) && !l.auto)) add(G.panel, 'Zentrale', 'bad'); if (G.kioskQ.length && !G.staff.beizer) o.push([...G.spots.kiosk, 'Kiosk', 'go']); }
    if (G.phase === 'abend') add(G.home, 'Hütte', 'go'); return o; };
}
