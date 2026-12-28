// Testserver ohne Datenbank: node tools/server.js [quest1.json quest2.json ...] [kennwort]
// Danach http://localhost:8080 öffnen. Alle Räume sind nach dem Beenden weg.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { antworte, kennwortHash } from '../supabase/functions/spiel/kern.js';
import { ramSpeicher } from './speicher-ram.js';

const wurzel = path.resolve(import.meta.dirname, '../spiel');
const argumente = process.argv.slice(2);
const dateien = argumente.filter((x) => x.endsWith('.json'));
const kennwort = argumente.find((x) => !x.endsWith('.json')) || 'test';
if (!dateien.length) dateien.push(...['beispiel-inhalt', 'beispiel-quest-2'].map((n) => path.resolve(import.meta.dirname, `../tests/${n}.json`)));
const quests = Object.fromEntries(dateien.map((d, i) => [i ? `quest-${i + 1}` : 'inhalt', JSON.parse(fs.readFileSync(d))]));
const db = ramSpeicher(quests, { salz: 'lokal', hash: await kennwortHash(kennwort, 'lokal') });
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.json': 'application/json' };

http.createServer(async (frage, antwort) => {
  if (frage.method === 'POST') {
    let roh = '';
    for await (const teil of frage) roh += teil;
    let daten = null;
    try { daten = JSON.parse(roh); } catch { /* wird abgelehnt */ }
    const { status, daten: d } = await antworte(db, daten);
    antwort.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(d));
    return;
  }
  const ziel = path.join(wurzel, decodeURIComponent(new URL(frage.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!ziel.startsWith(wurzel + path.sep) || !fs.existsSync(ziel)) { antwort.writeHead(404).end(); return; }
  antwort.writeHead(200, { 'Content-Type': TYP[path.extname(ziel)] ? `${TYP[path.extname(ziel)]}; charset=utf-8` : 'application/octet-stream', 'Cache-Control': 'no-store' }).end(fs.readFileSync(ziel));
}).listen(process.env.PORT || 8080, '127.0.0.1', () => console.log('http://localhost:' + (process.env.PORT || 8080)));
