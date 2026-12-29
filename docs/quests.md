# Eine Quest hinzufügen

Eine Quest ist nur Inhalt: eine JSON-Datei (eine Textdatei mit fester Form). An der Spiellogik ändert sich nichts.
Die Datei enthält Geheimnisse und gehört **nie ins Repo**.

## Schritte
1. Datei nach dem Muster unten schreiben. Vorlagen mit erfundenem Inhalt: `tests/beispiel-inhalt.json` (Sammelquest) und `tests/beispiel-quest-2.json` (eigene Zähler, gewählter Ausgang).
2. Lokal prüfen: `node tools/server.js quest1.json quest2.json meinkennwort`.
3. Als Zeile in die Supabase-Tabelle `einstellungen` legen: `name` = `quest-2`, `wert` = der Inhalt. Die erste Quest heißt aus alter Gewohnheit `inhalt`. Der Server merkt das nach höchstens einer Minute.
4. Eigene Dorfkarte: SVG nach `spiel/bilder/` (Vorbild: `tools/kesselbach.py`, Zeichen-Helfer in `tools/stift.py`) und bei `karte` eintragen. Eine Karte zeigt nichts Geheimes.

Der Spielleiter wählt die Quest vor dem Start und nach dem Ende. Ruf, Gold und Loyalität gehen mit, Leben ist wieder voll.

## Felder
Alles außer `titel` und `ergebnis` darf fehlen. Die Standardwerte stehen in `supabase/functions/spiel/quest.js`.

| Feld | Bedeutung |
|---|---|
| `titel`, `nr` | Name und Reihenfolge (`nr` sonst aus dem Zeilennamen) |
| `karte` | Dateiname in `spiel/bilder/` |
| `runden` | Runden je Figurenzahl, z. B. `{ "2": 6, "3": 5, "4": 4, "5": 4 }` |
| `marken` | Runden mit Ausrufezeichen, `"letzte"` ist die letzte |
| `grenzen` | `{ "loyalJeQuest": 2 }` (höchstens 2 rauf oder runter) oder `{ "loyal": [3, 7] }` |
| `beiDrohen` | Folge jedes Drohens, z. B. `{ "unruhe": 1 }` |
| `zaehler` | Zähler nach Kennung: `text`, `ziel` (Zahl, `"figuren"` oder Liste für 2 bis 5 Figuren). Mit `offen: true` sehen ihn alle. Weitere: `start`, `max`, `einheit`, `bild`, `abladen` |
| `zielBeutel` | Kurzform: legt den offenen Zähler `karren` an, in den Beutel abgeladen werden |
| `proben` (im Zähler) | z. B. `["kampf"]`: Nach so einem Wurf kann der Spielleiter die Erfolge mit einem Tipp eintragen |
| `knopf`, `platz`, `ab`, `bis` (im Zähler) | Knopf für die Helden am Ort `platz` in den Runden `ab` bis `bis`; jeder Tipp kostet 1 Punkt und zählt 1 |
| `auch` (im Zähler) | Kennung eines zweiten Zählers, der gleich mitzählt |
| `eine` (im Abschnitt) | Von den Nachrichten ist nur eine gedacht: Nach dem Senden klappen die anderen weg |
| `hinweis` (im offenen Zähler) | Ein Satz für alle, was der Zähler bedeutet |
| `runter`, `nurWahl` (im Zähler) | `runter`: Erfolge ziehen ab. `nurWahl`: nur Würfe von Helden mit dieser Wahl |
| `ohneZug` (in `wahl.zweige`) | Liste der Antworten, deren Helden keine Karte „Dein Zug“ mehr sehen |
| `wirkung` (in Entscheidung und Ergebnis) | Satz für die Schlussseite, `{name}` wird zum Helden. Ohne `wirkung` erscheint nichts |
| `abschluss` | `{ titel, text }`: Am Ende dieser Quest kann der Spielleiter allen die Schlussseite zeigen |
| `je`, `kostet` (im Zähler) | `je: { "beutel": 1 }` gibt dem gewählten Helden pro +1 etwas, `kostet: 1` zieht ihm Aktionspunkte ab |
| `erinnerungen` | Merkzettel für den Spielleiter: `text`, `platz` (Ort), `ab` (`{ zähler: stand }`), `bisZiel` (Zähler), `nichtNach` (Entscheidungen), `treffer` (Knöpfe „−1 Leben“) |
| `platz`, `nach`, `nichtNach` (im Abschnitt) | `platz` verbindet einen Ort mit der Karte (Kennungen in `supabase/functions/spiel/orte.js`). `nach` zeigt den Abschnitt nur nach einer dieser Entscheidungen, `nichtNach` dann nicht mehr. Bei Abschnitten einer Runde zählt nur, was vorher entschieden war |
| `ergebnisZaehler` | Zähler, nach dem das Ergebnis zählt (bei `zielBeutel` der Karren) |
| `ergebnis` | Mit Zähler: `{ "ab": 8, "gold": 2, "ruf": 0, "text": "…" }`. Ohne: `{ "id", "name", "gold", "ruf", "text" }`, der Spielleiter wählt |
| `entscheidungen` | Kennung → `text`, `hinweis`, `folge`, `statt` (schließt sich gegenseitig aus), `jeHeld`, `gruppe` |
| `nachrichten` | `id`, `an` (Held oder leer), `art` (`geheim`, `teilen`, `neutral`), `text`, `folge` |
| `gelegenheiten` | wie Nachrichten ohne `an`; die App würfelt eine aus |
| `abschnitte` | `id`, `titel`, `wann` (Runde, `"letzte"` für die letzte Runde, `"jede"` für jede Runde, `"glocke"`, `"ende"`) oder `ort: true`; dazu `vorlesen`, `notiz`, `fragen`, `nachrichten`, `zaehler`, `entscheidungen`, `gelegenheit`, `tabelle`, `feld`, `zweig`, `vorWahl`, `betroffen` |
| `texte` | `vorher`, `ankunft`, `schlussKnopf`, `schluss`, `vorbei`, `zuSpaet`, `sagt`, `kartenHinweis`, `helfer`, `vorzeitig` (Knopf "direkt zum Schluss") |
| `helferMax` | Höchstens so viele Würfel durch Helfer, wenn die Quest davon abweicht |
| `punkte` | Aktionspunkte pro Zug, wenn die Quest davon abweicht |
| `taten`, `proben` | Nur diese Taten (`schritt`, `rasten`, `aufhelfen`, `heilen`, `geben`, `anderes`) oder Proben erlauben |
| `wahl` | Geheime Wahl am Handy, siehe unten |

