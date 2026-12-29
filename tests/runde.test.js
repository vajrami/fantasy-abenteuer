import { existsSync } from 'node:fs';
import { KLAENGE } from '../supabase/functions/spiel/werte.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { anwenden, beitreten, HELDEN, neueRunde, sicht, wuerfelzahl } from '../supabase/functions/spiel/logik.js';
import { antworte, bearbeite, kennwortHash } from '../supabase/functions/spiel/kern.js';
import { ramSpeicher } from '../tools/speicher-ram.js';
import { vervollstaendige } from '../supabase/functions/spiel/quest.js';

const lies = (datei) => JSON.parse(fs.readFileSync(new URL(datei, import.meta.url)));
const roh = lies('./beispiel-inhalt.json'), roh2 = lies('./beispiel-quest-2.json');
const inhalt = vervollstaendige('inhalt', roh);
const immer = (augen) => () => (augen - 0.5) / 6;
const runde = (...ids) => ids.reduce((z, id) => beitreten(z, { held: id, name: 'N-' + id, tokenHash: 'h-' + id }), neueRunde());
const sl = (z, aktion, zufall) => anwenden(z, 'sl', aktion, inhalt, zufall);
const gestartet = (...ids) => sl(runde(...ids), { typ: 'starten' });
const db = async () => ramSpeicher(roh, { salz: 's', hash: await kennwortHash('geheimwort', 's') });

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
  assert.deepEqual([z.zaehler.karren, z.helden[0].beutel, z.helden[1].gold, z.phase], [8, 0, 2, 'ende']);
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

const inRunde1 = (...ids) => sl(gestartet(...ids), { typ: 'runde' });
const zug = (z, wer, tat, mehr = {}) => anwenden(z, wer, { typ: 'zug', tat, ...mehr }, inhalt);
const punkte = (z, wer) => sicht(z, wer, inhalt).zug.punkte;

test('Drei Aktionspunkte pro Zug, neue Runde füllt auf, Schurke läuft einmal gratis', () => {
  let z = inRunde1('krieger', 'schurke');
  for (let i = 0; i < 3; i++) z = zug(z, 'krieger', 'schritt');
  assert.throws(() => zug(z, 'krieger', 'anderes'), /keinen Aktionspunkt/);
  z = zug(z, 'schurke', 'schritt');
  assert.equal(punkte(z, 'schurke'), 3);
  z = zug(z, 'schurke', 'schritt');
  assert.equal(punkte(z, 'schurke'), 2);
  assert.equal(punkte(sl(z, { typ: 'runde' }), 'krieger'), 3);
  assert.equal(punkte(sl(sl(z, { typ: 'runde' }), { typ: 'runde', zurueck: true }), 'krieger'), 0);
  assert.throws(() => zug(gestartet('krieger'), 'krieger', 'schritt'), /erst in den Runden/);
});

test('Nur eine Probe pro Zug, der Spielleiter kann Punkte zurückgeben', () => {
  const probe = (z) => anwenden(z, 'krieger', { typ: 'probe', fertigkeit: 'kampf' }, inhalt, immer(4));
  let z = probe(inRunde1('krieger', 'heiler'));
  assert.equal(punkte(z, 'krieger'), 2);
  assert.throws(() => probe(z), /schon gewürfelt/);
  z = sl(z, { typ: 'wert', held: 'krieger', feld: 'punkte', menge: 1 });
  assert.equal(punkte(probe(z), 'krieger'), 2);
});

test('Rasten, heilen, aufhelfen, Beutel geben und zurücknehmen', () => {
  let z = inRunde1('krieger', 'heiler');
  z.helden[0].leben = 0; z.helden[1].beutel = 3;
  assert.throws(() => zug(z, 'krieger', 'schritt'), /am Boden/);
  z = zug(z, 'heiler', 'aufhelfen', { ziel: 'krieger' });
  assert.equal(z.helden[0].leben, 3);
  z = zug(z, 'heiler', 'heilen', { ziel: 'krieger' });
  z = zug(z, 'krieger', 'rasten');
  assert.equal(z.helden[0].leben, 8);
  z = zug(z, 'heiler', 'geben', { ziel: 'krieger', menge: 2 });
  assert.deepEqual([z.helden[0].beutel, z.helden[1].beutel, punkte(z, 'heiler')], [2, 1, 0]);
  z = anwenden(z, 'heiler', { typ: 'zug_zurueck' }, inhalt);
  assert.deepEqual([z.helden[0].beutel, z.helden[1].beutel, punkte(z, 'heiler')], [0, 3, 1]);
  assert.throws(() => zug(z, 'krieger', 'heilen', { ziel: 'heiler' }), /nur der Heiler/);
  assert.throws(() => zug(z, 'heiler', 'geben', { ziel: 'krieger', menge: 9 }), /So viele/);
});

