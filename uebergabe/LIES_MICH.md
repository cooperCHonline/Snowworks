# Übergabe an den Koop-Chat

Von Chat «Snoworks Games I», 1. Januar 2027. Auslöser waren zwei Videos von Cooper aus dem Test zu dritt.
**Stand 1. Januar 2027, Abend: Punkt 1 und 2 sind seit Version 22.6 eingebaut** (Auftrag von Cooper), angepasst an die gemeinsame Flotte: Das Fahrzeug bekommt `v.x`, `v.z` über `ort(...)` plus `q.K`. Der Patch `koop-fluessig.patch` ist damit nur noch zum Nachlesen da. Punkt 3 (Textchat) hat der Koop-Chat in 22.2 selber gebaut.

## 1. Mitspieler ruckeln

**Ursache.** `SPAET = 190` ist grösser als `TAKT = 125`, und `misch` kennt nur zwei Stände (`q.a`, `q.b`) mit ihrer Ankunftszeit.
Gleich nach jeder Meldung ist `u = (TAKT − SPAET) / TAKT = −0.52` und wird auf 0 geklemmt. Die Figur steht 65 ms still, fährt dann los und springt beim nächsten Stand nach vorn.
Kommen Meldungen unregelmässig an, wird es schlimmer.

**Vorschlag.** `koop-fluessig.patch` gegen `js/koop.js` von Version 21.9 (dort spielt er sich ohne Konflikt ein: `patch -p1 < uebergabe/koop-fluessig.patch`).
Seit Version 22.0 (gemeinsame Flotte) ist der Fahrzeug-Teil von `misch`, `packe` und `neuerMensch` anders, dort passt der Patch nicht mehr von selbst. Der Teil für die Figur (`aufStand`, `nah`, `kurve`, Anfang von `misch`) passt weiterhin. Beim Fahrzeug braucht es dasselbe sinngemäss: Ort mit `ort(...)` statt `lerp`, plus `q.K`.

- Jede Standmeldung `p` trägt die Sendezeit `z` (Uhr des Senders, `performance.now()`).
- `aufStand` führt pro Mitspieler einen Puffer `q.buf` (bis 16 Stände, nach `z` geordnet), dazu `q.d0` (kleinster Abstand Ankunft minus Sendezeit, also Uhrversatz plus schnellste Laufzeit) und `q.sp` (grösste Verspätung der letzten Sekunden).
- `misch(q, jetzt, dt, roh)` zeichnet `q.dl` ms in der Vergangenheit (`TAKT * 1.15 + q.sp + 15`, zwischen 150 und 520 ms), auf einer Hermite-Kurve durch die Stände (`kurve`), fährt höchstens 140 ms über den neusten Stand hinaus und gleicht Sprünge nach einem Hänger in 0.2 s aus (`q.K`).
- `figuren` gibt die wirklich vergangene Zeit mit. Bei weniger als 4 Bildern pro Sekunde wird nichts ausgeglichen.
- Eine Meldung ohne `z` wird mit der Ankunftszeit eingeordnet.

**Rechentest** (`node uebergabe/kooptest.mjs alt.js neu.js`, gleicher Mitspieler, gleiches Netz, 60 Bilder pro Sekunde):

| Netz | Ruck pro Bild alt | neu | stehende Bilder alt | neu | grösster Sprung alt | neu |
|---|---|---|---|---|---|---|
| ruhig | 86 cm | 1 cm | 40 % | 0.7 % | 4.2 m | 0.2 m |
| normal | 94 cm | 2.5 cm | 39 % | 0.7 % | 4.9 m | 0.4 m |
| unruhig | 109 cm | 5 cm | 44 % | 1.6 % | 9.4 m | 0.9 m |

Preis: Die Mitspieler sind 80 bis 90 ms weiter zurück als heute (rund 350 ms statt 270 ms).

Im Spiel selber geprüft habe ich es nur ohne Netz: mit nachgebauter Leitung und einem erfundenen Mitspieler auf dem Töff (Fassung auf Stand 21.6). Ein echter Test zu zweit fehlt.

## 2. Mitspieler schwebt neben dem Sessel

**Ursache.** Jeder Computer lässt seine Lifte selber laufen (`l.offset` ist nicht abgeglichen). Der Mitspieler wird an seinem Ort gezeichnet, dort ist auf dem eigenen Bildschirm aber kein Sessel.

**Vorschlag** (im selben Patch).

- Der Sender schickt beim Liftfahren `li` (Liftnummer plus 1, in `FEST`).
- Der Empfänger setzt die Figur mit `l.riderPose` in den nächsten eigenen Sessel oder Bügel auf der Bergfahrt (`q.car`, bleibt derselbe, solange er näher als drei Viertel des Abstands ist).

Geprüft ohne Netz am Bügellift: Die gezeichnete Figur sitzt genau auf einem eigenen Bügel (Abstand 0).

Offen: Die Sessel stehen auf jedem Gerät anderswo. Sauber wäre, wenn der Gastgeber `offset` und `vel` der Lifte mitschickt und die Gäste nachführen.

## 3. Textchat

Cooper hat einen kleinen Textchat bestellt. Die Anzeige und Eingabe baut bei mir ein zweiter Agent als eigene Datei `js/koopchat.js`.
Diese Datei braucht drei kleine Anschlüsse in `js/koop.js`. So habe ich sie zum Testen eingebaut (nicht im Patch, weil es eure Datei ist):

```js
// in empfang: Meldungsart c
({ h: aufHallo, r: aufRaum, b: aufBereit, p: aufStand, w: aufWelt, e: aufEnde, c: aufText })[m.a]?.(m);

const text1 = t => (typeof t === 'string' ? t : '').replace(BOESE, '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120); let textT = 0;
const aufText = m => { const s = raum?.st === 'spiel' && raum.sp.find(s => s.id === m.von), t = text1(m.t); if (s && t) try { G.koopChat?.zeige(s.n, t, false); } catch (e) { console.warn('Koop', e); } };
const sendeText = t => { t = text1(t); const j = performance.now(); if (!t || !kanal || raum?.st !== 'spiel' || !weltDa || j - textT < 700) return false; textT = j; sende('c', { t }); try { G.koopChat?.zeige(mich()?.n || meinName(), t, true); } catch { } return true; };

// in G.koop
text: sendeText, imSpiel: () => !!(raum && raum.st === 'spiel' && weltDa && !G.title),
```
