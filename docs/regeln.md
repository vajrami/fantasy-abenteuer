# Spielregeln der Runde (Entwurf v0.2, Zahlen sind Startwerte)

Geheime Teile der Geschichte stehen **nicht** hier, sondern nur in der geschützten Datenbank.

## Wer spielt
Ein Spielleiter und 1 bis 5 Helden, jeder mit eigenem Handy. Gespielt wird am Tisch mit Figuren auf der Dorfkarte. Die App merkt sich Werte, verteilt Nachrichten und würfelt.

## Zug
Jeder Held hat 3 Aktionspunkte. 1 Punkt kostet jeweils:
- ein Feld laufen
- eine Probe oder ein Angriff (zusammen höchstens 1 pro Zug)
- Beutel an einen Helden auf demselben Feld geben (beliebig viele auf einmal)
- etwas anderes tun, zum Beispiel etwas aufheben oder mithelfen
- rasten (2 Leben zurück) oder jemandem aufhelfen (steht mit 3 Leben auf)

Waren alle dran, beginnt die nächste Runde.

Die App zählt die Punkte in den Runden mit (nicht beim König und nicht nach der Glocke).

**Laufen:** Jeder zieht seine Figur selbst. Am Handy stehen unter „Dein Zug“ die Orte, die einen Weg entfernt sind. Ein Tipp kostet den Punkt und bewegt die Figur auf dem Spielfeld. Alle beginnen beim Karren. Der Spielleiter kann Figuren weiterhin frei setzen; dann gilt der nächste Ort.
Beutel geben, Aufhelfen und Heilen gehen nur, wenn beide Figuren am selben Ort stehen. Manche Aufgaben haben einen eigenen Knopf für alle am Ort (1 Punkt), zum Beispiel beim Helfen.
Beim Rundenwechsel wird der Aushang abgenommen.
Liegt man laut Karte nicht beim Karren, fragt die App vor dem Abladen nach. Sie verbietet es nicht.
- Der Schurke läuft einmal pro Zug gratis. Der Heiler heilt 3 Leben für 1 Punkt, auch sich selbst.
- Vertippt? Alles außer dem Würfeln kann man in derselben Runde zurücknehmen.
- Der Spielleiter sieht, wer noch Punkte hat, und kann sie ändern.

## Einstellungen des Spielleiters
Alle Zahlen in diesen Regeln sind der Standard. Der Spielleiter kann sie für seine Runde ändern, auch mitten im Spiel. Die Änderungen gelten sofort und auch für die nächsten Quests dieses Raums.
- **Schwierigkeit:** Leicht, Normal oder Schwer. Leicht: Erfolg ab 3, Rasten 3, Aufhelfen 4, 1 Runde mehr. Schwer: Erfolg ab 5, Rasten 1, Aufhelfen 2, 1 Runde weniger.
- **Zahlen:** Aktionspunkte (auch wenn die Quest selbst etwas anderes vorgibt), Erfolg ab, Rasten, Aufhelfen, Würfel durch Helfer, Ruf-Grenzen beim Reden, Preis fürs Drohen, Runden mehr oder weniger.
- **Helden:** Leben, Kampf, Reden, Drohen, Wahrnehmung und Heilkraft je Heldenklasse.
- **Sichtbarkeit und Rechte:** Ob Helden ihre eigene Loyalität sehen (Standard: nein). Ob sie Leben und Beutel selbst ändern dürfen (Standard: ja).
- **Eingreifen:** alle voll heilen, alle Aktionspunkte auffüllen.

## Allein spielen
Wer als einziger Mensch mit dem Spielleiter spielt, kann auf seinem Handy eine zweite Figur dazunehmen und oben zwischen beiden wechseln. Jede Figur hat eigene Werte, Punkte, Post und Loyalität.

## Probe
So viele W6 wie der Wert des Helden. Jede 4, 5 oder 6 ist ein Erfolg. Für jeden anderen Helden auf dem Feld gibt es 1 Würfel dazu, höchstens 2. Weitere Würfel dazu oder weniger gibt es nur, wenn ein Brief oder der Spielleiter es sagt.
Drohen kostet die Gruppe 1 Ruf, auch wenn es klappt. Das zieht die App selbst ab.

## Werte
- **Ruf** (0 bis 10, Start 3): gilt für alle, alle sehen ihn. Ab 5: +1 Würfel beim Reden. Bei 0 oder 1: 1 Würfel weniger.
- **Loyalität** (0 bis 10, Start 5): jeder hat seine eigene. Nur der Spielleiter sieht sie. Jede Quest legt fest, wie weit sie sich bewegen darf.
- **Leben, Beutel, Gold:** ändert der Spieler selbst oder der Spielleiter.

## Helden
Alle Zahlen und Heldenwerte stehen in `supabase/functions/spiel/werte.js`. Was nur eine Quest betrifft, steht in ihrem Inhalt (`docs/quests.md`).

Zwischen zwei Quests bleiben Ruf, Gold und Loyalität. Alle starten mit vollem Leben und ohne Beutel.

## Runden nach Gruppengröße
2 Figuren: 7, 3 Figuren: 6, 4 und 5 Figuren: 5. Bei nur einem Helden zählt die App 2 Figuren.

## Sonderregeln einer Quest
Eine Quest kann die Punkte pro Zug ändern, Taten und Proben einschränken und ohne Karte spielen.

**Geheime Wahl:** Jeder wählt für sich auf seinem Handy, dann wird gleichzeitig aufgedeckt. Die Quest legt fest, was ohne Antwort zählt, ab welcher Loyalität eine Antwort erzwungen ist und wie es je nach Ergebnis weitergeht.

## Nachrichten
- **Geheim:** für sich behalten. **Teilen:** der Gruppe sagen. **Neutral:** selbst entscheiden.

## Gelegenheit
Der Spielleiter wählt einen Helden oder lässt den Zufall wählen. Der Held würfelt Wahrnehmung. Bei mindestens 1 Erfolg schlägt die App eine Nachricht vor.

## Figuren mit echten Eigenschaften
- Nur Spitznamen, keine echten Namen oder privaten Angaben. Liebevoll und humorvoll, nichts Verletzendes.
- Solche Texte gehören nur in die geschützte Datenbank.

---

Die Regeln des ersten Prototyps (W20, Karte mit drei Siegeln, `spiel/laterne.html`) stehen in der Git-Geschichte dieser Datei.
