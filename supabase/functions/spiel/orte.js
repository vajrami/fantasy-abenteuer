// Die Orte jeder Dorfkarte: Namen, Plätze und Wege. Nichts davon ist geheim, es steht auf der Karte.
// Die Zahlen müssen zu den Zeichnungen in tools/*.py passen (ein Test prüft das).
export const MASS = { breite: 360, hoehe: 470 };

const karte = (start, orte, wege) => ({ start, orte, wege: wege.split(' ').map((w) => w.split('-')) });

export const KARTEN = {
  'unterfurt.svg': karte('karren', {
    karren: ['Karren', 62, 268], platz: ['Dorfplatz', 180, 262], back: ['Backstube', 112, 128], damm: ['Damm', 268, 112],
    schmiede: ['Schmiede', 296, 240], wirt: ['Wirtshaus', 140, 400], korn: ['Kornspeicher', 290, 372],
  }, 'karren-platz platz-back back-damm platz-schmiede platz-wirt schmiede-korn wirt-korn'),
  'kesselbach.svg': karte('karren', {
    karren: ['Karren', 62, 232], markt: ['Marktplatz', 178, 218], zoll: ['Zollhaus', 178, 92], schreib: ['Schreibstube', 178, 338],
    gast: ['Gasthaus', 296, 224], stall: ['Stall', 292, 414],
  }, 'karren-markt markt-zoll markt-schreib markt-gast gast-stall karren-stall'),
  'muehle.svg': karte('karren', {
    karren: ['Karren', 64, 394], hof: ['Mühlhof', 192, 270], stube: ['Mahlstube', 282, 130], quelle: ['Quelle', 84, 176], lager: ['Lager', 268, 398],
  }, 'karren-hof karren-quelle quelle-lager hof-stube hof-lager lager-stube'),
};

export const nachbarn = (k, ort) => k.wege.filter((w) => w.includes(ort)).map(([a, b]) => (a === ort ? b : a));
// Platz auf dem Spielfeld in Tausendsteln, etwas über dem Namen des Ortes.
export const punkt = (k, ort) => {
  const [, x, y] = k.orte[ort];
  return { x: Math.round((x / MASS.breite) * 1000), y: Math.round(((y - 8) / MASS.hoehe) * 1000) };
};
export const naechsterOrt = (k, x, y) => Object.keys(k.orte)
  .map((id) => { const p = punkt(k, id); return [Math.hypot((p.x - x) * MASS.breite, (p.y - y) * MASS.hoehe), id]; })
  .sort((a, b) => a[0] - b[0])[0][1];
