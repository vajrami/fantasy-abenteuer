// Regeln der Runde: kein Netz, kein DOM. Der Zustand ist reines JSON.
// Geschichte und Geheimnisse kommen als "inhalt" aus der Datenbank, nie aus dem Repo.

import { ARTEN, BRETTZEICHEN, KLAENGE, FERTIGKEITEN, HELDEN, ZAHLEN } from './werte.js';
import { KARTEN, nachbarn, naechsterOrt, punkt } from './orte.js';
import { heldWerte, mitExtraRunden, regelAktionen, regelnFuer, regelSicht, schalter, zahlen } from './einstellungen.js';

export { HELDEN };
export class Regelfehler extends Error {}
const fehler = (text) => { throw new Regelfehler(text); };

const grenze = (zahl, min, max) => Math.min(max, Math.max(min, zahl));
const ganz = (wert) => (Number.isInteger(wert) && Math.abs(wert) <= 20 ? wert : fehler('Das ist keine gültige Zahl.'));
const figuren = (z) => Math.max(2, z.helden.length);
const text = (wert, laenge) => {
  const sauber = typeof wert === 'string' ? wert.trim().slice(0, laenge) : '';
  return sauber || fehler('Da fehlt noch ein Text.');
};
const w6 = (zufall) => Math.floor(zufall() * 6) + 1;

export function zaehlerZiel(z, zaehler) {
  const f = Math.min(5, figuren(z));
  if (zaehler.ziel === 'figuren') return f;
  return Array.isArray(zaehler.ziel) ? zaehler.ziel[f - 2] : zaehler.ziel;
}
const stand = (z, inhalt, id) => z.zaehler[id] ?? inhalt.zaehler[id].start ?? 0;
const zaehlerMax = (z, c) => c.max ?? zaehlerZiel(z, c);

// Wie weit die Loyalität in dieser Quest gehen darf.
function loyalGrenzen(inhalt, h) {
  const { loyalJeQuest: je, loyal } = inhalt.grenzen;
  if (!je) return loyal || [0, ZAHLEN.loyalMax];
  const start = h.loyalStart ?? ZAHLEN.loyalStart;
  return [Math.max(0, start - je), Math.min(ZAHLEN.loyalMax, start + je)];
}

