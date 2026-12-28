import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { anwenden, beitreten, neueRunde, sicht, wuerfelzahl } from '../supabase/functions/spiel/logik.js';
import { vervollstaendige } from '../supabase/functions/spiel/quest.js';

const inhalt = vervollstaendige('inhalt', JSON.parse(fs.readFileSync(new URL('./beispiel-inhalt.json', import.meta.url))));
const immer = (augen) => () => (augen - 0.5) / 6;
const sl = (z, aktion) => anwenden(z, 'sl', aktion, inhalt);
const tu = (z, held, aktion, zufall) => anwenden(z, held, aktion, inhalt, zufall);
const runde = () => ['krieger', 'heiler'].reduce((z, id) => beitreten(z, { held: id, name: id, tokenHash: id }), neueRunde());
const imSpiel = () => sl(sl(runde(), { typ: 'starten' }), { typ: 'runde' });

test('Schwierigkeit ändert Erfolg, Rasten und Rundenzahl, auch mitten im Spiel', () => {
  const start = imSpiel();
  let z = sl(start, { typ: 'stufe', stufe: 'schwer' });
  assert.equal(z.runden, start.runden - 1);
  assert.equal(tu(z, 'krieger', { typ: 'probe', fertigkeit: 'kampf' }, immer(4)).proben[0].erfolge, 0);
  z.helden[0].leben = 5;
  assert.equal(tu(z, 'krieger', { typ: 'zug', tat: 'rasten' }).helden[0].leben, 6);
  z = sl(z, { typ: 'stufe', stufe: 'normal' });
  assert.equal(z.runden, start.runden);
  assert.deepEqual(z.einstellungen.zahlen, {});
});

test('Rundenzahl geht nie unter die laufende Runde', () => {
  let z = imSpiel();
  z = sl(sl(z, { typ: 'runde' }), { typ: 'runde' });
  for (let i = 0; i < 8; i++) z = sl(z, { typ: 'regel', id: 'rundenExtra', menge: -1 });
  assert.equal(z.runden, 3);
  assert.equal(z.einstellungen.zahlen.rundenExtra, -4);
});

test('Aktionspunkte: Raum geht vor Quest, laufender Zug wird angepasst', () => {
  let z = tu(imSpiel(), 'krieger', { typ: 'zug', tat: 'schritt' });
  z = sl(z, { typ: 'regel', id: 'punkte', menge: 1 });
  assert.equal(z.helden[0].zug.punkte, 3);
  assert.equal(sicht(z, 'krieger', inhalt).punkte, 4);
  z = sl(z, { typ: 'regel', id: 'punkte', menge: -1 });
  assert.equal(z.helden[0].zug.punkte, 2);
  assert.equal(sl(z, { typ: 'alle_punkte' }).helden[0].zug.punkte, 3);
});

test('Heldenwerte gelten für Würfel und Leben, Standard setzt alles zurück', () => {
  let z = sl(imSpiel(), { typ: 'heldenregel', held: 'krieger', id: 'leben', menge: 1 });
  z = sl(z, { typ: 'heldenregel', held: 'krieger', id: 'kampf', menge: 1 });
  assert.deepEqual([z.helden[0].leben, z.helden[0].max, wuerfelzahl(z, 'krieger', 'kampf')], [11, 11, 4]);
  z = sl(z, { typ: 'regeln_standard' });
  assert.deepEqual([z.helden[0].leben, z.helden[0].max, wuerfelzahl(z, 'krieger', 'kampf'), z.einstellungen], [10, 10, 3, undefined]);
  assert.throws(() => sl(z, { typ: 'heldenregel', held: 'krieger', id: 'heilt', menge: 1 }), /gibt es nicht/);
  assert.throws(() => sl(z, { typ: 'regel', id: 'constructor', menge: 1 }), /gibt es nicht/);
  assert.throws(() => sl(z, { typ: 'regel', id: 'rast', menge: 20 }), /gültige Zahl/);
});

test('Sichtbarkeit und Rechte; nur der Spielleiter stellt ein', () => {
  let z = imSpiel();
  assert.equal(sicht(z, 'krieger', inhalt).ich.loyal, undefined);
  assert.equal(sicht(z, 'krieger', inhalt).einstellungen, undefined);
  z = sl(z, { typ: 'schalter', id: 'loyalSichtbar', an: true });
  z = sl(z, { typ: 'schalter', id: 'selbstAendern', an: false });
  assert.equal(sicht(z, 'krieger', inhalt).ich.loyal, 5);
  assert.throws(() => tu(z, 'krieger', { typ: 'leben', menge: 1 }), /nur der Spielleiter/);
  assert.throws(() => tu(z, 'krieger', { typ: 'regel', id: 'rast', menge: 1 }), /geht hier nicht/);
});

test('Einstellungen bleiben in der nächsten Quest', () => {
  let z = sl(runde(), { typ: 'stufe', stufe: 'leicht' });
  z = sl(z, { typ: 'quest_waehlen', quest: 'quest-2' });
  assert.equal(z.einstellungen.zahlen.erfolgAb, 3);
});
