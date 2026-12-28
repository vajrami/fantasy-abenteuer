# Projektregeln

- Antworte auf Deutsch, in einfacher Sprache (kurze Sätze, Fachwörter erklären).
- Alle Texte im Spiel sind Deutsch.
- Zuerst fürs Handy bauen (Hochformat).
- Stil: Tinte auf Pergament, handgezeichnet.
- Figuren und Texte sind eigene. Grafiken und Ton dürfen auch aus freien Quellen kommen (CC0 oder CC BY), Quelle und Lizenz stehen in `spiel/QUELLEN.md`. Keine geschützten Marken.
- Keine Passwörter oder geheimen Schlüssel ins Repo. Der öffentliche Supabase-Schlüssel ist nur mit aktivierter Row Level Security erlaubt.
- Konzept: `docs/konzept.md`. Stand und nächste Schritte: `docs/fahrplan.md`.

## Arbeitsweise
- Zuerst `docs/fahrplan.md` lesen, dann nur die Dateien, die die Aufgabe braucht.
- Regeln: `docs/regeln.md`. Aufbau: `docs/architektur.md`. Optik: `docs/stil.md`. Neue Quest: `docs/quests.md`.
- Zahlen, Namen und Farben nur an ihrer einen Stelle ändern (Tabelle in `docs/architektur.md`).
- Eine Aufgabe pro Sitzung, klein halten.
- Fertig heißt: `node --test` ist grün, im Handyformat geprüft, Fahrplan aktualisiert.
- Regeländerungen zuerst in `docs/regeln.md`, dann im Code.
- Unteragenten nur, wenn der Nutzer es möchte (kostet mehr Verbrauch).
