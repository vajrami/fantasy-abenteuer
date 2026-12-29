# Fahrplan

Status: Quest 1 bis 4 laufen als Handy-App mit Spielleiter, Raumcode, Werten, Nachrichten und Würfeln. Der Server liegt bei Supabase (Projekt `fantasy-abenteuer`, Frankfurt).

## Erledigt
- [x] Prototyp ohne Spielleiter (`spiel/laterne.html`)
- [x] Quest 1 als App: Beitritt per Raumcode, Ansicht für Helden und Spielleiter
- [x] Supabase: Tabellen und Edge Function `spiel`
- [x] Aktionspunkte am Handy, zwei Figuren für Solospieler (nach Änderungen am Server die Edge Function neu hochladen)
- [x] Zahlen, Namen und Aussehen je an einer Stelle; Quests sind reiner Inhalt (`docs/quests.md`), Werte gehen in die nächste Quest mit
- [x] Quest 2 in der App, mit Karte von Kesselbach
- [x] Quest 3 (Karte Alte Mühle) und Quest 4 in der App, mit geheimer Wahl
- [x] Skills für Browsertest (`playwright-cli`) und Datenbank (`supabase`), Spieltest mit mehreren Handys (`tools/spieltest.js`)
- [x] Nachrichten: Hinweis auf ungelesene Post auf jeder Seite, Tippen wird beim Neuzeichnen nicht mehr unterbrochen, Empfänger steht auf dem Sendeknopf, Nachrichten auf Pergament (nur Webseite, Server unverändert)
- [x] Gemeinsames Spielfeld (auch für großen Bildschirm): Spielleiter setzt Figuren, Zeichen und Aushang (nach Änderungen am Server die Edge Function neu hochladen)
- [x] Reiter „Regeln“ für den Spielleiter: Schwierigkeit, Zahlen, Heldenwerte, Sichtbarkeit und Eingreifen, je Raum (nach dem Merge die Edge Function neu hochladen)
- [x] Stimmung: Musik, Kulissen und Geräusche (Spielleiter steuert, großer Bildschirm spielt), Stimmungsbilder auf Startseite, Lobby und Spielfeld (nach dem Merge die Edge Function neu hochladen)
- [x] Aussehen handgemacht: gezeichnete Rahmen und Knöpfe, gerissene Kanten, Wachssiegel, besser lesbare Schrift (nur Webseite)
- [x] Funde aus dem Spieltest Quest 1: Helden laufen selbst, ein Tipp bucht Zähler und Beutel, Erinnerung an Gegenschläge, „Wo sind die Helden?“, kleine Anzeigefehler (noch nicht veröffentlicht), Schlussseite „Das habt ihr bewirkt“

## Als Nächstes
- [ ] Spieltest-Stand übernehmen, Server neu hochladen und die Quest-Zeilen `inhalt`, `quest-2`, `quest-3`, `quest-4` aus den Projektdateien aktualisieren
- [ ] Ton einmal anhören und auf echtem Handy und Fernseher prüfen
- [ ] Webseite veröffentlichen
- [ ] Testspiel mit echten Spielern: Spieldauer, Rundenzahl, 8 Beutel
- [ ] Testspiel für Quest 3 und 4 (Inhalt: Projektdateien `quest-3/` und `quest-4/`, Zeilen `quest-3` und `quest-4`)
- [ ] Testspiel für Quest 2 (Inhalt: Projektdateien `quest-2/inhalt-spielleiter.json`, Zeile `quest-2`)

## Später
- [ ] Die App zählt selbst, wer auf demselben Feld steht (Helferwürfel automatisch)

## Entscheidungen
- Mit Spielleiter, 1 bis 5 Helden, jeder am eigenen Handy (28.12.2026)
- Neue Geschichte um König P.P. ersetzt das erste Abenteuer (28.12.2026)
- Keine Geheimnisse der Geschichte im Repo

## Gut zu wissen
- Ein Handy mit dunklem Bildschirm fragt nicht nach: Neue Post sieht man erst, wenn man es wieder anschaltet. iPhones vibrieren im Browser nicht.
- Supabase hält kostenlose Projekte an, wenn sie länger nicht benutzt werden. Vor einem Spieleabend kurz prüfen und bei Bedarf im Supabase-Dashboard wieder starten.
