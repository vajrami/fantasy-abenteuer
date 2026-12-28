import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { anwenden, beitreten, HELDEN, neueRunde, sicht, wuerfelzahl } from '../supabase/functions/spiel/logik.js';
import { antworte, bearbeite, kennwortHash } from '../supabase/functions/spiel/kern.js';
import { ramSpeicher } from '../tools/speicher-ram.js';

const inhalt = JSON.parse(fs.readFileSync(new URL('./beispiel-inhalt.json', import.meta.url)));
const immer = (augen) => () => (augen - 0.5) / 6;
const runde = (...ids) => ids.reduce((z, id) => beitreten(z, { held: id, name: 'N-' + id, tokenHash: 'h-' + id }), neueRunde());
const sl = (z, aktion, zufall) => anwenden(z, 'sl', aktion, inhalt, zufall);
const gestartet = (...ids) => sl(runde(...ids), { typ: 'starten' });
const db = async () => ramSpeicher(inhalt, { salz: 's', hash: await kennwortHash('geheimwort', 's') });

test('jeder Held nur einmal, Runden nach Gruppengröße', () => {
  assert.throws(() => beitreten(runde('krieger'), { held: 'krieger', name: 'X', tokenHash: 'y' }), /vergeben/);
  assert.throws(() => beitreten(neueRunde(), { held: 'constructor', name: 'X', tokenHash: 'y' }), /wähle/);
  const ids = Object.keys(HELDEN);
  assert.deepEqual([1, 2, 3, 4, 5].map((n) => gestartet(...ids.slice(0, n)).runden), [7, 7, 6, 5, 5]);
});

test('4, 5 und 6 sind Erfolge, Drohen kostet Ruf, Ruf hilft beim Reden', () => {
  const z = gestartet('krieger', 'heiler');
  const gut = anwenden(z, 'krieger', { typ: 'probe', fertigkeit: 'drohen' }, inhalt, immer(4));
  assert.equal(gut.proben[0].erfolge, 4); assert.equal(gut.ruf, 2);
  assert.equal(anwenden(z, 'heiler', { typ: 'probe', fertigkeit: 'reden' }, inhalt, immer(3)).proben[0].erfolge, 0);
  assert.deepEqual([1, 3, 5].map((ruf) => wuerfelzahl({ ...z, ruf }, 'heiler', 'reden')), [2, 3, 4]);
});

test('Entscheidung wirkt einmal, schließt die andere aus und lässt sich zurücknehmen', () => {
  const z = gestartet('krieger', 'heiler');
  const a = sl(z, { typ: 'entscheidung', id: 'nehmen', held: 'krieger' });
  assert.deepEqual([a.ruf, a.helden[0].beutel, a.helden[0].loyal], [2, 2, 6]);
  assert.throws(() => sl(a, { typ: 'entscheidung', id: 'lassen', held: 'heiler' }), /schon entschieden/);
  const b = sl(a, { typ: 'entscheidung_zurueck', id: 'nehmen', held: 'krieger' });
  assert.deepEqual([b.ruf, b.helden[0].beutel, b.helden[0].loyal, b.erledigt.length], [3, 0, 5, 0]);
});

test('Bericht gilt je Held, Loyalität bleibt in ihren Grenzen', () => {
  let z = sl(gestartet('krieger', 'heiler'), { typ: 'wert', held: 'krieger', feld: 'loyal', menge: 9 });
  assert.equal(z.helden[0].loyal, 7);
  z = sl(z, { typ: 'entscheidung', id: 'bericht', held: 'krieger' });
  assert.equal(z.helden[0].loyal, 7);
  assert.equal(sl(z, { typ: 'entscheidung_zurueck', id: 'bericht', held: 'krieger' }).helden[0].loyal, 7);
  z = sl(z, { typ: 'entscheidung', id: 'schweigen', held: 'heiler' });
  assert.equal(z.helden[1].loyal, 4);
  assert.throws(() => sl(z, { typ: 'entscheidung', id: 'schweigen', held: 'krieger' }), /schon entschieden/);
});

test('Gelegenheit: würfeln, dann Vorschlag mit Folge senden', () => {
  let z = sl(gestartet('krieger', 'heiler'), { typ: 'gelegenheit', held: 'heiler' });
  z.helden[1].leben = 3;
  assert.throws(() => anwenden(z, 'krieger', { typ: 'gelegenheit' }, inhalt), /keine Gelegenheit/);
  assert.equal(anwenden(z, 'heiler', { typ: 'gelegenheit' }, inhalt, immer(2)).gelegenheit.status, 'nichts');
  z = anwenden(z, 'heiler', { typ: 'gelegenheit' }, inhalt, immer(5));
  assert.deepEqual(z.gelegenheit, { held: 'heiler', status: 'erfolg', wurf: 5 });
  assert.deepEqual(sicht(z, 'heiler', inhalt).gelegenheit, { status: 'erfolg' });
  z = sl(z, { typ: 'nachricht', an: 'heiler', art: 'neutral', text: 'Tee', vorschlag: 'g5' });
  assert.equal(z.gelegenheit, null); assert.equal(z.helden[1].leben, 5);
});

