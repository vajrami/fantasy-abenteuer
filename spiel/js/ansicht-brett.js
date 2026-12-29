// Das gemeinsame Spielfeld: Karte mit Figuren und Zeichen, dazu ein Aushang des Spielleiters.
// Drei Nutzer: der große Bildschirm (nur schauen), der Spielleiter (lenkt) und die Helden (Reiter "Dorf").
// Hier kommt nur an, was alle sehen dürfen.
import { abschlussBlatt, gruppenleiste, h, herzen, knopf, R, setzeRegeln, stufen, wappen, wurfbild, zeichen, zeitleiste } from './bauteile.js';
import { tonanlage } from './klang.js';

// Wer auf demselben Fleck steht, rückt nebeneinander, damit keiner den anderen verdeckt.
function verteile(steine) {
  const belegt = [];
  const nah = (a, b) => Math.abs(a.x - b.x) < 70 && Math.abs(a.y - b.y) < 60;
  return steine.map((s) => {
    const n = belegt.filter((b) => nah(b, s)).length;
    belegt.push(s);
    return { ...s, eng: steine.filter((b) => nah(b, s)).length > 2, dx: [0, 1, -1, 2, -2][n % 5] * 125, dy: Math.floor(n / 5) * 80 };
  });
}

// Die Karte mit allem, was darauf steht. "tippe(x, y)" macht sie antippbar (Tausendstel).
export function spielfeld(s, karte, { tippe, gewaehlt } = {}) {
  const name = (id) => s.helden.find((x) => x.id === id)?.name || '';
  const steine = verteile([
    ...s.brett.zeichen.map((z) => ({ x: z.x, y: z.y, text: z.name, titel: z.name || R.zeichen[z.art], bild: h('span', { class: `marker m-${z.art}` }, zeichen(z.art)) })),
    ...Object.entries(s.brett.figuren).map(([id, p]) => ({ ...p, text: name(id), titel: name(id), bild: wappen(id) })),
  ]);
  const grund = h('div', { class: 'karte', svg: karte });
  if (tippe) {
    grund.addEventListener('click', (e) => {
      const r = grund.getBoundingClientRect();
      const tausendstel = (v, ganz) => Math.min(1000, Math.max(0, Math.round((v / ganz) * 1000)));
      tippe(tausendstel(e.clientX - r.left, r.width), tausendstel(e.clientY - r.top, r.height));
    });
  }
  return h('div', { class: `feld${tippe ? ' lenkbar' : ''}${gewaehlt ? ' mit-wahl' : ''}` }, grund, steine.map((p) =>
    h('div', { class: p.eng ? 'stein eng' : 'stein', role: 'img', 'aria-label': p.titel, style: `left:${(p.x + p.dx) / 10}%;top:${(p.y + p.dy) / 10}%` }, p.bild, p.text && h('small', {}, p.text))));
}

// Stimmungsbild passend zur Karte der Quest, ohne Karte die Burg.
export const szene = (karte) => h('img', { class: 'szene', src: `bilder/szene-${(karte || 'burg').replace('.svg', '')}.svg`, alt: '', onerror: (e) => e.target.remove() });

// Spielleiter: Musik, Kulisse und Geräusche. Sie klingen auf dem großen Bildschirm (dort "Ton einschalten") und auf Wunsch hier.
function klangpult(s, app) {
  const { tu, ton } = app, klaenge = R.klaenge;
  if (!klaenge) return null; // der Server ist noch alt
  const k = { musik: '', kulisse: '', laut: klaenge.lautStart, ...s.brett.klang };
  const reihe = (art, titel) => h('fieldset', {}, h('legend', {}, titel), [['', 'Aus'], ...Object.entries(klaenge[art])].map(([id, name]) =>
    knopf(name, () => tu({ typ: 'brett_klang', [art]: id }), 'wahl', { 'aria-pressed': String(k[art] === id) })));
  return h('section', { class: 'blatt' }, h('h2', {}, 'Musik und Geräusche'),
    reihe('musik', 'Musik'), reihe('kulisse', 'Kulisse'),
    h('fieldset', {}, h('legend', {}, 'Geräusch'), Object.entries(klaenge.geraeusch).map(([id, name]) => knopf(name, () => tu({ typ: 'brett_klang', geraeusch: id })))),
    h('div', { class: 'zeile' }, h('span', {}, 'Lautstärke'), stufen(k.laut, 'Lautstärke', (menge) => tu({ typ: 'brett_klang', laut: k.laut + menge }), { min: 1, max: klaenge.lautMax })),
    knopf('Alles still', () => tu({ typ: 'brett_klang', musik: '', kulisse: '' }), 'zweit'),
    knopf(ton.an ? 'Auf diesem Handy: an' : 'Auf diesem Handy: aus', () => { ton.schalte(!ton.an); app.zeichne(); }, 'wahl', { 'aria-pressed': String(ton.an) }),
    h('small', {}, 'Am großen Bildschirm einmal „Ton einschalten“ antippen. Ohne großen Bildschirm schalte den Ton hier an.'));
}

export const aushang = (s) => s.brett.text && h('section', { class: 'brief' }, h('p', { class: 'aushang' }, s.brett.text));

