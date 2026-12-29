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
- [x] Funde aus dem Spieltest Quest 1: Helden laufen selbst, ein Tipp bucht Zähler und Beutel, Erinnerung an Gegenschläge, „Wo sind die Helden?“, kleine Anzeigefehler, Schlussseite „Das habt ihr bewirkt“
- [x] Alles veröffentlicht: Webseite, Server und die ausgebauten Quests 1 bis 4 in der Datenbank (29.12.2026)

## Als Nächstes
- [ ] Testspiel mit echten Spielern: Spieldauer, Rundenzahl, Schwierigkeit in Quest 1 bis 4
- [ ] Letzte Fassung von Quest 2 und das neue Finale durchspielen (bisher kaum getestet)
- [ ] Handbuch und Mitspieler-Regeln an die ausgebauten Quests anpassen
- [ ] Ton einmal anhören und auf echtem Handy und Fernseher prüfen

## Später
- [ ] Die App zählt selbst, wer auf demselben Feld steht (Helferwürfel automatisch)

## Entscheidungen
- Mit Spielleiter, 1 bis 5 Helden, jeder am eigenen Handy (28.12.2026)
- Neue Geschichte um König P.P. ersetzt das erste Abenteuer (28.12.2026)
- Keine Geheimnisse der Geschichte im Repo

## Gut zu wissen
- Ein Handy mit dunklem Bildschirm fragt nicht nach: Neue Post sieht man erst, wenn man es wieder anschaltet. iPhones vibrieren im Browser nicht.
- Supabase hält kostenlose Projekte an, wenn sie länger nicht benutzt werden. Vor einem Spieleabend kurz prüfen und bei Bedarf im Supabase-Dashboard wieder starten.
