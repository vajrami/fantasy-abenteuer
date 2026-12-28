// Regeln der Runde: kein Netz, kein DOM. Der Zustand ist reines JSON.
// Geschichte und Geheimnisse kommen als "inhalt" aus der Datenbank, nie aus dem Repo.

export class Regelfehler extends Error {}
const fehler = (text) => { throw new Regelfehler(text); };

export const HELDEN = {
  krieger: { klasse: 'Krieger', leben: 10, kampf: 3, reden: 2, drohen: 4, wahrnehmung: 1, vorteil: 'Zieht Angriffe auf seinem Feld auf sich.' },
  magierin: { klasse: 'Magierin', leben: 6, kampf: 3, reden: 2, drohen: 4, wahrnehmung: 2, vorteil: 'Greift auch ein Nachbarfeld an.' },
  schurke: { klasse: 'Schurke', leben: 7, kampf: 2, reden: 2, drohen: 3, wahrnehmung: 3, vorteil: '1 Schritt pro Zug ist gratis.' },
  heiler: { klasse: 'Heiler', leben: 8, kampf: 2, reden: 3, drohen: 3, wahrnehmung: 2, vorteil: 'Heilt 3 Leben für 1 Aktionspunkt.' },
  waldlaeufer: { klasse: 'Waldläufer', leben: 8, kampf: 2, reden: 2, drohen: 3, wahrnehmung: 3, vorteil: 'Kennt das Wetter schon vorher.' },
};
export const FERTIGKEITEN = { reden: 'Reden', drohen: 'Drohen', wahrnehmung: 'Wahrnehmung', kampf: 'Kampf' };
const ARTEN = ['geheim', 'teilen', 'neutral'];
const RUNDEN = { 2: 7, 3: 6, 4: 5, 5: 5 };
export const PUNKTE = 3; // Aktionspunkte pro Zug

const grenze = (zahl, min, max) => Math.min(max, Math.max(min, zahl));
const ganz = (wert) => (Number.isInteger(wert) && Math.abs(wert) <= 20 ? wert : fehler('Das ist keine gültige Zahl.'));
const figuren = (z) => Math.max(2, z.helden.length);
const text = (wert, laenge) => {
  const sauber = typeof wert === 'string' ? wert.trim().slice(0, laenge) : '';
  return sauber || fehler('Da fehlt noch ein Text.');
};
const w6 = (zufall) => Math.floor(zufall() * 6) + 1;

export function neueRunde() {
  return {
    phase: 'lobby', runde: 0, runden: 0, ruf: 3, karren: 0, helden: [], nachrichten: [], proben: [],
    gelegenheit: null, erledigt: [], zaehler: {}, gesendet: [], ergebnis: null, protokoll: [], nr: 0,
  };
}

function merke(z, eintrag, nurSL = false) {
  z.protokoll.push({ nr: ++z.nr, runde: z.runde, text: eintrag, nurSL });
  z.protokoll = z.protokoll.slice(-80);
}
const held = (z, id) => z.helden.find((h) => h.id === id) || fehler('Diesen Helden gibt es in der Runde nicht.');

export function beitreten(alt, { held: id, name, tokenHash }) {
  const z = structuredClone(alt);
  if (!Object.hasOwn(HELDEN, id)) fehler('Bitte wähle einen Helden.');
  const spieler = text(name, 20);
  const da = z.helden.find((h) => h.id === id);
  if (da) {
    if (!da.frei) fehler('Dieser Held ist schon vergeben.');
    Object.assign(da, { frei: false, name: spieler, tokenHash });
    merke(z, `${spieler} übernimmt ${HELDEN[id].klasse}.`);
    return z;
  }
  if (z.phase === 'ende') fehler('Diese Quest ist schon vorbei.');
  const { leben } = HELDEN[id];
  z.helden.push({ id, name: spieler, tokenHash, frei: false, leben, max: leben, beutel: 0, gold: 0, loyal: 5 });
  merke(z, `${spieler} ist dabei: ${HELDEN[id].klasse}.`);
  return z;
}

