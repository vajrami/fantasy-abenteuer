// Alle Zahlen, Namen und Helden an einer Stelle. Der Server rechnet damit und schickt
// REGELN an die Handys, damit dort dieselben Zahlen und Namen stehen.
// Was nur zu einer Quest gehört, steht in deren Inhalt (docs/quests.md).

export const NAMEN = { koenig: 'König P.P.', siegel: 'P.P.' };

export const ZAHLEN = {
  punkte: 3, // Aktionspunkte pro Zug
  erfolgAb: 4, // ab dieser Augenzahl zählt ein Würfel
  rast: 2, // Leben beim Rasten
  aufstehen: 3, // Leben nach dem Aufhelfen
  rufStart: 3,
  rufMax: 10,
  rufStark: 5, // ab hier 1 Würfel mehr beim Reden
  rufSchwach: 1, // bis hier 1 Würfel weniger beim Reden
  drohenRuf: 1, // so viel Ruf kostet einmal Drohen
  loyalStart: 5,
  loyalMax: 10,
  helferMax: 2, // höchstens so viele Würfel durch Helden auf dem Feld
  brettZeichen: 30, // so viele Zeichen passen auf das Spielfeld
  // Runden je nach Zahl der Figuren. Wer allein ist, zählt wie zwei.
  runden: { 2: 7, 3: 6, 4: 5, 5: 5 },
};

// heilt: Leben je Aktionspunkt. gratisSchritte: Schritte pro Zug ohne Aktionspunkt.
// Neuer Held: hier eintragen, Symbol in spiel/js/bauteile.js, Farbe in spiel/css/runde.css.
export const HELDEN = {
  krieger: { klasse: 'Krieger', leben: 10, kampf: 3, reden: 2, drohen: 4, wahrnehmung: 1, vorteil: 'Zieht Angriffe auf seinem Feld auf sich.' },
  magierin: { klasse: 'Magierin', leben: 6, kampf: 3, reden: 2, drohen: 4, wahrnehmung: 2, vorteil: 'Greift auch ein Nachbarfeld an.' },
  schurke: { klasse: 'Schurke', leben: 7, kampf: 2, reden: 2, drohen: 3, wahrnehmung: 3, gratisSchritte: 1, vorteil: '1 Schritt pro Zug ist gratis.' },
  heiler: { klasse: 'Heiler', leben: 8, kampf: 2, reden: 3, drohen: 3, wahrnehmung: 2, heilt: 3, vorteil: 'Heilt 3 Leben für 1 Aktionspunkt.' },
  waldlaeufer: { klasse: 'Waldläufer', leben: 8, kampf: 2, reden: 2, drohen: 3, wahrnehmung: 3, vorteil: 'Kennt das Wetter schon vorher.' },
};

// Zeichen, die der Spielleiter auf das Spielfeld setzen kann
export const BRETTZEICHEN = { gegner: 'Gegner', person: 'Person', ding: 'Sache', ziel: 'Ziel' };
// Musik, Kulissen und Geräusche des Spielleiters. Zu jedem Namen gibt es spiel/klang/<name>.mp3.
export const KLAENGE = {
  musik: { unterwegs: 'Unterwegs', hof: 'Am Hof', gefahr: 'Gefahr', ruhe: 'Ruhe' },
  kulisse: { regen: 'Regen', wind: 'Wind', feuer: 'Lagerfeuer', nacht: 'Nacht' },
  geraeusch: { klopfen: 'Klopfen', tuer: 'Tür', schritte: 'Schritte', klinge: 'Klinge', glocke: 'Glocke', muenzen: 'Münzen', buch: 'Buch', wuerfel: 'Würfel' },
  lautMax: 5, lautStart: 3,
};
export const FERTIGKEITEN = { reden: 'Reden', drohen: 'Drohen', wahrnehmung: 'Wahrnehmung', kampf: 'Kampf' };
export const ARTEN = {
  geheim: ['Geheim', 'Behalte das für dich.'],
  teilen: ['Teilen', 'Sag es der Gruppe.'],
  neutral: ['Neutral', 'Entscheide selbst, ob du es erzählst.'],
};
export const TATEN = { schritt: 'Schritt', rasten: 'Rasten', aufhelfen: 'Aufhelfen', heilen: 'Heilen', geben: 'Beutel geben', anderes: 'Etwas anderes' };

// Die Handys der Helden bekommen nichts über die Loyalität.
const { loyalStart, loyalMax, ...offen } = ZAHLEN;
export const REGELN = { ...offen, ...NAMEN, fertigkeiten: FERTIGKEITEN, arten: ARTEN, taten: TATEN, zeichen: BRETTZEICHEN, klaenge: KLAENGE };
