# Koordination: Wer baut was

Mehrere Claude-Chats arbeiten gleichzeitig an diesem Repository. Diese Datei sagt, wer wofür zuständig ist.
Regeln für jeden Chat: vor der Arbeit `git fetch` und diese Datei lesen. Eigene Zeile nachführen. Dateien eines anderen Chats nur nach Absprache über Cooper ändern.
Versionsnummer: immer die nächste freie nach `js/version.js` auf GitHub. Kommt jemand dazwischen, neu holen und die nächste Nummer nehmen.

## Zuständigkeiten (Stand 01.01.2027, 18:30)

| Chat | Bereich | Dateien | Letzte Versionen |
|---|---|---|---|
| Koop-Chat | Koop-Modus: Menü, Vorraum, Events, Verbindung, gemeinsame Pisten und Bauten, Wettbewerb | `js/koop.js` (ganz). Kleine Haken in `js/konto.js` (`G.besuch`, `G.kontoName`) und `js/notfall.js` (`G.besuch`) | 21.1, 21.4, 21.7, 21.8 |
| Koop-Chat | Konto, Ladebild, Notfall, Service Worker, eigene Schrift und 3D-Technik | `js/konto.js`, `js/warmlauf.js`, `js/notfall.js`, `js/schnell.js`, `sw.js`, `js/flach.js` | 18.7 bis 20.0 |
| Chat «Snoworks Games I» | Freispiel-Start, Leben auf dem Platz, Saison, Gestaltung der Fenster, Bilder der Koop-Events | `js/freispiel.js`, `js/saison.js`, `css/bau.css`, `js/start.js`, Bilder (auch `img/koop/`), Ordner `uebergabe/` | 20.1 bis 21.0, 21.2, 21.3, 21.5, 21.6, 22.1, 22.6 (einmalig in `js/koop.js`, Auftrag von Cooper), 22.7, 22.9, 23.1 (in `js/koop.js`, Auftrag von Cooper), 23.2 |
| Chat «Snowworks Titelbild Animation» | Titelbild, selber Ski fahren (Bremsen, Sturz), Verhalten der Gäste (Gruppen, Szenen auf dem Platz, Ski an- und ausziehen), Lage der Knöpfe unten am PC | `js/titelbild.js`, `css/titelbild.css`, `js/skifahren.js`, `js/sturz.js` (kommt), `js/gruppen.js`, `js/szenen.js`, `js/regungen.js`, `js/umziehen.js`, `js/tritt.js`, Haltungen in `js/people.js`, `css/knoepfe.css` | 19.6, 19.7, 19.9 bis 20.8, 22.3 |

## Zwischenstand (01.01.2027, 18:35)

Online ist Version 21.9. Darin steckt alles, was die Chats bis jetzt hochgeladen haben.

