// Startseite, Verbindung zum Server und Neuzeichnen. Die Ansichten selbst stehen in ansicht-*.js.
import { ersetze, h, knopf, setzeRegeln, wappen, zeichen } from './bauteile.js';
import { SPIEL } from './config.js';
import * as spieler from './ansicht-spieler.js';
import * as leiter from './ansicht-leiter.js';
import { szene } from './ansicht-brett.js';
import { tonanlage } from './klang.js';

const PLATZ = 'koenig-platz';

export function starte(wurzel, { sende, ladeKarte, speicher = localStorage, takt = 2500, zeigeBrett, raumAusLink = new URLSearchParams(location.search).get('raum') }) {
  const lies = () => { try { return JSON.parse(speicher.getItem(PLATZ)); } catch { return null; } };
  const schreib = (wert) => { try { wert ? speicher.setItem(PLATZ, JSON.stringify(wert)) : speicher.removeItem(PLATZ); } catch { /* privates Fenster: Platz gilt nur bis zum Neuladen */ } };

  let platz = lies(), stand = null, inhalt = null, beschaeftigt = false, ohneNetz = false, zuEnde = false, uhr;
  let start = { seite: 'code', code: raumAusLink || '', name: '', kennwort: '', held: null, raum: null, fehler: '' };
  const neuesMerk = () => ({ tab: null, texte: {}, extra: 0, entwurf: { an: '', art: 'neutral', text: '' }, gelegenheitIn: [], fluesternGesehen: 0 });
  let merk = neuesMerk();

  document.title = SPIEL.name;
  // Jede Quest hat ihre Karte. Sie wird einmal geladen und gemerkt.
  const karten = {};
  const ton = tonanlage(); // nur der Spielleiter schaltet sie ein
  function karte(name) {
    if (!(name in karten)) { karten[name] = ''; ladeKarte(name).then((svg) => { karten[name] = svg; zeichne(); }, () => { delete karten[name]; }); }
    return karten[name];
  }

  // --- Hinweis unten am Rand ---
  const zettel = h('div', { class: 'zettel', role: 'status', 'aria-live': 'polite' });
  let zettelUhr;
  const melde = (text) => { zettel.textContent = text; zettel.classList.add('da'); clearTimeout(zettelUhr); zettelUhr = setTimeout(() => zettel.classList.remove('da'), 4000); };

  // --- Verbindung ---
  function uebernimm(antwort, eigen = false) {
    if (antwort.inhalt) inhalt = antwort.inhalt;
    if (antwort.gleich || (stand && antwort.version < stand.version)) return false;
    const alt = stand?.sicht;
    stand = { version: antwort.version, sicht: antwort.sicht };
    const neu = stand.sicht;
    if (alt && alt.questId !== neu.questId) {
      // Neue Quest, neue Eingaben: ein offenes Feld nicht weiterführen.
      if (wurzel.contains(document.activeElement)) document.activeElement.blur();
      merk = neuesMerk(); return true;
    }
    if (alt && alt.ich?.id !== neu.ich?.id) return true;
    if (neu.gelegenheit && !merk.gelegenheitIn.includes(neu.runde)) merk.gelegenheitIn.push(neu.runde);
    // Bucht jemand anders Beutel auf mich, sage ich es, sonst trage ich sie doppelt ein.
    const bekommen = !eigen && neu.rolle !== 'sl' && alt ? neu.ich.beutel - alt.ich.beutel : 0;
    if (bekommen > 0) { melde(`Du hast ${bekommen} Beutel bekommen.`); navigator.vibrate?.(120); }
    if (alt && neu.rolle !== 'sl') {
      if (spieler.neuePost(alt, neu)) { melde('Du hast neue Post.'); navigator.vibrate?.(120); }
      else if (neu.wahl && !alt.wahl) { merk.tab = 'held'; melde('Du musst dich entscheiden.'); navigator.vibrate?.([80, 60, 80]); }
      else if (neu.gelegenheit?.status === 'wartet' && alt.gelegenheit?.status !== 'wartet') { merk.tab = 'held'; melde('Moment mal …'); navigator.vibrate?.([80, 60, 80]); }
      else {
        const andere = neu.meine.find((m) => m.id !== neu.ich.id && alt.meine.some((v) => v.id === m.id && (m.post > v.post || (m.ruft && !v.ruft))));
        if (andere) { melde(`Schau bei ${andere.name} nach.`); navigator.vibrate?.(120); }
      }
    } else if (alt) {
      const n = leiter.fluestern(neu).at(-1);
      if (n && n.nr > (leiter.fluestern(alt).at(-1)?.nr || 0)) { melde(`${neu.helden.find((x) => x.id === n.von)?.name || 'Jemand'} flüstert dir etwas zu.`); navigator.vibrate?.(120); }
    }
    return true;
  }
  function verlasse(fehler = '') {
    start = { ...start, seite: 'code', code: platz?.code || '', fehler, raum: null, held: null };
    ton.schalte(false);
    platz = null; stand = null; inhalt = null; merk = neuesMerk(); schreib(null); zeichne(true);
  }
  // Neuer Stand vom Server: nicht mitten in einen Fingertipp hinein zeichnen, sonst geht er verloren.
  let gedrueckt = false;
  wurzel.addEventListener('pointerdown', () => { gedrueckt = true; });
  for (const art of ['pointerup', 'pointercancel']) addEventListener(art, () => setTimeout(() => { gedrueckt = false; }, 50));
  // Ein Fehler beim Zeichnen darf das Abfragen nie beenden und ist auch keine fehlende Verbindung.
  const zeichneRuhig = () => {
    if (gedrueckt) return setTimeout(zeichneRuhig, 150);
    try { zeichne(); } catch (e) { console.error(e); }
  };

  async function hole() {
    clearTimeout(uhr);
    if (zuEnde) return;
    if (platz && !document.hidden && !beschaeftigt) {
      const gefragt = platz;
      // Dem Spielleiter kann der Inhalt fehlen, wenn beim Questwechsel die Antwort verloren ging.
      const mitInhalt = !stand || (stand.sicht.rolle === 'sl' && inhalt?.id !== stand.sicht.questId);
      try {
        const antwort = await sende({ art: 'stand', ...platz, version: stand?.version, mitInhalt });
        // Wurde inzwischen die Figur gewechselt, ist die Antwort veraltet. Gefragt wird trotzdem weiter.
        if (gefragt === platz) {
          const warOhne = ohneNetz; ohneNetz = false;
          if (uebernimm(antwort) || warOhne) zeichneRuhig();
        }
      } catch (e) {
        if (gefragt === platz) {
          if (e.status === 403 || e.status === 400) return verlasse(e.message);
          if (!ohneNetz) { ohneNetz = true; zeichneRuhig(); }
        }
      }
    }
    clearTimeout(uhr); uhr = setTimeout(hole, ohneNetz ? takt * 2 : takt);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) hole(); });

  // Führt eine Aktion aus. Antwortet mit true, wenn sie geklappt hat.
  async function tu(aktion, nachOben = false) {
    if (beschaeftigt) return false;
    beschaeftigt = true; wurzel.classList.add('wartet');
    try {
      uebernimm(await sende({ art: 'aktion', ...platz, aktion }), true);
      ohneNetz = false; zeichne(nachOben);
      return true;
    } catch (e) {
      if (e.status === 403) verlasse(e.message); else melde(e.message);
      return false;
    } finally { beschaeftigt = false; wurzel.classList.remove('wartet'); }
  }

  // Zwischen den eigenen Figuren wechseln
  async function wechsle(figur) {
    if (beschaeftigt || figur === stand.sicht.ich.id) return;
    beschaeftigt = true; wurzel.classList.add('wartet');
    const neu = { ...platz, figur };
    try {
      const antwort = await sende({ art: 'stand', ...neu });
      platz = neu; schreib(platz); merk.extra = 0; merk.helfer = null; merk.abladen = false; merk.drohen = false; merk.geben = 1; ohneNetz = false;
      stand = { version: antwort.version, sicht: antwort.sicht };
      zeichne(true);
    } catch (e) {
      if (e.status === 403) verlasse(e.message); else melde(e.message);
    } finally { beschaeftigt = false; wurzel.classList.remove('wartet'); }
  }

  // --- Startseite ---
  async function versuche(arbeit) {
    if (beschaeftigt) return;
    beschaeftigt = true; start.fehler = ''; wurzel.classList.add('wartet');
    try { await arbeit(); } catch (e) { start.fehler = e.message; } finally { beschaeftigt = false; wurzel.classList.remove('wartet'); zeichne(); }
  }
  function setzeDich(antwort) {
    platz = { code: antwort.code, token: antwort.token };
    schreib(platz); stand = null; merk = neuesMerk(); uebernimm(antwort);
    start.kennwort = ''; scrollTo(0, 0); clearTimeout(uhr); uhr = setTimeout(hole, takt);
  }
  const feld = (id, name, mehr = {}) => [h('label', { for: id }, name), h('input', { id, value: start[id], oninput: (e) => { start[id] = e.target.value; }, autocomplete: 'off', ...mehr })];
  const formular = (arbeit, ...kinder) => h('form', { class: 'blatt', onsubmit: (e) => { e.preventDefault(); versuche(arbeit); } }, kinder, start.fehler && h('p', { class: 'warnung', role: 'alert' }, start.fehler));

  function startseite() {
    const titel = h('header', { class: 'titel' }, zeichen('krone'), h('h1', {}, SPIEL.name), h('p', {}, SPIEL.untertitel), szene());
    if (start.seite === 'leiter') {
      return [titel, h('main', {}, formular(async () => {
        const art = start.code.trim() ? 'leitung_uebernehmen' : 'raum_anlegen';
        setzeDich(await sende({ art, kennwort: start.kennwort, code: start.code }));
      }, h('h2', {}, 'Runde leiten'), feld('kennwort', 'Kennwort für Spielleiter', { type: 'password' }),
      feld('code', 'Raumcode, wenn du eine Runde fortsetzt', { maxlength: 5, class: 'codefeld', autocapitalize: 'characters' }),
      h('button', { class: 'haupt' }, 'Weiter')), knopf('Zurück', () => { start.seite = 'code'; start.fehler = ''; start.code = ''; zeichne(true); }, 'leise'))];
    }
    if (start.seite === 'held') {
      return [titel, h('main', {}, formular(async () => {
        if (!start.held) throw new Error('Bitte wähle einen Helden.');
        setzeDich(await sende({ art: 'beitreten', code: start.raum.code, name: start.name, held: start.held }));
      }, h('h2', {}, 'Wer bist du?'), feld('name', 'Dein Name', { maxlength: 20 }),
      h('div', { class: 'heldenwahl' }, start.raum.helden.map((x) => h('button', { type: 'button', disabled: x.vergeben, 'aria-pressed': String(start.held === x.id), onclick: () => { start.held = x.id; if (x.name && !start.name) start.name = x.name; zeichne(); } },
        wappen(x.id), h('span', {}, h('b', {}, x.klasse), x.vergeben ? h('small', {}, `Schon vergeben an ${x.name}`) : [h('small', {}, x.name ? `Platz von ${x.name}, Werte bleiben erhalten` : x.vorteil), h('small', {}, `Leben ${x.leben} · Kampf ${x.kampf} · Reden ${x.reden} · Drohen ${x.drohen} · Wahrnehmung ${x.wahrnehmung}`)])))),
      h('button', { class: 'haupt' }, 'Mitspielen')), knopf('Anderer Raumcode', () => { start.seite = 'code'; start.held = null; start.fehler = ''; zeichne(true); }, 'leise'))];
    }
    return [titel, h('main', {}, formular(async () => {
      start.raum = await sende({ art: 'raum_ansehen', code: start.code }); start.seite = 'held'; start.held = null;
    }, h('h2', {}, 'Mitspielen'), feld('code', 'Raumcode vom Spielleiter', { maxlength: 5, class: 'codefeld', autocapitalize: 'characters', required: true }), h('button', { class: 'haupt' }, 'Weiter')),
    knopf('Ich bin der Spielleiter', () => { start.seite = 'leiter'; start.code = ''; start.fehler = ''; zeichne(true); }, 'leise'),
    zeigeBrett && knopf('Spielfeld auf großem Bildschirm zeigen', () => zeigeBrett(start.code.trim()), 'leise'),
    h('p', { class: 'quellen' }, 'Symbole in den Bildern: ', h('a', { href: 'https://game-icons.net', target: '_blank', rel: 'noopener' }, 'game-icons.net'), ' (Lorc, Delapouite und weitere), ',
      h('a', { href: 'https://creativecommons.org/licenses/by/3.0/', target: '_blank', rel: 'noopener' }, 'CC BY 3.0')))];
  }

  // Adresse, unter der alle das Spielfeld sehen können (nur lesen).
  const brettAdresse = () => { const a = new URL(location.href); a.search = `?brett=${platz.code}`; a.hash = ''; return a.href; };
  async function kopiereBrettLink() {
    try { await navigator.clipboard.writeText(brettAdresse()); melde('Link zum Spielfeld ist kopiert.'); } catch { melde(brettAdresse()); }
  }

  async function kopiereLink() {
    const adresse = new URL(location.href); adresse.search = `?raum=${platz.code}`; adresse.hash = '';
    try { await navigator.clipboard.writeText(adresse.href); merk.kopiert = true; zeichne(); } catch { melde(adresse.href); }
  }

  // --- Zeichnen: baut alles neu, behält aber Eingaben, offene Klappen und die Leseposition ---
  function zeichne(nachOben = false) {
    if (zuEnde) return;
    const aktiv = document.activeElement, feldId = wurzel.contains(aktiv) && aktiv.id;
    const marke = feldId && 'selectionStart' in aktiv ? [aktiv.selectionStart, aktiv.selectionEnd] : null;
    const offen = [...wurzel.querySelectorAll('details[open]')].map((d) => d.id);
    const hoehe = scrollY;
    const setze = (...kinder) => ersetze(wurzel, kinder, feldId && !nachOben ? aktiv : null);
    if (!platz) setze(...startseite(), zettel);
    // Der Spielleiter braucht den Inhalt zur laufenden Quest. Fehlt er, holt ihn die nächste Abfrage.
    else if (stand?.sicht.rolle === 'sl' && inhalt?.id !== stand.sicht.questId) setze(h('p', { class: 'lade' }, 'Die neue Quest wird geladen …'), zettel);
    else if (!stand) setze(h('p', { class: 'lade' }, ohneNetz ? 'Keine Verbindung. Ich versuche es weiter …' : 'Dein Platz wird gesucht …'), knopf('Zur Startseite', () => verlasse(), 'leise'), zettel);
    else {
      const s = stand.sicht, istSL = s.rolle === 'sl', { TABS } = istSL ? leiter : spieler;
      setzeRegeln(s.regeln);
      merk.tab ||= TABS[0][0];
      if (istSL) ton.stelle(s.brett.klang, s.proben.at(-1));
      if (istSL && merk.tab === 'post') merk.fluesternGesehen = leiter.fluestern(s).at(-1)?.nr || 0;
      const neu = istSL ? leiter.fluestern(s).filter((n) => n.nr > merk.fluesternGesehen).length : spieler.ungelesen(s);
      const app = { tu, wechsle, merk, ton, inhalt, karte: s.karte ? karte(s.karte) : '', code: platz.code, zeichne, kopiereLink, kopiereBrettLink, brettAdresse, melde };
      setze(
        ohneNetz ? h('p', { class: 'ohne-netz', role: 'status' }, 'Keine Verbindung. Ich versuche es weiter …') : '',
        ...(istSL ? leiter.leiterAnsicht(s, app) : spieler.spielerAnsicht(s, app)),
        h('footer', {}, h('details', { id: 'verlassen' }, h('summary', {}, `Raum ${platz.code} verlassen`),
          h('p', {}, istSL ? 'Mit Kennwort und Raumcode kommst du wieder herein.' : 'Danach muss der Spielleiter deinen Platz freigeben, bevor du wieder beitreten kannst.'), knopf('Ja, verlassen', () => verlasse(), 'zweit'))),
        h('nav', { 'aria-label': 'Bereiche' }, TABS.map(([id, name, bild]) => h('button', { type: 'button', 'aria-current': merk.tab === id ? 'page' : null, onclick: () => { merk.tab = id; zeichne(true); } },
          zeichen(bild), h('span', {}, name), id === 'post' && neu > 0 && h('i', { class: 'neu', 'aria-label': `${neu} neu` }, String(neu))))),
        zettel);
    }
    offen.forEach((id) => { const d = id && document.getElementById(id); if (d) d.open = true; });
    if (feldId && !nachOben) { const f = document.getElementById(feldId); if (f && f !== document.activeElement) { f.focus({ preventScroll: true }); if (marke && f.type !== 'password') f.setSelectionRange?.(...marke); } }
    scrollTo(0, nachOben ? 0 : hoehe);
  }

  zeichne(true);
  hole();
  return () => { zuEnde = true; ton.schalte(false); clearTimeout(uhr); };
}
