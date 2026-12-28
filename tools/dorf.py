# Zeichnet die Dorfkarte von Unterfurt: python3 tools/dorf.py > spiel/bilder/unterfurt.svg
from stift import T, HELL, baum, blatt, haus, karren, linie, namen, wege

ORT = {'karren': (62, 268), 'platz': (180, 262), 'back': (112, 128), 'damm': (268, 112), 'schmiede': (296, 240), 'wirt': (140, 400), 'korn': (290, 372)}
WEGE = [('karren', 'platz'), ('platz', 'back'), ('back', 'damm'), ('platz', 'schmiede'), ('platz', 'wirt'), ('schmiede', 'korn'), ('wirt', 'korn')]
o = blatt('Karte von Unterfurt. Vom Karren führt ein Weg zum Dorfplatz. Vom Dorfplatz geht es zur Backstube, zur Schmiede und zum Wirtshaus. Die Backstube liegt am Weg zum Damm. Schmiede und Wirtshaus sind mit dem Kornspeicher verbunden.')
# Fluss
fluss = 'M196 3C214 30 238 44 268 62S332 96 357 128'
o += [f'<path d="{fluss}" fill="none" stroke="{T}" stroke-width="31"/>', f'<path d="{fluss}" fill="none" stroke="#a9c4bd" stroke-width="27"/>',
      f'<path d="{fluss}" fill="none" stroke="#f3f3e2" stroke-width="1.3" stroke-dasharray="16 11"/>',
      f'<path d="{fluss}" transform="translate(3 -7)" fill="none" stroke="{T}" stroke-width=".7" stroke-dasharray="9 21"/>']
o += wege(ORT, WEGE)
for x, y in [(30, 60), (48, 78), (62, 50), (24, 98), (330, 190), (338, 300), (30, 350), (52, 372), (28, 392), (212, 330), (224, 344), (232, 190), (156, 60), (330, 440), (205, 445)]:
    o.append(baum(x, y))
o += karren(*ORT['karren'])
# Dorfplatz: Brunnen und Glocke
x, y = ORT['platz']
o += [f'<ellipse cx="{x}" cy="{y-6}" rx="44" ry="23" fill="#f8eecf" stroke="{T}" stroke-width="1.7"/>',
      f'<path d="M{x-29} {y-8}v9c4 5 20 5 24 0v-9" fill="#cbb68b" stroke="{T}" stroke-width="1.6"/><ellipse cx="{x-17}" cy="{y-8}" rx="12" ry="5" fill="#7fa39c" stroke="{T}" stroke-width="1.6"/>',
      linie([(x+10, y+3), (x+10, y-34), (x+32, y-34), (x+32, y+3)], breite=2.2), linie([(x+5, y-33), (x+21, y-46), (x+37, y-33)], True, '#c9a26a'),
      f'<path d="M{x+14} {y-15}c4-3 2-13 7-14 5 1 3 11 7 14z" fill="#d6a83c" stroke="{T}" stroke-width="1.5"/>']
# Häuser
x, y = ORT['back']; o.append(haus(x, y, extra=linie([(x+13, y-51), (x+13, y-66), (x+22, y-66), (x+22, y-49)], True, '#b98d53')))
x, y = ORT['schmiede']; o.append(haus(x, y, 54, 30, '#a08a78', linie([(x-19, y-51), (x-19, y-70), (x-8, y-70), (x-8, y-52)], True, '#8a7763') + f'<path d="M{x-13} {y-75}c-7-7 6-9 0-17M{x-6} {y-79}c-4-6 6-8 2-13" fill="none" stroke="{T}" stroke-width="1.2" stroke-linecap="round"/>'))
x, y = ORT['wirt']; o.append(haus(x, y, 60, 32, '#b8794f', linie([(x-30, y-25), (x-44, y-25)]) + linie([(x-49, y-23), (x-38, y-23), (x-38, y-11), (x-49, y-11)], True, '#e6c877', 1.3)))
x, y = ORT['korn']; o.append(haus(x, y, 66, 42, '#d1b254', linie([(x-24, y-2), (x-24, y-14), (x-14, y-14), (x-13, y-2)], True, '#cdb887', 1.3) + linie([(x-28, y-30), (x+4, y-30)], breite=1)))
# Damm
x, y = ORT['damm']
o += [linie([(x-20, y+2), (x+14, y-58), (x+27, y-51), (x-5, y+8)], True, '#b98d53', 2)] + [linie([(x-14+i*8, y-8-i*14), (x+1+i*8, y-1-i*14)], breite=1.4) for i in range(4)]
o += namen(ORT, {'karren': 'Karren', 'platz': 'Dorfplatz', 'back': 'Backstube', 'damm': 'Damm', 'schmiede': 'Schmiede', 'wirt': 'Wirtshaus', 'korn': 'Kornspeicher'})
print(''.join(o) + '</svg>')
