# Zeichnet die handgemachten Rahmen, Siegel und Risskanten nach spiel/bilder/stil/.
# Alles eigene Arbeit. Die Farben kommen aus spiel/css/runde.css (ganz oben).
# Nach einer Farbänderung neu bauen: python3 tools/rahmen.py
import math, pathlib, random, re

WURZEL = pathlib.Path(__file__).resolve().parent.parent / 'spiel'
ZIEL = WURZEL / 'bilder' / 'stil'
F = dict(re.findall(r'--([a-z-]+):(#[0-9a-fA-F]{3,8})', (WURZEL / 'css' / 'runde.css').read_text(encoding='utf-8')))
r = random.Random(11)


def svg(name, b, h, inhalt, mehr=''):
    ZIEL.mkdir(parents=True, exist_ok=True)
    (ZIEL / f'{name}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{b}" height="{h}" viewBox="0 0 {b} {h}"{mehr}>{inhalt}</svg>\n', encoding='utf-8')


def umriss(groesse, ecke, rand, wackel, schritt):
    """Ein Viereck mit zittriger Hand. An den Schnittstellen (ecke) liegt die Linie genau auf "rand",
    damit sich die Seitenstücke nahtlos aneinanderlegen (border-image-repeat: round)."""
    mitte = groesse - 2 * ecke
    n = max(1, round(mitte / schritt))
    ts = [rand + 2, ecke] + [ecke + mitte * i / n for i in range(1, n)] + [groesse - ecke, groesse - rand - 2]
    ab = [r.uniform(-wackel, wackel) if ecke < t < groesse - ecke else 0 for t in ts]

    def seite():
        a = [r.uniform(-wackel, wackel) if ecke < t < groesse - ecke else 0 for t in ts]
        return list(zip(ts, a if wackel else ab))

    oben = [(t, rand + a) for t, a in seite()]
    rechts = [(groesse - rand + a, t) for t, a in seite()]
    unten = [(t, groesse - rand + a) for t, a in reversed(seite())]
    links = [(rand + a, t) for t, a in reversed(seite())]
    return oben + rechts + unten + links


def pfad(p):
    """Weiche Linie durch alle Punkte, geschlossen."""
    m = lambda a, b: ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    s = 'M%.1f %.1f' % m(p[-1], p[0])
    for i, q in enumerate(p):
        s += 'Q%.1f %.1f %.1f %.1f' % (*q, *m(q, p[(i + 1) % len(p)]))
    return s + 'Z'


def linie(d, farbe, breite, deck=1.0, mehr=''):
    return f'<path d="{d}" fill="none" stroke="{farbe}" stroke-width="{breite}" stroke-opacity="{deck}" stroke-linejoin="round" stroke-linecap="round" {mehr}/>'


def flaeche(d, farbe, deck=1.0):
    return f'<path d="{d}" fill="{farbe}" fill-opacity="{deck}"/>'


def knopf(name, fuellung, strich, deck=1.0, innen=None):
    g, e = 120, 16
    d = pfad(umriss(g, e, 3, 1.1, 18))
    s = flaeche(d, fuellung, deck) + linie(d, strich, 1.7) + linie(pfad(umriss(g, e, 3.6, 1.3, 22)), strich, .8, .55)
    if innen:
        s += linie(pfad(umriss(g, e, 7, .9, 20)), innen, 1, .7)
    svg(name, g, g, s)


# Knöpfe
knopf('knopf', F['hell'], F['tinte'])
knopf('knopf-zweit', F['dunkel'], F['tinte'])
knopf('knopf-haupt', F['rot'], F['tinte'], innen=F['gold'])
knopf('knopf-an', F['tinte'], F['tinte'], innen=F['linie-dunkel'])
knopf('feld', F['feld'], F['tinte'])


def blatt(name, strich, breite):
    g, e = 200, 28
    d = pfad(umriss(g, e, 3, 1.2, 24))
    s = flaeche(d, F['hell'], .82) + linie(d, strich, breite) + linie(pfad(umriss(g, e, 7.5, 1, 24)), strich, .7, .5)
    # kleine Federschwünge in den Ecken
    for dreh in (0, 90, 180, 270):
        s += f'<g transform="rotate({dreh} 100 100)">' + linie('M9.500 20Q9 9.500 20 9.500', strich, 1.2, .8) + '<circle cx="12.500" cy="12.500" r="1.300" fill="%s"/></g>' % strich
    svg(name, g, g, s)


