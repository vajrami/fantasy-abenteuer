# Architektur

Reines HTML, CSS und JavaScript (ES-Module), ohne Build-Schritt und ohne Framework.

```
spiel/                       die Webseite
  index.html                 Einstieg
  js/runde.js                Startseite, Verbindung, Neuzeichnen
  js/ansicht-spieler.js      Handy der Helden
  js/ansicht-leiter.js       Handy des Spielleiters
  js/bauteile.js             Knöpfe, Herzen, Würfel, Symbole
  js/config.js               Adresse des Servers
  bilder/unterfurt.svg       Dorfkarte (aus tools/dorf.py)
  laterne.html               alter Prototyp ohne Spielleiter (regeln.js, ansicht.js, daten/)
supabase/functions/spiel/    der Server (Edge Function "spiel")
  logik.js                   reine Spiellogik, kein Netz
  kern.js                    Anfragen, Kennwort, wer darf was
  index.js                   Verbindung zur Datenbank
supabase/migrations/         Tabellen
tools/server.js              Testserver ohne Datenbank
tools/vorschau-app.html      alles auf einem Gerät, ohne Server
tests/                       node --test
```

## Grundsätze
- Ein Zustandsobjekt (JSON) pro Raum. Jede Aktion: `neuerZustand = anwenden(zustand, rolle, aktion, inhalt)`.
- Die Regeln laufen nur auf dem Server. Ein Handy bekommt nur, was seine Rolle sehen darf (`sicht`).
- Die Handys fragen alle 2,5 Sekunden nach. Jeder Raum hat eine Versionsnummer, damit keine Aktion verloren geht.

## Geheimnisse
- Texte und Geheimnisse der Quest liegen in der Tabelle `einstellungen` (`inhalt`), nie im Repo. Nur das Handy des Spielleiters bekommt sie.
- Wer eine Runde leiten will, braucht das Kennwort. Gespeichert ist nur ein Hash davon (eine Art Fingerabdruck).
- Beide Tabellen sind mit Row Level Security ganz gesperrt. Nur die Edge Function kommt heran.
- Die Datei mit dem Inhalt liegt in den Projektdateien: `quest-1/inhalt-spielleiter.json`. Aufbau: siehe `tests/beispiel-inhalt.json`.

## Lokal starten
`node tools/server.js` und dann http://localhost:8080 (Kennwort `test`, erfundene Testquest).
Mit echtem Inhalt: `node tools/server.js pfad/zum/inhalt.json meinkennwort`.
