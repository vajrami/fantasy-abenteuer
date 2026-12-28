// Supabase Edge Function. Die Schlüssel setzt Supabase selbst ein, sie stehen nie im Repo.
import { antworte } from './kern.js';

const URL_DB = Deno.env.get('SUPABASE_URL') + '/rest/v1/';
const SCHLUESSEL = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')).default;
const KOPF = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

async function rest(pfad, optionen = {}) {
  const r = await fetch(URL_DB + pfad, {
    ...optionen,
    headers: { apikey: SCHLUESSEL, 'Content-Type': 'application/json', Prefer: 'return=representation', ...optionen.headers },
  });
  if (r.status === 409) return null;
  if (!r.ok) throw new Error(`Datenbank ${r.status}: ${await r.text()}`);
  return r.json();
}

let gemerkt; // Die Quests ändern sich selten: eine Minute merken.
const einstellung = async (name) => (await rest(`einstellungen?name=eq.${name}&select=wert`))[0].wert;
const db = {
  // Jede Zeile "inhalt" oder "quest-..." in "einstellungen" ist eine Quest.
  async quests() {
    if (!gemerkt || Date.now() - gemerkt.zeit > 60000) {
      const zeilen = await rest('einstellungen?or=(name.eq.inhalt,name.like.quest-*)&select=name,wert');
      gemerkt = { zeit: Date.now(), wert: Object.fromEntries(zeilen.map((z) => [z.name, z.wert])) };
    }
    return gemerkt.wert;
  },
  kennwort: () => einstellung('kennwort'),
  raum: async (code) => (await rest(`raeume?code=eq.${encodeURIComponent(code)}&select=code,version,sl_token_hash,zustand`))[0],
  neu: async (raum) => !!(await rest('raeume', { method: 'POST', body: JSON.stringify(raum) })),
  async speichere(raum, alteVersion) {
    const zeilen = await rest(`raeume?code=eq.${raum.code}&version=eq.${alteVersion}`, {
      method: 'PATCH',
      body: JSON.stringify({ version: raum.version, sl_token_hash: raum.sl_token_hash, zustand: raum.zustand, geaendert: new Date().toISOString() }),
    });
    return zeilen.length === 1;
  },
};

Deno.serve(async (anfrage) => {
  if (anfrage.method === 'OPTIONS') return new Response(null, { headers: KOPF });
  let daten = null;
  try {
    const roh = await anfrage.text();
    if (roh.length < 5000) daten = JSON.parse(roh);
  } catch { /* unlesbar: wird unten abgelehnt */ }
  const { status, daten: antwort } = await antworte(db, daten);
  return new Response(JSON.stringify(antwort), { status, headers: KOPF });
});