test('Allein: zweite Figur auf demselben Handy, nur ohne andere Menschen', async () => {
  const d = await db();
  const leiter = await bearbeite(d, { art: 'raum_anlegen', kennwort: 'geheimwort' });
  const { code } = leiter;
  const mia = await bearbeite(d, { art: 'beitreten', code, held: 'schurke', name: 'Mia' });
  const tu = (aktion, figur) => bearbeite(d, { art: 'aktion', code, token: mia.token, figur, aktion });
  assert.equal(mia.sicht.zweite.length, 4);
  let a = await tu({ typ: 'zweite_figur', held: 'heiler', name: 'Bruno' });
  assert.deepEqual([a.sicht.meine.map((m) => m.id), a.sicht.zweite], [['schurke', 'heiler'], null]);
  await bearbeite(d, { art: 'aktion', code, token: leiter.token, aktion: { typ: 'nachricht', art: 'teilen', text: 'Hallo' } });
  await bearbeite(d, { art: 'aktion', code, token: leiter.token, aktion: { typ: 'starten' } });
  a = await tu({ typ: 'gelesen', nr: (await bearbeite(d, { art: 'stand', code, token: mia.token })).sicht.nachrichten[0].nr }, 'heiler');
  assert.equal(a.sicht.ich.id, 'heiler');
  assert.deepEqual(a.sicht.meine.map((m) => m.post), [0, 0]);
  assert.equal(a.sicht.runden, 7);

  const zweiLeute = runde('krieger', 'heiler');
  assert.equal(sicht(zweiLeute, 'krieger', inhalt).zweite, null);
  assert.throws(() => anwenden(zweiLeute, 'krieger', { typ: 'zweite_figur', held: 'schurke', name: 'X' }, inhalt), /allein/);
});

test('Quest wechseln: Ruf, Gold und Loyalität bleiben, eigene Zähler und Ergebnisse', async () => {
  const d = ramSpeicher({ inhalt: roh, 'quest-2': roh2 }, { salz: 's', hash: await kennwortHash('geheimwort', 's') });
  const leiter = await bearbeite(d, { art: 'raum_anlegen', kennwort: 'geheimwort' });
  const { code } = leiter;
  assert.deepEqual(leiter.sicht.quests.map((q) => q.id), ['inhalt', 'quest-2']);
  const ida = await bearbeite(d, { art: 'beitreten', code, held: 'krieger', name: 'Ida' });
  assert.equal(ida.sicht.quests, undefined);
  const sl = (aktion) => bearbeite(d, { art: 'aktion', code, token: leiter.token, aktion });
  await sl({ typ: 'starten' });
  assert.equal((await antworte(d, { art: 'aktion', code, token: leiter.token, aktion: { typ: 'quest_waehlen', quest: 'quest-2' } })).status, 400);
  await sl({ typ: 'entscheidung', id: 'nehmen', held: 'krieger' });
  await sl({ typ: 'beenden' });
  assert.equal((await antworte(d, { art: 'aktion', code, token: leiter.token, aktion: { typ: 'quest_waehlen', quest: 'gibtsnicht' } })).status, 400);
  let a = await sl({ typ: 'quest_waehlen', quest: 'quest-2' });
  assert.equal(a.inhalt.titel, 'Testquest 2');
  assert.deepEqual([a.sicht.phase, a.sicht.ruf, a.sicht.helden[0].loyal, a.sicht.helden[0].beutel, a.sicht.abladen], ['lobby', 1, 6, 0, null]);
  assert.deepEqual(a.sicht.helden[0].loyalGrenzen, [4, 8]);
  assert.deepEqual(a.sicht.chronik, [{ titel: 'Testquest', wirkung: [], ausgang: 'Zu wenig.', entscheidungen: ['Ida: Nehmen'] }]);
  a = await sl({ typ: 'starten' });
  assert.deepEqual([a.sicht.runden, a.sicht.offen.map((c) => `${c.stand}/${c.ziel}`)], [6, ['0/6', '0/3']]);
  const spieler = await bearbeite(d, { art: 'aktion', code, token: ida.token, aktion: { typ: 'probe', fertigkeit: 'drohen' } });
  assert.deepEqual([spieler.sicht.offen[1].stand, spieler.sicht.ruf], [1, 0]);
  await sl({ typ: 'entscheidung', id: 'trost' });
  a = await sl({ typ: 'entscheidung', id: 'singen', held: 'krieger' });
  assert.deepEqual(a.sicht.offen.map((c) => c.stand), [2, 0]);
  assert.equal((await antworte(d, { art: 'aktion', code, token: leiter.token, aktion: { typ: 'beenden' } })).status, 400);
  a = await sl({ typ: 'beenden', wahl: 'freiwillig' });
  assert.deepEqual([a.sicht.ergebnis.gold, a.sicht.ruf, a.sicht.helden[0].gold], [3, 1, 3]);
});

