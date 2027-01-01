// Kurze Einleitung am Morgen: nur im Karrieremodus, am ersten Tag nach dem Vorspann und am zweiten beim Aufwachen. Ein Satz Geschichte und was heute zu tun ist
{
  const ui = G.ui, P = G.player; let el = null, danach = null;
  const TAGE = {
    1: { t: 'Der alte Seillift gehört jetzt dir. In der Kasse sind 150 Franken, und bald kommen die ersten Gäste.', b: 'Los gehts', hilfe: true, l: [['Lift einstellen', 'Unten am Lift den Schaltschrank öffnen'], ['Piste ziehen', 'Mit Schneetöff und Pistenschaufel von oben bis ins Tal'], ['Liftspur ziehen', 'Mit der türkisen Walze unter dem Seil hinauf'], ['Skigebiet öffnen (09:00)', 'In der Zentrale, der Holzhütte am Platz, sobald alles bereit ist']] },
    2: { t: 'Endlich Winter! Über Nacht sind 40 cm Schnee gefallen, und die Wege zum Lift sind zu.', b: 'Aufstehen', l: [['Wege räumen', 'Mit dem Pistenpflug geht es schnell, mit der Schneefräse auch'], ['Lift einstellen', 'Am Schaltschrank, wie gestern'], ['Piste und Liftspur neu fahren', 'Der Neuschnee hat sie zugedeckt'], ['Skigebiet öffnen (09:00)', 'Wieder in der Zentrale. Du musst nicht warten']] } };
  const weg = () => { if (!el) return; el.remove(); el = null; document.body.classList.remove('einl'); const f = danach; danach = null; f?.(); };
  // Gibt true zurück, wenn heute eine Einleitung kommt. fertig läuft, sobald sie weg ist
  G.einleitung = fertig => {
    const q = !G.frei && !G.fast && G.phase === 'morgen' && (TAGE[G.day] || G.saison?.morgen(G.day)); if (!q || el) return false; danach = fertig || null; ui.open = 'einl'; G.freeze = G.paused = true; for (const k in G.keys) G.keys[k] = false; if (document.pointerLockElement) document.exitPointerLock();
    if (P.auf > 0) { const c = G.cam, p = P.pos; c.fov = 62; c.updateProjectionMatrix(); c.position.set(p.x, p.y + .81, p.z); c.rotation.set(P.pitch + .62, P.yaw + Math.PI, .30, 'YXZ'); c.updateMatrixWorld(); } // Blick aus dem Bett, von hier steht man auf (player.js)
    el = document.createElement('div'); el.id = 'einl'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `Tag ${G.day}`); if (q.titel) el.className = 'sa'; el.innerHTML = `<section class="gs"><div>${q.titel ? `<small>${G.datum(G.day, true)}, Tag ${G.day}</small>` : ''}<h2>${q.titel || `Tag ${G.day}`}</h2>${q.kopf ? `<div class="wer">${G.kopfBild(q.kopf, 120)}<p>«${q.t}»<cite>${q.wer}</cite></p></div>` : `<p>${q.t}</p>`}</div><div class="kn"><button class="los">${q.b}</button>${q.hilfe ? '<button class="steu">Steuerung ansehen</button>' : ''}</div></section><section class="tu"><h3>${q.h3 || 'Heute zu tun'}</h3><ol>${q.l.map(([a, b]) => `<li><div><b>${a}</b><span>${b}</span></div></li>`).join('')}</ol></section>`;
    document.body.append(el); document.body.classList.add('einl'); el.querySelector('.los').focus({ preventScroll: true });
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; G.audio.click?.(); if (b.className === 'steu') ui.help(); else ui.close(); }; return true; };
  // Schliessen (auch mit Esc) oder ein anderes Fenster: die Einleitung geht weg
  const c0 = ui.close, p0 = ui.panel; ui.close = () => { c0.call(ui); weg(); }; ui.panel = (...a) => { weg(); p0.apply(ui, a); };
}
