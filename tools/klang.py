# Baut Musik, Kulissen und Geräusche nach spiel/klang/. Quellen und Lizenzen: spiel/QUELLEN.md
# Aufruf: python3 -I tools/klang.py ORDNER   (ORDNER enthält die entpackten npm-Pakete
#   samples1 = @minicut/music-samples-1, samples2 = @minicut/music-samples-2, fx = game-sound-effects)
# Die Stücke, die Laute und die Kulissen sind selbst geschrieben. Braucht numpy und ffmpeg.
import pathlib, re, subprocess, sys
import numpy as np

SR = 32000
QUELLE = pathlib.Path(sys.argv[1])
ZIEL = pathlib.Path(__file__).resolve().parent.parent / 'spiel' / 'klang'
ZIEL.mkdir(exist_ok=True)
zufall = np.random.default_rng(7)

def lies(pfad):
    roh = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(pfad), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(roh, np.float32).copy()

def schreib(name, ton, rate='80k', spitze=.89, lautheit=None):
    ton = ton - ton.mean()
    if lautheit:  # gleiche gefühlte Lautstärke, ohne zu übersteuern
        ton = np.tanh(ton * lautheit / (np.sqrt(np.mean(ton ** 2)) + 1e-9))
    ton = ton * min(1.0 if lautheit else 1e9, spitze / (np.abs(ton).max() + 1e-9))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-i', '-', '-b:a', rate, str(ZIEL / f'{name}.mp3')],
                   input=ton.astype(np.float32).tobytes(), check=True)

# --- Instrumente aus den Aufnahmen ---
STUFE = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}
def midi(name):
    n, o = re.match(r'([A-G]#?)(-?\d)', name).groups()
    return 12 * (int(o) + 1) + STUFE[n]

def instrument(ordner, muster, versatz):
    """versatz: VSCO zählt Oktaven bei manchen Instrumenten anders; gemessen wird an der Aufnahme selbst."""
    toene = {}
    for p in sorted(next(QUELLE.glob(f'samples*/**/{ordner}')).iterdir()):
        t = re.search(muster, p.name)
        if t: toene.setdefault(midi(t.group(1)) + versatz, p)
    return toene

