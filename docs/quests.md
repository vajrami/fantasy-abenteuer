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
| `ergebnisZaehler` | Zähler, nach dem das Ergebnis zählt (bei `zielBeutel` der Karren) |
| `ergebnis` | Mit Zähler: `{ "ab": 8, "gold": 2, "ruf": 0, "text": "…" }`. Ohne: `{ "id", "name", "gold", "ruf", "text" }`, der Spielleiter wählt |
| `entscheidungen` | Kennung → `text`, `hinweis`, `folge`, `statt` (schließt sich gegenseitig aus), `jeHeld`, `gruppe` |
| `nachrichten` | `id`, `an` (Held oder leer), `art` (`geheim`, `teilen`, `neutral`), `text`, `folge` |
| `gelegenheiten` | wie Nachrichten ohne `an`; die App würfelt eine aus |
| `abschnitte` | `id`, `titel`, `wann` (Runde, `"letzte"` für die letzte Runde, `"glocke"`, `"ende"`) oder `ort: true`; dazu `vorlesen`, `notiz`, `fragen`, `nachrichten`, `zaehler`, `entscheidungen`, `gelegenheit` |
| `texte` | `vorher`, `ankunft`, `schlussKnopf`, `schluss`, `vorbei`, `zuSpaet`, `sagt`, `kartenHinweis` |

Eine `folge` kann `ruf`, `loyal`, `leben`, `beutel` und jeden Zähler ändern.
