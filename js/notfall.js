// Schutz bei einem Fehler im Spiel: Bricht die Spielschleife mehrmals ab, geht es von selbst zurück ins Titelmenü und startet neu, statt stehen zu bleiben.
// Der kaputte Moment wird nie gespeichert. Steckt der Fehler im Spielstand, lädt «Weiterspielen» ihn vorsichtiger: 1. Mal ohne die Gäste von diesem Tag, 2. Mal ab dem Morgen, 3. Mal vom Morgen davor
{
  const P = G.player, Q = new URLSearchParams(location.search), test = Q.has('test'), MERK = 'snowworks.notfall', $ = id => document.getElementById(id);
  const lies = (S, k) => { try { return JSON.parse(S.getItem(k)); } catch { return null; } }, setz = (S, k, v) => { try { v === null ? S.removeItem(k) : S.setItem(k, JSON.stringify(v)); } catch { } };
  let punkte = 0, aus = false, seit = 0, zuletzt = '', stufe = 0;
  const key = () => G.frei ? 'cooper.frei.v1' : 'buegellift.v1', gesund = q => Number.isFinite(q);

  const neustart = (text, e) => { if (aus) return; aus = true; G.stop = true; G.save = () => lies(localStorage, key()); /* ab jetzt nichts mehr sichern */
    const m = lies(localStorage, MERK), n = m && Date.now() - m.t < 36e5 ? m.n + 1 : 1; setz(localStorage, MERK, { n, t: Date.now(), neu: 1, frei: G.frei ? 1 : 0, v: G.version, was: String(e?.stack || e || '').slice(0, 600) });
    try { G.audio.stumm?.(); } catch { } if (test) return; const l = $('load'); if (l) { l.hidden = false; const b = $('bar'), t = $('loadT'); if (b) b.style.transform = 'scaleX(1)'; if (t) t.textContent = text; } setTimeout(() => location.reload(), 1600); };

  G.notfall = {
    // Ein einzelner Aussetzer stört nicht. Drei kurz nacheinander: neu starten
    fehler(e) { const s = String(e?.stack || e); if (s !== zuletzt) { zuletzt = s; console.error(e); setTimeout(() => { throw e; }); } seit = 0; if (++punkte >= 3) neustart('Kurzer Unterbruch. Das Spiel startet gleich neu, dein Spielstand ist da.', e); },
    gut(t) { if (punkte > 0) punkte = Math.max(0, punkte - .05); if (G.title || aus) return; const p = P.pos, c = P.cam?.position; if (p && c && !(gesund(p.x) && gesund(p.y) && gesund(p.z) && gesund(P.v || 0) && gesund(P.yaw) && gesund(c.x) && gesund(c.y))) return this.fehler(new Error(`Ort ungültig: ${P.mode} ${[p.x, p.y, p.z, P.v, P.yaw, c.x, c.y]}`));
      // Zwei Minuten ohne Fehler: alles wieder normal
      if (!seit) seit = t; if (stufe && t - seit > 12e4) { stufe = 0; setz(localStorage, MERK, null); } },
    // Die Grafikkarte hat aufgegeben: gespeichert ist schon, also von selbst neu laden
    grafik() { if (test) return false; aus = true; const m = lies(sessionStorage, MERK) || 0; if (m > 2) return false; setz(sessionStorage, MERK, m + 1); const t = $('loadT'), l = $('load'); if (l) l.hidden = false; if (t) t.textContent = 'Die Grafik hat kurz ausgesetzt. Das Spiel startet gleich neu, dein Spielstand ist da.'; setTimeout(() => location.reload(), 1800); return true; }
  };

  // Spielstand vom Morgen als Reserve
  let tag = -1; const s0 = G.save; G.save = () => { const o = s0(); if (o && o.phase === 'morgen' && (!o.jetzt || o.jetzt.ph === 'morgen') && tag !== o.day && G.title === false) { tag = o.day; const k = key() + '.morgen', alt = lies(localStorage, k); if (!alt || alt.day !== o.day) setz(localStorage, k, o); } return o; };

  // Liegt der Spielstand nach dem Speichern wirklich auf dem Gerät? Ist der Speicher des Browsers voll oder gesperrt, merkt man es sonst erst, wenn alles weg ist.
  // Auch das Konto lädt nur hoch, was auf dem Gerät liegt. Die Warnung bleibt 18 Sekunden und kommt alle 3 Minuten wieder, bis es wieder klappt
  { let gewarnt = 0, zettel = null; const sag = (t, c, ms) => { const e = document.createElement('p'); e.textContent = t; e.className = c; e.setAttribute('role', 'alert'); $('toasts')?.prepend(e); setTimeout(() => e.remove(), ms); return e; };
    const s1 = G.save; G.save = () => { const o = s1(); if (!o || aus || G.title !== false || G.fast || G.besuch /* Besucher speichern absichtlich nichts, siehe koop.js */) return o; let da = false; try { da = !!localStorage.getItem(key())?.includes('"zeit":' + o.zeit); } catch { }
      if (da) { if (gewarnt) { gewarnt = 0; zettel?.remove(); sag('Gut: Dein Spielstand wird wieder gespeichert.', 'good', 8000); } } else if (!gewarnt || Date.now() - gewarnt > 18e4) { gewarnt = Date.now(); zettel = sag('Achtung: Dein Spielstand kann gerade nicht gespeichert werden. Der Speicher des Browsers ist voll oder gesperrt, zum Beispiel im privaten Modus.', 'bad', 18000); } return o; }; }

  // Weiterspielen nach einem Fehler
  const heil = sv => { const m = lies(localStorage, MERK); stufe = m && !!m.frei === !!sv?.frei ? m.n : 0; if (!sv || !stufe) return sv; const o = { ...sv };
    if (stufe > 2) { const r = lies(localStorage, (sv.frei ? 'cooper.frei.v1' : 'buegellift.v1') + '.morgen'); if (r && r.day <= sv.day && sv.day - r.day <= 1 /* älter: gehört zu einem anderen Berg oder ist überholt */) return { ...r, jetzt: undefined }; }
    if (stufe > 1) { delete o.jetzt; if (o.phase !== 'abend') o.phase = 'morgen'; return o; } if (o.jetzt) o.jetzt = { ...o.jetzt, gaeste: [] }; return o; };
  const b0 = G.begin; G.begin = sv => { try { return b0(heil(sv)); } catch (e) { console.error(e); setTimeout(() => { throw e; }); neustart('Kurzer Unterbruch. Das Spiel startet gleich neu, dein Spielstand ist da.', e); } };

  // Hinweis im Titelmenü nach dem Neustart
  const st0 = G.ui.start; G.ui.start = sv => { st0(sv); const m = lies(localStorage, MERK); if (!m?.neu) return; setz(localStorage, MERK, { ...m, neu: 0 }); const d = document.createElement('div'); d.id = 'notf'; d.setAttribute('role', 'status'); d.innerHTML = '<b>Das Spiel hat neu gestartet</b><span>Es gab einen Fehler. Dein Spielstand ist da, du kannst weiterspielen.</span>'; $('title').append(d); setTimeout(() => d.remove(), 20000); };
  const c = document.createElement('style'); c.textContent = '#notf{position:absolute;top:max(18px,var(--oben,env(safe-area-inset-top)));right:max(18px,env(safe-area-inset-right));z-index:5;max-width:min(340px,calc(100vw - 36px));box-sizing:border-box;padding:12px 16px;background:#0b1728e6;border-left:5px solid #ffc933;color:#dfe8f3;text-align:left;pointer-events:none}#notf b{display:block;font:700 20px/1.1 "Barlow Condensed","Arial Narrow",Arial,sans-serif;text-transform:uppercase;color:#fff;margin-bottom:4px}#notf span{font:500 14px/1.35 Barlow,Arial,sans-serif}'; document.head.append(c);
}
