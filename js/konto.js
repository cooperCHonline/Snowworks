'use strict';
// Konto: Anmeldung mit E-Mail und Passwort, Spielstand online (Supabase).
// URL und Schlüssel hier sind öffentlich. Geschützt sind die Daten durch die Regeln in der Datenbank:
// Jeder kommt nur an seinen eigenen Spielstand. Nie einen «secret»- oder «service_role»-Schlüssel eintragen.
{
  const URL_ = 'https://ndygixrhkphwrnmyfufx.supabase.co', SCHLUESSEL = 'sb_publishable_UpWC4jpFsgeMLwV_uWo1ZQ_UXAlQpYZ';
  const KEY = 'buegellift.v1', KEY_FREI = 'cooper.frei.v1', PL = 'snowworks.plaetze' /* die andern Spielstände, siehe start.js */, MARKE = 'snowworks.sync', TAB = 'spielstaende', PAUSE = 10000;
  const lies = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const schreib = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { } };
  // Karriere und freies Spiel liegen online zusammen in einer Zeile
  const hol = () => { const k = lies(KEY), f = lies(KEY_FREI), p = lies(PL); return k || f || p ? { format: 2, karriere: k, frei: f, ...(p ? { plaetze: p } : {}) } : null; };
  const setz = d => { const alt = d && d.format !== 2; schreib(KEY, alt ? d : d?.karriere); schreib(KEY_FREI, alt ? null : d?.frei); if (!d || 'plaetze' in d) schreib(PL, d?.plaetze ?? null); /* ein Stand von einer älteren Fassung kennt die Plätze nicht: dann bleiben die von hier */ };
  let sb = null, user = null, stand = '', bereit = false, laeuft = null, uhr = 0, zuletzt = 0, gestoppt = false;

  // ---------- Fenster und Knopf
  const css = document.createElement('style');
  css.textContent = `#title #konto{position:absolute;right:clamp(14px,3vw,36px);top:clamp(14px,3vw,32px);pointer-events:auto;font-size:22px;line-height:1.1;text-transform:none;padding:11px 20px;border:2px solid #ffc933;border-radius:4px;background:#ffc933;color:#0c1522;max-width:70vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block}#title #konto:hover,#title #konto:focus-visible{background:#ffdb70;color:#0c1522;padding:11px 20px}#title #konto.an{background:#0c1522d1;color:#fff}#title #konto[hidden]{display:none}@media (max-width:760px){#title #konto{font-size:18px;padding:9px 14px}}#kontoF{position:fixed;inset:0;z-index:20;display:grid;place-items:center;padding:14px;background:#0c1522b3}
#kontoF>div{width:min(440px,100%);max-height:100%;overflow:auto;display:grid;gap:12px;padding:22px 24px;background:#101c2c;color:#eef3f8;border-top:3px solid #ffc933;border-radius:6px;touch-action:pan-y}
#kontoF h2{font-size:30px;text-transform:uppercase}#kontoF p{margin:0}#kontoF a{color:#ffc933}#kontoF button{background:#ffffff1c;color:#eef3f8;border:1px solid #ffffff40;border-radius:3px}#kontoF form{display:grid;gap:12px}#kontoF label{display:grid;gap:4px;font-weight:600}#kontoF input{width:100%;font:500 18px Barlow,Arial,sans-serif;padding:10px 12px;border:1px solid #ffffff66;border-radius:3px;background:#0c1522;color:#fff;-webkit-user-select:text;user-select:text}#kontoF input:focus-visible{outline:3px solid #ffc933;outline-offset:1px}#kontoF small{font-size:14px;font-weight:400;color:#c8d5e3}#kontoF .fehler{color:#ffb39f;font-weight:600}#kontoF .fehler:empty{display:none}#kontoF button:disabled{opacity:.5}#kontoF button.main{background:#ffc933;border-color:#ffc933;color:#0c1522}#kontoF>div:focus{outline:none}#kontoF .rat{line-height:1.3}
/* Handy und Tablet hochkant: kompakt. 16px im Feld, sonst vergrössert das iPhone die Seite */
@media (max-width:560px),(max-height:520px){#title #konto{font-size:17px;padding:8px 14px}#kontoF{padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))}#kontoF>div{gap:9px;padding:14px 16px}#kontoF h2{font-size:23px;line-height:1.1}#kontoF p{font-size:14.5px;line-height:1.3}#kontoF form{gap:9px}#kontoF label{font-size:14px;gap:3px}#kontoF input{font-size:16px;padding:8px 10px;min-height:40px;box-sizing:border-box}#kontoF small{font-size:12.5px}#kontoF button{font-size:17px;line-height:1.1;min-height:42px;padding:6px 12px}}
/* Handy quer: Felder und Knöpfe nebeneinander, oben am Rand, damit die Tastatur Platz hat */
@media (max-height:520px) and (min-width:561px){#kontoF{place-items:start center}#kontoF>div{width:min(480px,100%);margin:auto 0}#kontoF>.anm{width:min(660px,100%);grid-template-columns:repeat(2,minmax(0,1fr)) auto;align-items:center;gap:9px 10px;margin:0}#kontoF>.anm h2{grid-column:1}#kontoF>.anm h2+p{grid-column:2/4;grid-row:1;text-align:right;font-size:13.5px}#kontoF>.anm form{grid-column:1/4;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 10px;align-items:start}#kontoF>.anm.neu form{grid-template-columns:repeat(3,minmax(0,1fr))}#kontoF>.anm form>:not(label){grid-column:1/-1}#kontoF>.anm>p:last-child{padding:0 6px}}`;
  document.head.append(css);
  const nav = document.querySelector('#title nav'), knopf = document.createElement('button');
  knopf.id = 'konto'; knopf.hidden = true; document.getElementById('title')?.append(knopf);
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
  const name = () => { return user?.user_metadata?.name || user?.email?.split('@')[0] || 'Spieler'; };
  const zeig = () => { const m = user && marke(), k = document.createElement('small'); knopf.textContent = user ? name() : 'Anmelden'; k.textContent = user ? m && !m.offen ? 'Online gespeichert' : 'Angemeldet' : 'Spielstand online sichern'; knopf.append(k); knopf.classList.toggle('an', !!user); knopf.hidden = false; };
  const kurz = d => { const k = d?.format === 2 ? d.karriere : d, f = d?.format === 2 && d.frei; const n = d?.format === 2 ? (d.plaetze?.P || []).filter(Boolean).length : 0; return [k && `Karriere Tag ${k.day}, ${G.chf(k.cash)}`, n && (n === 1 ? 'ein weiterer Berg' : `${n} weitere Berge`), f && 'freies Spiel'].filter(Boolean).join(' + ') || 'leer'; };
  const titelNeu = () => { if (G.ready && G.title !== false) G.ui.start(G.loadSave()); };

  // ---------- Abgleich
  const marke = () => { const m = lies(MARKE); return m?.user === user?.id ? m : null; };
  const nimmOnline = r => { setz(r.daten); schreib(MARKE, { user: user.id, zeit: r.geaendert, offen: false }); titelNeu(); };
  // Schreibt nur, wenn online noch der Stand liegt, den dieses Gerät kennt. So überschreibt kein altes Gerät ein neueres.
  const hoch = async alt => {
    const daten = hol(); if (!user || !daten) return;
    const id = user.id, zeile = { daten, geaendert: new Date().toISOString() }, vorher = JSON.stringify(daten);
    const q = alt ? sb.from(TAB).update(zeile).eq('user_id', id).eq('geaendert', alt) : sb.from(TAB).insert({ user_id: id, ...zeile });
    const { data, error } = await q.select('geaendert');
    if (error && error.code !== '23505') throw error;
    if (user?.id !== id) return;
    if (error || !data.length) { gestoppt = true; stand = 'Auf einem anderen Gerät wurde weitergespielt. Lade die Seite neu, um zu wählen.'; if (G.title === false) G.toast('Online liegt ein anderer Spielstand. Lade die Seite neu.', 'bad'); return; }
    schreib(MARKE, { user: id, zeit: data[0].geaendert, offen: JSON.stringify(hol()) !== vorher }); stand = 'Online gespeichert.';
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
    const hier = hol(), m = marke(), fremd = lies(MARKE) && !m, spielt = G.title === false;
    if (!data) {
      if (hier && fremd && !spielt) { if (await frage('Spielstand übernehmen?', `Auf diesem Gerät liegt ein Spielstand von einem anderen Konto (${kurz(hier)}).`, [['Neu anfangen', 0, 'main'], ['In mein Konto übernehmen', 1]]) === 0) { setz(null); titelNeu(); } }
      schreib(MARKE, { user: user.id, zeit: null, offen: !!hol() });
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
  // Auf der Titelseite wurde ein Spielstand gewechselt oder gelöscht: auch online nachführen
  G.kontoGeaendert = () => { const m = lies(MARKE); if (!m) return; schreib(MARKE, { ...m, offen: true }); zeig(); if (user && !uhr) uhr = setTimeout(() => speichern().then(zeig), 1500); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && user && G.title === false && G.ready) { G.save(); speichern(); } });

  // ---------- Anmelden, abmelden, löschen
  const FEHLER = { invalid_credentials: 'E-Mail oder Passwort stimmt nicht.', user_already_exists: 'Für diese E-Mail gibt es schon ein Konto. Melde dich an.', email_exists: 'Für diese E-Mail gibt es schon ein Konto. Melde dich an.', weak_password: 'Das Passwort ist zu einfach. Nimm ein längeres.', email_address_invalid: 'Diese E-Mail-Adresse geht nicht.', validation_failed: 'Prüf die E-Mail-Adresse.', over_request_rate_limit: 'Zu viele Versuche. Warte ein paar Minuten.', signup_disabled: 'Registrieren ist gerade ausgeschaltet.' };
  const anmelden = (neu = false, mail = '') => {
    document.getElementById('kontoF')?.remove();
    const f = document.createElement('div'); f.id = 'kontoF';
    f.innerHTML = `<div class="anm${neu ? ' neu' : ''}" role="dialog" aria-modal="true" aria-labelledby="kontoH" tabindex="-1"><h2 id="kontoH">${neu ? 'Registrieren' : 'Anmelden'}</h2>
<p>${neu ? 'Mit einem Konto spielst du auf jedem Gerät am gleichen Ort weiter.' : 'Melde dich an, um deinen Online-Spielstand zu laden.'}</p>
<form>${neu ? '<label>Spielername<input name="name" maxlength="24" autocomplete="nickname" required><small>Nimm nicht deinen vollen Namen.</small></label>' : ''}
<label>E-Mail<input name="mail" type="email" autocomplete="username" required></label>
<label>Passwort<input name="pw" type="password" ${neu ? 'minlength="8" autocomplete="new-password"' : 'autocomplete="current-password"'} maxlength="72" required>${neu ? '<small>Mindestens 8 Zeichen.</small>' : ''}</label>${neu ? '<small class="rat">Nimm ein Passwort, das du sonst nirgends brauchst, und schreib es dir auf: Zurücksetzen geht im Moment nicht.</small>' : ''}
<p class="fehler" role="alert"></p><button class="main">${neu ? 'Konto erstellen' : 'Anmelden'}</button></form>
<button data-w>${neu ? 'Ich habe schon ein Konto' : 'Neues Konto erstellen'}</button><button data-z>Ohne Konto spielen</button><p><a href="datenschutz.html" target="_blank">Datenschutz</a></p></div>`;
    for (const n of ['keydown', 'keyup']) f.addEventListener(n, e => { if (n === 'keydown' && e.key === 'Escape') f.remove(); e.stopPropagation(); });
    const form = f.querySelector('form'), el = form.elements, meldung = f.querySelector('.fehler'), los = form.querySelector('button');
    el.mail.value = mail;
    f.querySelector('[data-w]').onclick = () => anmelden(!neu, el.mail.value); f.querySelector('[data-z]').onclick = () => f.remove();
    form.onsubmit = async e => {
      e.preventDefault(); if (los.disabled) return; los.disabled = true; meldung.textContent = '';
      const zugang = { email: el.mail.value.trim(), password: el.pw.value };
      try {
        const { data, error } = neu ? await sb.auth.signUp({ ...zugang, options: { data: { name: el.name.value.trim() || 'Spieler' } } }) : await sb.auth.signInWithPassword(zugang);
        if (error) { meldung.textContent = FEHLER[error.code] || 'Das hat nicht geklappt. Prüf die Verbindung und versuch es nochmals.'; return; }
        if (!data.session) { meldung.textContent = 'Das Konto ist noch nicht freigeschaltet. Versuch es später nochmals.'; return; }
        user = data.session.user; f.remove(); zeig(); await starten(); zeig();
      } catch (x) { console.warn('Anmelden', x); meldung.textContent = 'Keine Verbindung. Versuch es nochmals.'; } finally { los.disabled = false; }
    };
    document.body.append(f); /* am Handy nicht gleich die Tastatur öffnen, sonst sieht man das Fenster nicht */ (matchMedia('(pointer:coarse)').matches ? f.firstElementChild : el[0]).focus({ preventScroll: true });
  };
  const starten = () => abgleich().catch(e => { console.warn('Abgleich', e); stand = 'Gerade keine Verbindung. Der Spielstand wird nur auf diesem Gerät gespeichert.'; });
  const weg = () => { user = null; bereit = false; stand = ''; clearTimeout(uhr); uhr = 0; schreib(MARKE, null); };
  const konto = async () => {
    const w = await frage(name(), stand || 'Verbindung wird geprüft.', [['Zurück', 0, 'main'], ['Abmelden', 'ab'], ['Konto löschen', 'weg']]);
    if (w === 'ab') {
      await speichern(); const m = marke();
      if (!m || m.offen || gestoppt) { if (await frage('Trotzdem abmelden?', 'Der neuste Spielstand ist noch nicht online. Er bleibt auf diesem Gerät.', [['Zurück', 0, 'main'], ['Abmelden', 1]]) !== 1) return; }
      else setz(null);
      weg(); zeig(); titelNeu(); await sb.auth.signOut({ scope: 'local' }).catch(() => { });
    }
    if (w === 'weg' && await frage('Konto wirklich löschen?', 'Dein Konto und dein Online-Spielstand werden für immer gelöscht. Der Spielstand auf diesem Gerät bleibt.', [['Zurück', 0, 'main'], ['Endgültig löschen', 1]]) === 1) {
      const { error } = await sb.rpc('konto_loeschen');
      if (error) { await frage('Konto löschen', 'Das hat nicht geklappt. Versuch es später nochmals.', [['Gut', 0, 'main']]); return; }
      weg(); zeig(); titelNeu(); await sb.auth.signOut({ scope: 'local' }).catch(() => { });
    }
  };
  knopf.onclick = () => user ? konto() : anmelden();

  (async () => {
    if (!window.supabase || !nav) return;
    sb = window.supabase.createClient(URL_, SCHLUESSEL, { auth: { detectSessionInUrl: false } });
    const { data } = await sb.auth.getSession(); user = data.session?.user || null;
    if (user) { zeig(); await starten(); zeig(); return; }
    // Knopf erst zeigen, wenn die Registrierung ohne Bestätigungsmail eingeschaltet ist (Supabase: «Confirm email» aus)
    const r = await fetch(URL_ + '/auth/v1/settings', { headers: { apikey: SCHLUESSEL } }), s = await r.json();
    if (s.external?.email && s.mailer_autoconfirm) zeig();
  })().catch(e => console.warn('Konto', e));
}