- **Koop-Chat, online:** Koop-Menü mit Vorraum (21.4, 21.8, 21.9), gemeinsam bauen und Wettbewerb mit Rangliste (21.7), gemeinsame Pisten (21.8).
- **Koop-Chat, in Arbeit, noch nicht online:** gemeinsame Flotte (jedes Fahrzeug gibt es einmal). Danach: kleiner Textchat am PC.
- **«Snoworks Games I», online:** Freispiel-Start mit Frage zuerst (21.5), Start um 09:00 (21.6), Saison und Leute (21.2, 21.3).
- **«Snoworks Games I», online seit 22.1:** vier Bilder für die Event-Karten in `img/koop/` (park, rennen, schnee, rettung). Im Koop-Menü Code-Feld und Knopf auffälliger und die Meldung gross und rot, nur Gestaltung am Ende von `css/bau.css` auf `.kv input[name=code]`, `.kv button[data-kp=hin]`, `.kv .kf`. `G.freiStart(sv)` ohne zweiten Wert: im Koop und beim Besuch kein Fenster, keine Begrüssung. `js/koop.js` ist nicht verändert.
- **«Snoworks Games I», online seit 22.9:** Rückfrage vor dem Verlassen eines laufenden Events, eigene Datei `js/koopfrage.js` (fängt den Klick auf `[data-kp=weg]` im Event-Fenster und auf `#berg [data-a=titel]` ab, ruft bei Ja `G.koop.verlassen()`). `js/koop.js` dafür nicht verändert.
- **«Snoworks Games I», online seit 23.1, in `js/koop.js` auf Auftrag von Cooper:** Aussehen der Mitspieler. Der Gastgeber vergibt jedem einen Platz `f` (0 bis 3, in `raum.sp`, sechster Wert in der Meldung `r`). `teamLook(f)` gibt allen die gleichen Team-Kleider (Charakter 1) und pro Platz eine Helmfarbe (`HELM`, Gelb, Blau, Grün, Weiss), dazu Hautton, Haar- und Brillenfarbe. `neuerMensch` nimmt es, `schild` und `spieler()` zeigen einen Punkt in der Helmfarbe (`q.farbe`, `HELMCSS`), `G.koop.meinLook()` liefert das eigene Aussehen an `G.charakter.zieh()` in `js/charakter.js`. Dazu behoben: `evFenster` nannte noch `BIS`, das es seit 22.8 nicht mehr gibt, jetzt `Ev().bis` (das Event-Fenster öffnete sich in der Bauzeit nicht). Danke für die Korrektur in 23.0 am Ausgleich `q.K`, der Fehler war von mir.
- **«Snoworks Games I», in Arbeit seit 1.1.2027, 20:25, in `js/koop.js` auf Auftrag von Cooper (er hat «1 = du baust es» gewählt):** Funpark-Event mit vorgegebener Piste. Das Event gibt die Piste vor («Baue hier einen Funpark für den Event morgen»), diese Piste ist für Gäste gesperrt, auf dem Rest vom Berg fahren wenige Gäste Ski (auf jedem Gerät eigene, nicht abgeglichen). Ich ändere dafür voraussichtlich: den Eintrag `park` in `EVENTS`, `strecke()`/`startOrt()` (Park muss auf der Event-Piste stehen), die Aufgabenliste und Wegpunkte vom Funpark-Event und den Start der Welt (Piste sperren, wenige Gäste). Bitte am Funpark-Event kurz nicht gleichzeitig umbauen. Ich melde hier, sobald es online ist.
- **«Snoworks Games I», online seit 23.2:** Rückfrage beim Verlassen in der Mitte mit Bild vom Event und den Spielern, die noch im Event sind (`js/koopfrage.js`, liest `G.koop.raum()` und `G.koop.leute()`). An `js/koop.js` arbeite ich im Moment nicht mehr.
- **«Snoworks Games I», online seit 22.7 (Wunsch von Cooper):** Auf den Event-Karten im Koop-Menü stehen unter dem Titel drei Sätze, worum es geht. Nur Gestaltung am Ende von `css/bau.css`: Die eigene Zeile der Karte (`span` mit Kurztext oder «Folgt») steht gelb, die drei Sätze hängen je Event als `button[data-ev=…] span::after` daran. Die Sätze für Skirennen, Es hat geschneit und Rettungstag sind von mir angenommen. Wer ein Event baut oder umbenennt, passt dort die Zeile an oder übernimmt die Texte nach `EVENTS` in `js/koop.js` und löscht die CSS-Zeilen.
- **«Snoworks Games I», online seit 22.6, in `js/koop.js` auf Auftrag von Cooper (1.1.2027, 19:25):** Mitspieler bewegen sich flüssig und sitzen im Lift im Sessel. Geändert sind nur diese Stellen: `aufStand` (Puffer `q.buf` mit Sendezeit `z`, `q.d0`, `q.sp`), neu `nah` und `kurve`, `misch(q, jetzt, dt, roh)` (Ort der Figur und des Flotten-Fahrzeugs über `ort(...)`, Ausgleich `q.K`, Sitz im nächsten eigenen Sessel über `li` und `l.riderPose`), `figuren`, die Felder in `neuerMensch` (`buf, d0, sp, dl` statt `a, b`), im Sender `z` in der Meldung `p` und `li` in `meineFigur`/`FEST`. `SPAET` wird nicht mehr gebraucht. Erklärung und Rechentest: `uebergabe/LIES_MICH.md`. Wer dem Stand `p` neue Werte gibt, trägt sie wie bisher in `ZAHL`, `FEST` oder `JA` ein, mehr braucht es nicht. Ab hier gehört die Datei wieder ganz dem Koop-Chat, ich ändere nichts mehr daran.
- **«Snowworks Titelbild Animation», online seit 22.3:** Bremsen ohne gekreuzte Ski, Skiknöpfe am PC nebeneinander. Seit 22.4: gerechneter Sturz mit Fallen, Rutschen und Aufstehen (`js/sturz.js`). Während des Sturzes ist `P.sk.sturz > 0`, und `G.skiFigur()` liefert die gekippte Lage über `pos`, `yaw`, `pitch`, `roll`, dazu `spiel` nur für das eigene Gerät. Nichts offen. Hinweis für den Koop-Chat: `G.skiFigur()` liefert neu auch `halt_` (Seite beim Querstellen, 1 oder -1) und `hang` (Steigung). Ohne diese Werte sieht die Figur der Mitspieler trotzdem richtig aus, nur die Seite stimmt nicht immer.

Jeder Chat trägt hier selber nach, was er gerade baut, bevor er anfängt.

## Koop: Schnittstellen für andere Chats

- Das Koop-Fenster baut `js/koop.js` über `ui.panel('arbeit', …)`. Aufbau: `.kg` (zwei Spalten) mit links `.mf.kp.kv` (Vorraum) und rechts `ul.jobs.kj` (Event-Karten). Gestaltung dazu steht in `js/koop.js` selbst. Wer das Aussehen ändern will: nur CSS auf diese Klassen, nicht den Aufbau in `koop.js`.
- Bilder der Event-Karten: Datei nach `img/koop/<event>.webp` legen (`park`, `rennen`, `schnee`, `rettung`). Liegt sie dort, nimmt das Menü sie von selbst. Sonst zeigt es das Vorschaubild aus dem Spiel.
- `G.freiStart(sv)` ohne zweiten Wert startet den Koop-Berg. Bitte dieses Verhalten lassen: kein Fenster, kein Öffnen um 9 Uhr.
- Im Event gilt `G.koopEv` (und `G.besuch`). Dann: nichts speichern, keine Gäste, keine Angestellten, Phase bleibt `morgen`, die Uhr kommt aus `koop.js`.
- Geplante Koop-Events: Funpark-Wettbewerb (läuft), Skirennen, Es hat geschneit, Rettungstag. Offen: gemeinsame Fahrzeuge, Verwehungen, kleiner Textchat am PC.