def grundton(x):
    s = x[int(.3 * SR):int(.3 * SR) + 16384]
    s = s - s.mean()
    f = np.fft.rfft(s, 65536)
    k = np.fft.irfft(f * np.conj(f))[:SR // 40]
    start = np.argmax(k < 0)
    gipfel = k[start:].max()
    i = start + np.argmax(k[start:] > .85 * gipfel)
    while i + 1 < len(k) and k[i + 1] > k[i]: i += 1
    return 69 + 12 * np.log2(SR / i / 440)

def lade(ordner, muster):
    roh = instrument(ordner, muster, 0)
    # Oktavlage aus den Aufnahmen bestimmen: Median über mehrere Dateien
    probe = [round((grundton(lies(p)) - m) / 12) * 12 for m, p in list(roh.items())[1:6]]
    versatz = int(np.median(probe))
    print(ordner, 'Versatz', versatz)
    return {m + versatz: p for m, p in roh.items()}

GELADEN = {}
def note(inst, hoehe, dauer, laut=1.0, an=.08, aus=.35):
    basis = min(inst, key=lambda m: abs(m - hoehe))
    p = inst[basis]
    if p not in GELADEN:
        x = lies(p)
        x = x[max(0, np.argmax(np.abs(x) > .02 * np.abs(x).max()) - 50):]
        GELADEN[p] = x / (np.abs(x).max() + 1e-9)
    x = GELADEN[p]
    f = 2 ** ((hoehe - basis) / 12)
    n = min(int((dauer + aus) * SR), int((len(x) - 1) / f))
    y = np.interp(np.arange(n) * f, np.arange(len(x)), x)
    huelle = np.minimum(1, np.arange(n) / (an * SR + 1)) * np.minimum(1, (n - np.arange(n)) / (aus * SR))
    return y * huelle * laut

def laute(hoehe, dauer=1.6, laut=1.0):
    """Gezupfte Saite (Karplus-Strong), selbst erzeugt."""
    p = int(round(SR / (440 * 2 ** ((hoehe - 69) / 12))))
    puffer = zufall.uniform(-1, 1, p)
    puffer = (puffer + np.roll(puffer, 1)) / 2
    n = int(dauer * SR)
    y = np.empty(n)
    for i in range(0, n, p):
        y[i:i + p] = puffer[:n - i]
        puffer = .996 * (.5 * puffer + .5 * np.roll(puffer, -1))
    return y * np.minimum(1, (n - np.arange(n)) / (.1 * SR)) * laut

def schleife(laenge, ereignisse, hall=.25):
    """Legt Töne auf eine Spur. Alles, was hinten übersteht, klingt vorne weiter: so hat die Schleife keine Naht."""
    n = int(laenge * SR)
    spur = np.zeros(n)
    for wann, ton in ereignisse:
        i = int(wann * SR) % n
        while len(ton):
            teil = ton[:n - i]
            spur[i:i + len(teil)] += teil
            ton, i = ton[len(teil):], 0
    if hall:
        t = np.arange(int(1.8 * SR)) / SR
        raum = zufall.standard_normal(len(t)) * np.exp(-t * 3.4) * np.minimum(1, t / .02)
        raum /= np.sqrt(np.sum(raum ** 2))
        nass = np.fft.irfft(np.fft.rfft(spur) * np.fft.rfft(raum, n), n)
        spur = spur + hall * nass
    return spur

m = lambda *namen: [midi(x) for x in namen]

def musik():
    cello = lade('Cello Section/susvib', r'susvib_([A-G]#?\d)_v1')
    kurz = lade('Cello Section/spic', r'spic_([A-G]#?\d)_v2_RR1')
    geige = lade('Violin Section/susVib', r'susVib_([A-G]#?\d)_v1')
    horn = lade('F Horn/sus', r'sus_([A-G]#?\d)_v2')
    posaune = lade('Tenor Trombone/sus', r'sus_([A-G]#?\d)_v2')
    pauken = sorted(next(QUELLE.glob('samples*/**/Timpani')).glob('*rr1*.wav'))
    def pauke(i, laut=1.0):
        x = lies(pauken[i])[:int(2.5 * SR)]
        return x / np.abs(x).max() * laut * np.minimum(1, (len(x) - np.arange(len(x))) / (.4 * SR))

    # Unterwegs: gemächlich im Dreiertakt, Laute über liegendem Cello (d-Moll, dorisch)
    s = .42; takt = 6 * s; e = []
    akkorde = [('D3', 'A3', 'D4', 'F4'), ('C3', 'G3', 'C4', 'E4'), ('D3', 'A3', 'D4', 'F4'), ('G2', 'D3', 'B3', 'D4'),
               ('F3', 'C4', 'F4', 'A4'), ('C3', 'G3', 'C4', 'E4'), ('A2', 'E3', 'A3', 'C4'), ('D3', 'A3', 'D4', 'F4')] * 2
    weise = ['A4 - D5 C5 B4 A4', 'G4 - E4 G4 - -', 'A4 - F4 A4 D5 -', 'B4 - G4 D5 - -',
             'C5 - A4 F4 - A4', 'G4 - C5 E5 D5 C5', 'B4 - A4 E4 - G4', 'D4 - - - - -']
    for i, a in enumerate(akkorde):
        e.append((i * takt, note(cello, midi(a[0]), takt, .3, an=.5, aus=.7)))
        for j, k in enumerate([0, 1, 2, 3, 2, 1]):
            e.append((i * takt + j * s, laute(midi(a[k]), 1.6, .34 if j % 3 == 0 else .22)))
        if i >= 8:
            for j, w in enumerate(weise[i - 8].split()):
                if w != '-': e.append((i * takt + j * s, laute(midi(w), 2.2, .55)))
    schreib('unterwegs', schleife(len(akkorde) * takt, e, .2), lautheit=.13)

    # Am Hof: viel Blech und Pauke, etwas zu feierlich
    s = .6; takt = 4 * s; e = []
    stufen = [('C3', 'C4 E4 G4'), ('F2', 'C4 F4 A4'), ('G2', 'B3 D4 G4'), ('C3', 'C4 E4 G4'),
              ('A2', 'C4 E4 A4'), ('F2', 'C4 F4 A4'), ('G2', 'D4 G4 B4'), ('C3', 'E4 G4 C5')] * 2
    fanfare = ['G4:1 G4:.5 G4:.5 C5:2', 'A4:1.5 F4:.5 A4:2', 'B4:1 B4:.5 B4:.5 D5:2', 'C5:3 -:1',
               'E5:1 D5:1 C5:1 A4:1', 'C5:1.5 A4:.5 C5:2', 'D5:1 D5:.5 D5:.5 G5:2', 'C5:4']
    for i, (bass, akkord) in enumerate(stufen):
        e.append((i * takt, note(posaune, midi(bass), takt * .9, .34, an=.06)))
        for k in akkord.split(): e.append((i * takt, note(horn, midi(k) - 12, takt * .9, .17, an=.15)))
        e.append((i * takt, pauke(i % 2, .4)))
        e.append((i * takt + 2 * s, pauke(2, .24)))
        if i % 4 == 3:
            for j in range(4): e.append((i * takt + (3 + j / 4) * s, pauke(2, .14 + .06 * j)))
        t = i * takt
        for teil in fanfare[i % 8].split():
            k, d = teil.split(':'); d = float(d) * s
            if k != '-' and i >= 4: e.append((t, note(horn, midi(k), d * .92, .42, an=.04, aus=.2)))
            t += d
    schreib('hof', schleife(len(stufen) * takt, e, .3), lautheit=.13)

    # Gefahr: pochende Celli, ferne Pauke, hohe Geigen
    s = .25; takt = 8 * s; e = []
    for i in range(20):
        grund = midi(['D2', 'D2', 'D#2', 'D2', 'A#1'][i % 5])
        for j, sprung in enumerate([0, 0, 12, 0, 0, 7, 0, 1]):
            e.append((i * takt + j * s, note(kurz, grund + sprung, .3, .5 if j in (0, 3, 6) else .28, an=.005, aus=.15)))
        if i % 2 == 0: e.append((i * takt, pauke(0, .5)))
        if i % 5 == 4: e += [(i * takt + 6 * s, pauke(2, .3)), (i * takt + 7 * s, pauke(2, .4))]
        if i % 5 == 0 and i:
            for k in m('D4', 'D#4') if i % 10 else m('A4', 'A#4'): e.append((i * takt, note(geige, k, 4 * takt, .12, an=2.5, aus=2)))
    schreib('gefahr', schleife(20 * takt, e, .25), lautheit=.13)

    # Nachtruhe: leise Flächen und einzelne Lautentöne
    takt = 4.8; e = []
    flaechen = [('A2', 'C4', 'E4'), ('F2', 'A3', 'C4'), ('C3', 'G3', 'E4'), ('G2', 'B3', 'D4'),
                ('A2', 'C4', 'E4'), ('D3', 'A3', 'F4'), ('E3', 'B3', 'G4'), ('A2', 'A3', 'E4')]
    perlen = ['E5 - C5 -', 'C5 A4 - -', 'G4 - E5 D5', 'D5 - - B4', 'C5 - E5 A5', 'F5 E5 D5 -', 'B4 - G4 -', 'A4 - - -']
    for i, a in enumerate(flaechen):
        e.append((i * takt, note(cello, midi(a[0]), takt, .28, an=1.2, aus=1.5)))
        for k in a[1:]: e.append((i * takt, note(geige, midi(k), takt, .14, an=1.8, aus=1.8)))
        for j, w in enumerate(perlen[i].split()):
            if w != '-': e.append((i * takt + j * takt / 4, laute(midi(w), 3.2, .22)))
    schreib('ruhe', schleife(len(flaechen) * takt, e, .45), lautheit=.1)

# --- Kulissen: Rauschen und kleine Laute, alles selbst erzeugt ---
def rauschen(n, von, bis):
    """Rauschen, auf ein Band begrenzt. Über FFT gefiltert, deshalb nahtlos in der Schleife."""
    f = np.fft.rfftfreq(n, 1 / SR)
    form = 1 / (1 + (von / (f + 1e-3)) ** 4) / (1 + (f / bis) ** 4)
    x = np.fft.irfft(np.fft.rfft(zufall.standard_normal(n)) * form, n)
    return x / (np.abs(x).std() + 1e-9)

def welle(n, mal, lage=0.0):
    return np.sin(2 * np.pi * (mal * np.arange(n) / n + lage))

def klick(dauer, von, bis, abfall):
    n = int(dauer * SR)
    return rauschen(n, von, bis) * np.exp(-np.arange(n) / SR * abfall)

def kulissen():
    laenge = 24; n = laenge * SR
    regen = rauschen(n, 900, 7000) * .5 + rauschen(n, 120, 900) * .3
    regen = regen * (1 + .12 * welle(n, 3) + .08 * welle(n, 7, .3))
    tropfen = [(zufall.uniform(0, laenge), klick(.03, 1500, 6000, 160) * zufall.uniform(.2, 1.1)) for _ in range(700)]
    schreib('regen', regen + schleife(laenge, tropfen, 0), '64k', lautheit=.1)

    wind = rauschen(n, 90, 450) * (1 + .55 * welle(n, 2) + .25 * welle(n, 5, .2))
    pfeifen = rauschen(n, 620, 760) * np.clip(welle(n, 3, .6) + .2 * welle(n, 11), 0, None) ** 2
    schreib('wind', wind + pfeifen * .35, '64k', lautheit=.12)

    glut = rauschen(n, 60, 500) * .45 * (1 + .25 * welle(n, 9) + .2 * welle(n, 23, .4))
    knacken = [(zufall.uniform(0, laenge), klick(.05, 900, 5000, zufall.uniform(90, 400)) * zufall.pareto(2.2) * 1.2) for _ in range(260)]
    schreib('feuer', glut + schleife(laenge, knacken, .05), '64k', lautheit=.1)

    luft = rauschen(n, 80, 600) * .12
    def grille(hoehe, puls, laut):
        t = np.arange(int(.32 * SR)) / SR
        return np.sin(2 * np.pi * hoehe * t) * np.clip(np.sin(2 * np.pi * puls * t), 0, None) ** 2 * np.sin(np.pi * t / t[-1]) * laut
    rufe = []
    for hoehe, puls, laut, abstand in [(4300, 34, .5, .75), (3900, 30, .25, 1.05), (4800, 38, .15, 1.4)]:
        t = zufall.uniform(0, 1)
        while t < laenge: rufe.append((t, grille(hoehe, puls, laut))); t += abstand * zufall.uniform(.9, 1.3)
    def kauz(d, hoehe):
        t = np.arange(int(d * SR)) / SR
        return np.sin(2 * np.pi * np.cumsum(hoehe * (1 + .012 * np.sin(2 * np.pi * 6 * t))) / SR) * np.sin(np.pi * t / d) ** .6 * .5
    for start in (5.0, 17.5): rufe += [(start, kauz(.5, 390)), (start + 1.0, kauz(.2, 370)), (start + 1.3, kauz(.7, 380))]
    schreib('nacht', luft + schleife(laenge, rufe, .3), '64k', lautheit=.07)

# --- Einzelne Geräusche: Aufnahmen von Kenney (CC0), hier nur zusammengesetzt ---
def fx(name):
    x = lies(next(QUELLE.glob(f'fx/**/public/sounds/{name}.mp3')))
    return x / (np.abs(x).max() + 1e-9)

def folge(*teile):
    """teile: (Zeitpunkt in Sekunden, Aufnahme, Lautstärke)"""
    n = max(int(w * SR) + len(fx(a)) for w, a, _ in teile)
    y = np.zeros(n)
    for w, a, laut in teile:
        x = fx(a); i = int(w * SR); y[i:i + len(x)] += x * laut
    return y

def geraeusche():
    r, c, i = 'rpg-audio/', 'casino-audio/', 'impact-sounds/'
    stuecke = {
        'wuerfel': folge((0, c + 'dice-shake-1', .8), (.55, c + 'dice-throw-1', 1)),
        'muenzen': folge((0, r + 'handleCoins', 1), (.45, r + 'handleCoins2', .8)),
        'tuer': folge((0, r + 'metalLatch', .5), (.2, r + 'creak1', 1), (.8, r + 'doorOpen_1', .8)),
        'klopfen': folge((0, i + 'impactWood_heavy_000', 1), (.33, i + 'impactWood_heavy_001', .85), (.66, i + 'impactWood_heavy_002', 1)),
        'schritte': folge(*[(.42 * k, r + f'footstep0{k}', .7 + .3 * (k % 2)) for k in range(6)]),
        'klinge': folge((0, r + 'drawKnife2', 1), (.55, i + 'impactMetal_heavy_000', .9), (.8, i + 'impactMetal_medium_002', .6)),
        'glocke': folge((0, i + 'impactBell_heavy_000', 1), (1.1, i + 'impactBell_heavy_000', .85), (2.2, i + 'impactBell_heavy_000', .75)),
        'buch': folge((0, r + 'bookOpen', 1), (.6, r + 'bookFlip2', .8)),
    }
    for name, ton in stuecke.items():
        schreib(name, ton, '64k')

geraeusche()
kulissen()
musik()
