# Zeichnet die Karte von Kesselbach: python3 tools/kesselbach.py > spiel/bilder/kesselbach.svg
from stift import T, HELL, baum, blatt, haus, karren, linie, namen, wege

ORT = {'karren': (62, 232), 'markt': (178, 218), 'zoll': (178, 92), 'schreib': (178, 338), 'gast': (296, 224), 'stall': (292, 414)}
WEGE = [('karren', 'markt'), ('markt', 'zoll'), ('markt', 'schreib'), ('markt', 'gast'), ('gast', 'stall'), ('karren', 'stall')]
o = blatt('Karte von Kesselbach. Vom Karren am Stadttor führt ein Weg zum Marktplatz. Vom Marktplatz geht es zum Zollhaus, zur Schreibstube und zum Gasthaus. Vom Gasthaus geht es zum Stall. Die Hintergasse verbindet den Stall mit dem Karren.')

def fenster(x, y):
    return linie([(x, y), (x+9, y), (x+9, y+9), (x, y+9)], True, '#e6c877', 1.2)

# Stadtmauer mit Tor links
for y0, y1 in [(12, 172), (262, 455)]:
    o.append(linie([(8, y0), (22, y0), (22, y1), (8, y1)], True, '#cbb68b'))
    o += [linie([(8, y), (22, y)], breite=.8) for y in range(y0+14, y1-6, 15)]
o += [linie([(6, 262), (6, 160), (26, 160), (26, 262)], breite=2.2)]
o += wege(ORT, WEGE, {('karren', 'stall'): (50, 476)})
for x, y in [(46, 62), (72, 48), (300, 60), (330, 92), (312, 118), (340, 330), (50, 312), (68, 334), (238, 450), (338, 448), (96, 130), (240, 130)]:
    o.append(baum(x, y))
o += karren(*ORT['karren'])
# Marktplatz: zwei Buden mit gestreiftem Dach
x, y = ORT['markt']
o.append(f'<ellipse cx="{x}" cy="{y-6}" rx="46" ry="24" fill="#f8eecf" stroke="{T}" stroke-width="1.7"/>')
for bx, farbe in [(x-21, '#8c2f1b'), (x+21, '#5f7350')]:
    o += [linie([(bx-14, y+2), (bx-14, y-18), (bx+14, y-18), (bx+14, y+2)], breite=1.8), linie([(bx-14, y-6), (bx+14, y-6)], breite=2.4),
          linie([(bx-18, y-18), (bx-9, y-32), (bx+9, y-32), (bx+18, y-18)], True, HELL)] + [linie([(bx+d, y-30), (bx+d*1.6, y-20)], farbe=farbe, breite=3) for d in (-7, 0, 7)]
# Zollhaus: drei Wände, verrußt, mit Rauch
x, y = ORT['zoll']
o += [linie([(x-30, y), (x-30, y-40), (x-20, y-31), (x-12, y-44), (x-10, y-24), (x-10, y)], True, '#8a7763'),
      linie([(x-10, y), (x-10, y-20), (x+14, y-26), (x+14, y)], True, '#a08a78'),
      linie([(x+14, y), (x+14, y-36), (x+22, y-29), (x+31, y-42), (x+31, y)], True, '#8a7763'), fenster(x+18, y-20),
      f'<path d="M{x-2} {y-30}c-8-8 7-11-1-20s5-10 3-16M{x+9} {y-34}c-5-7 7-9 2-16" fill="none" stroke="{T}" stroke-width="1.3" stroke-linecap="round"/>']
# Schreibstube: Haus mit Leine voller Blätter
x, y = ORT['schreib']
o.append(haus(x, y, extra=linie([(x+27, y-26), (x+56, y-32)], breite=1) + linie([(x+56, y), (x+56, y-34)]) + ''.join(
    linie([(x+i, y-26-(i-27)/5), (x+i+8, y-27-(i-27)/5), (x+i+9, y-15-(i-27)/5), (x+i+1, y-14-(i-27)/5)], True, HELL, 1) for i in (31, 44))))
# Gasthaus mit Schild (Ochsenkopf)
x, y = ORT['gast']
o.append(haus(x, y, 60, 32, '#b8794f', fenster(x-22, y-24) + linie([(x-30, y-25), (x-44, y-25)]) + linie([(x-50, y-23), (x-37, y-23), (x-37, y-10), (x-50, y-10)], True, '#e6c877', 1.3)
              + linie([(x-48, y-21), (x-45, y-16), (x-42, y-16), (x-39, y-21)], breite=1.3)))
# Stall mit halber Tür und Eselsohren
x, y = ORT['stall']
o.append(haus(x, y, 58, 26, '#d1b254', linie([(x-8, y-12), (x+7, y-12)], breite=1.4) + linie([(x-5, y-12), (x-7, y-25), (x-2, y-17), (x+3, y-25), (x+3, y-12)], True, '#9a948a', 1.3)))
o += namen(ORT, {'karren': 'Karren', 'markt': 'Marktplatz', 'zoll': 'Zollhaus', 'schreib': 'Schreibstube', 'gast': 'Gasthaus', 'stall': 'Stall'})
print(''.join(o) + '</svg>')
