# Zeichnet die Karte der Alten Mühle: python3 tools/muehle.py > spiel/bilder/muehle.svg
from stift import T, HELL, baum, blatt, haus, karren, linie, namen, wege

ORT = {'karren': (64, 394), 'hof': (192, 270), 'stube': (282, 130), 'quelle': (84, 176), 'lager': (268, 398)}
WEGE = [('karren', 'hof'), ('karren', 'quelle'), ('quelle', 'lager'), ('hof', 'stube'), ('hof', 'lager'), ('lager', 'stube')]
o = blatt('Karte der Alten Mühle. Vom Karren führt ein Weg zum Mühlhof und einer zur Quelle. Vom Mühlhof geht es zur Mahlstube und ins Lager. Ein Pfad verbindet Quelle und Lager, eine Leiter Lager und Mahlstube.')

# Mühlbach von der Quelle nach oben
bach = 'M84 158C92 118 140 96 172 70S210 30 214 3'
o += [f'<path d="{bach}" fill="none" stroke="{T}" stroke-width="17"/>', f'<path d="{bach}" fill="none" stroke="#a9c4bd" stroke-width="13"/>',
      f'<path d="{bach}" fill="none" stroke="#f3f3e2" stroke-width="1.2" stroke-dasharray="12 10"/>']
o += wege(ORT, WEGE, {('quelle', 'lager'): (132, 330), ('lager', 'stube'): (356, 270)})
for x, y in [(30, 60), (52, 76), (70, 48), (24, 284), (42, 304), (120, 450), (150, 440), (338, 452), (330, 52), (306, 36), (136, 172), (28, 240), (182, 420)]:
    o.append(baum(x, y))
o += karren(*ORT['karren'])
# Mühlhof: Zaun, Hocker und Rüben
x, y = ORT['hof']
o.append(f'<ellipse cx="{x}" cy="{y-6}" rx="44" ry="23" fill="#f8eecf" stroke="{T}" stroke-width="1.7"/>')
o += [linie([(x-30+i*12, y-14), (x-30+i*12, y-30)], breite=2) for i in range(6)] + [linie([(x-32, y-24), (x+32, y-24)])]
o += [linie([(x-12, y), (x-10, y-9), (x+8, y-9), (x+10, y)], breite=2)]
o += [f'<circle cx="{x+dx}" cy="{y-3}" r="4.5" fill="#b5707a" stroke="{T}" stroke-width="1.3"/>' for dx in (18, 28)]
# Mahlstube: Haus mit Mühlrad
x, y = ORT['stube']
rad = f'<circle cx="{x-38}" cy="{y-18}" r="19" fill="#b98d53" stroke="{T}" stroke-width="2"/><circle cx="{x-38}" cy="{y-18}" r="5" fill="{HELL}" stroke="{T}" stroke-width="1.5"/>'
rad += ''.join(linie([(x-38-dx, y-18-dy), (x-38+dx, y-18+dy)], breite=1.3) for dx, dy in ((19, 0), (0, 19), (13, 13), (13, -13)))
o.append(haus(x, y, 58, 40, '#8a7763', rad))
# Quelle: Wasserloch mit Steinen
x, y = ORT['quelle']
o += [f'<ellipse cx="{x}" cy="{y-10}" rx="30" ry="17" fill="#7fa39c" stroke="{T}" stroke-width="1.8"/>',
      f'<path d="M{x-14} {y-12}q7-5 14 0t14 0M{x-8} {y-5}q5-4 10 0t10 0" fill="none" stroke="#f3f3e2" stroke-width="1.4"/>']
o += [f'<ellipse cx="{x+dx}" cy="{y+dy}" rx="9" ry="6" fill="#cbb68b" stroke="{T}" stroke-width="1.5"/>' for dx, dy in ((-30, -4), (29, -2), (-20, 5))]
# Lager: Fässer und Sack
x, y = ORT['lager']
for dx in (-22, 2):
    o += [linie([(x+dx, y), (x+dx-4, y-17), (x+dx, y-32), (x+dx+19, y-32), (x+dx+23, y-17), (x+dx+19, y)], True, '#b98d53'),
          linie([(x+dx-3, y-10), (x+dx+22, y-10)], breite=1.3), linie([(x+dx-3, y-23), (x+dx+22, y-23)], breite=1.3)]
o.append(linie([(x+28, y), (x+31, y-14), (x+37, y-19), (x+34, y-24), (x+44, y-24), (x+41, y-19), (x+48, y-13), (x+50, y)], True, '#cdb887', 1.4))
o += namen(ORT, {'karren': 'Karren', 'hof': 'Mühlhof', 'stube': 'Mahlstube', 'quelle': 'Quelle', 'lager': 'Lager'})
print(''.join(o) + '</svg>')
