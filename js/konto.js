'use strict';
// Konto: Anmeldung mit Discord und Spielstand online (Supabase).
// URL und Schlüssel hier sind öffentlich. Geschützt sind die Daten durch die Regeln in der Datenbank:
// Jeder kommt nur an seinen eigenen Spielstand. Nie einen «secret»- oder «service_role»-Schlüssel eintragen.
{
  const URL_ = 'https://ndygixrhkphwrnmyfufx.supabase.co', SCHLUESSEL = 'sb_publishable_UpWC4jpFsgeMLwV_uWo1ZQ_UXAlQpYZ';
  const KEY = 'buegellift.v1', MARKE = 'snowworks.sync', TAB = 'spielstaende', PAUSE = 10000;
  const lies = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const schreib = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { } };
  let sb = null, user = null, stand = '', bereit = false, laeuft = null, uhr = 0, zuletzt = 0, gestoppt = false;

  // ---------- Fenster und Knopf
  const css = document.createElement('style');
  css.textContent = `#konto{font-size:19px!important;opacity:.95}#kontoF{position:fixed;inset:0;z-index:20;display:grid;place-items:center;padding:14px;background:#0c1522b3}
#kontoF>div{width:min(440px,100%);max-height:100%;overflow:auto;display:grid;gap:12px;padding:22px 24px;background:#101c2c;color:#eef3f8;border-top:3px solid #ffc933;border-radius:6px;touch-action:pan-y}
#kontoF h2{font-size:30px;text-transform:uppercase}#kontoF p{margin:0}#kontoF a{color:#ffc933}#kontoF button{background:#ffffff1c;color:#eef3f8;border:1px solid #ffffff40;border-radius:3px}#kontoF button.main{background:#ffc933;border-color:#ffc933;color:#0c1522}`;
  document.head.append(css);
  const nav = document.querySelector('#title nav'), knopf = document.createElement('button');
  knopf.id = 'konto'; knopf.hidden = true; nav?.append(knopf);
  // knoepfe: [[Text, Wert, Klasse], ...]; gibt den gewählten Wert zurück
  const frage = (titel, text, knoepfe) => new Promise(ok => {
    document.getElementById('kontoF')?.remove();
    const f = document.createElement('div'), d = document.createElement('div'), h = document.createElement('h2'), p = document.createElement('p');
    f.id = 'kontoF'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); h.textContent = titel; p.textContent = text; d.append(h, p);
    for (const [t, w, c] of knoepfe) { const b = document.createElement('button'); b.textContent = t; if (c) b.className = c; b.onclick = () => { f.remove(); ok(w); }; d.append(b); }
    const s = document.createElement('p'), a = document.createElement('a'); a.href = 'datenschutz.html'; a.target = '_blank'; a.textContent = 'Datenschutz'; s.append(a); d.append(s);
    for (const n of ['keydown', 'keyup']) f.addEventListener(n, e => e.stopPropagation());
    f.append(d); document.body.append(f); d.querySelector('button').focus();
  });
  const name = () => { const m = user?.user_metadata || {}; return m.custom_claims?.global_name || m.full_name || m.name || 'Spieler'; };
  const zeig = () => { knopf.textContent = user ? `Konto: ${name()}` : 'Mit Discord anmelden'; knopf.hidden = false; };
  const kurz = o => o ? `Tag ${o.day}, ${G.chf ? G.chf(o.cash) : o.cash}` : 'leer';
  const titelNeu = () => { if (G.ready && G.title !== false) G.ui.start(G.loadSave()); };

  // ---------- Abgleich
  const marke = () => { const m = lies(MARKE); return m?.user === user?.id ? m : null; };
  const nimmOnline = r => { schreib(KEY, r.daten); schreib(MARKE, { user: user.id, zeit: r.geaendert, offen: false }); titelNeu(); };
  // Schreibt nur, wenn online noch der Stand liegt, den dieses Gerät kennt. So überschreibt kein altes Gerät ein neueres.
  const hoch = async alt => {
    const daten = lies(KEY); if (!user || !daten) return;
    const id = user.id, zeile = { daten, geaendert: new Date().toISOString() }, vorher = JSON.stringify(daten);
    const q = alt ? sb.from(TAB).update(zeile).eq('user_id', id).eq('geaendert', alt) : sb.from(TAB).insert({ user_id: id, ...zeile });
    const { data, error } = await q.select('geaendert');
    if (error && error.code !== '23505') throw error;
    if (user?.id !== id) return;
    if (error || !data.length) { gestoppt = true; stand = 'Auf einem anderen Gerät wurde weitergespielt. Lade die Seite neu, um zu wählen.'; if (G.title === false) G.toast('Online liegt ein anderer Spielstand. Lade die Seite neu.', 'bad'); return; }
    schreib(MARKE, { user: id, zeit: data[0].geaendert, offen: JSON.stringify(lies(KEY)) !== vorher }); stand = 'Online gespeichert.';
  };
  const speichern = () => {
    if (!user || !bereit || gestoppt || !marke()) return Promise.resolve();
    if (laeuft) return laeuft.then(() => marke()?.offen ? speichern() : 0);
    clearTimeout(uhr); uhr = 0; zuletzt = Date.now();
    let gut = true;
    laeuft = hoch(marke().zeit).catch(e => { gut = false; console.warn('Online-Speichern', e); stand = 'Gerade keine Verbindung. Der Spielstand liegt auf diesem Gerät und wird später hochgeladen.'; }).finally(() => { laeuft = null; });
    return laeuft.then(() => { if (!gut && !uhr) uhr = setTimeout(speichern, 60000); });
  };
  const abgleich = async () => {
    bereit = false; gestoppt = false;
    const { data, error } = await sb.from(TAB).select('daten,geaendert').maybeSingle();
    if (error) throw error;
    const hier = lies(KEY), m = marke(), fremd = lies(MARKE) && !m, spielt = G.title === false;
    if (!data) {
      if (hier && fremd && !spielt) { if (await frage('Spielstand übernehmen?', `Auf diesem Gerät liegt ein Spielstand von einem anderen Konto (${kurz(hier)}).`, [['Neu anfangen', 0, 'main'], ['In mein Konto übernehmen', 1]]) === 0) { schreib(KEY, null); titelNeu(); } }
      schreib(MARKE, { user: user.id, zeit: null, offen: !!lies(KEY) });
    } else if (!hier && m) { // hier bewusst gelöscht («Neues Spiel beginnen»)
      schreib(MARKE, { user: user.id, zeit: data.geaendert, offen: false });
    } else if (!hier && !spielt) nimmOnline(data);
    else if (m && m.zeit === data.geaendert) { /* online unverändert, hier ist gleich oder neuer */ }
    else if (m && !m.offen && !spielt) nimmOnline(data);
    else if (spielt) { gestoppt = true; stand = 'Online liegt ein anderer Spielstand. Lade die Seite neu, um zu wählen.'; G.toast(stand, 'bad'); }
    else {
      const w = await frage('Welcher Spielstand?', 'Auf diesem Gerät und online liegen verschiedene Spielstände. Der andere wird überschrieben.', [[`Online: ${kurz(data.daten)}`, 'o', 'main'], [`Dieses Gerät: ${kurz(hier)}`, 'h']]);
      if (w === 'o') nimmOnline(data); else schreib(MARKE, { user: user.id, zeit: data.geaendert, offen: true });
    }
    bereit = true; if (!gestoppt && !stand) stand = 'Online gespeichert.';
    if (marke()?.offen) await speichern();
  };

  // Nach jedem Speichern im Spiel auch online, höchstens alle 10 Sekunden
  const alt = G.save;
  G.save = () => { const o = alt(), m = lies(MARKE); if (m) { schreib(MARKE, { ...m, offen: true }); if (user && !uhr) uhr = setTimeout(speichern, Math.max(500, PAUSE - (Date.now() - zuletzt))); } return o; };
  document.addEventListener('visibilitychange', () => { if (document.hidden && user && G.title === false && G.ready) { G.save(); speichern(); } });

  // ---------- Anmelden, abmelden, löschen
  const anmelden = async () => {
    const { error } = await sb.auth.signInWithOAuth({ provider: 'discord', options: { redirectTo: location.origin + location.pathname } });
    if (error) await frage('Anmelden', 'Das hat nicht geklappt. Versuch es später nochmals. Spielen geht auch ohne Konto.', [['Gut', 0, 'main']]);
  };
  const weg = () => { user = null; bereit = false; stand = ''; clearTimeout(uhr); uhr = 0; schreib(MARKE, null); };
  const konto = async () => {
    const w = await frage(name(), stand || 'Verbindung wird geprüft.', [['Zurück', 0, 'main'], ['Abmelden', 'ab'], ['Konto löschen', 'weg']]);
    if (w === 'ab') {
      await speichern(); const m = marke();
      if (!m || m.offen || gestoppt) { if (await frage('Trotzdem abmelden?', 'Der neuste Spielstand ist noch nicht online. Er bleibt auf diesem Gerät.', [['Zurück', 0, 'main'], ['Abmelden', 1]]) !== 1) return; }
      else schreib(KEY, null);
      weg(); await sb.auth.signOut({ scope: 'local' }); zeig(); titelNeu();
    }
    if (w === 'weg' && await frage('Konto wirklich löschen?', 'Dein Konto und dein Online-Spielstand werden für immer gelöscht. Der Spielstand auf diesem Gerät bleibt.', [['Zurück', 0, 'main'], ['Endgültig löschen', 1]]) === 1) {
      const { error } = await sb.rpc('konto_loeschen');
      if (error) { await frage('Konto löschen', 'Das hat nicht geklappt. Versuch es später nochmals.', [['Gut', 0, 'main']]); return; }
      weg(); await sb.auth.signOut({ scope: 'local' }); zeig(); titelNeu();
    }
  };
  knopf.onclick = () => user ? konto() : anmelden();

  (async () => {
    if (!window.supabase || !nav) return;
    const fehler = new URLSearchParams(location.search).get('error') || new URLSearchParams(location.hash.slice(1)).get('error');
    sb = window.supabase.createClient(URL_, SCHLUESSEL, { auth: { flowType: 'pkce' } });
    const { data } = await sb.auth.getSession(); user = data.session?.user || null;
    if (user) { zeig(); await abgleich().catch(e => { console.warn('Abgleich', e); stand = 'Gerade keine Verbindung. Der Spielstand wird nur auf diesem Gerät gespeichert.'; }); return; }
    // Knopf erst zeigen, wenn Discord bei Supabase eingeschaltet ist
    const r = await fetch(URL_ + '/auth/v1/settings', { headers: { apikey: SCHLUESSEL } }), s = await r.json();
    if (s.external?.discord) zeig();
    if (fehler) { history.replaceState(null, '', location.pathname); await frage('Anmelden', 'Die Anmeldung wurde abgebrochen oder hat nicht geklappt. Spielen geht auch ohne Konto.', [['Gut', 0, 'main']]); }
  })().catch(e => console.warn('Konto', e));
}
