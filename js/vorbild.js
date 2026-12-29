// Fertige Vorschaubilder für Handy, Tablet und einfache Grafik.
// Früher hat das Spiel jedes Menübild selbst gerechnet, während man schon spielte. Auf dem iPhone ruckelte darum die erste Minute.
// Jetzt liegen sie als Dateien in img/vorschau (Name = Kürzel aus G.fotoArt, klein geschrieben). Fehlt eine Datei, rechnet das Spiel das Bild wie früher selbst.
// Wer ein Modell sichtbar ändert, löscht einfach die passende Datei oder legt ein neues Bild ab. ?fotos zeigt immer die selbst gerechneten
{
  if (G.low && !new URLSearchParams(location.search).has('fotos')) {
    for (const k in G.fotoArt) G.pics[k] = `img/vorschau/${k.toLowerCase()}.jpg`;
    document.addEventListener('error', e => { const i = e.target, k = i?.dataset?.pic; if (!k || !G.pics[k]?.startsWith('img/')) return; delete G.pics[k]; i.removeAttribute('src'); }, true);
  }
}