// Gezählt wird nur in den Runden, nicht beim König und nicht nach der Glocke.
const zugZeit = (z) => z.phase === 'quest' && z.runde >= 1 && z.runde <= z.runden;
// Der Zug eines Helden. In einer neuen Runde sind alle Punkte wieder da.
const zugVon = (z, h) => (h.zug?.runde === z.runde ? h.zug
  : { runde: z.runde, punkte: PUNKTE, probe: false, gratis: h.id === 'schurke' ? 1 : 0, zurueck: [] });
const eigene = (z, h) => (h.tokenHash ? z.helden.filter((x) => x.tokenHash === h.tokenHash) : [h]);
// Eine zweite Figur gibt es nur, wenn kein anderer Mensch in der Runde ist.
const darfZweite = (z, h) => z.phase !== 'ende' && eigene(z, h).length === 1
  && z.helden.every((x) => x.frei || x.tokenHash === h.tokenHash);

export function wuerfelzahl(z, id, fertigkeit) {
  let n = HELDEN[id][fertigkeit];
  if (fertigkeit === 'reden') n += z.ruf >= 5 ? 1 : z.ruf <= 1 ? -1 : 0;
  return Math.max(1, n);
}

const loyalGrenzen = (inhalt) => inhalt.grenzen?.loyal || [0, 10];

// Wendet Folgen an und gibt zurück, was sich wirklich geändert hat (fürs Zurücknehmen).
function wirke(z, folge = {}, id, inhalt) {
  const echt = {};
  const aendere = (ziel, feld, menge, min, max) => {
    if (!menge) return;
    const neu = grenze(ziel[feld] + menge, min, max);
    if (neu !== ziel[feld]) echt[feld] = neu - ziel[feld];
    ziel[feld] = neu;
  };
  aendere(z, 'ruf', folge.ruf, 0, 10);
  aendere(z, 'karren', folge.karren, 0, 99);
  if (id) {
    const h = held(z, id);
    aendere(h, 'loyal', folge.loyal, ...loyalGrenzen(inhalt));
    aendere(h, 'beutel', folge.beutel, 0, 99);
    aendere(h, 'leben', folge.leben, 0, h.max);
  }
  return echt;
}
function nimmZurueck(z, echt, id) {
  const h = id && z.helden.find((x) => x.id === id);
  for (const [feld, menge] of Object.entries(echt)) {
    const ziel = feld === 'ruf' || feld === 'karren' ? z : h;
    if (ziel) ziel[feld] = grenze(ziel[feld] - menge, 0, feld === 'leben' ? h.max : feld === 'ruf' || feld === 'loyal' ? 10 : 99);
  }
}

function wirf(z, zufall, id, fertigkeit, extra) {
  const anzahl = grenze(wuerfelzahl(z, id, fertigkeit) + extra, 1, 10);
  const wuerfel = Array.from({ length: anzahl }, () => w6(zufall));
  const erfolge = wuerfel.filter((w) => w >= 4).length;
  z.proben.push({ nr: ++z.nr, held: id, fertigkeit, wuerfel, erfolge, runde: z.runde });
  z.proben = z.proben.slice(-12);
  merke(z, `${held(z, id).name}: ${FERTIGKEITEN[fertigkeit]}, ${erfolge} ${erfolge === 1 ? 'Erfolg' : 'Erfolge'}.`);
  return erfolge;
}

export function zaehlerZiel(z, zaehler) {
  const f = Math.min(5, figuren(z));
  if (zaehler.ziel === 'figuren') return f;
  return Array.isArray(zaehler.ziel) ? zaehler.ziel[f - 2] : zaehler.ziel;
}

