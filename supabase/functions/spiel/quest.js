// Macht aus dem rohen Inhalt einer Quest eine vollständige: alles, was fehlt, wird ergänzt.
// Die Spiellogik kennt nur diese Form. Aufbau einer Quest: docs/quests.md
import { NAMEN } from './werte.js';

const TEXTE = {
  vorher: 'Beim König',
  ankunft: 'Ankunft: Runde 1 beginnen',
  schlussKnopf: 'Abendglocke läuten',
  schluss: 'Die Abendglocke läutet.',
  vorbei: 'Die Abendglocke hat geläutet',
  zuSpaet: 'Die Glocke hat geläutet. Jetzt zählt nur noch, was im Karren liegt.',
  sagt: `${NAMEN.koenig} sagt`,
  kartenHinweis: 'Jeder Weg zwischen zwei Orten ist ein Schritt.',
  helfer: 'für jeden Helden auf deinem Feld',
  vorzeitig: '', // Beschriftung eines Knopfs "direkt zum Schluss"; leer heißt: kein Knopf
};

export function vervollstaendige(id, roh) {
  const zaehler = { ...roh.zaehler };
  // Kurzform für Sammelquests: "zielBeutel" legt den offenen Karren-Zähler an.
  if (roh.zielBeutel) {
    zaehler.karren = { text: 'Beutel im Karren', einheit: 'Beuteln', bild: 'karren', offen: true, abladen: 'in den Karren', ziel: roh.zielBeutel, max: 99, ...zaehler.karren };
  }
  return {
    entscheidungen: {}, nachrichten: [], gelegenheiten: [], abschnitte: [], marken: [], erinnerungen: [], abschluss: null,
    karte: 'unterfurt.svg', punkte: null, taten: null, proben: null, wahl: null, beiDrohen: {}, grenzen: {}, ergebnisZaehler: zaehler.karren ? 'karren' : null,
    ...roh,
    id, nr: roh.nr ?? (Number(id.split('-')[1]) || 1),
    texte: { ...TEXTE, ...roh.texte },
    zaehler,
  };
}

export const alleQuests = (rohe) => Object.fromEntries(Object.entries(rohe)
  .map(([id, roh]) => [id, vervollstaendige(id, roh)])
  .sort(([, a], [, b]) => a.nr - b.nr));
