// Rückfrage, bevor man ein laufendes Koop-Event verlässt (Wunsch von Cooper): «Achtung, du kannst nicht mehr zurückkehren. Verlassen?»
// Eigene Datei, weil js/koop.js dem Koop-Chat gehört und unberührt bleibt. Fängt den Klick auf «Verlassen» im Event-Fenster und auf «Event verlassen» im Bergmenü ab,
// fragt nach und ruft erst bei Ja G.koop.verlassen(). Im Vorraum (vor dem Start) wird nicht gefragt: Dort kann man mit dem Code wieder beitreten.
{
  const $ = id => document.getElementById(id), ui = G.ui;
  const frage = ausMenu => { G.freeze = true; const wirt = G.koop?.rolle?.() === 'wirt';
    ui.panel('arbeit', `<header><h2>Event verlassen?</h2></header><div class="kq" data-koopfrage="1"><p>Achtung: Du kannst danach nicht mehr zurückkehren.${wirt ? ' Du bist der Gastgeber, das Event endet dann für alle.' : ''}</p><div><button data-nein class="main">Bleiben</button><button data-ja>Verlassen</button></div></div>`);
    $('panel').onclick = e => { const b = e.target.closest('button'); if (!b) return; try { G.audio.click(); } catch { }
      if ('ja' in b.dataset) { b.disabled = true; try { G.koop.verlassen(); } catch (f) { console.warn('Koop', f); location.reload(); } return; }
      ui.close(); if (!ausMenu) try { G.koop.fenster(); } catch { } }; };
  addEventListener('click', e => { if (!G.koopEv || G.title || !G.koop?.verlassen) return; const k = e.target.closest?.('#panel [data-koop] [data-kp="weg"], #berg [data-a="titel"]'); if (!k) return; e.preventDefault(); e.stopImmediatePropagation(); try { G.audio.click(); } catch { } frage(!!k.closest('#berg')); }, true);
}
