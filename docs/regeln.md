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
1 Würfel (W6) + passender Wert. Erfolg ab der Zielzahl (meist 5).
Werte: Kraft, Geschick, Geist.

## Kampf
Held würfelt W6 + Kraft (Magierin: Geist). Ab der Abwehr des Gegners: 2 Schaden. Sonst verliert der Held Leben (Angriff des Gegners).
Helden auf demselben Feld kämpfen gemeinsam.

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

## Spielerzahl
Leben von Endgegner = 6 + 4 x Spielerzahl. Feinabstimmung mit `balance-check`.
