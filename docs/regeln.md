# Spielregeln (Entwurf v0.1, Zahlen sind Startwerte)

## Ziel
Findet 3 Siegel und besiegt dann den Schattenfürsten in der Ruine. Ihr habt 12 Runden (Nächte).

## Runde
Jeder Held ist einmal dran:
1. Gehe auf ein Nachbarfeld (oder bleib stehen und heile 2 Leben).
2. Ist das Feld neu, decke es auf und lies das Ereignis.
3. Löse Probe oder Kampf.
Nach allen Helden beginnt die nächste Runde.

## Probe
W20 + passender Wert. Erfolg ab der Zielzahl (meist 12).
Werte: Kraft, Geschick, Geist.

## Konfrontation
Vor **jedem** Kampf gibt es zuerst die Wahl: **Reden** oder **Kämpfen**.

### Reden
- Die Figur sagt oder tut etwas Typisches. Die Gruppe wählt 1 von 3 Antworten.
- Richtig: Die Konfrontation ist gelöst, es gibt die gleiche Belohnung wie beim Sieg.
- Falsch: Der Kampf beginnt, der Gegner greift zuerst an.
- Nur ein Versuch. Der Endgegner braucht 3 richtige Antworten hintereinander.

### Kämpfen (vereinfacht nach dem D&D-Grundsystem, SRD, CC BY 4.0)
- Angriff: W20 + Angriffsbonus. Ab der Rüstung des Ziels ist es ein Treffer.
- Treffer: fester Schaden des Angreifers wird vom Leben abgezogen.
- Eine 20 trifft immer und macht doppelten Schaden. Eine 1 geht immer daneben.
- Reihenfolge: erst die Helden, dann die Gegner.

Hinweis: Heldenwerte und Fähigkeiten werden in Schritt 1a auf W20 angepasst.

## 0 Leben
Der Held ist ohnmächtig, setzt eine Runde aus und kehrt mit halbem Leben ins Dorf zurück.

## Helden
| Held | Leben | Kraft | Geschick | Geist | Fähigkeit |
|---|---|---|---|---|---|
| Krieger | 12 | 3 | 1 | 0 | fängt Schaden für Gefährten ab |
| Magierin | 8 | 0 | 1 | 3 | 1x pro Kampf: 4 Schaden |
| Waldläufer | 10 | 2 | 2 | 0 | sieht Nachbarfelder |
| Heilerin | 9 | 1 | 1 | 2 | heilt 3 Leben statt Angriff |
| Dieb | 9 | 1 | 3 | 0 | 1x pro Runde neu würfeln |

## Figuren mit echten Eigenschaften
- Nur Spitznamen, keine echten Namen oder privaten Angaben.
- Liebevoll und humorvoll, nichts Verletzendes. Am besten wissen die Personen Bescheid.
- Vor einer Veröffentlichung kommen diese Texte aus dem öffentlichen Code in die geschützte Datenbank.

## Spielerzahl
Leben von Endgegner = 6 + 4 x Spielerzahl. Feinabstimmung mit `balance-check`.
