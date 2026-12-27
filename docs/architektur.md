# Architektur

Reines HTML, CSS und JavaScript (ES-Module), ohne Build-Schritt und ohne Framework.

```
spiel/
  index.html
  css/stil.css
  js/regeln.js      reine Spiellogik, kein DOM, kein Netz
  js/ansicht.js     zeichnet den Zustand
  js/speicher.js    lokal, später Supabase
  daten/helden.json
  daten/abenteuer-01.json
tests/              node --test
```

## Grundsätze
- Ein einziges Zustandsobjekt (JSON), damit man es später leicht synchronisieren kann.
- Jede Aktion: `neuerZustand = anwenden(zustand, aktion)`.
- Zufall mit Startzahl (Seed), damit Fehler nachspielbar sind.
- Inhalte stehen in JSON, nicht im Code.
