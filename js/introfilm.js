// Intro-Film: läuft einmal beim Start einer neuen Karriere, danach folgt nur noch ein kurzer Übergang (vorspann.js).
// «Überspringen», Esc, Enter oder Leertaste überspringt. Fehlt die Datei oder kann der Browser sie nicht abspielen, geht es sofort weiter.
// Am PC läuft video/intro_gross.mp4 (1080p), auf Handy und Tablet video/intro.mp4 (720p). Wer eine Datei austauscht, erhöht hier die Nummer hinter ?v=
// Stockt der grosse Film am PC 3 Sekunden lang, läuft er an derselben Stelle mit dem kleinen weiter
{
  const KLEIN = 'video/intro.mp4?v=12.3', GROSS = 'video/intro_gross.mp4?v=1';
  const v0 = G.vorspann;
  { const c = document.createElement('style'); c.textContent = '#introfilm{position:fixed;inset:0;z-index:60;background:#000;display:flex;align-items:center;justify-content:center;opacity:1;transition:opacity .5s}#introfilm.weg{opacity:0}#introfilm video{width:100%;height:100%;object-fit:contain;background:#000}#introfilm .kn{position:absolute;right:clamp(14px,3vw,36px);bottom:clamp(14px,3vh,32px);display:flex;gap:10px}#introfilm button{border:0;border-radius:0;background:rgba(12,21,34,.55);color:#fff;font:700 18px/1 "Barlow Condensed",Arial,sans-serif;letter-spacing:.04em;padding:12px 18px;cursor:pointer;backdrop-filter:blur(4px)}#introfilm button:hover,#introfilm button:focus-visible{background:#ffc933;color:#12263f;outline:0}#introfilm .ton[hidden]{display:none}'; document.head.append(c); }

  let ruht = false; const f0 = G.frame; G.frame = dt => { if (!ruht) f0(dt); };
  const film = weiter => {
    const QUELLEN = G.mobil || navigator.connection?.saveData ? [KLEIN] : [GROSS, KLEIN];
    const el = document.createElement('div'); el.id = 'introfilm'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Intro');
    el.innerHTML = `<video playsinline preload="auto">${QUELLEN.map(q => `<source src="${q}" type="video/mp4">`).join('')}</video><div class="kn"><button class="ton" hidden>Ton an</button><button class="weiter">Überspringen ›</button></div>`;
    const v = el.querySelector('video'), ton = el.querySelector('.ton'); let fertig = false, wach = 0; const laut = !!G.audio?.isOn?.(); if (laut) G.audio.mute(true); else v.muted = true; // Wind und Lift schweigen, solange der Film Musik hat. Wer den Ton im Spiel aus hat, hört auch den Film nicht
    const ende = () => { if (fertig) return; fertig = true; G.filmAus = null; clearInterval(wach); if (laut) G.audio.mute(false); ruht = false; removeEventListener('keydown', taste, true); try { v.pause(); } catch { } el.classList.add('weg'); setTimeout(() => { el.remove(); weiter(); }, 450); };
    const taste = e => { if (e.target === ton && e.key !== 'Escape') return; if (['Escape', 'Enter', ' ', 'Spacebar'].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); ende(); } };
    el.querySelector('.weiter').onclick = () => { G.audio?.click?.(); ende(); };
    ton.onclick = () => { v.muted = false; ton.hidden = true; };
    v.addEventListener('ended', ende); v.querySelectorAll('source')[QUELLEN.length - 1].addEventListener('error', ende); // keine Quelle geht: weiter
    v.addEventListener('error', ende); G.filmAus = ende;
    G.freeze = G.paused = true; // das Spiel wartet im Hintergrund, bis der Film fertig ist
    addEventListener('keydown', taste, true); document.body.append(el);
    // Kommt 10 Sekunden lang kein neues Bild (langsames Netz), nicht ewig warten. Gezählt werden kurze Schritte: Steht alles still, weil das Spiel selber noch lädt, zählt die Zeit nicht.
    // Läuft der Film, macht das 3D-Bild dahinter nach ein paar Sekunden Pause, das spart Akku und der Film bleibt flüssig
    let n = 0, t0 = -1; wach = setInterval(() => { if (document.hidden) return; if (v.currentTime !== t0) { t0 = v.currentTime; n = 0; ruht = t0 > 4 && !G.warmlauf?.offen?.(); } else if (++n >= 20) ende(); else if (n === 6 && v.readyState < 3 && v.currentSrc.includes('gross')) { const t = v.currentTime; v.src = KLEIN; if (t > 0) v.addEventListener('loadedmetadata', () => { v.currentTime = t; }, { once: true }); v.play()?.catch?.(() => { }); } }, 500);
    // Zuerst mit Ton versuchen. Lässt der Browser das nicht zu, ohne Ton abspielen und «Ton an» zeigen
    const p = v.play(); if (p?.catch) p.catch(e => { if (e?.name === 'AbortError') return; /* auf den kleinen Film gewechselt */ v.muted = true; v.play().then(() => { ton.hidden = !laut; }).catch(ende); });
  };
  if (v0) { G.vorspann = go => film(() => v0(go)); const a0 = G.vorspannAus; G.vorspannAus = () => { if (G.filmAus) { G.filmAus(); setTimeout(a0, 500); } else a0(); }; } // für Tests: beendet auch den Film
  // Titelseite: Film jederzeit nochmals ansehen. Am PC steht der Knopf neben «Grafik»
  setTimeout(() => { const nav = document.querySelector('#title nav'); if (!nav) return;
    const c = document.createElement('style'); c.textContent = '#title nav .neben{display:flex;gap:clamp(14px,2.4vw,30px);align-items:stretch}#title nav .neben button{flex:none;margin-top:0!important}#title nav .neben button{font-size:clamp(16px,1.5vw,20px)!important;opacity:.94;justify-content:center;align-items:center}'; document.head.append(c);
    const b = document.createElement('button'), r = document.createElement('div'), e = document.getElementById('einst'); b.id = 'introKn'; b.textContent = 'Intro anschauen'; r.className = 'neben'; r.append(b); if (e) r.append(e); nav.append(r);
    b.onclick = () => { if (document.getElementById('introfilm')) return; const alt = [G.paused, G.freeze]; film(() => { [G.paused, G.freeze] = alt; b.focus({ preventScroll: true }); }); };
  }, 0);
}