export function neueRunde(quest = 'inhalt') {
  return {
    quest,
    phase: 'lobby', runde: 0, runden: 0, ruf: ZAHLEN.rufStart, chronik: [], helden: [], nachrichten: [], proben: [],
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
  const { leben } = heldWerte(z, id);
  z.helden.push({ id, name: spieler, tokenHash, frei: false, leben, max: leben, beutel: 0, gold: 0, loyal: ZAHLEN.loyalStart, loyalStart: ZAHLEN.loyalStart });
  merke(z, `${spieler} ist dabei: ${HELDEN[id].klasse}.`);
  return z;
}

// Gezählt wird nur in den Runden, nicht beim König und nicht nach der Glocke.
const zugZeit = (z) => z.phase === 'quest' && z.runde >= 1 && z.runde <= z.runden;
// Was der Spielleiter eingestellt hat, geht vor der Quest.
const maxPunkte = (z) => z.einstellungen?.zahlen?.punkte ?? z.punkte ?? ZAHLEN.punkte;
// Der Zug eines Helden. In einer neuen Runde sind alle Punkte wieder da.
const zugVon = (z, h) => (h.zug?.runde === z.runde ? h.zug
  : { runde: z.runde, punkte: maxPunkte(z), probe: false, gratis: HELDEN[h.id].gratisSchritte || 0, zurueck: [] });
// Wo ein Held steht. Karten ohne Orte (und Quests ohne Karte) haben keinen.
const landkarte = (inhalt) => KARTEN[inhalt.karte];
const ortVon = (z, h, inhalt) => {
  const k = landkarte(inhalt);
  return k ? (k.orte[z.orte?.[h.id]] ? z.orte[h.id] : k.start) : null;
};
function stelle(z, h, ort, inhalt) {
  (z.orte ||= {})[h.id] = ort;
  brettVon(z).figuren[h.id] = punkt(landkarte(inhalt), ort);
}
// Zähler mit "knopf" füllen die Helden selbst, wenn sie ab der Runde "ab" am Ort "platz" stehen.
const helfbar = (z, h, inhalt) => Object.entries(inhalt.zaehler)
  .filter(([, c]) => c.knopf && c.platz === ortVon(z, h, inhalt) && z.runde >= (c.ab ?? 1) && z.runde <= (c.bis ?? z.runden))
  .map(([id, c]) => ({ id, knopf: c.knopf, stand: stand(z, inhalt, id), ziel: zaehlerZiel(z, c) }))
  .filter((x) => x.stand < x.ziel);
const eigene = (z, h) => (h.tokenHash ? z.helden.filter((x) => x.tokenHash === h.tokenHash) : [h]);
// Eine zweite Figur gibt es nur, wenn kein anderer Mensch in der Runde ist.
const darfZweite = (z, h) => z.phase !== 'ende' && eigene(z, h).length === 1
  && z.helden.every((x) => x.frei || x.tokenHash === h.tokenHash);

export function wuerfelzahl(z, id, fertigkeit) {
  let n = heldWerte(z, id)[fertigkeit];
  const { rufStark, rufSchwach } = zahlen(z);
  if (fertigkeit === 'reden') n += z.ruf >= rufStark ? 1 : z.ruf <= rufSchwach ? -1 : 0;
  return Math.max(1, n);
}

// Wendet Folgen an und gibt zurück, was sich wirklich geändert hat (fürs Zurücknehmen).
// Eine Folge kann ruf, loyal, beutel, leben und jeden Zähler der Quest ändern.
function wirke(z, folge = {}, id, inhalt) {
  const echt = {};
  const h = id ? held(z, id) : null;
  for (const [feld, menge] of Object.entries(folge)) {
    if (!menge) continue;
    let alt, min = 0, max;
    if (feld === 'ruf') [alt, max] = [z.ruf, ZAHLEN.rufMax];
    else if (Object.hasOwn(inhalt.zaehler, feld)) [alt, max] = [stand(z, inhalt, feld), zaehlerMax(z, inhalt.zaehler[feld])];
    else if (h && feld === 'loyal') [alt, [min, max]] = [h.loyal, loyalGrenzen(inhalt, h)];
    else if (h && (feld === 'beutel' || feld === 'leben')) [alt, max] = [h[feld], feld === 'leben' ? h.max : 99];
    else continue;
    const neu = grenze(alt + menge, min, max);
    if (neu === alt) continue;
    echt[feld] = neu - alt;
    if (feld === 'ruf') z.ruf = neu;
    else if (Object.hasOwn(inhalt.zaehler, feld)) z.zaehler[feld] = neu;
    else h[feld] = neu;
  }
  return echt;
}
function nimmZurueck(z, echt, id, inhalt) {
  const zurueck = Object.fromEntries(Object.entries(echt).map(([feld, menge]) => [feld, -menge]));
  wirke(z, zurueck, z.helden.some((x) => x.id === id) ? id : null, inhalt);
}

function wirf(z, zufall, id, fertigkeit, extra) {
  const anzahl = grenze(wuerfelzahl(z, id, fertigkeit) + extra, 1, 10);
  const wuerfel = Array.from({ length: anzahl }, () => w6(zufall));
  const ab = zahlen(z).erfolgAb;
  const erfolge = wuerfel.filter((w) => w >= ab).length;
  z.proben.push({ nr: ++z.nr, held: id, fertigkeit, wuerfel, erfolge, ab, runde: z.runde });
  z.proben = z.proben.slice(-12);
  merke(z, `${held(z, id).name}: ${FERTIGKEITEN[fertigkeit]}, ${erfolge} ${erfolge === 1 ? 'Erfolg' : 'Erfolge'}.`);
  return erfolge;
}

// Nummer einer Gelegenheit (ab 1). Schon verschickte kommen erst wieder, wenn alle durch sind.
function ziehe(z, liste, zufall) {
  const alle = liste.map((v, i) => i + 1);
  const neu = alle.filter((n) => !z.gesendet.some((m) => m.split(':')[0] === liste[n - 1].id));
  const topf = neu.length ? neu : alle;
  return topf[Math.floor(zufall() * topf.length)];
}

// Was eine Quest bewirkt hat, in Sätzen für alle. Gezeigt wird nur, was in der Quest ein "wirkung" hat.
function wirkungen(z, inhalt) {
  const name = (id) => z.helden.find((h) => h.id === id)?.name || 'Jemand';
  // Gleiche Sätze mehrerer Helden werden zu einem: "Ada und Bo haben …".
  const gruppen = new Map();
  for (const x of z.erledigt) {
    const satz = inhalt.entscheidungen[x.id]?.wirkung;
    if (!satz) continue;
    if (!gruppen.has(satz)) gruppen.set(satz, new Set());
    if (x.held) gruppen.get(satz).add(name(x.held));
  }
  const saetze = [...gruppen].flatMap(([satz, wer]) => {
    const namen = [...wer];
    if (namen.length > 1 && satz.startsWith('{name} hat ')) {
      return satz.replace('{name} hat ', () => `${namen.slice(0, -1).join(', ')} und ${namen.at(-1)} haben `);
    }
    return (namen.length ? namen : ['Jemand']).map((n) => satz.replace('{name}', () => n));
  });
  return [...new Set([z.ergebnis?.wirkung, ...saetze].filter(Boolean))];
}
// Die Schlussseite: alle Quests der Runde. Erst zu sehen, wenn der Spielleiter sie zeigt.
function abschluss(z, inhalt) {
  if (!z.abschluss || z.phase !== 'ende' || !inhalt.abschluss) return null;
  return {
    ...inhalt.abschluss, ruf: z.ruf, gold: z.helden.map((h) => ({ name: h.name, gold: h.gold })),
    quests: [...(z.chronik || []), { titel: inhalt.titel, wirkung: wirkungen(z, inhalt) }].map(({ titel, wirkung = [] }) => ({ titel, wirkung })),
  };
}

const SPIELER = {
  probe(z, id, a, inhalt, zufall) {
    if (!Object.hasOwn(FERTIGKEITEN, a.fertigkeit) || (inhalt.proben && !inhalt.proben.includes(a.fertigkeit))) fehler('Diese Probe gibt es hier nicht.');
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
    z.proben.at(-1).ort = ortVon(z, h, inhalt); // wo gewürfelt wurde, auch wenn der Held weiterläuft
    if (a.fertigkeit !== 'drohen') return;
    const { drohenRuf } = zahlen(z);
    if (wirke(z, { ruf: -drohenRuf }, null, inhalt).ruf) merke(z, `Drohen kostet ${drohenRuf} Ruf.`);
    wirke(z, inhalt.beiDrohen, null, inhalt);
  },
  // Alles, was Aktionspunkte kostet, außer Würfeln.
  zug(z, id, a, inhalt) {
    const h = held(z, id);
    if (inhalt.taten && !inhalt.taten.includes(a.tat)) fehler('Das geht hier nicht.');
    if (!zugZeit(z)) fehler('Aktionspunkte gibt es erst in den Runden.');
    if (h.leben === 0) fehler('Du liegst am Boden. Jemand muss dir aufhelfen.');
    const zug = structuredClone(zugVon(z, h));
    const gratis = a.tat === 'schritt' && zug.gratis > 0;
    if (!gratis && !zug.punkte) fehler('Du hast keinen Aktionspunkt mehr.');
    const echt = [];
    let von = null, geholfen = null;
    const aendere = (ziel, feld, menge) => { ziel[feld] += menge; echt.push([ziel.id, feld, menge]); };
    // Geben, Aufhelfen und Heilen gehen nur am selben Ort (Karten ohne Orte: überall).
    const beiMir = (x) => (ortVon(z, x, inhalt) === ortVon(z, h, inhalt) ? x : fehler(`${x.name} ist nicht bei dir.`));
    const anderer = () => (a.ziel === id ? fehler('Das geht nicht bei dir selbst.') : beiMir(held(z, a.ziel)));
    if (a.tat === 'rasten') {
      if (h.leben === h.max) fehler('Du hast schon volles Leben.');
      aendere(h, 'leben', Math.min(zahlen(z).rast, h.max - h.leben));
      merke(z, `${h.name} rastet.`);
    } else if (a.tat === 'aufhelfen') {
      const x = anderer();
      if (x.leben > 0) fehler(`${x.name} steht schon.`);
      aendere(x, 'leben', Math.min(zahlen(z).aufstehen, x.max));
      merke(z, `${h.name} hilft ${x.name} auf.`);
    } else if (a.tat === 'heilen') {
      const { heilt } = heldWerte(z, id);
      if (!heilt) fehler('Heilen kann nur der Heiler.');
      const x = beiMir(held(z, a.ziel));
      if (x.leben === x.max) fehler(`${x.name} hat schon volles Leben.`);
      aendere(x, 'leben', Math.min(heilt, x.max - x.leben));
      merke(z, `${h.name} heilt ${x.name}.`);
    } else if (a.tat === 'geben') {
      const x = anderer(), menge = ganz(a.menge);
      if (menge < 1 || menge > h.beutel) fehler('So viele Beutel hast du nicht.');
      aendere(h, 'beutel', -menge);
      aendere(x, 'beutel', menge);
      merke(z, `${h.name} gibt ${x.name} ${menge} Beutel.`);
    } else if (a.tat === 'helfen') {
      const offen = helfbar(z, h, inhalt).find((x) => x.id === a.zaehler) || fehler('Hier gibt es gerade nichts zu helfen.');
      z.zaehler[offen.id] = offen.stand + 1;
      geholfen = offen.id;
      merke(z, `${h.name}: ${offen.knopf} (${offen.stand + 1} von ${offen.ziel}).`);
    } else if (a.tat === 'schritt' && a.nach != null) {
      const k = landkarte(inhalt), hier = ortVon(z, h, inhalt);
      if (!k || !nachbarn(k, hier).includes(a.nach)) fehler('Dorthin führt von hier kein Weg.');
      von = hier;
      stelle(z, h, a.nach, inhalt);
      merke(z, `${h.name} geht: ${k.orte[a.nach][0]}.`);
    } else if (a.tat !== 'schritt' && a.tat !== 'anderes') fehler('Das geht hier nicht.');
    if (gratis) zug.gratis--; else zug.punkte--;
    zug.zurueck.push({ tat: a.tat, gratis, echt, von, geholfen });
    h.zug = zug;
  },
  zug_zurueck(z, id, a, inhalt) {
    const h = held(z, id);
    const zug = zugZeit(z) && structuredClone(zugVon(z, h));
    const letzte = zug ? zug.zurueck.pop() : null;
    if (!letzte) fehler('Es gibt nichts zurückzunehmen.');
    for (const [wer, feld, menge] of letzte.echt) {
      const x = held(z, wer);
      if (feld === 'beutel' && x.beutel < menge) fehler(`${x.name} hat die Beutel nicht mehr.`);
      x[feld] = grenze(x[feld] - menge, 0, feld === 'leben' ? x.max : 99);
    }
    if (letzte.von) stelle(z, h, letzte.von, inhalt);
    if (letzte.geholfen) z.zaehler[letzte.geholfen] = Math.max(0, stand(z, inhalt, letzte.geholfen) - 1);
    if (letzte.gratis) zug.gratis++; else zug.punkte = Math.min(maxPunkte(z), zug.punkte + 1);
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
  waehlen(z, id, a) {
    if (!z.wahl || z.wahl.zweig) fehler('Gerade gibt es nichts zu wählen.');
    if (a.option !== 'a' && a.option !== 'b') fehler('Diese Wahl gibt es nicht.');
    z.wahl.stimmen[held(z, id).id] = a.option;
  },
  gelegenheit(z, id, a, inhalt, zufall) {
    const g = z.gelegenheit;
    if (g?.held !== id || g.status !== 'wartet') fehler('Gerade gibt es keine Gelegenheit für dich.');
    if (wirf(z, zufall, id, 'wahrnehmung', 0) > 0 && inhalt.gelegenheiten.length) { g.status = 'erfolg'; g.wurf = ziehe(z, inhalt.gelegenheiten, zufall); }
    else g.status = 'nichts';
  },
  gelesen(z, id, a) {
    const n = z.nachrichten.find((x) => x.nr === a.nr && x.von === 'sl' && (!x.an || x.an === id));
    if (!n) return;
    // Post an alle muss man nur einmal öffnen, auch mit zwei Figuren.
    for (const x of n.an ? [held(z, id)] : eigene(z, held(z, id))) if (!n.gelesen.includes(x.id)) n.gelesen.push(x.id);
  },
  leben(z, id, a) {
    if (!schalter(z).selbstAendern) fehler('Das ändert gerade nur der Spielleiter.');
    const h = held(z, id);
    h.leben = grenze(h.leben + ganz(a.menge), 0, h.max);
    merke(z, `${h.name} hat jetzt ${h.leben} Leben.`);
  },
  beutel(z, id, a) {
    if (!schalter(z).selbstAendern) fehler('Das ändert gerade nur der Spielleiter.');
    const h = held(z, id);
    h.beutel = grenze(h.beutel + ganz(a.menge), 0, 99);
    merke(z, `${h.name} trägt jetzt ${h.beutel} Beutel.`);
  },
  abladen(z, id, a, inhalt) {
    const h = held(z, id);
    const [ziel, c] = Object.entries(inhalt.zaehler).find(([, x]) => x.abladen) || fehler('Hier gibt es nichts abzuladen.');
    if (z.phase !== 'quest' || z.runde > z.runden) fehler(inhalt.texte.zuSpaet);
    if (!h.beutel) fehler('Du trägst keinen Beutel.');
    merke(z, `${h.name} legt ${h.beutel} Beutel ${c.abladen}.`);
    wirke(z, { [ziel]: h.beutel }, null, inhalt); h.beutel = 0;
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
  starten(z, a, inhalt) {
    if (z.phase !== 'lobby') fehler('Die Quest läuft schon.');
    if (!z.helden.length) fehler('Es ist noch kein Held dabei.');
    z.phase = 'quest'; z.runde = 0;
    // Bei einer Quest mit Wahl legt erst deren Ausgang die Runden fest.
    z.runden = inhalt.wahl ? 0 : mitExtraRunden(z, (inhalt.runden || ZAHLEN.runden)[Math.min(5, figuren(z))]);
    z.punkte = inhalt.punkte || ZAHLEN.punkte;
    z.helden.forEach((h) => { h.loyalStart = h.loyal; });
    // Alle Figuren beginnen am Startpunkt der Karte.
    const k = landkarte(inhalt);
    if (k) z.helden.forEach((h) => stelle(z, h, k.start, inhalt));
    merke(z, 'Die Quest beginnt.');
  },
  runde(z, a, inhalt) {
    if (z.phase !== 'quest') fehler('Gerade läuft keine Quest.');
    if (inhalt.wahl && !z.wahl?.zweig) fehler('Erst die Wahl aufdecken.');
    z.runde = a.zumEnde ? z.runden + 1 : grenze(z.runde + (a.zurueck ? -1 : 1), 0, z.runden + 1);
    if (z.brett) z.brett.text = ''; // ein alter Aushang soll nicht stehen bleiben
    merke(z, z.runde > z.runden ? inhalt.texte.schluss : z.runde ? `Runde ${z.runde} beginnt.` : 'Zurück beim Auftrag.');
  },
  wert(z, a, inhalt) {
    const h = held(z, a.held), menge = ganz(a.menge);
    if (a.feld === 'punkte') {
      if (!zugZeit(z)) fehler('Aktionspunkte gibt es erst in den Runden.');
      const zug = zugVon(z, h), punkte = grenze(zug.punkte + menge, 0, maxPunkte(z));
      h.zug = { ...zug, punkte, probe: menge > 0 ? false : zug.probe, zurueck: [] };
      return;
    }
    const [min, max] = { leben: [0, h.max], beutel: [0, 99], gold: [0, 99], loyal: loyalGrenzen(inhalt, h) }[a.feld] || fehler('Diesen Wert gibt es nicht.');
    h[a.feld] = grenze(h[a.feld] + menge, min, max);
    if (a.feld !== 'loyal') merke(z, `${h.name}: ${{ leben: 'Leben', beutel: 'Beutel', gold: 'Gold' }[a.feld]} ${h[a.feld]}.`);
  },
  ruf(z, a) {
    z.ruf = grenze(z.ruf + ganz(a.menge), 0, ZAHLEN.rufMax);
    merke(z, `Ruf ist jetzt ${z.ruf}.`);
  },
  zaehler(z, a, inhalt) {
    const c = (Object.hasOwn(inhalt.zaehler, a.id) && inhalt.zaehler[a.id]) || fehler('Diesen Zähler gibt es nicht.');
    const alt = stand(z, inhalt, a.id);
    const neu = grenze(alt + ganz(a.menge), 0, zaehlerMax(z, c));
    const mehr = neu - alt;
    // Ein Tipp bucht alles: "kostet" zieht dem Helden Aktionspunkte ab, "je" gibt ihm etwas.
    const h = a.held && (c.je || c.kostet) ? held(z, a.held) : null;
    if (h && c.kostet && mehr && zugZeit(z)) {
      const zug = zugVon(z, h), punkte = zug.punkte - mehr * c.kostet;
      if (punkte < 0) fehler(`${h.name} hat keinen Aktionspunkt mehr.`);
      h.zug = { ...zug, punkte: Math.min(maxPunkte(z), punkte) };
    }
    z.zaehler[a.id] = neu;
    // "auch": dieser Zähler zählt einen zweiten gleich mit.
    if (c.auch && mehr) wirke(z, { [c.auch]: mehr }, null, inhalt);
    if (h && c.je && mehr) {
      const echt = wirke(z, Object.fromEntries(Object.entries(c.je).map(([feld, n]) => [feld, n * mehr])), h.id, inhalt);
      if (echt.beutel) merke(z, `${h.name} trägt jetzt ${h.beutel} Beutel.`);
    }
    if (c.offen) {
      // Mehrere Tipps nacheinander ergeben nur eine Zeile in „Was geschah“.
      const davor = z.protokoll.at(-1);
      if (davor?.runde === z.runde && !davor.nurSL && davor.text.startsWith(`${c.text}: `)) z.protokoll.pop();
      merke(z, `${c.text}: ${z.zaehler[a.id]}.`);
    }
  },
  nachricht(z, a, inhalt) {
    if (!Object.hasOwn(ARTEN, a.art)) fehler('Bitte wähle eine Art: Geheim, Teilen oder Neutral.');
    const an = a.an || null;
    if (an) held(z, an);
    neueNachricht(z, { von: 'sl', an, art: a.art, text: text(a.text, 600) });
    if (!a.vorschlag) return;
    const v = [...inhalt.nachrichten, ...inhalt.gelegenheiten].find((x) => x.id === a.vorschlag) || fehler('Diesen Vorschlag gibt es nicht.');
    // Nachrichten "jeHeld" gehen an mehrere: gemerkt wird dann auch, an wen.
    const marke = v.jeHeld && an ? `${v.id}:${an}` : v.id;
    if (!z.gesendet.includes(marke)) z.gesendet.push(marke);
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
  // Die Figur, um die es bei der Wahl geht. 'auto' nimmt die niedrigste Loyalität, '' heißt: kein Held.
  betroffen(z, a, inhalt, zufall) {
    const regel = inhalt.wahl?.betroffen;
    if (!regel || z.phase !== 'quest' || z.wahl) fehler('Das geht gerade nicht.');
    if (a.held !== 'auto') { z.betroffen = a.held ? held(z, a.held).id : ''; return; }
    const tief = Math.min(...z.helden.map((h) => h.loyal));
    const wer = tief <= regel.loyalBis ? z.helden.filter((h) => h.loyal === tief) : [];
    z.betroffen = wer.length ? wer[Math.floor(zufall() * wer.length)].id : '';
  },
  wahl_oeffnen(z, a, inhalt) {
    if (!inhalt.wahl || z.phase !== 'quest' || z.wahl) fehler('Das geht gerade nicht.');
    if (inhalt.wahl.betroffen && z.betroffen == null) fehler('Lege erst fest, wen es trifft.');
    z.wahl = { stimmen: {}, zweig: null };
  },
  // Wer nichts wählt, bekommt "leer". "zwang" überschreibt die Wahl ab einer Loyalität.
  wahl_aufdecken(z, a, inhalt) {
    const w = z.wahl;
    if (!w || w.zweig) fehler('Es gibt nichts aufzudecken.');
    const { leer = 'a', zwang, zweige = {} } = inhalt.wahl;
    w.gilt = {}; w.gezwungen = [];
    for (const h of z.helden) {
      let option = w.stimmen[h.id] || leer;
      if (zwang && h.loyal >= zwang.loyalAb && option !== zwang.option) { option = zwang.option; w.gezwungen.push(h.id); }
      w.gilt[h.id] = option;
    }
    const alle = Object.values(w.gilt);
    w.zweig = alle.every((x) => x === alle[0]) ? alle[0] : 'gemischt';
    z.runde = 0; z.runden = mitExtraRunden(z, zweige[w.zweig]?.runden || 0);
    // Zähler, deren Startwert davon abhängt, wie viele so gewählt haben
    for (const [id, c] of Object.entries(inhalt.zaehler)) {
      const n = c.startNachWahl ? alle.filter((x) => x === c.startNachWahl.option).length : 0;
      if (n) z.zaehler[id] = c.startNachWahl.werte[Math.min(n, c.startNachWahl.werte.length) - 1];
    }
    merke(z, 'Die Wahl ist aufgedeckt.');
  },
  wahl_zuruecknehmen(z, a, inhalt) {
    if (!z.wahl || z.phase !== 'quest') fehler('Das geht gerade nicht.');
    z.wahl = null; z.runde = 0; z.runden = 0;
    for (const [id, c] of Object.entries(inhalt.zaehler)) if (c.startNachWahl) delete z.zaehler[id];
  },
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
  entscheidung_zurueck(z, a, inhalt) {
    const i = z.erledigt.findIndex((x) => x.id === a.id && x.held === (a.held || null));
    if (i < 0) fehler('Das war noch nicht entschieden.');
    const [x] = z.erledigt.splice(i, 1);
    nimmZurueck(z, x.echt, x.held, inhalt);
  },
  platz_freigeben(z, a) {
    const h = held(z, a.held);
    if (z.phase === 'lobby') z.helden = z.helden.filter((x) => x !== h);
    else Object.assign(h, { frei: true, tokenHash: null });
    merke(z, `Der Platz von ${h.name} ist frei.`);
  },
  // Ergebnis entweder nach einem Zähler ("ab") oder vom Spielleiter gewählt ("id").
  beenden(z, a, inhalt) {
    if (z.phase !== 'quest') fehler('Gerade läuft keine Quest.');
    const c = inhalt.ergebnisZaehler && inhalt.zaehler[inhalt.ergebnisZaehler];
    const wert = c ? stand(z, inhalt, inhalt.ergebnisZaehler) : 0;
    const stufe = (c ? [...inhalt.ergebnis].sort((x, y) => y.ab - x.ab).find((x) => wert >= x.ab) : inhalt.ergebnis.find((x) => x.id === a.wahl))
      || fehler('Bitte wähle, wie die Quest ausgegangen ist.');
    z.helden.forEach((h) => { h.gold += stufe.gold; });
    z.ergebnis = { gold: stufe.gold, text: stufe.text, name: stufe.name || null, wirkung: stufe.wirkung || null, echt: wirke(z, { ruf: stufe.ruf }, null, inhalt) };
    z.phase = 'ende'; z.gelegenheit = null;
    merke(z, `Die Quest ist vorbei.${c ? ` ${c.text}: ${wert}.` : ''}`);
  },
  wieder_oeffnen(z, a, inhalt) {
    if (z.phase !== 'ende') fehler('Die Quest ist noch nicht vorbei.');
    z.helden.forEach((h) => { h.gold = Math.max(0, h.gold - z.ergebnis.gold); });
    nimmZurueck(z, z.ergebnis.echt, null, inhalt);
    z.phase = 'quest'; z.ergebnis = null; z.abschluss = false;
  },
  abschluss_zeigen(z, a, inhalt) {
    if (z.phase !== 'ende' || !inhalt.abschluss) fehler('Die Schlussseite gibt es erst am Ende.');
    z.abschluss = !z.abschluss;
  },
  // Andere oder nächste Quest. Ruf, Gold und Loyalität bleiben, alles andere beginnt neu.
  // Ob es die Quest gibt, hat der Server schon geprüft.
  quest_waehlen(z, a, inhalt) {
    if (z.phase === 'quest') fehler('Erst die laufende Quest beenden.');
    if (z.phase === 'ende') {
      (z.chronik ||= []).push({
        titel: inhalt.titel,
        wirkung: wirkungen(z, inhalt),
        ausgang: z.ergebnis ? [z.ergebnis.name, z.ergebnis.text].filter(Boolean).join(': ') : '',
        entscheidungen: z.erledigt.map((x) => `${x.held ? `${z.helden.find((h) => h.id === x.held)?.name || '?'}: ` : ''}${inhalt.entscheidungen[x.id].text}`),
      });
    }
    Object.assign(z, { quest: a.quest, phase: 'lobby', runde: 0, runden: 0, nachrichten: [], proben: [], gelegenheit: null, erledigt: [], zaehler: {}, gesendet: [], ergebnis: null, wahl: null, betroffen: null, brett: null, orte: {}, protokoll: [], abschluss: false });
    z.helden.forEach((h) => { Object.assign(h, { leben: h.max, beutel: 0, loyalStart: h.loyal }); delete h.zug; });
  },
};

Object.assign(LEITER, regelAktionen({ fehler, held, merke, zugZeit, zugVon, maxPunkte }));

// --- Gemeinsames Spielfeld: Figuren, Zeichen und ein Aushang. Nur der Spielleiter ändert es, alle sehen es. ---
// Plätze auf der Karte sind Tausendstel von Breite und Höhe, so passen sie zu jeder Karte und jedem Bildschirm.
const leeresBrett = () => ({ figuren: {}, zeichen: [], text: '' });
const brettVon = (z) => (z.brett ||= leeresBrett()); // ältere Räume haben noch keins
const platz = (a) => {
  const gut = (v) => Number.isInteger(v) && v >= 0 && v <= 1000;
  return gut(a.x) && gut(a.y) ? { x: a.x, y: a.y } : fehler('Dieser Platz liegt nicht auf der Karte.');
};
const zeichenNr = (b, nr) => b.zeichen.find((x) => x.nr === nr) || fehler('Dieses Zeichen gibt es nicht mehr.');

Object.assign(LEITER, {
  brett_figur(z, a, inhalt) {
    const { id } = held(z, a.held);
    if (a.weg) { delete brettVon(z).figuren[id]; return; }
    const p = (brettVon(z).figuren[id] = platz(a));
    // Zieht der Spielleiter eine Figur, zählt der nächste Ort als ihr Standort.
    const k = landkarte(inhalt);
    if (k) (z.orte ||= {})[id] = naechsterOrt(k, p.x, p.y);
  },
  brett_zeichen(z, a) {
    const b = brettVon(z);
    if (a.nr != null) {
      const x = zeichenNr(b, a.nr);
      if (a.weg) b.zeichen = b.zeichen.filter((y) => y !== x); else Object.assign(x, platz(a));
      return;
    }
    if (!Object.hasOwn(BRETTZEICHEN, a.art)) fehler('Dieses Zeichen gibt es nicht.');
    if (b.zeichen.length >= ZAHLEN.brettZeichen) fehler('Das Spielfeld ist voll. Nimm erst ein Zeichen weg.');
    const name = typeof a.name === 'string' ? a.name.trim().slice(0, 16) : '';
    b.zeichen.push({ nr: ++z.nr, art: a.art, name, ...platz(a) });
  },
  // Leerer Text nimmt den Aushang ab.
  brett_text(z, a) { brettVon(z).text = typeof a.text === 'string' ? a.text.trim().slice(0, 2000) : ''; },
  brett_leeren(z) { z.brett = { ...leeresBrett(), ...(z.brett?.klang && { klang: z.brett.klang }) }; },
  // Ton für das Spielfeld. Nur ändern, was mitgeschickt wird. Ein Geräusch bekommt eine Nummer, damit jedes Gerät es genau einmal spielt.
  brett_klang(z, a) {
    const k = { musik: '', kulisse: '', laut: KLAENGE.lautStart, ...brettVon(z).klang };
    const bekannt = (art, name) => (typeof name === 'string' && Object.hasOwn(KLAENGE[art], name) ? name : fehler('Diesen Klang gibt es nicht.'));
    for (const art of ['musik', 'kulisse']) if (a[art] != null) k[art] = a[art] === '' ? '' : bekannt(art, a[art]);
    if (a.laut != null) k.laut = Number.isInteger(a.laut) && a.laut >= 1 && a.laut <= KLAENGE.lautMax ? a.laut : fehler('So laut geht es nicht.');
    if (a.geraeusch != null) k.geraeusch = { nr: ++z.nr, name: bekannt('geraeusch', a.geraeusch) };
    brettVon(z).klang = k;
  },
});

// Was alle sehen. Figuren ohne Held (Platz entfernt) fallen heraus.
function brettSicht(z) {
  const b = z.brett || leeresBrett();
  return { ...b, figuren: Object.fromEntries(Object.entries(b.figuren).filter(([id]) => z.helden.some((h) => h.id === id))) };
}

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
  const marken = inhalt.marken.map((m) => (m === 'letzte' ? z.runden : m));
  const zweig = z.wahl?.zweig || null;
  const zaehler = ([id, c]) => ({ id, text: c.text, einheit: c.einheit, bild: c.bild, hinweis: c.hinweis, stand: stand(z, inhalt, id), ziel: zaehlerZiel(z, c), max: zaehlerMax(z, c) });
  const abladen = Object.values(inhalt.zaehler).find((c) => c.abladen)?.abladen || null;
  const kopf = {
    // Eine Quest darf die Helferwürfel begrenzen; was der Spielleiter einstellt, geht vor.
    regeln: { ...regelnFuer(z), ...(inhalt.helferMax != null && z.einstellungen?.zahlen?.helferMax == null && { helferMax: inhalt.helferMax }) }, questId: inhalt.id, quest: inhalt.titel, texte: inhalt.texte, karte: inhalt.karte, abladen,
    offen: Object.entries(inhalt.zaehler).filter(([, c]) => c.offen && (!c.zweig || c.zweig === zweig)).map(zaehler),
    punkte: maxPunkte(z), taten: inhalt.taten, nurProben: inhalt.proben,
    // Was Drohen außer Ruf noch bewirkt, nur bei Zählern, die alle sehen
    beiDrohen: Object.entries(inhalt.beiDrohen).filter(([id]) => inhalt.zaehler[id]?.offen).map(([id, n]) => `${inhalt.zaehler[id].text} ${n > 0 ? '+' : '−'}${Math.abs(n)}`),
    marken, phase: z.phase, runde: z.runde, runden: z.runden,
    ruf: z.ruf, proben: z.proben, ergebnis: z.ergebnis && { gold: z.ergebnis.gold, text: z.ergebnis.text },
    brett: brettSicht(z),
    abschluss: abschluss(z, inhalt),
    // Namen der Orte auf der Karte dieser Quest
    orte: Object.fromEntries(Object.entries(landkarte(inhalt)?.orte || {}).map(([id, [name]]) => [id, name])),
  };
  const offen = (h) => {
    const { id, name, frei, leben, max, beutel, gold } = h;
    return { id, name, frei, leben, max, beutel, gold, klasse: HELDEN[id].klasse, punkte: zugZeit(z) ? zugVon(z, h).punkte : null, ort: ortVon(z, h, inhalt) };
  };
  const mitWuerfeln = (h) => ({
    ...offen(h), vorteil: heldWerte(z, h.id).vorteil,
    heilt: heldWerte(z, h.id).heilt || 0,
    wuerfel: Object.fromEntries(Object.keys(FERTIGKEITEN).map((f) => [f, wuerfelzahl(z, h.id, f)])),
  });
  if (rolle === 'sl') {
    return {
      ...kopf, rolle, helden: z.helden.map((h) => ({ ...mitWuerfeln(h), loyal: h.loyal, loyalGrenzen: loyalGrenzen(inhalt, h) })), nachrichten: z.nachrichten,
      chronik: z.chronik || [],
      gelegenheit: z.gelegenheit, wahl: z.wahl || null, betroffen: z.betroffen ?? null, erledigt: z.erledigt.map(({ id, held: wer, runde }) => ({ id, held: wer, runde })),
      zaehler: Object.fromEntries(Object.entries(inhalt.zaehler).map((e) => [e[0], zaehler(e)])),
      gesendet: z.gesendet, protokoll: z.protokoll,
      einstellungen: regelSicht(z, maxPunkte(z)),
    };
  }
  // Der große Bildschirm gehört niemandem: nur, was am Tisch ohnehin jeder sehen darf.
  if (rolle === 'brett') return { ...kopf, rolle, helden: z.helden.map(offen) };
  const ich = held(z, rolle);
  const g = z.gelegenheit?.held === rolle ? { status: z.gelegenheit.status } : null;
  const zug = zugZeit(z) ? zugVon(z, ich) : null;
  const post = (h) => z.nachrichten.filter((n) => n.von === 'sl' && (!n.an || n.an === h.id) && !n.gelesen.includes(h.id)).length;
  // Vor dem Aufdecken sieht jeder nur die eigene Wahl, von Zwang erfährt man erst danach.
  const meineWahl = () => {
    const w = z.wahl, q = inhalt.wahl;
    if (!w || !q) return null;
    const texte = (hid) => (hid === z.betroffen && q.betroffenOptionen) || q.optionen;
    return {
      frage: q.frage, optionen: texte(rolle), meine: w.stimmen[rolle] || null, zweig: w.zweig,
      alle: w.zweig && z.helden.filter((h) => w.gilt[h.id]).map((h) => ({ id: h.id, name: h.name, text: texte(h.id)[w.gilt[h.id]] })),
      gezwungen: w.zweig && w.gezwungen.includes(rolle) ? q.zwang.text : null,
      rolle: (w.zweig && q.zweige?.[w.zweig]?.rolle?.[w.gilt[rolle]]) || null,
    };
  };
  const ruft = (h) => (z.gelegenheit?.held === h.id && z.gelegenheit.status === 'wartet') || (!!z.wahl && !z.wahl.zweig && !z.wahl.stimmen[h.id]);
  return {
    // Manche Ausgänge der Wahl nehmen die eigene Figur aus der Hand.
    ...kopf, rolle, wahl: meineWahl(), ohneZug: !!(z.wahl?.zweig && inhalt.wahl?.zweige?.[z.wahl.zweig]?.ohneZug?.includes(z.wahl.gilt[rolle])), ich: { ...mitWuerfeln(ich), ...(schalter(z).loyalSichtbar && { loyal: ich.loyal }) }, helden: z.helden.map(offen), gelegenheit: g,
    zug: zug && { punkte: zug.punkte, probe: zug.probe, gratis: zug.gratis, letzte: zug.zurueck.at(-1)?.tat || null,
      // Wohin der nächste Schritt führen kann
      nach: landkarte(inhalt) ? nachbarn(landkarte(inhalt), ortVon(z, ich, inhalt)) : [],
      helfen: helfbar(z, ich, inhalt) },
    // Die Figuren auf diesem Handy (zwei, wenn jemand allein spielt)
    meine: eigene(z, ich).map((h) => ({
      id: h.id, name: h.name, post: post(h), ruft: ruft(h),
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