const SPIELER = {
  probe(z, id, a, inhalt, zufall) {
    if (!Object.hasOwn(FERTIGKEITEN, a.fertigkeit)) fehler('Diese Probe gibt es nicht.');
    if (z.phase !== 'quest') fehler('Gewürfelt wird erst in der Quest.');
    const h = held(z, id);
    if (h.leben === 0) fehler('Du liegst am Boden. Jemand muss dir aufhelfen.');
    if (zugZeit(z)) {
      const zug = zugVon(z, h);
      if (zug.probe) fehler('In diesem Zug hast du schon gewürfelt.');
      if (!zug.punkte) fehler('Du hast keinen Aktionspunkt mehr.');
      h.zug = { ...zug, punkte: zug.punkte - 1, probe: true };
    }
    wirf(z, zufall, id, a.fertigkeit, grenze(ganz(a.extra ?? 0), -3, 4));
    if (a.fertigkeit === 'drohen' && z.ruf > 0) { z.ruf--; merke(z, 'Drohen kostet 1 Ruf.'); }
  },
  // Alles, was Aktionspunkte kostet, außer Würfeln.
  zug(z, id, a) {
    const h = held(z, id);
    if (!zugZeit(z)) fehler('Aktionspunkte gibt es erst in den Runden.');
    if (h.leben === 0) fehler('Du liegst am Boden. Jemand muss dir aufhelfen.');
    const zug = structuredClone(zugVon(z, h));
    const gratis = a.tat === 'schritt' && zug.gratis > 0;
    if (!gratis && !zug.punkte) fehler('Du hast keinen Aktionspunkt mehr.');
    const echt = [];
    const aendere = (ziel, feld, menge) => { ziel[feld] += menge; echt.push([ziel.id, feld, menge]); };
    const anderer = () => (a.ziel === id ? fehler('Das geht nicht bei dir selbst.') : held(z, a.ziel));
    if (a.tat === 'rasten') {
      if (h.leben === h.max) fehler('Du hast schon volles Leben.');
      aendere(h, 'leben', Math.min(2, h.max - h.leben));
      merke(z, `${h.name} rastet.`);
    } else if (a.tat === 'aufhelfen') {
      const x = anderer();
      if (x.leben > 0) fehler(`${x.name} steht schon.`);
      aendere(x, 'leben', Math.min(3, x.max));
      merke(z, `${h.name} hilft ${x.name} auf.`);
    } else if (a.tat === 'heilen') {
      if (id !== 'heiler') fehler('Heilen kann nur der Heiler.');
      const x = held(z, a.ziel);
      if (x.leben === x.max) fehler(`${x.name} hat schon volles Leben.`);
      aendere(x, 'leben', Math.min(3, x.max - x.leben));
      merke(z, `${h.name} heilt ${x.name}.`);
    } else if (a.tat === 'geben') {
      const x = anderer(), menge = ganz(a.menge);
      if (menge < 1 || menge > h.beutel) fehler('So viele Beutel hast du nicht.');
      aendere(h, 'beutel', -menge);
      aendere(x, 'beutel', menge);
      merke(z, `${h.name} gibt ${x.name} ${menge} Beutel.`);
    } else if (a.tat !== 'schritt' && a.tat !== 'anderes') fehler('Das geht hier nicht.');
    if (gratis) zug.gratis--; else zug.punkte--;
    zug.zurueck.push({ tat: a.tat, gratis, echt });
    h.zug = zug;
  },
  zug_zurueck(z, id) {
    const h = held(z, id);
    const zug = zugZeit(z) && structuredClone(zugVon(z, h));
    const letzte = zug ? zug.zurueck.pop() : null;
    if (!letzte) fehler('Es gibt nichts zurückzunehmen.');
    for (const [wer, feld, menge] of letzte.echt) {
      const x = held(z, wer);
      if (feld === 'beutel' && x.beutel < menge) fehler(`${x.name} hat die Beutel nicht mehr.`);
      x[feld] = grenze(x[feld] - menge, 0, feld === 'leben' ? x.max : 99);
    }
    if (letzte.gratis) zug.gratis++; else zug.punkte = Math.min(PUNKTE, zug.punkte + 1);
    h.zug = zug;
  },
  zweite_figur(z, id, a) {
    const h = held(z, id);
    if (!darfZweite(z, h)) fehler('Zwei Figuren gibt es nur, wenn du allein spielst.');
    if (a.held === id) fehler('Wähle einen anderen Helden.');
    Object.assign(z, beitreten(z, { held: a.held, name: a.name, tokenHash: h.tokenHash }));
  },
  figur_abgeben(z, id, a) {
    const x = held(z, a.held);
    if (z.phase !== 'lobby') fehler('Abgeben geht nur vor dem Start.');
    if (x.id === id || x.tokenHash !== held(z, id).tokenHash) fehler('Das ist nicht deine zweite Figur.');
    z.helden = z.helden.filter((y) => y !== x);
    merke(z, `${x.name} ist nicht mehr dabei.`);
  },
  gelegenheit(z, id, a, inhalt, zufall) {
    const g = z.gelegenheit;
    if (g?.held !== id || g.status !== 'wartet') fehler('Gerade gibt es keine Gelegenheit für dich.');
    if (wirf(z, zufall, id, 'wahrnehmung', 0) > 0) { g.status = 'erfolg'; g.wurf = w6(zufall); }
    else g.status = 'nichts';
  },
  gelesen(z, id, a) {
    const n = z.nachrichten.find((x) => x.nr === a.nr && x.von === 'sl' && (!x.an || x.an === id));
    if (!n) return;
    // Post an alle muss man nur einmal öffnen, auch mit zwei Figuren.
    for (const x of n.an ? [held(z, id)] : eigene(z, held(z, id))) if (!n.gelesen.includes(x.id)) n.gelesen.push(x.id);
  },
  leben(z, id, a) {
    const h = held(z, id);
    h.leben = grenze(h.leben + ganz(a.menge), 0, h.max);
    merke(z, `${h.name} hat jetzt ${h.leben} Leben.`);
  },
  beutel(z, id, a) {
    const h = held(z, id);
    h.beutel = grenze(h.beutel + ganz(a.menge), 0, 99);
    merke(z, `${h.name} trägt jetzt ${h.beutel} Beutel.`);
  },
  abladen(z, id) {
    const h = held(z, id);
    if (z.phase !== 'quest' || z.runde > z.runden) fehler('Die Glocke hat geläutet. Jetzt zählt nur noch, was im Karren liegt.');
    if (!h.beutel) fehler('Du trägst keinen Beutel.');
    merke(z, `${h.name} legt ${h.beutel} Beutel in den Karren.`);
    z.karren += h.beutel; h.beutel = 0;
  },
  fluestern(z, id, a) {
    neueNachricht(z, { von: id, an: 'sl', art: 'geheim', text: text(a.text, 300) });
  },
};

