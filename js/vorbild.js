// Fertige Bilder fürs Baumenü.
// img/katalog: gemalte Bilder für alles, was man im Baumenü sieht, klein 640x360 für die Karten und unter gross/ 1600x900 für die Seite eines Objekts. Kürzel stehen in KATALOG
// img/vorschau: vom Spiel selbst gerechnete Bilder für Handy, Tablet und einfache Grafik, damit dort beim Spielen nichts gerechnet werden muss (Name = Kürzel aus G.fotoArt, klein geschrieben)
// Fehlt eine Datei, nimmt das Spiel die nächste: Katalog, Vorschau, selbst rechnen. ?fotos zeigt immer die selbst gerechneten
{
  const KATALOG = 'alt toeff toeff2 raupe fraese fraese2 cat cat2 cat3 pak_toeff pak_cat lift_seil lift_teller lift_buegel lift_sessel2 lift_sessel4 lift_gondel motor_d motor_e motor_s motor_g pult automat kasse1 kasse2 kasse3 kasse4 teppich schule kiosk terrasse zelt lodge beiz karte1 karte2 apres ambulanz licht kanonen heim1 heim2 heim3 technik patrouille fahrer kit1 kit2 schaufel0 walze park pak_sicher pak_start pak_profi pak_ski'.split(' ');
  // Nur klein: Speisen, Teile fürs Inventar. Rechts vom Doppelpunkt der Name eines anderen Bildes
  const KLEIN = 'e_kaffee e_punsch e_kuchen e_pommes e_raclette e_roesti e_crepe e_magronen e_tee e_suppe e_wurst e_schoggi netz s_p_box s_p_fahne s_p_foto s_p_hand s_p_hip s_p_k1 s_p_k2 s_p_k3 s_p_keil s_p_kurve s_p_pipe s_p_pyr s_p_tisch s_p_tor s_p_tube s_p_tunnel s_p_upbox s_p_welle s_p_zaun s_pfosten s_schild s_weg s_t0 s_t1 s_t2 s_t3 s_t4 s_t5 s_t6 s_t7 ski1:pak_ski ski2:pak_ski kit3:pak_sicher'.split(' ').map(q => q.split(':'));
  G.katalog = {}; if (!new URLSearchParams(location.search).has('fotos')) {
    const vor = k => `img/vorschau/${k.toLowerCase()}.jpg`;
    if (G.low) for (const k in G.fotoArt) G.pics[k] = vor(k);
    for (const k of KATALOG) { G.pics[k] = `img/katalog/${k}.jpg`; G.katalog[k] = `img/katalog/gross/${k}.jpg`; }
    const K = Object.fromEntries(KLEIN.map(([k, n]) => [k, n || k])); for (const k in G.fotoArt) if (K[k.toLowerCase()]) G.pics[k] = `img/katalog/${K[k.toLowerCase()]}.jpg`;
    document.addEventListener('error', e => { const i = e.target, k = i?.dataset?.pic; if (!k || !G.pics[k]?.startsWith('img/')) return; if (G.low && G.pics[k].startsWith('img/katalog/')) { i.src = G.pics[k] = vor(k); return; } delete G.pics[k]; i.removeAttribute('src'); }, true);
  }
}
