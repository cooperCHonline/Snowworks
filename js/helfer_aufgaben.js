// Aufgabenliste: Macht ein Angestellter die Arbeit, steht dort immer sein Name statt einer roten Aufgabe für den Chef.
// Hängt sich nur an ui.list. Die Bedingungen sind dieselben wie dort, wo die Helfer arbeiten (game.js, rettung.js, personal.js)
{
  const ui = G.ui, R = G.rett, name = (id, k = 0) => G.TEAM[id][k], H = t => [t, null, 'helfer'];
  const nina = () => G.injured && !R.tow && !!G.staff.patrouille && !G.rettSchwer && !G.freiDran?.('rettung') && (!!R.pat || G.injured.state === 'fall');
  const css = document.createElement('style'); css.textContent = '#right #tasks .info.helfer,#tasks .info.helfer{padding-left:25px;color:#1d5fa8;font-weight:600}#tasks .info.helfer::before{display:block;border:0;background:#2f7fd1}body.klein #tasks .info.helfer{padding-left:19px}'; document.head.append(css);
  const l0 = ui.list; ui.list = (...a) => { let L = l0.apply(ui, a); if (!Array.isArray(L) || G.koopEv || G.besuch || G.title) return L; const weg = !!R.pat || nina(); let da = false;
    L = L.flatMap(q => { const [t, ok, art, klein] = q; if (ok !== false) return [q];
      if (weg && (t === 'Rettungsschlitten anhängen' || t === 'Verletzte Person holen')) { da = true; return [H(R.pat ? `${name('patrouille')} bringt die verletzte Person ins Tal` : `${name('patrouille')} holt die verletzte Person`)]; }
      if (/ reparieren$/.test(t) && G.staff.technik && !G.freiDran?.('lift') && G.lifts.some(l => l.broken && `${l.name} reparieren` === t)) return [H(`${t.slice(0, -11)}: ${name('technik')} repariert den Lift`)];
      if (/^Nina ist unterwegs und macht sie/.test(klein || '')) return [H(`${name('patrouille')} macht die Schlusskontrolle`)];
      if (G.frei && art === 'frei') { if (/Pisten präparieren$/.test(t)) return [H(t.replace(/Pisten präparieren$/, `${name('fahrer')} und Team präparieren`))]; const m = /Sonst macht es ([^.]+)\.$/.exec(klein || ''); if (m) return [H(`${m[1]} macht das: ${t}`)]; }
      if (!G.frei && G.phase === 'morgen' && G.hour < 8.7 && G.staff.fahrer && G.up.cat && / Pisten zerfahren$/.test(t)) return [H(t.replace('Pisten zerfahren', `${name('fahrer')} präpariert gerade`))];
      return [q]; });
    if (R.pat && !da) L.unshift(H(`${name('patrouille')} bringt die verletzte Person ins Tal`));
    if (!G.frei && G.phase === 'morgen' && G.staff.technik) L.unshift([G.lifts.filter(l => l.owned).length > 1 ? `${name('technik')} hat die Antriebe eingestellt` : `${name('technik')} hat den Antrieb eingestellt`, true]);
    if (!G.frei && G.phase === 'betrieb' && !G.schluss && G.up.kiosk && G.staff.beizer) { const i = L.findIndex(q => / Gäste heute, /.test(q[0])); L.splice(i < 0 ? L.length : i, 0, H(`${name('beizer')} bedient den Kiosk`)); }
    return L; };
}