// Kleiner Knopf unter Vorlesetexten: den Text für alle auf das Spielfeld hängen.
export function zeigeKnopf(s, app, text) {
  const haengt = s.brett.text === text.trim().slice(0, 2000);
  return knopf(haengt ? (s.karte ? 'Vom Spielfeld nehmen' : 'Aushang abnehmen') : s.karte ? 'Auf dem Spielfeld zeigen' : 'Allen zeigen', () => app.tu({ typ: 'brett_text', text: haengt ? '' : text }), 'leise');
}

// --- Spielleiter: erst wählen, was bewegt wird, dann auf die Karte tippen ---
export function brettLeitung(s, app) {
  const { tu, merk } = app;
  const brett = (merk.brett ||= { wahl: null, art: 'gegner', name: '', text: '' });
  const nimm = (wahl) => { brett.wahl = brett.wahl === wahl ? null : wahl; app.zeichne(); };
  const chip = (wahl, bild, text) => h('button', { type: 'button', 'aria-pressed': String(brett.wahl === wahl), onclick: () => nimm(wahl) }, bild, h('span', {}, text));
  const art = brett.wahl?.split(':')[0], wen = brett.wahl?.split(':')[1];
  const liegt = art === 'held' ? s.brett.figuren[wen] : art === 'zeichen' ? s.brett.zeichen.find((z) => z.nr === Number(wen)) : null;
  if (art === 'zeichen' && !liegt) brett.wahl = null;

  const tippe = async (x, y) => {
    if (art === 'held') await tu({ typ: 'brett_figur', held: wen, x, y });
    else if (art === 'zeichen') await tu({ typ: 'brett_zeichen', nr: Number(wen), x, y });
    else if (art === 'neu') { if (!(await tu({ typ: 'brett_zeichen', art: brett.art, name: brett.name, x, y }))) return; }
    else return;
    brett.wahl = null; app.zeichne();
  };
  const weg = async () => {
    if (await tu(art === 'held' ? { typ: 'brett_figur', held: wen, weg: true } : { typ: 'brett_zeichen', nr: Number(wen), weg: true })) { brett.wahl = null; app.zeichne(); }
  };
  const hinweis = !brett.wahl ? 'Wähle unten eine Figur oder ein Zeichen und tippe dann auf die Karte.'
    : art === 'neu' ? `Tippe auf die Karte: ${brett.name.trim() || R.zeichen[brett.art]} kommt dorthin.` : 'Tippe auf die Karte, dorthin geht es.';

  return [
    s.karte ? h('section', {}, h('p', { class: 'hinweis' }, hinweis), spielfeld(s, app.karte, { tippe, gewaehlt: !!brett.wahl }))
      : h('p', { class: 'hinweis' }, 'In dieser Quest gibt es keine Karte. Den Aushang unten sehen trotzdem alle.'),
    s.karte && h('section', { class: 'blatt' }, h('h2', {}, 'Figuren'),
      s.helden.length ? h('div', { class: 'auswahl' }, s.helden.map((x) => chip(`held:${x.id}`, wappen(x.id), x.name))) : h('p', { class: 'hinweis' }, 'Noch ist kein Held da.'),
      s.brett.zeichen.length > 0 && h('div', { class: 'auswahl' }, s.brett.zeichen.map((z) => chip(`zeichen:${z.nr}`, zeichen(z.art), z.name || R.zeichen[z.art]))),
      liegt && knopf('Von der Karte nehmen', weg, 'zweit')),
    klangpult(s, app),
    s.karte && h('section', { class: 'blatt' }, h('h2', {}, 'Neues Zeichen'),
      h('div', { class: 'auswahl' }, Object.entries(R.zeichen).map(([id, n]) => h('button', { type: 'button', 'aria-pressed': String(brett.art === id), onclick: () => { brett.art = id; app.zeichne(); } }, zeichen(id), h('span', {}, n)))),
      h('label', { for: 'zeichenname' }, 'Name (darf leer sein)'),
      h('input', { id: 'zeichenname', maxlength: 16, autocomplete: 'off', value: brett.name, oninput: (e) => { brett.name = e.target.value; } }),
      knopf(brett.wahl === 'neu' ? 'Abbrechen' : 'Auf die Karte setzen', () => nimm('neu'), 'zweit')),
    h('section', { class: 'blatt' }, h('h2', {}, 'Aushang für alle'),
      s.brett.text ? [h('p', { class: 'aushang' }, s.brett.text), knopf('Aushang abnehmen', () => tu({ typ: 'brett_text', text: '' }), 'leise')] : h('p', { class: 'hinweis' }, 'Gerade hängt nichts aus.'),
      h('label', { for: 'aushang' }, 'Neuer Text'),
      h('textarea', { id: 'aushang', rows: 3, maxlength: 2000, value: brett.text, oninput: (e) => { brett.text = e.target.value; } }),
      knopf('Aushängen', async () => { if (brett.text.trim() && await tu({ typ: 'brett_text', text: brett.text })) { brett.text = ''; app.zeichne(); } }, 'zweit')),
    h('section', { class: 'blatt' }, h('h2', {}, 'Großer Bildschirm'),
      h('p', {}, 'Öffne den Link auf Fernseher oder Laptop. Oder öffne dort die Seite und tippe auf „Spielfeld auf großem Bildschirm zeigen“.'),
      h('p', { class: 'code' }, app.code),
      knopf('Link zum Spielfeld kopieren', app.kopiereBrettLink, 'zweit'),
      h('a', { class: 'knopf', href: app.brettAdresse(), target: '_blank', rel: 'noopener' }, 'Spielfeld in neuem Fenster öffnen')),
    knopf('Spielfeld leeren', () => tu({ typ: 'brett_leeren' }), 'leise'),
  ];
}

