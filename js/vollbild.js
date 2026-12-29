// Handy und Tablet: beim Spielstart automatisch Vollbild und Querformat. Das iPhone erlaubt Webseiten kein Vollbild, dort hilft das Symbol auf dem Home-Bildschirm
{
  const b = document.body, d = document, el = d.documentElement, $ = id => d.getElementById(id), touch = matchMedia('(pointer:coarse)').matches, handy = touch && Math.min(screen.width, screen.height) < 600;
  const iphone = /iPhone|iPod/.test(navigator.userAgent), app = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true, kann = !!(d.fullscreenEnabled || d.webkitFullscreenEnabled), an = () => !!(d.fullscreenElement || d.webkitFullscreenElement);
  const quer = () => { try { screen.orientation?.lock?.('landscape')?.catch?.(() => {}); } catch { } };
  const rein = async () => { if (an()) return quer(); try { await (el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen?.()); } catch { return; } if (handy) quer(); }, raus = () => (d.exitFullscreen || d.webkitExitFullscreen)?.call(d);
  const tipp = () => { G.modus(false); G.ui.panel('help', '<h2>Vollbild auf dem iPhone</h2><p>Safari erlaubt Webseiten auf dem iPhone kein Vollbild. Mit einem Symbol auf dem Home-Bildschirm geht es trotzdem:</p><dl><div><dt>1. Teilen antippen</dt><dd>Quadrat mit Pfeil</dd></div><div><dt>2. «Zum Home-Bildschirm»</dt><dd>hinzufügen</dd></div><div><dt>3. Vom Symbol starten</dt><dd>ohne Leisten</dd></div></dl><p>Das Symbol hat einen eigenen Spielstand. Melde dich an, damit dein Stand mitkommt.</p><button class="main" data-x>Alles klar</button>'); $('panel').onclick = e => { if (e.target.closest('button')) G.ui.close(); }; };
  // Eintrag im Menü: nur, wo es etwas bringt
  G.vollbild = { an, zeigen: touch && !app && (kann || iphone), schalten() { if (!kann) return tipp(); an() ? (G.vollbild.aus = true, raus()) : (G.vollbild.aus = false, rein()); setTimeout(() => G.modus(false), 60); } };
  if (!touch) { G.vollbild.zeigen = false; } else {
    // Browser verlangen dafür eine Berührung: der Tipp auf «Karriere» oder «Freispiel» reicht, sonst die erste Berührung im Spiel
    let war = false; for (const n of ['click', 'touchend']) d.addEventListener(n, e => { if (app || !kann || G.vollbild.aus || an()) return; if (G.title !== false && !e.target.closest?.('#cont, #new, #frei')) return; war = true; rein(); }, { capture: true, passive: true });
    for (const n of ['fullscreenchange', 'webkitfullscreenchange']) d.addEventListener(n, () => { if (!an() && war) G.vollbild.aus = true; /* wer es selber verlässt, wird nicht wieder hineingezwungen */ dispatchEvent(new Event('resize')); });
    if (app) quer();
  }
  // Handy hochkant: Spiel hält an und bittet ums Drehen
  if (handy) {
    const o = d.createElement('div'), hoch = matchMedia('(orientation: portrait)'); let egal = false; o.id = 'drehen'; o.hidden = true; o.innerHTML = '<svg viewBox="0 0 120 120" aria-hidden="true"><g><rect x="38" y="14" width="44" height="92" rx="9" fill="#fff" stroke="#2e3136" stroke-width="5"/><rect x="45" y="25" width="30" height="66" rx="2" fill="#cfe6f8"/><path d="M45 78l10-14 7 8 6-7 7 13v13H45z" fill="#fff" stroke="#9aa1a9" stroke-width="1.500"/><circle cx="60" cy="98.500" r="3" fill="#2e3136"/></g></svg><b>Dreh dein Handy quer</b><p>So hast du mehr Platz. Dreht das Bild nicht mit, schalte die Ausrichtungssperre aus.</p><button>Trotzdem hochkant spielen</button>'; b.append(o);
    const pruefe = () => { const z = hoch.matches && !egal && G.title === false && !b.matches('.bergan,.bau,.film'); /* Karten- und Baumenü und der Kauf-Film gehen auch hochkant */ if (o.hidden === !z) return; o.hidden = !z; G.stop = z; if (!z) dispatchEvent(new Event('resize')); }; o.querySelector('button').onclick = () => { egal = true; pruefe(); }; hoch.addEventListener?.('change', pruefe); setInterval(pruefe, 500);
  }
}
