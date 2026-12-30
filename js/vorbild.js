// Fertige Bilder fürs Baumenü.
// img/katalog: gemalte Bilder für alles, was man im Baumenü sieht, klein 640x360 für die Karten und unter gross/ 1600x900 für die Seite eines Objekts. Kürzel stehen in KATALOG
// img/vorschau: vom Spiel selbst gerechnete Bilder für Handy, Tablet und einfache Grafik, damit dort beim Spielen nichts gerechnet werden muss (Name = Kürzel aus G.fotoArt, klein geschrieben)
// Fehlt eine Datei, nimmt das Spiel die nächste: Katalog, Vorschau, selbst rechnen. ?fotos zeigt immer die selbst gerechneten
{
  const KATALOG = 'alt toeff toeff2 raupe fraese fraese2 cat cat2 cat3 pak_toeff pak_cat lift_seil lift_teller lift_buegel lift_sessel2 lift_sessel4 lift_gondel motor_d motor_e motor_s motor_g pult automat kasse1 kasse2 kasse3 kasse4 teppich schule kiosk terrasse zelt lodge beiz karte1 karte2 apres ambulanz licht kanonen heim1 heim2 heim3 technik patrouille fahrer kit1 kit2 schaufel0 walze park pak_sicher pak_start pak_profi pak_ski'.split(' ');
  G.katalog = {}; if (!new URLSearchParams(location.search).has('fotos')) {
    const vor = k => `img/vorschau/${k.toLowerCase()}.jpg`;
    if (G.low) for (const k in G.fotoArt) G.pics[k] = vor(k);
    for (const k of KATALOG) { G.pics[k] = `img/katalog/${k}.jpg`; G.katalog[k] = `img/katalog/gross/${k}.jpg`; }
    document.addEventListener('error', e => { const i = e.target, k = i?.dataset?.pic; if (!k || !G.pics[k]?.startsWith('img/')) return; if (G.low && G.pics[k].startsWith('img/katalog/')) { i.src = G.pics[k] = vor(k); return; } delete G.pics[k]; i.removeAttribute('src'); }, true);
  }
}
