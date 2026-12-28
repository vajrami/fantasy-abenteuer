# Gemeinsame Zeichen-Helfer für die Dorfkarten (Tinte auf Pergament).
# Farben, Häuser, Wege und Schrift der Karten stehen nur hier.
import random
random.seed(7)
T, HELL = '#2b2118', '#faf1d8'
w = lambda v, s=1.6: round(v + random.uniform(-s, s), 1)

def linie(punkte, zu=False, fuell='none', breite=1.7, farbe=T, mehr=''):
    d = f'M{w(punkte[0][0])} {w(punkte[0][1])}'
    for (ax, ay), (bx, by) in zip(punkte, punkte[1:] + (punkte[:1] if zu else [])):
        d += f'Q{w((ax+bx)/2, 2)} {w((ay+by)/2, 2)} {w(bx, .8)} {w(by, .8)}'
    return f'<path d="{d}" fill="{fuell}" stroke="{farbe}" stroke-width="{breite}" stroke-linecap="round" stroke-linejoin="round" {mehr}/>'

def schraffur(x, y, b, h, n=6):
    return ''.join(linie([(x + i*b/n, y), (x + i*b/n - 5, y + h)], breite=.8) for i in range(1, n))

def haus(x, y, b=52, h=30, dach='#c9a26a', extra=''):
    s = linie([(x-b/2, y), (x-b/2, y-h), (x+b/2, y-h), (x+b/2, y)], True, HELL)
    s += linie([(x-b/2-6, y-h), (x-b/4, y-h-22), (x+b/4+4, y-h-22), (x+b/2+6, y-h)], True, dach)
    s += schraffur(x-b/4, y-h-20, b/2, 17)
    s += linie([(x-6, y), (x-6, y-17), (x+5, y-17), (x+5, y)], True, '#8a6a42')
    s += linie([(x+b/4-3, y-h+8), (x+b/4+6, y-h+8), (x+b/4+6, y-h+17), (x+b/4-3, y-h+17)], True, '#e6c877', 1.2)
    return s + extra

def baum(x, y):
    return linie([(x, y), (x, y-10)], breite=2) + linie([(x-9, y-9), (x-6, y-24), (x+5, y-26), (x+10, y-12)], True, '#8d9a5c', 1.3)

def blatt(beschreibung):
    return [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 470" role="img" aria-label="{beschreibung}">',
            f'<rect x="2" y="2" width="356" height="466" rx="8" fill="#ecdcb2" stroke="{T}" stroke-width="2"/>']

# knick: eigener Biegepunkt je Weg, z. B. {('a', 'b'): (x, y)}
def wege(orte, paare, knick={}):
    o = []
    for a, b in paare:
        (ax, ay), (bx, by) = orte[a], orte[b]
        mx, my = knick.get((a, b), ((ax+bx)/2 + (by-ay)*.12, (ay+by)/2 - (bx-ax)*.1))
        d = f'M{ax} {ay-6}Q{mx:.0f} {my:.0f} {bx} {by-6}'
        o += [f'<path d="{d}" fill="none" stroke="{T}" stroke-width="13" stroke-linecap="round"/>', f'<path d="{d}" fill="none" stroke="#f8eecf" stroke-width="10" stroke-linecap="round"/>',
              f'<path d="{d}" fill="none" stroke="#a48a5b" stroke-width="1.2" stroke-dasharray="3 8"/>']
    return o

def karren(x, y):
    o = [linie([(x-24, y-22), (x+22, y-22), (x+17, y-6), (x-19, y-6)], True, '#b98d53'), linie([(x+20, y-17), (x+38, y-9)], breite=2.4)]
    o += [f'<circle cx="{x+dx}" cy="{y-1}" r="8" fill="{HELL}" stroke="{T}" stroke-width="1.8"/><path d="M{x+dx-7} {y-1}h14M{x+dx} {y-8}v14" stroke="{T}"/>' for dx in (-11, 9)]
    return o + [linie([(x-4, y-22), (x-4, y-50)], breite=1.8), linie([(x-4, y-50), (x+19, y-46), (x+13, y-40), (x+19, y-33), (x-4, y-34)], True, '#8c2f1b')]

def namen(orte, texte):
    return [f'<text x="{orte[k][0]}" y="{orte[k][1]+29}" text-anchor="middle" font-family="\'IM Fell English SC\',Georgia,serif" font-size="18" fill="{T}" stroke="#f8eecf" stroke-width="5" stroke-linejoin="round" paint-order="stroke">{name}</text>'
            for k, name in texte.items()]