const wahlQuest = vervollstaendige('quest-4', lies('./beispiel-wahl.json'));
const mitWahl = (z, wer, aktion, zufall) => anwenden(z, wer, aktion, wahlQuest, zufall);
function vorDerWahl(loyal) {
  let z = mitWahl(runde(...Object.keys(loyal)), 'sl', { typ: 'starten' });
  z.helden.forEach((h) => { h.loyal = loyal[h.id]; });
  return mitWahl(z, 'sl', { typ: 'betroffen', held: 'auto' });
}

test('Geheime Wahl: verdeckt, erzwungen ab Loyalität, Zweig und Zähler nach dem Aufdecken', () => {
  let z = vorDerWahl({ krieger: 2, heiler: 9, schurke: 5 });
  assert.equal(z.betroffen, 'krieger');
  assert.throws(() => mitWahl(z, 'sl', { typ: 'runde' }), /aufdecken/);
  assert.throws(() => mitWahl(z, 'krieger', { typ: 'waehlen', option: 'b' }), /nichts zu wählen/);
  z = mitWahl(z, 'sl', { typ: 'wahl_oeffnen' });
  z = mitWahl(z, 'krieger', { typ: 'waehlen', option: 'b' });
  z = mitWahl(z, 'heiler', { typ: 'waehlen', option: 'b' });
  const vorher = sicht(z, 'schurke', wahlQuest);
  assert.deepEqual([vorher.wahl.meine, vorher.wahl.alle, vorher.offen, vorher.meine[0].ruft], [null, null, [], true]);
  assert.ok(!JSON.stringify(sicht(z, 'heiler', wahlQuest)).includes('ZWANGSTEXT'));
  assert.equal(sicht(z, 'krieger', wahlQuest).wahl.optionen.b, 'Vorne rechts');
  z = mitWahl(z, 'sl', { typ: 'wahl_aufdecken' });
  assert.deepEqual([z.wahl.zweig, z.wahl.gilt, z.wahl.gezwungen], ['gemischt', { krieger: 'b', heiler: 'a', schurke: 'a' }, ['heiler']]);
  assert.deepEqual([z.runden, z.zaehler.kraft], [3, 5]);
  assert.equal(sicht(z, 'heiler', wahlQuest).wahl.gezwungen, 'ZWANGSTEXT');
  assert.equal(sicht(z, 'krieger', wahlQuest).wahl.rolle, 'Rolle B');
  assert.throws(() => mitWahl(z, 'krieger', { typ: 'waehlen', option: 'a' }), /nichts zu wählen/);
  const zurueck = mitWahl(z, 'sl', { typ: 'wahl_zuruecknehmen' });
  assert.deepEqual([zurueck.wahl, zurueck.zaehler, zurueck.runden], [null, {}, 0]);
});

test('Sonderregeln: ein Punkt, nur erlaubte Taten und Proben, direkt zum Schluss', () => {
  let z = vorDerWahl({ krieger: 5, heiler: 5 });
  assert.equal(z.betroffen, '');
  z = mitWahl(mitWahl(z, 'sl', { typ: 'wahl_oeffnen' }), 'krieger', { typ: 'waehlen', option: 'b' });
  z = mitWahl(mitWahl(z, 'sl', { typ: 'wahl_aufdecken' }), 'sl', { typ: 'runde' });
  assert.equal(sicht(z, 'krieger', wahlQuest).zug.punkte, 1);
  assert.throws(() => mitWahl(z, 'krieger', { typ: 'zug', tat: 'rasten' }), /nicht/);
  assert.throws(() => mitWahl(z, 'krieger', { typ: 'probe', fertigkeit: 'drohen' }), /nicht/);
  assert.equal(sicht(mitWahl(z, 'krieger', { typ: 'zug', tat: 'anderes' }), 'krieger', wahlQuest).zug.punkte, 0);
  assert.equal(mitWahl(z, 'sl', { typ: 'runde', zumEnde: true }).runde, 4);
  z = mitWahl(z, 'sl', { typ: 'nachricht', an: 'krieger', art: 'geheim', text: 'Leise.', vorschlag: 'leise' });
  assert.deepEqual(z.gesendet, ['leise:krieger']);
});

