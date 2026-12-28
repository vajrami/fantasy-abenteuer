# Architektur

Reines HTML, CSS und JavaScript (ES-Module), ohne Build-Schritt und ohne Framework.

```
spiel/                       die Webseite
  index.html                 Einstieg
  js/runde.js                Startseite, Verbindung, Neuzeichnen
  js/ansicht-spieler.js      Handy der Helden
  js/ansicht-leiter.js       Handy des Spielleiters
  js/ansicht-brett.js        gemeinsames Spielfeld (großer Bildschirm mit ?brett=CODE, Steuerung, Karte mit Figuren)
  js/ansicht-regeln.js       Reiter "Regeln" des Spielleiters
  js/bauteile.js             Knöpfe, Herzen, Würfel, Symbole
  js/config.js               Adresse des Servers, Name des Spiels
  css/runde.css              Aussehen (Farben und Schriften ganz oben)
  bilder/*.svg               Dorfkarten (aus tools/dorf.py, tools/kesselbach.py, tools/muehle.py)
  laterne.html               alter Prototyp ohne Spielleiter (regeln.js, ansicht.js, daten/)
supabase/functions/spiel/    der Server (Edge Function "spiel")
  werte.js                   Zahlen, Namen, Helden, Bezeichnungen
  quest.js                   Standardwerte einer Quest
  logik.js                   reine Spiellogik, kein Netz
  orte.js                    Orte und Wege der Dorfkarten
  einstellungen.js           was der Spielleiter je Raum ändern darf
  kern.js                    Anfragen, Kennwort, wer darf was
  index.js                   Verbindung zur Datenbank
supabase/migrations/         Tabellen
tools/server.js              Testserver ohne Datenbank
tools/spieltest.js           Spieltest im Browser mit Leiter und mehreren Handys
tools/vorschau-app.html      alles auf einem Gerät, ohne Server
tests/                       node --test
```

## Wo ändere ich was?
| Was | Wo |
|---|---|
| Zahlen (Punkte, Würfel, Runden, Ruf), Helden, König | `supabase/functions/spiel/werte.js` |
| Was der Spielleiter einstellen kann (Grenzen, Stufen, Schalter) | `supabase/functions/spiel/einstellungen.js` |
| Neuer Held | dazu Symbol in `bauteile.js` und Farbe in `runde.css` |
| Geschichte, Zähler, Ergebnis einer Quest | Quest-Inhalt, siehe `docs/quests.md` |
| Musik, Kulissen, Geräusche (Liste) | `werte.js` (`KLAENGE`), Dateien in `spiel/klang/` aus `tools/klang.py`, Abspielen in `spiel/js/klang.js` |
| Stimmungsbilder | `tools/bilder.py` |
| Orte und Wege einer Karte | Zeichnung in `tools/*.py` und `supabase/functions/spiel/orte.js` (ein Test vergleicht beide) |
| Quellen und Lizenzen | `spiel/QUELLEN.md` |
| Farben, Schriften | `spiel/css/runde.css`, ganz oben (nach Farbänderungen `python3 tools/rahmen.py`) |
| Rahmen, Knöpfe, Siegel, Risskanten | `tools/rahmen.py` |
| Name des Spiels | `spiel/js/config.js` |

Die Handys bekommen die Zahlen und Namen vom Server. Nach Änderungen unter `supabase/` muss die Edge Function neu hochgeladen werden.
Farben, Wege und Häuser der Dorfkarten stehen in `tools/stift.py`.

## Grundsätze
- Ein Zustandsobjekt (JSON) pro Raum. Jede Aktion: `neuerZustand = anwenden(zustand, rolle, aktion, inhalt)`.
- Die Regeln laufen nur auf dem Server. Ein Handy bekommt nur, was seine Rolle sehen darf (`sicht`).
- Die Handys fragen alle 2,5 Sekunden nach. Jeder Raum hat eine Versionsnummer, damit keine Aktion verloren geht.

## Spielfeld
- Der große Bildschirm braucht nur den Raumcode (Anfrage `brett`, nur lesen). Er bekommt nichts Geheimes.
- Ändern darf nur der Spielleiter (Aktionen `brett_*`). Plätze sind Tausendstel von Breite und Höhe der Karte, so passt jede Karte.
- Was der Spielleiter aushängt, sehen alle. Von selbst erscheint kein Text der Quest.

## Geheimnisse
- Texte und Geheimnisse der Quests liegen in der Tabelle `einstellungen` (`inhalt`, `quest-2`, …), nie im Repo. Nur das Handy des Spielleiters bekommt sie.
- Wer eine Runde leiten will, braucht das Kennwort. Gespeichert ist nur ein Hash davon (eine Art Fingerabdruck).
- Beide Tabellen sind mit Row Level Security ganz gesperrt. Nur die Edge Function kommt heran.
- Die Datei mit dem Inhalt liegt in den Projektdateien: `quest-1/inhalt-spielleiter.json`. Aufbau: siehe `tests/beispiel-inhalt.json`.

## Lokal starten
`node tools/server.js` und dann http://localhost:8080 (Kennwort `test`, erfundene Testquest).
Mit echtem Inhalt: `node tools/server.js pfad/zum/inhalt.json meinkennwort`.