test('Beutel zählen nur im Karren und nach der Glocke nicht mehr', () => {
  let z = gestartet('krieger', 'heiler');
  z = anwenden(z, 'krieger', { typ: 'beutel', menge: 8 }, inhalt);
  const spaet = Array.from({ length: 8 }).reduce((x) => sl(x, { typ: 'runde' }), z);
  assert.throws(() => anwenden(spaet, 'krieger', { typ: 'abladen' }, inhalt), /Glocke/);
  z = sl(anwenden(z, 'krieger', { typ: 'abladen' }, inhalt), { typ: 'beenden' });
  assert.deepEqual([z.karren, z.helden[0].beutel, z.helden[1].gold, z.phase], [8, 0, 2, 'ende']);
  const verloren = sl(spaet, { typ: 'beenden' });
  assert.deepEqual([verloren.helden[0].gold, verloren.ruf], [0, 2]);
  assert.equal(sl(verloren, { typ: 'wieder_oeffnen' }).ruf, 3);
});

test('Spieler sehen keine Geheimnisse der anderen', () => {
  let z = gestartet('krieger', 'heiler');
  z = sl(z, { typ: 'nachricht', an: 'krieger', art: 'geheim', text: 'KRIEGERGEHEIMNIS' });
  z = sl(z, { typ: 'nachricht', an: null, art: 'teilen', text: 'FUERALLE' });
  z = sl(z, { typ: 'entscheidung', id: 'nehmen', held: 'krieger' });
  z = sl(z, { typ: 'gelegenheit', held: 'krieger' });
  z = anwenden(z, 'krieger', { typ: 'fluestern', text: 'FLUESTERN' }, inhalt);
  const heiler = JSON.stringify(sicht(z, 'heiler', inhalt));
  for (const wort of ['KRIEGERGEHEIMNIS', 'FLUESTERN', 'loyal', 'tokenHash', 'h-krieger', 'Nehmen', 'Nur für den Krieger', 'erledigt', '"wartet"']) {
    assert.ok(!heiler.includes(wort), wort);
  }
  assert.ok(heiler.includes('FUERALLE'));
  assert.ok(JSON.stringify(sicht(z, 'krieger', inhalt)).includes('KRIEGERGEHEIMNIS'));
  assert.ok(!JSON.stringify(sicht(z, 'sl', inhalt)).includes('h-krieger'));
});

test('Server: Kennwort, Beitritt, Rechte und verlorene Verbindung', async () => {
  const d = await db();
  assert.equal((await antworte(d, { art: 'raum_anlegen', kennwort: 'falsch' })).status, 403);
  assert.equal((await antworte(d, null)).status, 400);
  const leiter = await bearbeite(d, { art: 'raum_anlegen', kennwort: ' Geheimwort ' });
  const { code } = leiter;
  const ida = await bearbeite(d, { art: 'beitreten', code: code.toLowerCase(), held: 'krieger', name: 'Ida' });
  assert.equal(ida.inhalt, undefined);
  const alsSpieler = (aktion, token = ida.token) => antworte(d, { art: 'aktion', code, token, aktion });
  assert.equal((await alsSpieler({ typ: 'starten' })).status, 400);
  assert.equal((await alsSpieler({ typ: 'leben', menge: -1 }, 'quatsch')).status, 403);
  assert.equal((await bearbeite(d, { art: 'stand', code, token: ida.token, mitInhalt: true })).inhalt, undefined);
  const tuSL = (aktion) => bearbeite(d, { art: 'aktion', code, token: leiter.token, aktion });
  await tuSL({ typ: 'starten' });
  await alsSpieler({ typ: 'leben', menge: -3 });
  await tuSL({ typ: 'platz_freigeben', held: 'krieger' });
  assert.equal((await antworte(d, { art: 'stand', code, token: ida.token })).status, 403);
  const neu = await bearbeite(d, { art: 'beitreten', code, held: 'krieger', name: 'Ida' });
  assert.equal(neu.sicht.ich.leben, 7);
  assert.deepEqual(await bearbeite(d, { art: 'stand', code, token: neu.token, version: neu.version }), { gleich: true, version: neu.version });
  const wieder = await bearbeite(d, { art: 'leitung_uebernehmen', kennwort: 'geheimwort', code });
  assert.equal(wieder.sicht.rolle, 'sl');
  assert.equal((await antworte(d, { art: 'stand', code, token: leiter.token })).status, 403);
});

test('Gleichzeitige Aktionen gehen nicht verloren', async () => {
  const d = await db();
  const { code } = await bearbeite(d, { art: 'raum_anlegen', kennwort: 'geheimwort' });
  await Promise.all(Object.keys(HELDEN).map((held) => bearbeite(d, { art: 'beitreten', code, held, name: held })));
  assert.equal((await d.raum(code)).zustand.helden.length, 5);
});
