# Koordination: Wer baut was

Mehrere Claude-Chats arbeiten gleichzeitig an diesem Repository. Diese Datei sagt, wer wofür zuständig ist.
Regeln für jeden Chat: vor der Arbeit `git fetch` und diese Datei lesen. Eigene Zeile nachführen. Dateien eines anderen Chats nur nach Absprache über Cooper ändern.
Versionsnummer: immer die nächste freie nach `js/version.js` auf GitHub. Kommt jemand dazwischen, neu holen und die nächste Nummer nehmen.

## Zuständigkeiten (Stand 01.01.2027, 18:30)

| Chat | Bereich | Dateien | Letzte Versionen |
|---|---|---|---|
| Koop-Chat | Koop-Modus: Menü, Vorraum, Events, Verbindung, gemeinsame Pisten und Bauten, Wettbewerb | `js/koop.js` (ganz). Kleine Haken in `js/konto.js` (`G.besuch`, `G.kontoName`) und `js/notfall.js` (`G.besuch`) | 21.1, 21.4, 21.7, 21.8 |
| Koop-Chat | Konto, Ladebild, Notfall, Service Worker, eigene Schrift und 3D-Technik | `js/konto.js`, `js/warmlauf.js`, `js/notfall.js`, `js/schnell.js`, `sw.js`, `js/flach.js` | 18.7 bis 20.0 |
| Chat «Snoworks Games I» | Freispiel-Start, Leben auf dem Platz, Saison, Gestaltung der Fenster | `js/freispiel.js`, `js/saison.js`, `css/bau.css`, `js/start.js`, Bilder | 20.1 bis 21.0, 21.2, 21.3, 21.5, 21.6 |
| Chat «Snowworks Titelbild Animation» | Titelbild | `js/titelbild.js`, `css/titelbild.css` | 19.6, 19.7 |

## Zwischenstand (01.01.2027, 18:35)

Online ist Version 21.9. Darin steckt alles, was die Chats bis jetzt hochgeladen haben.

- **Koop-Chat, online:** Koop-Menü mit Vorraum (21.4, 21.8, 21.9), gemeinsam bauen und Wettbewerb mit Rangliste (21.7), gemeinsame Pisten (21.8).
- **Koop-Chat, in Arbeit, noch nicht online:** gemeinsame Flotte (jedes Fahrzeug gibt es einmal). Danach: kleiner Textchat am PC.
- **«Snoworks Games I», online:** Freispiel-Start mit Frage zuerst (21.5), Start um 09:00 (21.6), Saison und Leute (21.2, 21.3).
- **«Snoworks Games I», in Arbeit, noch nicht online (soweit bekannt):** Aussehen des Koop-Menüs hochkant, neue Bilder für die Event-Karten. Bitte die Bilder nach `img/koop/` legen und `js/koop.js` nicht ändern.
- **«Snowworks Titelbild Animation»:** nichts offen. Der dort besprochene Textchat wird vom Koop-Chat gebaut.

Jeder Chat trägt hier selber nach, was er gerade baut, bevor er anfängt.

## Koop: Schnittstellen für andere Chats

- Das Koop-Fenster baut `js/koop.js` über `ui.panel('arbeit', …)`. Aufbau: `.kg` (zwei Spalten) mit links `.mf.kp.kv` (Vorraum) und rechts `ul.jobs.kj` (Event-Karten). Gestaltung dazu steht in `js/koop.js` selbst. Wer das Aussehen ändern will: nur CSS auf diese Klassen, nicht den Aufbau in `koop.js`.
- Bilder der Event-Karten: Datei nach `img/koop/<event>.webp` legen (`park`, `rennen`, `schnee`, `rettung`). Liegt sie dort, nimmt das Menü sie von selbst. Sonst zeigt es das Vorschaubild aus dem Spiel.
- `G.freiStart(sv)` ohne zweiten Wert startet den Koop-Berg. Bitte dieses Verhalten lassen: kein Fenster, kein Öffnen um 9 Uhr.
- Im Event gilt `G.koopEv` (und `G.besuch`). Dann: nichts speichern, keine Gäste, keine Angestellten, Phase bleibt `morgen`, die Uhr kommt aus `koop.js`.
- Geplante Koop-Events: Funpark-Wettbewerb (läuft), Skirennen, Es hat geschneit, Rettungstag. Offen: gemeinsame Fahrzeuge, Verwehungen, kleiner Textchat am PC.
