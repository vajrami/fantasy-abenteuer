# Im Auftrag des Königs (Arbeitstitel)

Kooperatives Fantasy-Brettspiel-Abenteuer im Pen-and-Paper-Stil.

- Ein Spielleiter und 1 bis 5 Helden, jeder am eigenen Handy
- Die App macht dem Spielleiter Vorschläge
- Beitritt per Link und Raumcode

## Aufbau
- `docs/` Konzept, Regeln, Technik, Fahrplan
- `spiel/` Code der Webseite
- `supabase/` Server und Datenbank
- `tools/` Testserver, Vorschau, Karten zeichnen
- `.claude/agents/` Rollen
- `.claude/skills/` wiederholbare Abläufe

Lokal ausprobieren: `node tools/server.js`, dann http://localhost:8080 (Kennwort `test`).
Tests: `node --test`
