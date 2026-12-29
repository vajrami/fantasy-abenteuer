// Spielleiter entlasten: Helden laufen selbst, ein Tipp bucht alles.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { anwenden, beitreten, neueRunde, sicht } from '../supabase/functions/spiel/logik.js';
import { KARTEN, naechsterOrt, punkt } from '../supabase/functions/spiel/orte.js';
import { vervollstaendige } from '../supabase/functions/spiel/quest.js';

const roh = JSON.parse(fs.readFileSync(new URL('./beispiel-inhalt.json', import.meta.url)));
const inhalt = vervollstaendige('inhalt', {
  ...roh,
  zaehler: { ...roh.zaehler, marte: { text: 'Beutel von Marte', ziel: 2, je: { beutel: 1 } }, damm: { text: 'Punkte am Damm', ziel: 2, kostet: 1 } },
});
const sl = (z, aktion) => anwenden(z, 'sl', aktion, inhalt);
const gestartet = () => sl(sl(['krieger', 'schurke'].reduce((z, id) => beitreten(z, { held: id, name: id, tokenHash: id }), neueRunde()), { typ: 'starten' }), { typ: 'runde' });
const geh = (z, id, nach) => anwenden(z, id, { typ: 'zug', tat: 'schritt', nach }, inhalt);

test('Orte passen zu den gezeichneten Karten', () => {
  for (const [datei, skript] of [['unterfurt', 'dorf'], ['kesselbach', 'kesselbach'], ['muehle', 'muehle']]) {
    const py = fs.readFileSync(new URL(`../tools/${skript}.py`, import.meta.url), 'utf8');
    const k = KARTEN[`${datei}.svg`];
    const zeile = (name) => py.split('\n').find((l) => l.startsWith(`${name} = `));
    const paare = (name, muster) => [...zeile(name).matchAll(muster)].map((m) => m.slice(1));
    assert.deepEqual(Object.entries(k.orte).map(([id, [, x, y]]) => [id, String(x), String(y)]), paare('ORT', /'(\w+)': \((\d+), (\d+)\)/g));
    assert.deepEqual(k.wege, paare('WEGE', /\('(\w+)', '(\w+)'\)/g));
    for (const id of Object.keys(k.orte)) assert.equal(naechsterOrt(k, punkt(k, id).x, punkt(k, id).y), id);
  }
});

test('Held läuft auf einem Weg, die Figur zieht mit, Zurücknehmen geht', () => {
  let z = gestartet();
  assert.deepEqual(sicht(z, 'krieger', inhalt).zug.nach, ['platz']);
  assert.throws(() => geh(z, 'krieger', 'damm'), /kein Weg/);
  z = geh(z, 'krieger', 'platz');
  const s = sicht(z, 'krieger', inhalt);
  assert.deepEqual([s.ich.ort, s.zug.punkte, s.brett.figuren.krieger], ['platz', 2, punkt(KARTEN['unterfurt.svg'], 'platz')]);
  z = anwenden(z, 'krieger', { typ: 'zug_zurueck' }, inhalt);
  assert.deepEqual([z.orte.krieger, z.helden[0].zug.punkte], ['karren', 3]);
});

test('Zieht der Spielleiter eine Figur, gilt der nächste Ort', () => {
  const z = sl(gestartet(), { typ: 'brett_figur', held: 'krieger', ...punkt(KARTEN['unterfurt.svg'], 'korn') });
  assert.equal(z.orte.krieger, 'korn');
});

test('Ein Tipp bucht Zähler und Beutel oder Punkte', () => {
  let z = sl(gestartet(), { typ: 'zaehler', id: 'marte', menge: 5, held: 'krieger' });
  assert.deepEqual([z.zaehler.marte, z.helden[0].beutel], [2, 2]);
  z = sl(z, { typ: 'zaehler', id: 'marte', menge: -1, held: 'krieger' });
  assert.deepEqual([z.zaehler.marte, z.helden[0].beutel], [1, 1]);
  z = sl(z, { typ: 'zaehler', id: 'damm', menge: 1, held: 'schurke' });
  assert.equal(z.helden[1].zug.punkte, 2);
  z.helden[1].zug.punkte = 0;
  assert.throws(() => sl(z, { typ: 'zaehler', id: 'damm', menge: 1, held: 'schurke' }), /keinen Aktionspunkt/);
});

test('Neue Quest: Ausgang steht in der Chronik, „Was geschah“ beginnt leer', () => {
  const zahlen = { ...inhalt, ergebnisZaehler: null, ergebnis: [{ id: 'gut', name: 'Gut', gold: 1, text: 'Schön.' }] };
  let z = anwenden(gestartet(), 'sl', { typ: 'beenden', wahl: 'gut' }, zahlen);
  z = anwenden(z, 'sl', { typ: 'quest_waehlen', quest: 'quest-2' }, zahlen);
  assert.deepEqual([z.chronik[0].ausgang, z.protokoll], ['Gut: Schön.', []]);
});

