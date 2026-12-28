// Was der Spielleiter für seinen Raum ändern darf. Der Standard steht in werte.js;
// hier stehen die Grenzen. Gespeichert wird nur, was vom Standard abweicht (z.einstellungen).
// Die Liste geht mit an das Handy des Spielleiters: neuer Regler = nur ein Eintrag hier.
import { HELDEN, REGELN, ZAHLEN } from './werte.js';

const REGLER = {
  punkte: { name: 'Aktionspunkte pro Zug', min: 1, max: 6 },
  erfolgAb: { name: 'Würfel zählt ab', min: 2, max: 6 },
  rast: { name: 'Leben beim Rasten', min: 0, max: 6 },
  aufstehen: { name: 'Leben nach dem Aufhelfen', min: 1, max: 8 },
  helferMax: { name: 'Höchstens Würfel durch Helfer', min: 0, max: 4 },
  drohenRuf: { name: 'Ruf, den Drohen kostet', min: 0, max: 3 },
  rufStark: { name: 'Bonus beim Reden ab Ruf', min: 2, max: 10 },
  rufSchwach: { name: 'Abzug beim Reden bis Ruf', min: 0, max: 4 },
  rundenExtra: { name: 'Runden mehr oder weniger', min: -4, max: 8 },
};
const HELDENREGLER = {
  leben: { name: 'Leben', min: 1, max: 15 },
  kampf: { name: 'Kampf', min: 1, max: 6 },
  reden: { name: 'Reden', min: 1, max: 6 },
  drohen: { name: 'Drohen', min: 1, max: 6 },
  wahrnehmung: { name: 'Wahrnehmung', min: 1, max: 6 },
  heilt: { name: 'Heilkraft', min: 1, max: 8 },
};
const SCHALTER = {
  loyalSichtbar: { name: 'Helden sehen ihre Loyalität', standard: false },
  selbstAendern: { name: 'Helden ändern Leben und Beutel selbst', standard: true },
};
// Eine Stufe setzt genau diese vier Zahlen, alle anderen bleiben.
const STUFEN = {
  leicht: { name: 'Leicht', zahlen: { erfolgAb: 3, rast: 3, aufstehen: 4, rundenExtra: 1 } },
  normal: { name: 'Normal', zahlen: { erfolgAb: ZAHLEN.erfolgAb, rast: ZAHLEN.rast, aufstehen: ZAHLEN.aufstehen, rundenExtra: 0 } },
  schwer: { name: 'Schwer', zahlen: { erfolgAb: 5, rast: 1, aufstehen: 2, rundenExtra: -1 } },
};

const standard = (id) => ZAHLEN[id] ?? 0;
export const zahlen = (z) => ({ ...ZAHLEN, rundenExtra: 0, ...z.einstellungen?.zahlen });
export const schalter = (z) => ({ ...Object.fromEntries(Object.entries(SCHALTER).map(([id, s]) => [id, s.standard])), ...z.einstellungen?.schalter });
export function heldWerte(z, id) {
  const h = { ...HELDEN[id], ...z.einstellungen?.helden?.[id] };
  if (h.heilt && h.heilt !== HELDEN[id].heilt) h.vorteil = `Heilt ${h.heilt} Leben für 1 Aktionspunkt.`;
  return h;
}
// Die Zahlen, wie sie in diesem Raum gelten, für die Handys.
export function regelnFuer(z) {
  const { loyalStart, loyalMax, ...offen } = zahlen(z);
  // Vom Schalter zur Loyalität erfahren die Helden nichts, nur das Ergebnis in ihrer Sicht.
  return { ...REGELN, ...offen, selbstAendern: schalter(z).selbstAendern };
}
// Runden einer Quest samt Zu- oder Abschlag. 0 heißt: noch keine Runden.
export const mitExtraRunden = (z, runden) => (runden ? Math.min(20, Math.max(1, runden + zahlen(z).rundenExtra)) : 0);

export function regelSicht(z, punkte) {
  const jetzt = { ...zahlen(z), punkte };
  const stufe = Object.keys(STUFEN).find((id) => Object.entries(STUFEN[id].zahlen).every(([k, v]) => jetzt[k] === v)) || null;
  return {
    regler: Object.entries(REGLER).map(([id, r]) => ({ id, ...r, wert: jetzt[id] })),
    helden: Object.keys(HELDEN).map((id) => ({
      id, klasse: HELDEN[id].klasse,
      werte: Object.entries(HELDENREGLER).filter(([k]) => k !== 'heilt' || HELDEN[id].heilt)
        .map(([k, r]) => ({ id: k, ...r, wert: heldWerte(z, id)[k] })),
    })),
    schalter: Object.entries(SCHALTER).map(([id, s]) => ({ id, name: s.name, an: schalter(z)[id] })),
    stufen: Object.entries(STUFEN).map(([id, s]) => ({ id, name: s.name })),
    stufe,
  };
}