function neueNachricht(z, n) {
  z.nachrichten.push({ nr: ++z.nr, runde: z.runde, gelesen: [], ...n });
  z.nachrichten = z.nachrichten.slice(-150);
}

const LEITER = {
  starten(z) {
    if (z.phase !== 'lobby') fehler('Die Quest läuft schon.');
    if (!z.helden.length) fehler('Es ist noch kein Held dabei.');
    z.phase = 'quest'; z.runde = 0; z.runden = RUNDEN[Math.min(5, figuren(z))];
    merke(z, 'Die Quest beginnt.');
  },
  runde(z, a) {
    if (z.phase !== 'quest') fehler('Gerade läuft keine Quest.');
    z.runde = grenze(z.runde + (a.zurueck ? -1 : 1), 0, z.runden + 1);
    merke(z, z.runde > z.runden ? 'Die Abendglocke läutet.' : z.runde ? `Runde ${z.runde} beginnt.` : 'Zurück beim Auftrag.');
  },
  wert(z, a, inhalt) {
    const h = held(z, a.held), menge = ganz(a.menge);
    if (a.feld === 'punkte') {
      if (!zugZeit(z)) fehler('Aktionspunkte gibt es erst in den Runden.');
      const zug = zugVon(z, h), punkte = grenze(zug.punkte + menge, 0, PUNKTE);
      h.zug = { ...zug, punkte, probe: menge > 0 ? false : zug.probe, zurueck: [] };
      return;
    }
    const [min, max] = { leben: [0, h.max], beutel: [0, 99], gold: [0, 99], loyal: loyalGrenzen(inhalt) }[a.feld] || fehler('Diesen Wert gibt es nicht.');
    h[a.feld] = grenze(h[a.feld] + menge, min, max);
    if (a.feld !== 'loyal') merke(z, `${h.name}: ${{ leben: 'Leben', beutel: 'Beutel', gold: 'Gold' }[a.feld]} ${h[a.feld]}.`);
  },
  gruppe(z, a) {
    if (a.feld !== 'ruf' && a.feld !== 'karren') fehler('Diesen Wert gibt es nicht.');
    z[a.feld] = grenze(z[a.feld] + ganz(a.menge), 0, a.feld === 'ruf' ? 10 : 99);
    merke(z, a.feld === 'ruf' ? `Ruf ist jetzt ${z.ruf}.` : `Im Karren liegen ${z.karren} Beutel.`);
  },
  zaehler(z, a, inhalt) {
    const c = (Object.hasOwn(inhalt.zaehler, a.id) && inhalt.zaehler[a.id]) || fehler('Diesen Zähler gibt es nicht.');
    z.zaehler[a.id] = grenze((z.zaehler[a.id] || 0) + ganz(a.menge), 0, zaehlerZiel(z, c));
  },
  nachricht(z, a, inhalt) {
    if (!ARTEN.includes(a.art)) fehler('Bitte wähle eine Art: Geheim, Teilen oder Neutral.');
    const an = a.an || null;
    if (an) held(z, an);
    neueNachricht(z, { von: 'sl', an, art: a.art, text: text(a.text, 600) });
    if (!a.vorschlag) return;
    const v = [...inhalt.nachrichten, ...inhalt.gelegenheiten].find((x) => x.id === a.vorschlag) || fehler('Diesen Vorschlag gibt es nicht.');
    if (!z.gesendet.includes(v.id)) z.gesendet.push(v.id);
    if (v.folge && an) wirke(z, v.folge, an, inhalt);
    if (z.gelegenheit?.status === 'erfolg' && inhalt.gelegenheiten.includes(v)) z.gelegenheit = null;
  },
  gelegenheit(z, a, inhalt, zufall) {
    if (z.phase !== 'quest') fehler('Gelegenheiten gibt es erst in der Quest.');
    const wach = z.helden.filter((h) => h.leben > 0);
    if (!wach.length) fehler('Gerade ist kein Held auf den Beinen.');
    const h = a.held ? held(z, a.held) : wach[Math.floor(zufall() * wach.length)];
    z.gelegenheit = { held: h.id, status: 'wartet' };
  },
  gelegenheit_schliessen(z) { z.gelegenheit = null; },
  entscheidung(z, a, inhalt) {
    const e = (Object.hasOwn(inhalt.entscheidungen, a.id) && inhalt.entscheidungen[a.id]) || fehler('Diese Entscheidung gibt es nicht.');
    const wer = e.gruppe ? null : held(z, a.held).id;
    const doppelt = z.erledigt.some((x) => {
      const anders = inhalt.entscheidungen[x.id];
      const gleich = x.id === a.id || (e.statt && anders?.statt === e.statt);
      return gleich && (!e.jeHeld || x.held === wer);
    });
    if (doppelt) fehler('Das ist schon entschieden. Nimm es erst zurück.');
    z.erledigt.push({ id: a.id, held: wer, runde: z.runde, echt: wirke(z, e.folge, wer, inhalt) });
    merke(z, `${wer ? held(z, wer).name + ': ' : ''}${e.text}`, true);
  },
  entscheidung_zurueck(z, a) {
    const i = z.erledigt.findIndex((x) => x.id === a.id && x.held === (a.held || null));
    if (i < 0) fehler('Das war noch nicht entschieden.');
    const [x] = z.erledigt.splice(i, 1);
    nimmZurueck(z, x.echt, x.held);
  },
  platz_freigeben(z, a) {
    const h = held(z, a.held);
    if (z.phase === 'lobby') z.helden = z.helden.filter((x) => x !== h);
    else Object.assign(h, { frei: true, tokenHash: null });
    merke(z, `Der Platz von ${h.name} ist frei.`);
  },
  beenden(z, a, inhalt) {
    if (z.phase !== 'quest') fehler('Gerade läuft keine Quest.');
    const stufe = [...inhalt.ergebnis].sort((x, y) => y.ab - x.ab).find((x) => z.karren >= x.ab);
    z.helden.forEach((h) => { h.gold += stufe.gold; });
    z.ergebnis = { gold: stufe.gold, text: stufe.text, echt: wirke(z, { ruf: stufe.ruf }, null, inhalt) };
    z.phase = 'ende'; z.gelegenheit = null;
    merke(z, `Die Quest ist vorbei. Im Karren: ${z.karren} Beutel.`);
  },
  wieder_oeffnen(z) {
    if (z.phase !== 'ende') fehler('Die Quest ist noch nicht vorbei.');
    z.helden.forEach((h) => { h.gold = Math.max(0, h.gold - z.ergebnis.gold); });
    nimmZurueck(z, z.ergebnis.echt, null);
    z.phase = 'quest'; z.ergebnis = null;
  },
};