`"karte": ""` heißt: keine Karte.
Eine Nachricht mit `jeHeld: true` wird jedem Helden angeboten, dessen Loyalität zu `loyalAb` und `loyalBis` passt.
Eine `tabelle` (`knopf`, `eintraege`) würfelt dem Spielleiter einen Eintrag aus.

## Geheime Wahl
Jeder Held wählt auf seinem Handy `a` oder `b`. Der Spielleiter deckt alle gleichzeitig auf. Daraus folgt der Zweig: `a` (alle a), `b` (alle b) oder `gemischt`.

| Feld in `wahl` | Bedeutung |
|---|---|
| `frage`, `optionen` | Text und die zwei Antworten `{ "a": "…", "b": "…" }` |
| `leer` | Zählt für alle, die nichts wählen |
| `zwang` | `{ "option", "loyalAb", "text" }`: Ab dieser Loyalität zählt immer diese Antwort |
| `betroffen` | `{ "loyalBis", "sonst" }`: Um eine Figur geht es besonders. Die App schlägt den Helden mit der niedrigsten Loyalität vor, sonst `sonst` |
| `betroffenOptionen` | Eigene Antworten für diese Figur |
| `zweige` | Je Zweig `name`, `runden`, `rolle` (`{ "a": "…", "b": "…" }`, sieht der Spieler) |

Abschnitte: `"feld": "betroffen"` und `"feld": "wahl"` zeigen die Knöpfe dafür. `zweig` zeigt den Abschnitt nur in diesem Zweig, `vorWahl` nur bis zum Aufdecken, `betroffen` (`"held"` oder `"keiner"`) je nach Figur. `{betroffen}` im Text wird durch ihren Namen ersetzt. Ein `ergebnis` und ein Zähler können auch einen `zweig` haben. Ein Zähler mit `startNachWahl` (`{ "option": "b", "werte": [..] }`) beginnt je nach Zahl der Helden mit dieser Wahl.

Eine `folge` kann `ruf`, `loyal`, `leben`, `beutel` und jeden Zähler ändern.
