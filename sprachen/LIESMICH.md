# Sprachen

Der Code bleibt deutsch. `js/sprache.js` übersetzt die Texte erst beim Anzeigen, mit einem Wörterbuch pro Sprache.

## Neuer oder geänderter deutscher Text im Spiel
1. `node werkzeug/sprachen.js en` zeigt, wie viele Texte fehlen.
2. `node werkzeug/sprachen.js en --liste` zeigt sie mit Nummer.
3. Eine Datei mit Zeilen `Nummer|Übersetzung` schreiben (`= 3,7-9` heisst: bleibt gleich) und mit `--nimm datei` übernehmen. Oder direkt in `en.json` eintragen.
4. `--putz` entfernt Einträge, die es im Spiel nicht mehr gibt.

Vergessene Texte sind kein Fehler: Sie stehen dann einfach deutsch da.

## Regeln
- `§` ist ein eingesetzter Wert. In der Übersetzung der Reihe nach, oder `§1 §2`, wenn die Reihenfolge wechselt.
- Gebäudenamen, Schilder im Gelände und Bilder bleiben deutsch («Zentrale» steht so am Haus).
- Feste Begriffe englisch: Töff = snowmobile, Pistenfahrzeug = groomer, Raupenwagen = tracked carrier, Schneefräse = snow blower, Modul (Funpark) = feature, Schlusskontrolle = final sweep, Skigebiet = resort, Kasse = ticket office.
- Kein Code darf Text vom Bildschirm mit `innerText` lesen. `textContent` liefert immer den deutschen.
- Nie übersetzen (Spielernamen, Chat): Attribut `translate="no"`.

## Fehler finden
`?sprache=en&sprachtest` an die Adresse hängen: Fehlende Texte haben einen pinken Rahmen, `G.sprache.fehlt()` und `G.sprache.teile()` listen sie. Texte, die erst im Spiel entstehen, zusätzlich in `zusatz.txt` eintragen.

## Neue Sprache
Kürzel in `SPRACHEN` in `js/sprache.js` eintragen, `sprachen/<kürzel>.json` mit `{}` anlegen, dann wie oben mit dem neuen Kürzel. Mehr braucht es nicht, der Knopf erscheint von selbst.