// rolle: 'sl' oder die id des Helden
export function anwenden(alt, rolle, aktion, inhalt, zufall = Math.random) {
  const z = structuredClone(alt);
  const liste = rolle === 'sl' ? LEITER : SPIELER;
  if (!aktion || !Object.hasOwn(liste, aktion.typ)) fehler('Das geht hier nicht.');
  if (rolle === 'sl') LEITER[aktion.typ](z, aktion, inhalt, zufall);
  else SPIELER[aktion.typ](z, rolle, aktion, inhalt, zufall);
  return z;
}

// Nur was diese Person sehen darf. Loyalität und Entscheidungen sieht nur der Spielleiter.
export function sicht(z, rolle, inhalt) {
  const marken = (inhalt.marken || []).map((m) => (m === 'letzte' ? z.runden : m));
  const kopf = {
    quest: inhalt.titel, zielBeutel: inhalt.zielBeutel, marken, phase: z.phase, runde: z.runde, runden: z.runden,
    ruf: z.ruf, karren: z.karren, proben: z.proben, ergebnis: z.ergebnis && { gold: z.ergebnis.gold, text: z.ergebnis.text },
  };
  const offen = (h) => {
    const { id, name, frei, leben, max, beutel, gold } = h;
    return { id, name, frei, leben, max, beutel, gold, klasse: HELDEN[id].klasse, punkte: zugZeit(z) ? zugVon(z, h).punkte : null };
  };
  const mitWuerfeln = (h) => ({
    ...offen(h), vorteil: HELDEN[h.id].vorteil,
    wuerfel: Object.fromEntries(Object.keys(FERTIGKEITEN).map((f) => [f, wuerfelzahl(z, h.id, f)])),
  });
  if (rolle === 'sl') {
    return {
      ...kopf, rolle, helden: z.helden.map((h) => ({ ...mitWuerfeln(h), loyal: h.loyal })), nachrichten: z.nachrichten,
      gelegenheit: z.gelegenheit, erledigt: z.erledigt.map(({ id, held: wer, runde }) => ({ id, held: wer, runde })),
      zaehler: Object.fromEntries(Object.entries(inhalt.zaehler).map(([id, c]) => [id, { stand: z.zaehler[id] || 0, ziel: zaehlerZiel(z, c) }])),
      gesendet: z.gesendet, protokoll: z.protokoll,
    };
  }
  const ich = held(z, rolle);
  const g = z.gelegenheit?.held === rolle ? { status: z.gelegenheit.status } : null;
  const zug = zugZeit(z) ? zugVon(z, ich) : null;
  const post = (h) => z.nachrichten.filter((n) => n.von === 'sl' && (!n.an || n.an === h.id) && !n.gelesen.includes(h.id)).length;
  return {
    ...kopf, rolle, ich: mitWuerfeln(ich), helden: z.helden.map(offen), gelegenheit: g,
    zug: zug && { punkte: zug.punkte, probe: zug.probe, gratis: zug.gratis, letzte: zug.zurueck.at(-1)?.tat || null },
    // Die Figuren auf diesem Handy (zwei, wenn jemand allein spielt)
    meine: eigene(z, ich).map((h) => ({
      id: h.id, name: h.name, post: post(h), ruft: z.gelegenheit?.held === h.id && z.gelegenheit.status === 'wartet',
    })),
    zweite: darfZweite(z, ich)
      ? Object.entries(HELDEN).filter(([hid]) => hid !== rolle && (z.helden.find((x) => x.id === hid)?.frei ?? true))
        .map(([hid, x]) => ({ id: hid, klasse: x.klasse, vorteil: x.vorteil }))
      : null,
    nachrichten: z.nachrichten
      .filter((n) => n.von === rolle || (n.von === 'sl' && (!n.an || n.an === rolle)))
      .map(({ nr, runde, von, art, text: t, gelesen, an }) => ({ nr, runde, von, art, text: t, alle: !an, gelesen: gelesen.includes(rolle) })),
    protokoll: z.protokoll.filter((p) => !p.nurSL).slice(-12),
  };
}