// --- Großer Bildschirm: fragt regelmäßig nach und zeigt nur an ---
export function starteBrett(wurzel, { sende, ladeKarte, code, beende, takt = 2000 }) {
  let stand = null, meldung = '', uhr, zuEnde = false, sperre = null;
  const ton = tonanlage();
  const karten = {};
  function karte(name) {
    if (!(name in karten)) { karten[name] = ''; ladeKarte(name).then((svg) => { karten[name] = svg; zeichne(); }, () => { delete karten[name]; }); }
    return karten[name];
  }
  // Der Bildschirm soll nicht einschlafen, wo das Gerät das erlaubt.
  const bleibWach = async () => { try { sperre = await navigator.wakeLock?.request('screen'); } catch { /* geht auch ohne */ } };

  async function hole() {
    clearTimeout(uhr);
    if (zuEnde) return;
    if (!document.hidden) {
      try {
        const antwort = await sende({ art: 'brett', code, version: stand?.version });
        if (zuEnde) return;
        const neu = !antwort.gleich && !(stand && antwort.version < stand.version);
        if (neu) stand = { version: antwort.version, sicht: antwort.sicht };
        if (neu || meldung) { meldung = ''; zeichne(); }
      } catch (e) {
        if (e.status === 400) stand = null;
        const text = e.status === 400 ? e.message : 'Keine Verbindung. Ich versuche es weiter …';
        if (text !== meldung) { meldung = text; zeichne(); }
      }
    }
    clearTimeout(uhr); uhr = setTimeout(hole, meldung ? takt * 3 : takt);
  }
  const sichtbar = () => { if (!document.hidden) { bleibWach(); hole(); } };
  document.addEventListener('visibilitychange', sichtbar);

  function zeichne() {
    if (zuEnde) return;
    wurzel.classList.add('grossbild');
    const s = stand?.sicht;
    if (!s) {
      wurzel.replaceChildren(h('p', { class: 'lade', role: 'status' }, meldung || 'Das Spielfeld wird gesucht …'), knopf('Zur Startseite', beende, 'leise'));
      return;
    }
    setzeRegeln(s.regeln);
    ton.stelle(s.brett.klang, s.proben.at(-1));
    const letzte = s.proben.at(-1);
    const svg = s.karte ? karte(s.karte) : '';
    wurzel.replaceChildren(
      meldung ? h('p', { class: 'ohne-netz', role: 'status' }, meldung) : '',
      h('header', { class: 'kopf' }, h('div', { class: 'kopfzeile' }, h('h1', {}, s.quest), h('span', {}, `Raumcode ${code.toUpperCase()}`),
        R.klaenge && knopf(ton.an ? 'Ton ausschalten' : 'Ton einschalten', () => { ton.schalte(!ton.an); zeichne(); }, 'leise'),
        knopf('Schließen', beende, 'leise')), zeitleiste(s), gruppenleiste(s, true)),
      s.abschluss ? h('main', { class: 'ohne-karte' }, abschlussBlatt(s)) : h('main', { class: s.karte ? null : 'ohne-karte' },
        s.karte && h('div', { class: 'buehne' }, spielfeld(s, svg)),
        h('div', { class: 'daneben' },
          h('section', {},
            szene(s.karte),
            aushang(s),
            s.ergebnis && h('div', { class: 'blatt' }, h('h2', {}, 'Die Quest ist vorbei'), h('p', {}, `${s.texte.sagt}: ${s.ergebnis.text}`)),
            letzte && s.phase !== 'ende' && h('div', { class: 'blatt' }, h('b', {}, `${s.helden.find((x) => x.id === letzte.held)?.name || '?'}: ${R.fertigkeiten[letzte.fertigkeit]}`), wurfbild(letzte)),
            h('ul', { class: 'gruppe-liste' }, s.helden.map((x) => h('li', {}, wappen(x.id), h('div', {}, h('b', {}, x.name), h('small', {}, x.klasse)), herzen(x.leben, x.max), (s.abladen || x.beutel > 0) && h('span', {}, `${x.beutel} Beutel`)))),
            !s.helden.length && h('p', { class: 'hinweis' }, `Mitspielen: Seite öffnen und den Code ${code.toUpperCase()} eingeben.`)))),
    );
  }
  bleibWach(); zeichne(); hole();
  return () => { zuEnde = true; ton.schalte(false); clearTimeout(uhr); document.removeEventListener('visibilitychange', sichtbar); sperre?.release().catch(() => {}); };
}