test('Geben und Heilen nur am selben Ort', () => {
  let z = gestartet();
  z = geh(z, 'krieger', 'platz');
  z.helden[1].beutel = 2;
  assert.throws(() => anwenden(z, 'schurke', { typ: 'zug', tat: 'geben', ziel: 'krieger', menge: 1 }, inhalt), /nicht bei dir/);
});

test('Helfen am Ort zählt selbst, kostet einen Punkt und lässt sich zurücknehmen', () => {
  const mit = { ...inhalt, zaehler: { ...inhalt.zaehler, damm: { text: 'Damm', ziel: 2, knopf: 'Helfen', platz: 'platz', ab: 1 } } };
  let z = geh(gestartet(), 'krieger', 'platz');
  assert.deepEqual(sicht(z, 'krieger', mit).zug.helfen.map((x) => x.id), ['damm']);
  assert.deepEqual(sicht(z, 'schurke', mit).zug.helfen, []);
  z = anwenden(z, 'krieger', { typ: 'zug', tat: 'helfen', zaehler: 'damm' }, mit);
  assert.deepEqual([z.zaehler.damm, z.helden[0].zug.punkte], [1, 1]);
  z = anwenden(z, 'krieger', { typ: 'zug_zurueck' }, mit);
  assert.deepEqual([z.zaehler.damm, z.helden[0].zug.punkte], [0, 2]);
});

test('Eine verschickte Gelegenheit wird nicht noch einmal gezogen, der Aushang geht beim Rundenwechsel ab', () => {
  let z = sl(gestartet(), { typ: 'gelegenheit', held: 'krieger' });
  z.gesendet = ['g1'];
  z = anwenden(z, 'krieger', { typ: 'gelegenheit' }, inhalt, () => 0.99);
  z = { ...z, gelegenheit: { held: 'krieger', status: 'wartet' }, gesendet: ['g6'] };
  assert.equal(anwenden(z, 'krieger', { typ: 'gelegenheit' }, inhalt, () => 0.99).gelegenheit.wurf, 5);
  z = sl(sl(z, { typ: 'brett_text', text: 'Hallo' }), { typ: 'runde' });
  assert.equal(z.brett.text, '');
});

test('Schlussseite: erst auf Knopfdruck, nur Sätze mit „wirkung“', () => {
  const mit = vervollstaendige('inhalt', { ...roh, zielBeutel: 0, zaehler: {}, abschluss: { titel: 'Ende' },
    ergebnis: [{ id: 'gut', gold: 1, text: 'x', wirkung: 'Gewonnen.' }],
    entscheidungen: { a: { text: 'Geheim', gruppe: true }, b: { text: 'B', wirkung: '{name} half.' } } });
  const sl2 = (z, aktion) => anwenden(z, 'sl', aktion, mit);
  let z = sl2(sl2(gestartet(), { typ: 'entscheidung', id: 'a' }), { typ: 'entscheidung', id: 'b', held: 'krieger' });
  assert.throws(() => sl2(z, { typ: 'abschluss_zeigen' }), /erst am Ende/);
  z = sl2(z, { typ: 'beenden', wahl: 'gut' });
  assert.equal(sicht(z, 'krieger', mit).abschluss, null);
  z = sl2(z, { typ: 'abschluss_zeigen' });
  assert.deepEqual(sicht(z, 'brett', mit).abschluss.quests.map((q) => q.wirkung), [['Gewonnen.', 'krieger half.']]);
});

test('Eine Quest begrenzt die Helferwürfel, der Spielleiter geht vor', () => {
  const mit = { ...inhalt, helferMax: 1 };
  const z = gestartet();
  assert.equal(sicht(z, 'krieger', mit).regeln.helferMax, 1);
  assert.equal(sicht(sl(z, { typ: 'regel', id: 'helferMax', menge: 1 }), 'krieger', mit).regeln.helferMax, 3);
});

test('Schlussseite fasst gleiche Sätze zusammen', () => {
  const mit = vervollstaendige('inhalt', { ...roh, zielBeutel: 0, zaehler: {}, abschluss: { titel: 'Ende' }, ergebnis: [{ id: 'gut', gold: 1, text: 'x' }],
    entscheidungen: { b: { text: 'B', jeHeld: true, wirkung: '{name} hat geholfen.' } } });
  let z = gestartet();
  for (const [typ, mehr] of [['entscheidung', { id: 'b', held: 'krieger' }], ['entscheidung', { id: 'b', held: 'schurke' }], ['beenden', { wahl: 'gut' }], ['abschluss_zeigen', {}]]) z = anwenden(z, 'sl', { typ, ...mehr }, mit);
  assert.deepEqual(sicht(z, 'brett', mit).abschluss.quests[0].wirkung, ['krieger und schurke haben geholfen.']);
});
