// Nimmt eine Anfrage an, prüft wer fragt, und antwortet nur mit dem, was diese Person sehen darf.
// "db" ist austauschbar: Supabase im Netz, Arbeitsspeicher beim Testen.
import { anwenden, beitreten, HELDEN, neueRunde, Regelfehler, sicht } from './logik.js';
import { heldWerte } from './einstellungen.js';
import { alleQuests } from './quest.js';

const ZEICHEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // ohne I und O, die sieht man leicht falsch
const hex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
const zufallsbytes = (n) => crypto.getRandomValues(new Uint8Array(n));
const neuerToken = () => hex(zufallsbytes(24));
const neuerCode = () => [...zufallsbytes(5)].map((b) => ZEICHEN[b % ZEICHEN.length]).join('');
const hash = async (text) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));

export async function kennwortHash(kennwort, salz) {
  const schluessel = await crypto.subtle.importKey('raw', new TextEncoder().encode(kennwort), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salz), iterations: 100000 }, schluessel, 256));
}

export class Zugriffsfehler extends Error {}

async function pruefeKennwort(db, kennwort) {
  const { salz, hash: soll } = await db.kennwort();
  if (typeof kennwort !== 'string' || (await kennwortHash(kennwort.trim().toLowerCase(), salz)) !== soll) {
    throw new Zugriffsfehler('Das Kennwort stimmt nicht.');
  }
}

const saubererCode = (code) => (typeof code === 'string' ? code.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5) : '');

async function hole(db, code) {
  const raum = await db.raum(saubererCode(code));
  if (!raum) throw new Regelfehler('Diesen Raumcode gibt es nicht.');
  return raum;
}

// Ändert den Raum. Kam jemand dazwischen, wird mit dem neuen Stand noch einmal gerechnet.
async function aendere(db, code, tun) {
  for (let i = 0; i < 6; i++) {
    const raum = await hole(db, code);
    const neu = { ...raum, ...(await tun(raum)), version: raum.version + 1 };
    if (await db.speichere(neu, raum.version)) return neu;
  }
  throw new Regelfehler('Gerade ist viel los. Bitte tippe noch einmal.');
}

// Ein Handy kann zwei Figuren führen. "figur" sagt, welche gerade gemeint ist.
async function werFragt(raum, token, figur) {
  if (typeof token === 'string' && token) {
    const h = await hash(token);
    if (h === raum.sl_token_hash) return 'sl';
    const meine = raum.zustand.helden.filter((x) => x.tokenHash === h);
    if (meine.length) return (meine.find((x) => x.id === figur) || meine[0]).id;
  }
  throw new Zugriffsfehler('Dein Platz in dieser Runde ist nicht mehr gültig. Tritt bitte neu bei.');
}

export async function bearbeite(db, a, zufall = Math.random) {
  const quests = alleQuests(await db.quests());
  const erste = Object.values(quests)[0];
  const questVon = (zustand) => quests[zustand.quest] || erste;
  // Der Spielleiter bekommt zusätzlich die Liste aller Quests.
  const antwort = (raum, rolle) => {
    const s = sicht(raum.zustand, rolle, questVon(raum.zustand));
    if (rolle === 'sl') s.quests = Object.values(quests).map(({ id, titel }) => ({ id, titel }));
    return { code: raum.code, version: raum.version, sicht: s };
  };
  const mitInhalt = (raum, rolle) => ({ ...antwort(raum, rolle), inhalt: questVon(raum.zustand) });

  switch (a?.art) {
    case 'raum_anlegen': {
      await pruefeKennwort(db, a.kennwort);
      const token = neuerToken();
      for (let i = 0; i < 6; i++) {
        const raum = { code: neuerCode(), version: 1, sl_token_hash: await hash(token), zustand: neueRunde(erste.id) };
        if (await db.neu(raum)) return { ...mitInhalt(raum, 'sl'), token };
      }
      throw new Regelfehler('Das hat nicht geklappt. Bitte versuche es noch einmal.');
    }
    case 'leitung_uebernehmen': {
      await pruefeKennwort(db, a.kennwort);
      const token = neuerToken(), sl_token_hash = await hash(token);
      return { ...mitInhalt(await aendere(db, a.code, () => ({ sl_token_hash })), 'sl'), token };
    }
    case 'raum_ansehen': {
      const { code, zustand: z } = await hole(db, a.code);
      const helden = Object.keys(HELDEN).map((id) => {
        const da = z.helden.find((x) => x.id === id);
        return { id, ...heldWerte(z, id), vergeben: !!da && !da.frei, name: da?.name || null };
      });
      return { code, phase: z.phase, helden };
    }
    case 'beitreten': {
      const token = neuerToken(), tokenHash = await hash(token);
      const raum = await aendere(db, a.code, (r) => ({ zustand: beitreten(r.zustand, { held: a.held, name: a.name, tokenHash }) }));
      return { ...antwort(raum, a.held), token };
    }
    // Spielfeld zum Zeigen: nur lesen, der Raumcode genügt.
    case 'brett': {
      const raum = await hole(db, a.code);
      return a.version === raum.version ? { gleich: true, version: raum.version } : antwort(raum, 'brett');
    }
    case 'stand': {
      const raum = await hole(db, a.code);
      const rolle = await werFragt(raum, a.token, a.figur);
      if (a.version === raum.version && !a.mitInhalt) return { gleich: true, version: raum.version };
      return a.mitInhalt && rolle === 'sl' ? mitInhalt(raum, rolle) : antwort(raum, rolle);
    }
    case 'aktion': {
      let rolle;
      const raum = await aendere(db, a.code, async (r) => {
        rolle = await werFragt(r, a.token, a.figur);
        if (a.aktion?.typ === 'quest_waehlen' && !Object.hasOwn(quests, a.aktion.quest)) throw new Regelfehler('Diese Quest gibt es nicht.');
        return { zustand: anwenden(r.zustand, rolle, a.aktion, questVon(r.zustand), zufall) };
      });
      return a.aktion.typ === 'quest_waehlen' ? mitInhalt(raum, rolle) : antwort(raum, rolle);
    }
    default: throw new Regelfehler('Das kenne ich nicht.');
  }
}

// Gemeinsam für Supabase und den Testserver: aus Fehlern werden lesbare Antworten.
export async function antworte(db, anfrage) {
  try {
    return { status: 200, daten: await bearbeite(db, anfrage) };
  } catch (e) {
    if (e instanceof Zugriffsfehler) return { status: 403, daten: { fehler: e.message } };
    if (e instanceof Regelfehler) return { status: 400, daten: { fehler: e.message } };
    console.error(e);
    return { status: 500, daten: { fehler: 'Der Spielspeicher antwortet nicht richtig. Bitte versuche es gleich noch einmal.' } };
  }
}