blatt('blatt', F['tinte'], 1.7)
blatt('blatt-ruf', F['rot'], 2.6)

# Notizzettel (Vorschläge und Entscheidungen): gestrichelt
g, e = 200, 20
d = pfad(umriss(g, e, 3, 1.2, 24))
svg('notiz', g, g, linie(d, F['tinte'], 1.4, .85, 'stroke-dasharray="7 5"'))
svg('notiz-voll', g, g, flaeche(d, F['hell']) + linie(d, F['tinte'], 1.8))

# Pergamentbogen für Nachrichten: eingerissene Kanten und angesengter Rand
g, e = 240, 30
d = pfad(umriss(g, e, 4, 2.2, 7))
s = f'<clipPath id="c"><path d="{d}"/></clipPath>' + flaeche(d, F['pergament']) + '<g clip-path="url(#c)">'
for breite, deck in ((34, .05), (24, .07), (15, .09), (8, .13), (3, .25)):
    s += linie(d, F['brief-rand'], breite, deck)
s += '</g>' + linie(d, F['brief-rand'], 1.1, .9)
svg('brief', g, g, s)


def kante(name, farbe, naht):
    """Gerissene Kante, nahtlos in der Breite: oben voll, unten ausgefranst."""
    b, h = 240, 12
    xs = list(range(0, b + 1, 6))
    ys = [6] + [r.uniform(3, 9.5) for _ in xs[2:]] + [6]
    zug = ' '.join(f'L{x} {y:.1f}' for x, y in zip(xs, ys))
    s = f'<path d="M0 0H{b}V6{" ".join(f"L{x} {y:.1f}" for x, y in reversed(list(zip(xs, ys))))}Z" fill="{farbe}"/>'
    s += linie('M0 6 ' + zug, naht, .8, .55)
    svg(name, b, h, s)


kante('kante', F['tinte'], F['linie-dunkel'])

# Tintenstrich unter Überschriften
svg('strich', 200, 10, f'<path d="M2 6.5C30 3 62 7.5 104 5.2S170 3.2 198 4.6C170 5.6 140 7 104 7.2S34 8.6 2 6.5Z" fill="{F["rot"]}"/>'
    f'<path d="M20 9q40-1.6 90-.8" fill="none" stroke="{F["tinte"]}" stroke-width=".7" stroke-linecap="round" opacity=".45"/>', ' preserveAspectRatio="none"')

# Zierleiste mit Raute in der Mitte (Startseite)
svg('zier', 260, 20, linie('M6 11C40 8 82 12 112 10M148 10c30 2 72-2 106 1', F['tinte'], 1.3)
    + linie('M112 10c-4-6-12-5-11 0s8 4 8 1M148 10c4-6 12-5 11 0s-8 4-8 1', F['tinte'], 1.1)
    + f'<path d="M130 3l8 7-8 7.500-8-7.200Z" fill="{F["rot"]}" stroke="{F["tinte"]}" stroke-width="1.2" stroke-linejoin="round"/>')

# Umriss im Wappen
svg('wappenrand', 46, 52, linie('M4 4.500Q23 3 42 4L41.500 31Q33 42 23 46.500Q13 42 4.500 31.500Z', F['gold'], 1.3, .85), ' preserveAspectRatio="none"')


def siegel(name, farbe, dunkel):
    p = [(32 + (29 + r.uniform(-2.6, 2.4)) * math.cos(i / 17 * math.tau), 32 + (29 + r.uniform(-2.6, 2.4)) * math.sin(i / 17 * math.tau)) for i in range(17)]
    ring = [(32 + (20 + r.uniform(-.8, .8)) * math.cos(i / 13 * math.tau), 32 + (20 + r.uniform(-.8, .8)) * math.sin(i / 13 * math.tau)) for i in range(13)]
    d = pfad(p)
    s = f'<path d="{d}" fill="{farbe}" stroke="{dunkel}" stroke-width="1.5"/>'
    s += linie(pfad(ring), dunkel, 3.5) + linie('M13 24Q18 12 30 9', F['weiss'], 2.2, .3) + linie('M50 44Q45 51 38 53', dunkel, 2, .8)
    svg(name, 64, 64, s)


siegel('siegel-rot', F['rot'], F['siegel-rot'])
siegel('siegel-gruen', F['gruen'], F['siegel-gruen'])
siegel('siegel-ocker', F['ocker'], F['siegel-ocker'])
print('Fertig:', ', '.join(sorted(p.name for p in ZIEL.glob('*.svg'))))
