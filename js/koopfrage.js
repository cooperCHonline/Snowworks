// Rückfrage, bevor man ein laufendes Koop-Event verlässt (Wunsch von Cooper): «Achtung, du kannst nicht mehr zurückkehren. Verlassen?»
// Eigene Datei, weil js/koop.js dem Koop-Chat gehört und unberührt bleibt. Fängt den Klick auf «Verlassen» im Event-Fenster und auf «Event verlassen» im Bergmenü ab,
// fragt nach und ruft erst bei Ja G.koop.verlassen(). Im Vorraum (vor dem Start) wird nicht gefragt: Dort kann man mit dem Code wieder beitreten.
{
  const $ = id => document.getElementById(id), ui = G.ui;
  // Farben der Plätze wie in koop.js (teamLook): Helm Gelb, Blau, Grün, Weiss
  const FARBE = ['#f2c21a', '#1f6fd0', '#2fa85a', '#f4f4f2'], esc = s => String(s ?? '').replace(/[<>"'`&]/g, '');
  const frage = ausMenu => { G.freeze = true; let r = null, da = []; try { r = G.koop.raum(); da = G.koop.leute().map(q => q.name); } catch { } const wirt = G.koop?.rolle?.() === 'wirt', ev = /^[a-z]{2,12}$/.test(r?.ev || '') ? r.ev : '';
    const leute = da.map(n => { const s = r?.sp.find(s => s.n === n); return `<span><i style="background:${FARBE[((s?.f | 0) % 4 + 4) % 4]}"></i>${esc(n)}</span>`; }).join('');
    ui.panel('arbeit', `<div class="kq" data-koopfrage="1">${ev ? `<img alt="" src="${G.imgBase || 'img/'}koop/${ev}.webp" onerror="this.remove()">` : ''}<h2>Event verlassen?</h2><p>Achtung: Du kannst danach nicht mehr zurückkehren.${wirt ? ' Du bist der Gastgeber, das Event endet dann für alle.' : ''}</p><div class="kqw"><b>${da.length ? 'Noch im Event' : 'Du bist allein im Event'}</b>${leute}</div><div class="kqk"><button data-nein class="main">Bleiben</button><button data-ja>Verlassen</button></div></div>`);
    $('panel').onclick = e => { const b = e.target.closest('button'); if (!b) return; try { G.audio.click(); } catch { }
      if ('ja' in b.dataset) { b.disabled = true; try { G.koop.verlassen(); } catch (f) { console.warn('Koop', f); location.reload(); } return; }
      ui.close(); if (!ausMenu) try { G.koop.fenster(); } catch { } }; };
  addEventListener('click', e => { if (!G.koopEv || G.title || !G.koop?.verlassen) return; const k = e.target.closest?.('#panel [data-koop] [data-kp="weg"], #berg [data-a="titel"]'); if (!k) return; e.preventDefault(); e.stopImmediatePropagation(); try { G.audio.click(); } catch { } frage(!!k.closest('#berg')); }, true);
}
