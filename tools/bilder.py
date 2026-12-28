# Baut die Stimmungsbilder spiel/bilder/szene-*.svg: eigene Hügel und Himmel,
# darauf freie Symbole von game-icons.net (CC BY 3.0, siehe spiel/QUELLEN.md).
# Aufruf: python3 -I tools/bilder.py PFAD/icons.json   (aus dem npm-Paket @iconify-json/game-icons)
import json, pathlib, random, sys

ZIEL = pathlib.Path(__file__).resolve().parent.parent / 'spiel' / 'bilder'
ICONS = json.load(open(sys.argv[1], encoding='utf-8'))
TINTE, PAPIER, ROT = '#2b2118', '#f1e4c3', '#8c2f1b'
r = random.Random(3)

def icon(name, x, boden, hoehe, farbe=TINTE, deck=1.0):
    """Stellt ein Symbol mit der Unterkante auf "boden", mittig bei x. Der Papierrand hebt es vom Dahinter ab."""
    s = hoehe / ICONS.get('height', 512)
    koerper = ICONS['icons'][name]['body'].replace('currentColor', farbe)
    return (f'<g transform="translate({x - 256 * s:.1f} {boden - hoehe:.1f}) scale({s:.4f})" opacity="{deck}" '
            f'stroke="{PAPIER}" stroke-width="{2.4 / s:.0f}" paint-order="stroke">{koerper}</g>')

def strich(punkte, breite=1.6, deck=1.0, farbe=TINTE, fuell='none'):
    j = lambda v: v + r.uniform(-1.2, 1.2)
    d = f'M{punkte[0][0]} {punkte[0][1]}'
    for (ax, ay), (bx, by) in zip(punkte, punkte[1:]):
        d += f'Q{j((ax + bx) / 2):.1f} {j((ay + by) / 2):.1f} {bx} {by}'
    return f'<path d="{d}" fill="{fuell}" stroke="{farbe}" stroke-width="{breite}" stroke-linecap="round" stroke-linejoin="round" opacity="{deck}"/>'

def huegel(hoehen, deck, fuell=PAPIER):
    """Eine Hügelkette quer durch das Bild, unten mit ein paar Schraffuren."""
    schritt = 360 / (len(hoehen) - 1)
    p = [(round(i * schritt), y) for i, y in enumerate(hoehen)]
    d = f'M0 {p[0][1]}' + ''.join(f'C{ax + schritt / 2:.0f} {ay} {bx - schritt / 2:.0f} {by} {bx} {by}' for (ax, ay), (bx, by) in zip(p, p[1:]))
    s = f'<path d="{d}V160H0Z" fill="{fuell}" stroke="none"/><path d="{d}" fill="none" stroke="{TINTE}" stroke-width="1.6" stroke-linecap="round" opacity="{deck}"/>'
    for x, y in p[:-1]:
        s += ''.join(strich([(x + 18 + 6 * k, y + 7), (x + 13 + 6 * k, y + 15)], .8, deck * .7) for k in range(4))
    return s

def wolke(x, y, b):
    return strich([(x, y), (x + b * .2, y - 8), (x + b * .45, y - 3), (x + b * .65, y - 11), (x + b * .85, y - 2), (x + b, y)], 1.2, .55)

def vogel(x, y):
    return strich([(x, y), (x + 4, y - 3), (x + 7, y)], 1.1, .7) + strich([(x + 7, y), (x + 10, y - 3), (x + 14, y)], 1.1, .7)

def szene(name, beschreibung, *teile):
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 160" role="img" aria-label="{beschreibung}">'
           + ''.join(teile) + '</svg>')
    (ZIEL / f'szene-{name}.svg').write_text(svg + '\n', encoding='utf-8')

szene('burg', 'Eine Burg auf einem Hügel',
      wolke(30, 40, 70), wolke(262, 30, 60), vogel(96, 52), vogel(116, 44), vogel(266, 62),
      huegel([124, 100, 118, 96, 122], .45),
      icon('stone-tower', 132, 128, 70), icon('stone-tower', 228, 128, 70), icon('white-tower', 180, 126, 108),
      huegel([142, 138, 126, 140, 132], 1),
      icon('pine-tree', 46, 150, 46), icon('pine-tree', 74, 152, 32), icon('pine-tree', 306, 148, 40), icon('pine-tree', 330, 152, 54))

szene('unterfurt', 'Ein Dorf mit Brunnen zwischen Hügeln',
      wolke(40, 34, 64), wolke(236, 44, 80), vogel(176, 30), vogel(196, 40),
      huegel([98, 74, 102, 82, 96], .45),
      icon('windmill', 316, 108, 66, deck=.85),
      huegel([122, 112, 120, 108, 124], .7),
      icon('house', 96, 134, 52), icon('house', 140, 130, 42), icon('house', 228, 136, 60),
      huegel([148, 142, 146, 140, 150], 1),
      icon('well', 176, 154, 36), icon('oak', 38, 152, 60), icon('pine-tree', 290, 152, 44), icon('old-wagon', 332, 154, 28))

szene('kesselbach', 'Ein Städtchen mit Turm und Brücke',
      wolke(24, 46, 76), wolke(270, 34, 58), vogel(120, 34), vogel(246, 58), vogel(262, 50),
      huegel([92, 104, 78, 100, 84], .45),
      huegel([120, 114, 116, 112, 122], .7),
      icon('white-tower', 180, 132, 104), icon('house', 116, 134, 56), icon('house', 242, 132, 52), icon('house', 286, 136, 44),
      huegel([144, 140, 138, 142, 140], 1),
      icon('bridge', 62, 154, 46), icon('oak', 340, 154, 44),
      strich([(8, 154), (30, 151), (52, 155), (74, 151), (96, 154), (122, 152)], 1.3, .8))

szene('muehle', 'Eine alte Mühle am Waldrand bei Nacht',
      f'<path d="M292 18a19 19 0 1 0 17 30a15 15 0 1 1 -17 -30z" fill="none" stroke="{TINTE}" stroke-width="1.6"/>',
      *[strich([(x - 3, y), (x + 3, y)], 1, .8) + strich([(x, y - 3), (x, y + 3)], 1, .8) for x, y in ((34, 26), (92, 46), (150, 18), (240, 36), (336, 70))],
      huegel([104, 92, 108, 90, 100], .45),
      *[icon('pine-tree', x, 118, h, deck=.65) for x, h in ((24, 52), (52, 66), (80, 46), (268, 48), (296, 68), (324, 50))],
      huegel([128, 118, 122, 120, 130], .8),
      icon('water-mill', 170, 142, 104),
      huegel([150, 144, 150, 142, 148], 1),
      icon('pine-tree', 30, 156, 62), icon('pine-tree', 334, 154, 70), icon('campfire', 270, 154, 34, ROT), icon('owl', 76, 154, 30))
