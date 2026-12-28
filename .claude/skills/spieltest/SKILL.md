---
name: spieltest
description: Das Spiel im Browser durchspielen, mit Spielleiter und mehreren Handys gleichzeitig. Nutzen nach jeder Änderung an der App oder am Server und vor einem Spieleabend.
---

Alles läuft auf dem Testserver mit erfundener Quest. Nie auf dem echten Server testen.

## 1. Automatischer Durchlauf
`node tools/spieltest.js 3 /tmp/spieltest-3` (Zahl der Helden, Ordner für Bilder)

- Immer mit 1, 3 und 5 Helden. Gleichzeitig geht es mit verschiedenen Ports: `PORT=8131 node tools/spieltest.js 1 /tmp/spieltest-1`.
- Geprüft wird: beitreten, starten, geheime Post nur beim Richtigen (auch in den Daten vom Server), gelesen, Flüstern, Verbindungsabbruch, alle Ansichten bei 360 px Breite.
- Bei einem Fehler liegen Bilder `fehler-….png` im Ordner. Heißt ein Knopf jetzt anders, das Skript anpassen, aber keine Prüfung weglassen.
- Kommt ein neuer Ablauf in die App (zum Beispiel das große Spielfeld), hier eine Prüfung ergänzen.

## 2. Bilder ansehen
Mindestens Lobby, Post und die geänderte Ansicht. Achten auf: abgeschnittener Text, zu kleine Knöpfe, schwacher Kontrast, Abweichung von `docs/stil.md`. Die Bilder zeigen die ganze Seite, deshalb liegt die feste Leiste unten manchmal mitten im Bild. Das ist kein Fehler.

## 3. Von Hand spielen
`node tools/server.js` starten (Kennwort `test`) und mit dem Skill `playwright-cli` je Gerät eine Sitzung öffnen: `leiter`, `held1`, `held2`.

- Eine ganze Quest bis zum Ergebnis spielen, mit Würfeln, Gelegenheit und Aktionspunkten. Danach die nächste Quest wählen: Gold und Ruf bleiben.
- Quest mit geheimer Wahl: `node tools/server.js tests/beispiel-wahl.json`.
- Gemein sein: doppelt tippen, neu laden, zwei Helden tippen gleichzeitig, sehr langer Name, Handy verlassen und wiederkommen.
- Mit den Augen eines neuen Spielers: Ist immer klar, was als Nächstes zu tun ist?

## 4. Bericht
Kurz auf Deutsch: was geht, was nicht. Jeder Fehler mit Schritten zum Nachstellen und Bild. Dazu ein bis drei Punkte, was Spaß macht oder langweilt. Ob es echten Menschen Spaß macht, zeigt nur ein Spieleabend.
