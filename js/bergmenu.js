// Kartenmenü (Esc): die Auswahl wie auf der Startseite und die Karte bis an den Rand, am PC links und rechts, auf dem Handy je nach Haltung unten und oben. Dazu im Spiel der Knopf «Bauen» (B) fürs direkte Bauen
{
  const $ = id => document.getElementById(id), ui = G.ui, touch = matchMedia('(pointer:coarse)').matches, V = () => G.vollbild?.zeigen;
  const el = document.createElement('div'); el.id = 'berg'; el.hidden = true; document.body.append(el); let li = '', ob = '';
  const knopf = (a, t, z = '', c = '') => `<button data-a="${a}" class="${c}"><b>${t}</b>${z ? `<span>${z}</span>` : ''}</button>`;
  const male = () => { const n = G.SHOP.filter(s => !G.has(s) && !s.w && !G.menueTeile.bedarf(s) && (G.frei || G.cash >= G.price(s))).length, h = G.heute(), d = Math.round(h.ein - h.aus);
    el.innerHTML = `<div class="bk"></div><header><h2>Dein Berg</h2></header><div class="geld"><b></b><span></span></div>
      <div class="bsp"><nav class="gr">${knopf('buero', 'Bauen', n ? `${n} ${n === 1 ? 'Objekt' : 'Objekte'} bereit` : touch ? '' : 'B', 'gg')}${G.frei ? knopf('arbeit', 'Arbeit wählen', touch ? '' : 'J') : ''}${knopf('gaeste', 'Gäste', `${G.rep.toFixed(1).replace('.', ',')} Sterne`)}${knopf('geldM', 'Finanzen', G.frei ? '' : `${d < 0 ? '−' : '+'} ${G.chf(Math.abs(d))} heute`)}</nav>
      <nav class="kl">${knopf('hilfe', 'Hilfe')}${knopf('ton', `Ton: ${G.audio.isOn() ? 'ein' : 'aus'}`)}${G.mobil ? '' : knopf('grafik', `Grafik: ${G.stufe}`)}${V() ? knopf('voll', `Vollbild: ${G.vollbild.an() ? 'ein' : 'aus'}`) : ''}</nav>
      <section class="auf"><h3></h3><ul></ul></section></div>
      <div class="unten"><button data-a="titel" class="ende">Beenden</button><button data-a="zu" class="los">Weiterspielen</button></div>
      <div class="leg"><button data-a="kvoll" class="kv">Grosse Karte</button><button data-a="leg">Legende</button></div>`; li = ob = ''; daten(); };
  const daten = () => { const c = G.frei ? 'Freispiel' : G.chf(G.cash), z = `${$('clock').textContent}, ${G.datum(G.day, true)}`, k = c + z; if (k !== ob) { ob = k; el.querySelector('.geld b').textContent = c; el.querySelector('.geld span').textContent = z; } const t = $('phase').textContent + $('tasks').innerHTML; if (t !== li) { li = t; el.querySelector('.auf h3').textContent = $('phase').textContent; el.querySelector('.auf ul').innerHTML = $('tasks').innerHTML; } };
  const zeig = v => { el.hidden = !v; document.body.classList.toggle('bergan', v); document.body.classList.remove('kvoll'); if (v) { delete document.body.dataset.karte; male(); } else el.innerHTML = ''; }, soll = () => G.imMenu && ui.open === 'menu';
  const m0 = G.modus; G.modus = v => { m0(v); zeig(soll()); if (v) $('legende').hidden = true; };
  for (const n of ['close', 'panel']) { const f = ui[n]; ui[n] = (...a) => { const r = f.apply(ui, a); if (el.hidden === soll()) zeig(soll()); return r; }; }
  const s0 = ui.shop; ui.shop = (...a) => { s0.apply(ui, a); if (el.hidden === soll()) zeig(soll()); };
  // Direkt aus dem Spiel bauen: Zurück führt wieder ins Spiel, nicht in die Karte
  G.bauen = () => { if (G.title || ui.open || G.setz.on) return; ui.shop(); };
  addEventListener('keydown', e => { if (e.code === 'KeyB' && !e.repeat && !ui.open && !G.title && !G.setz.on && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) { e.stopImmediatePropagation(); G.keys.KeyB = false; G.bauen(); } }, true);
  { const h = $('hinweis'); if (h) { if (touch) { const b = document.createElement('button'); b.id = 'bBau'; b.textContent = 'Bauen'; b.onclick = e => { G.audio.start(); e.currentTarget.blur(); G.bauen(); }; h.prepend(b); } else h.innerHTML = '<kbd>B</kbd>Bauen<kbd class="z">Esc</kbd>Karte und Menü'; } }
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; G.audio.start(); G.audio.click(); const a = b.dataset.a; ({ zu: () => G.modus(false), buero: () => ui.shop(['Gäste', 'Finanzen'].includes(ui.tab) ? 'Lifte' : ui.tab), gaeste: () => ui.shop('Gäste'), geldM: () => ui.shop('Finanzen'), arbeit: () => ui.arbeit(), hilfe: () => ui.help(), ton: () => { G.modusTon(); male(); }, grafik: () => { G.stufeWeiter(); G.save(); location.reload(); }, titel: () => { G.save(); location.reload(); }, voll: () => { G.vollbild.schalten(); setTimeout(() => { if (!el.hidden) male(); }, 500); }, kvoll: () => { const v = document.body.classList.toggle('kvoll'); b.textContent = v ? 'Zurück' : 'Grosse Karte'; if (!v) { $('legende').hidden = true; el.querySelector('[data-a=leg]').classList.remove('an'); } }, leg: () => { const l = $('legende'); l.hidden = !l.hidden; if (!l.hidden) l.innerHTML = G.bergplan.legende(); b.classList.toggle('an', !l.hidden); } })[a](); };
  const c0 = ui.clock; ui.clock = () => { c0.call(ui); if (!el.hidden) daten(); }; const t0 = ui.tasks; ui.tasks = f => { t0.call(ui, f); if (!el.hidden) daten(); };
  addEventListener('resize', () => { if (el.hidden === soll()) zeig(soll()); });
}