// Die Aktionen des Spielleiters. Die Helfer kommen aus logik.js.
export function regelAktionen({ fehler, held, merke, zugZeit, zugVon, maxPunkte }) {
  const eigen = (liste, id) => (Object.hasOwn(liste, id) ? liste[id] : fehler('Diese Einstellung gibt es nicht.'));
  const grenze = (zahl, { min, max }) => Math.min(max, Math.max(min, zahl));
  const schritt = (menge) => (menge === 1 || menge === -1 ? menge : fehler('Das ist keine gültige Zahl.'));
  const ein = (z) => (z.einstellungen ||= { zahlen: {}, helden: {}, schalter: {} });
  const angesagt = (z) => {
    const text = 'Der Spielleiter hat die Regeln angepasst.';
    if (z.protokoll.at(-1)?.text !== text) merke(z, text);
  };

  // Setzt eine Zahl und zieht laufende Runden und Punkte mit.
  function setze(z, id, wert) {
    if (id === 'rundenExtra') {
      let diff = wert - zahlen(z).rundenExtra;
      if (z.phase === 'quest' && z.runden && z.runde <= z.runden) {
        const neu = Math.min(20, Math.max(1, z.runde, z.runden + diff));
        diff = neu - z.runden; z.runden = neu;
      }
      wert = zahlen(z).rundenExtra + diff;
    }
    const alt = maxPunkte(z);
    if (wert === standard(id) && id !== 'punkte') delete ein(z).zahlen[id];
    else ein(z).zahlen[id] = wert;
    const diff = maxPunkte(z) - alt;
    if (!diff || !zugZeit(z)) return;
    for (const h of z.helden) {
      if (h.zug?.runde !== z.runde) continue;
      h.zug = { ...h.zug, punkte: Math.min(maxPunkte(z), Math.max(0, h.zug.punkte + diff)) };
    }
  }
  // Wer mehr oder weniger Höchstleben bekommt, gewinnt oder verliert gleich viel. Am Boden bleibt am Boden.
  function passeLebenAn(z, id) {
    const h = z.helden.find((x) => x.id === id);
    if (!h) return;
    const { leben } = heldWerte(z, id);
    if (h.leben > 0) h.leben = Math.min(leben, Math.max(1, h.leben + leben - h.max));
    h.max = leben;
  }

  return {
    regel(z, a) {
      const r = eigen(REGLER, a.id);
      const jetzt = a.id === 'punkte' ? maxPunkte(z) : zahlen(z)[a.id];
      setze(z, a.id, grenze(jetzt + schritt(a.menge), r));
      angesagt(z);
    },
    stufe(z, a) {
      for (const [id, wert] of Object.entries(eigen(STUFEN, a.stufe).zahlen)) setze(z, id, wert);
      angesagt(z);
    },
    heldenregel(z, a) {
      const r = eigen(HELDENREGLER, a.id), basis = eigen(HELDEN, a.held);
      if (a.id === 'heilt' && !basis.heilt) fehler('Diese Einstellung gibt es nicht.');
      const wert = grenze(heldWerte(z, a.held)[a.id] + schritt(a.menge), r);
      const meine = (ein(z).helden[a.held] ||= {});
      if (wert === basis[a.id]) delete meine[a.id]; else meine[a.id] = wert;
      if (a.id === 'leben') passeLebenAn(z, a.held);
      angesagt(z);
    },
    schalter(z, a) {
      eigen(SCHALTER, a.id);
      ein(z).schalter[a.id] = !!a.an;
      angesagt(z);
    },
    regeln_standard(z) {
      setze(z, 'rundenExtra', 0);
      const alt = maxPunkte(z);
      delete z.einstellungen;
      for (const h of z.helden) {
        passeLebenAn(z, h.id);
        if (zugZeit(z) && h.zug?.runde === z.runde) h.zug.punkte = Math.min(maxPunkte(z), Math.max(0, h.zug.punkte + maxPunkte(z) - alt));
      }
      angesagt(z);
    },
    alle_heilen(z) {
      if (!z.helden.length) fehler('Es ist noch kein Held dabei.');
      for (const h of z.helden) h.leben = held(z, h.id).max;
      merke(z, 'Alle sind wieder bei vollem Leben.');
    },
    alle_punkte(z) {
      if (!zugZeit(z)) fehler('Aktionspunkte gibt es erst in den Runden.');
      for (const h of z.helden) h.zug = { ...zugVon(z, h), punkte: maxPunkte(z), probe: false, zurueck: [] };
      merke(z, 'Alle haben wieder volle Aktionspunkte.');
    },
  };
}