test('Spielfeld: nur der Spielleiter setzt Figuren, Zeichen und Aushang', () => {
  let z = sl(gestartet('krieger', 'heiler'), { typ: 'brett_figur', held: 'krieger', x: 500, y: 200 });
  z = sl(z, { typ: 'brett_zeichen', art: 'gegner', name: ' Knecht ', x: 10, y: 20 });
  const { nr } = z.brett.zeichen[0];
  z = sl(z, { typ: 'brett_zeichen', nr, x: 30, y: 40 });
  z = sl(z, { typ: 'brett_text', text: 'Ihr seid da.' });
  const { heiler: start } = z.brett.figuren; // vom Start der Quest
  assert.deepEqual(sicht(z, 'heiler', inhalt).brett, { figuren: { krieger: { x: 500, y: 200 }, heiler: start }, zeichen: [{ nr, art: 'gegner', name: 'Knecht', x: 30, y: 40 }], text: 'Ihr seid da.' });
  assert.throws(() => sl(z, { typ: 'brett_figur', held: 'krieger', x: 1001, y: 0 }), /nicht auf der Karte/);
  assert.throws(() => sl(z, { typ: 'brett_zeichen', art: 'constructor', x: 1, y: 1 }), /gibt es nicht/);
  assert.throws(() => anwenden(z, 'krieger', { typ: 'brett_text', text: 'x' }, inhalt), /geht hier nicht/);
  z = sl(z, { typ: 'brett_zeichen', nr, weg: true });
  z = sl(z, { typ: 'brett_figur', held: 'krieger', weg: true });
  assert.deepEqual([z.brett.figuren, z.brett.zeichen], [{ heiler: start }, []]);
});

test('Spielfeld zum Zeigen: Raumcode genügt und verrät nichts Geheimes', async () => {
  const speicher = await db();
  const leiter = await bearbeite(speicher, { art: 'raum_anlegen', kennwort: 'geheimwort' });
  const { code } = leiter;
  await bearbeite(speicher, { art: 'beitreten', code, name: 'Ida', held: 'krieger' });
  const tu = (aktion) => bearbeite(speicher, { art: 'aktion', code, token: leiter.token, aktion });
  await tu({ typ: 'starten' });
  await tu({ typ: 'nachricht', an: 'krieger', art: 'geheim', text: 'Nur für Ida.' });
  await tu({ typ: 'entscheidung', id: 'bericht', held: 'krieger' });
  const brett = await bearbeite(speicher, { art: 'brett', code: code.toLowerCase() });
  const alles = JSON.stringify(brett);
  for (const geheim of ['Nur für Ida', 'loyal', 'nachrichten', 'erledigt', 'Ehrlich berichtet', 'token', 'inhalt":']) assert.ok(!alles.includes(geheim), geheim);
  assert.equal(brett.sicht.helden[0].name, 'Ida');
  assert.deepEqual(await bearbeite(speicher, { art: 'brett', code, version: brett.version }), { gleich: true, version: brett.version });
  assert.equal((await antworte(speicher, { art: 'brett', code: 'ZZZZZ' })).status, 400);
  assert.equal((await antworte(speicher, { art: 'aktion', code, aktion: { typ: 'brett_leeren' } })).status, 403);
});

test('Klang: nur der Spielleiter stellt ihn, jedes Geräusch bekommt eine neue Nummer', () => {
  let z = sl(gestartet('krieger'), { typ: 'brett_klang', musik: 'hof' });
  z = sl(z, { typ: 'brett_klang', kulisse: 'regen', geraeusch: 'tuer' });
  const erste = z.brett.klang.geraeusch.nr;
  z = sl(z, { typ: 'brett_klang', geraeusch: 'tuer' });
  assert.deepEqual([z.brett.klang.musik, z.brett.klang.kulisse, z.brett.klang.laut], ['hof', 'regen', KLAENGE.lautStart]);
  assert.ok(z.brett.klang.geraeusch.nr > erste);
  assert.equal(sl(z, { typ: 'brett_leeren' }).brett.klang.musik, 'hof');
  assert.throws(() => sl(z, { typ: 'brett_klang', musik: 'constructor' }), /gibt es nicht/);
  assert.throws(() => sl(z, { typ: 'brett_klang', laut: 9 }), /So laut/);
  assert.throws(() => anwenden(z, 'krieger', { typ: 'brett_klang', musik: '' }, inhalt), /geht hier nicht/);
});

test('Jeder Klang hat eine Datei', () => {
  const { musik, kulisse, geraeusch } = KLAENGE;
  for (const name of Object.keys({ ...musik, ...kulisse, ...geraeusch })) assert.ok(existsSync(new URL(`../spiel/klang/${name}.mp3`, import.meta.url)), name);
});
