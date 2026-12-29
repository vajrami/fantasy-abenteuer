import { abschlussBlatt, erfolgeText, gruppenleiste, h, herzen, knopf, punkteText, punktbild, R, stufen, wappen, wurfbild, zeichen, zeitleiste } from './bauteile.js';
import { aushang, spielfeld, szene } from './ansicht-brett.js';

export const TABS = [['held', 'Held', 'helden'], ['post', 'Post', 'brief'], ['proben', 'Würfeln', 'wuerfel'], ['dorf', 'Dorf', 'dorf']];
export const ungelesen = (s) => s.nachrichten.filter((n) => n.von === 'sl' && !n.gelesen).length;
export const neuePost = (alt, neu) => {
  const bisher = Math.max(0, ...alt.nachrichten.map((n) => n.nr));
  return neu.nachrichten.some((n) => n.von === 'sl' && !n.gelesen && n.nr > bisher);
};

export function spielerAnsicht(s, app) {
  const { tu, merk } = app;
  const ich = s.ich;

  const gelegenheit = () => {
    if (s.gelegenheit?.status === 'wartet') {
      return h('section', { class: 'blatt ruf-auf' }, h('h2', {}, 'Moment mal …'), h('p', {}, 'Irgendetwas stimmt hier nicht. Würfle auf deine Wahrnehmung. Das kostet nichts.'),
        knopf(`Hinschauen (${ich.wuerfel.wahrnehmung} Würfel)`, () => tu({ typ: 'gelegenheit' }), 'haupt'));
    }
    if (s.gelegenheit?.status === 'erfolg') return h('section', { class: 'blatt ruf-auf' }, h('h2', {}, 'Du hast etwas bemerkt!'), h('p', {}, 'Gleich kommt Post vom Spielleiter.'));
    if (s.gelegenheit?.status === 'nichts') return h('section', { class: 'blatt ruf-auf' }, h('h2', {}, 'Hm.'), h('p', {}, 'Da war wohl nichts.'));
    return null;
  };

  const { taten, fertigkeiten, arten } = R;
  const geht = (tat) => !s.taten || s.taten.includes(tat);
  const geprueft = (id) => !s.nurProben || s.nurProben.includes(id);
  const selbst = R.selbstAendern !== false;

  const zugblatt = () => {
    const zug = s.zug;
    if (!zug || s.ohneZug) return null;
    const unten = ich.leben === 0;
    const leer = unten || !zug.punkte;
    const tat = (name, mehr, aktion, aus = leer) => h('button', { type: 'button', disabled: aus, onclick: () => tu({ typ: 'zug', ...aktion }) }, h('b', {}, name), h('small', {}, mehr));
    const hier = (x) => x.ort === ich.ort; // nur wer am selben Ort steht
    const andere = s.helden.filter((x) => x.id !== ich.id && hier(x));
    const menge = Math.min(Math.max(1, merk.geben || 1), ich.beutel);
    return h('section', { class: 'blatt' },
      h('div', { class: 'zeile' }, h('h2', {}, 'Dein Zug'), punktbild(zug.punkte, s.punkte)),
      ich.ort && h('p', {}, h('b', {}, `Du bist hier: ${s.orte[ich.ort]}`)),
      h('p', {}, unten ? 'Du liegst am Boden.' : `Noch ${punkteText(zug.punkte)}. Tippe an, was du tust.`),
      h('div', { class: 'taten' },
        geht('schritt') && (zug.nach?.length ? zug.nach.map((ort) => tat(`Nach: ${s.orte[ort]}`, zug.gratis ? 'gratis' : punkteText(1), { tat: 'schritt', nach: ort }, unten || (!zug.punkte && !zug.gratis)))
          : tat(taten.schritt, zug.gratis ? 'gratis' : punkteText(1), { tat: 'schritt' }, unten || (!zug.punkte && !zug.gratis))),
        zug.helfen?.map((x) => tat(x.knopf, `${punkteText(1)}, ${x.stand} von ${x.ziel}`, { tat: 'helfen', zaehler: x.id })),
        geht('rasten') && tat(taten.rasten, `${R.rast} Leben zurück`, { tat: 'rasten' }, leer || ich.leben === ich.max),
        geht('aufhelfen') && andere.filter((x) => !x.leben).map((x) => tat(`${x.name} aufhelfen`, punkteText(1), { tat: 'aufhelfen', ziel: x.id })),
        geht('heilen') && ich.heilt > 0 && s.helden.filter((x) => hier(x) && x.leben < x.max && (x.leben || x.id === ich.id)).map((x) => tat(x.id === ich.id ? 'Dich heilen' : `${x.name} heilen`, `${ich.heilt} Leben`, { tat: 'heilen', ziel: x.id })),
        geht('anderes') && tat(taten.anderes, `${punkteText(1)}, nicht für Proben`, { tat: 'anderes' })),
      geht('geben') && ich.beutel > 0 && andere.length > 0 && !unten && h('details', { id: 'geben' }, h('summary', {}, 'Beutel weitergeben (1 Punkt)'),
        h('div', { class: 'zeile' }, h('span', {}, 'Wie viele?'), stufen(menge, 'Beutel zum Weitergeben', (d) => { merk.geben = menge + d; app.zeichne(); }, { min: 1, max: ich.beutel })),
        h('div', { class: 'knoepfe' }, andere.map((x) => knopf(`an ${x.name}`, () => tu({ typ: 'zug', tat: 'geben', ziel: x.id, menge }), 'zweit', { disabled: !zug.punkte })))),
      h('small', {}, zug.probe ? 'Gewürfelt hast du in diesem Zug schon.' : 'Eine Probe kostet auch 1 Punkt. Würfle unter „Würfeln“.'),
      zug.letzte && knopf(`„${taten[zug.letzte]}“ zurücknehmen`, () => tu({ typ: 'zug_zurueck' }), 'leise'));
  };

  // Die geheime Wahl: erst jeder für sich, nach dem Aufdecken sehen alle alles.
  const wahlblatt = () => {
    const w = s.wahl;
    if (!w) return null;
    if (!w.zweig) {
      return h('section', { class: 'blatt ruf-auf' }, h('h2', {}, w.frage), h('p', {}, 'Halte dein Handy verdeckt.'),
        h('div', { class: 'heldenwahl' }, Object.entries(w.optionen).map(([id, t]) => knopf(t, () => tu({ typ: 'waehlen', option: id }), '', { 'aria-pressed': String(w.meine === id) }))),
        h('small', {}, w.meine ? 'Gemerkt. Du kannst noch wechseln, bis aufgedeckt wird.' : 'Noch hast du nicht gewählt.'));
    }
    return h('section', { class: 'blatt ruf-auf' }, h('h2', {}, 'Aufgedeckt'),
      w.gezwungen && h('p', { class: 'warnung' }, w.gezwungen),
      h('ul', { class: 'liste' }, w.alle.map((x) => h('li', {}, `${x.name}: ${x.text}`))),
      w.rolle && h('p', {}, w.rolle));
  };

  // Steht man laut Karte woanders, fragt die App nach, bevor Beutel abgeladen werden.
  const abladeknopf = () => {
    if (!(ich.beutel > 0 && s.abladen && s.phase === 'quest' && s.runde <= s.runden)) return null;
    const weg = ich.ort && ich.ort !== 'karren';
    const lege = () => { merk.abladen = false; tu({ typ: 'abladen' }); };
    if (!weg || !merk.abladen) return knopf(`${ich.beutel} Beutel ${s.abladen} legen`, weg ? () => { merk.abladen = true; app.zeichne(); } : lege, 'zweit');
    return h('div', { class: 'nachfrage' },
      h('p', { class: 'warnung' }, `Laut Karte bist du hier: ${s.orte[ich.ort]}. Stehst du wirklich am Karren?`),
      h('div', { class: 'knoepfe' }, knopf('Ja, abladen', lege, 'zweit'), knopf('Nein', () => { merk.abladen = false; app.zeichne(); }, 'leise')));
  };

  const zweite = () => {
    if (!s.zweite) return null;
    const wahl = s.zweite.find((x) => x.id === merk.zweiter);
    const vorschlag = `${ich.name.slice(0, 17)} II`;
    return h('details', { id: 'zweite' }, h('summary', {}, 'Allein am Tisch? Zweite Figur'),
      h('p', {}, 'Wer allein spielt, führt zwei Figuren auf diesem Handy.'),
      h('div', { class: 'heldenwahl' }, s.zweite.map((x) => h('button', { type: 'button', 'aria-pressed': String(merk.zweiter === x.id), onclick: () => { merk.zweiter = x.id; app.zeichne(); } },
        wappen(x.id), h('span', {}, h('b', {}, x.klasse), h('small', {}, x.vorteil))))),
      h('label', { for: 'name2' }, 'Name der zweiten Figur'),
      h('input', { id: 'name2', maxlength: 20, autocomplete: 'off', value: merk.texte.name2 ?? vorschlag, oninput: (e) => { merk.texte.name2 = e.target.value; } }),
      knopf('Figur dazunehmen', async () => { if (await tu({ typ: 'zweite_figur', held: wahl.id, name: merk.texte.name2 ?? vorschlag }, true)) { merk.zweiter = null; delete merk.texte.name2; } }, 'zweit', { disabled: !wahl }));
  };

  const figurenwahl = () => s.meine.length > 1 && h('div', { class: 'figuren', role: 'group', 'aria-label': 'Deine Figuren' }, s.meine.map((m) =>
    h('button', { type: 'button', 'aria-pressed': String(m.id === ich.id), onclick: () => app.wechsle(m.id) },
      wappen(m.id), h('span', {}, m.name), m.id !== ich.id && (m.post > 0 || m.ruft) && h('i', { class: 'neu', 'aria-label': 'Neues' }, '!'))));

  // Ungeöffnete Post bleibt auf jeder Seite sichtbar, auch für die andere eigene Figur.
  const postruf = () => {
    if (merk.tab === 'post') return null;
    const n = ungelesen(s);
    const zurPost = () => { merk.tab = 'post'; app.zeichne(true); };
    return [
      n > 0 && knopf(n === 1 ? 'Neue Nachricht für dich. Ansehen' : `${n} neue Nachrichten für dich. Ansehen`, zurPost, 'postruf'),
      s.meine.filter((m) => m.id !== ich.id && m.post > 0).map((m) => knopf(`Post für ${m.name}. Ansehen`, () => { merk.tab = 'post'; app.wechsle(m.id); }, 'postruf')),
    ];
  };

  // Der Aushang ist zugeklappt, damit er die eigenen Knöpfe nicht nach unten schiebt.
  const zettelbrett = () => s.brett.text && h('details', { id: 'aushang-lesen' }, h('summary', {}, 'Aushang vom Spielleiter lesen'), aushang(s));

  const seiten = {
    held: () => [
      abschlussBlatt(s),
      wahlblatt(),
      gelegenheit(),
      s.phase === 'lobby' && szene(s.karte),
      s.phase === 'lobby' && h('p', { class: 'hinweis' }, 'Du bist dabei. Sobald alle da sind, startet der Spielleiter die Quest.'),
      s.ergebnis && h('section', { class: 'blatt' }, h('h2', {}, 'Die Quest ist vorbei'), h('p', {}, `${s.texte.sagt}: ${s.ergebnis.text}`),
        h('p', {}, s.ergebnis.gold ? `Du bekommst ${s.ergebnis.gold} Gold.` : 'Diesmal gibt es kein Gold.')),
      zugblatt(),
      zettelbrett(),
      h('section', { class: 'blatt charakter' },
        h('header', {}, wappen(ich.id), h('div', {}, h('h2', {}, ich.name), h('p', {}, ich.klasse))),
        h('div', { class: 'zeile' }, herzen(ich.leben, ich.max), selbst && stufen(ich.leben, 'Leben', (menge) => tu({ typ: 'leben', menge }), { max: ich.max })),
        ich.leben === 0 && h('p', { class: 'warnung' }, `Du liegst am Boden. Hilft dir jemand auf, stehst du mit ${R.aufstehen} Leben wieder auf.`),
        (s.abladen || ich.beutel > 0) && h('div', { class: 'zeile' }, h('span', { class: 'mitbild' }, zeichen('beutel'), 'Beutel bei dir'), selbst ? stufen(ich.beutel, 'Beutel', (menge) => tu({ typ: 'beutel', menge })) : h('b', {}, String(ich.beutel))),
        abladeknopf(),
        h('dl', {}, h('dt', {}, 'Vorteil'), h('dd', {}, ich.vorteil), h('dt', {}, 'Gold'), h('dd', {}, String(ich.gold)),
          ich.loyal != null && [h('dt', {}, 'Loyalität'), h('dd', {}, `${ich.loyal} von 10`)])),
      s.phase === 'lobby' && s.meine.length > 1 && s.meine.filter((m) => m.id !== ich.id).map((m) => knopf(`${m.name} wieder abgeben`, () => tu({ typ: 'figur_abgeben', held: m.id }), 'leise')),
      zweite(),
      h('section', {}, h('h2', {}, 'Die Gruppe'), h('ul', { class: 'gruppe-liste' }, s.helden.filter((x) => x.id !== ich.id).map((x) =>
        h('li', {}, wappen(x.id), h('div', {}, h('b', {}, x.name), h('small', {}, x.klasse)), h('span', {}, x.leben ? `${x.leben} von ${x.max} Leben` : 'am Boden', (s.abladen || x.beutel > 0) && [h('br'), `${x.beutel} Beutel`], x.punkte != null && [h('br'), `noch ${punkteText(x.punkte)}`])))),
      s.helden.length < 2 && h('p', { class: 'hinweis' }, 'Noch ist niemand sonst da.')),
    ],
    post: () => [
      [...s.nachrichten].reverse().map((n, i, alle) => {
        if (n.von !== 'sl') return h('article', { class: 'brief von-mir' }, h('small', {}, 'Du an den Spielleiter'), h('p', {}, n.text));
        const [art, was] = arten[n.art];
        if (!n.gelesen) {
          return h('button', { type: 'button', class: `brief zu a-${n.art}`, onclick: () => tu({ typ: 'gelesen', nr: n.nr }) },
            h('span', { class: 'siegel' }, R.siegel), h('span', {}, h('b', {}, `Neue Nachricht: ${art} (Brief ${alle.filter((x) => x.von === 'sl').length - alle.slice(0, i).filter((x) => x.von === 'sl').length})`), h('small', {}, n.art === 'geheim' ? 'Halte dein Handy verdeckt und tippe.' : 'Tippe, um das Siegel zu brechen.')));
        }
        return h('article', { class: `brief a-${n.art}` }, h('small', {}, h('b', {}, art), ` · ${n.alle ? 'an alle' : was}`, n.runde > 0 && ` · Runde ${n.runde}`), h('p', {}, n.text));
      }),
      !s.nachrichten.length && h('p', { class: 'hinweis' }, 'Noch keine Post. Hier kommen Nachrichten an, die nur du siehst.'),
      h('section', { class: 'blatt' }, h('h2', {}, 'Dem Spielleiter flüstern'),
        h('label', { for: 'fluestern' }, 'Die anderen sehen das nicht.'),
        h('textarea', { id: 'fluestern', rows: 2, maxlength: 300, value: merk.texte.fluestern || '', oninput: (e) => { merk.texte.fluestern = e.target.value; } }),
        knopf('Flüstern', async () => { if (await tu({ typ: 'fluestern', text: merk.texte.fluestern || '' })) { merk.texte.fluestern = ''; app.zeichne(); } }, 'zweit')),
    ],
    proben: () => {
      // Helfer und Bonus stehen getrennt, damit niemand mehr Helfer zählt als erlaubt.
      // Vorausgefüllt aus den Standorten: wer außer mir hier steht und noch auf den Beinen ist.
      // Ohne Karte stehen alle beisammen.
      const daneben = s.helden.filter((x) => x.id !== ich.id && x.leben > 0 && (!ich.ort || x.ort === ich.ort)).length;
      const helferMax = Math.min(R.helferMax, ich.ort ? daneben : R.helferMax);
      const helfer = Math.min(merk.helfer ?? daneben, helferMax), bonus = merk.extra || 0;
      const extra = Math.min(4, Math.max(-3, helfer + bonus));
      const vor = (n) => (n > 0 ? `+${n}` : String(n));
      // Der eigene letzte Wurf steht oben, auch wenn danach jemand anders gewürfelt hat.
      const letzte = s.proben.findLast((p) => p.held === ich.id);
      const andere = s.proben.filter((p) => p !== letzte);
      // Drohen lässt sich nicht zurücknehmen, deshalb fragt die App nach.
      const folgen = [R.drohenRuf > 0 && `kostet die Gruppe ${R.drohenRuf} Ruf`, s.beiDrohen?.length > 0 && `bringt ${s.beiDrohen.join(', ')}`].filter(Boolean).join(' und ');
      const wuerfle = async (fertigkeit) => {
        merk.drohen = false;
        if (await tu({ typ: 'probe', fertigkeit, extra })) { merk.extra = 0; merk.helfer = null; app.zeichne(true); }
      };
      const rufText = s.ruf >= R.rufStark ? 'Guter Ruf schon dabei' : s.ruf <= R.rufSchwach ? 'Schlechter Ruf schon abgezogen' : '';
      const verbraucht = s.zug && (s.zug.probe || !s.zug.punkte);
      const zu = s.phase !== 'quest' || ich.leben === 0 || verbraucht;
      return [
        gelegenheit(),
        s.gelegenheit?.status === 'wartet' && h('p', { class: 'hinweis' }, 'Deine normalen Proben kommen danach wieder.'),
        letzte && h('section', { class: 'blatt' }, h('h2', {}, `${s.helden.find((x) => x.id === letzte.held)?.name || '?'}: ${fertigkeiten[letzte.fertigkeit]}`), letzte.runde !== s.runde && h('small', {}, letzte.runde ? `aus Runde ${letzte.runde}` : 'von vorhin'), wurfbild(letzte)),
        s.gelegenheit?.status !== 'wartet' && h('section', {}, h('h2', {}, 'Probe würfeln'), h('p', {}, `Jeder Würfel ab ${R.erfolgAb} ist ein Erfolg. `, s.zug ? 'Eine Probe kostet 1 Aktionspunkt, höchstens eine pro Zug.' : s.phase === 'quest' ? 'Gerade kostet sie keinen Punkt. Würfle nur, wenn der Spielleiter dazu aufruft.' : ''),
          s.zug && h('div', { class: 'zeile' }, h('span', {}, `Noch ${punkteText(s.zug.punkte)}`), punktbild(s.zug.punkte, s.punkte)),
          h('div', { class: 'zeile' }, h('span', {}, 'Helfer', h('small', {}, `1 Würfel ${s.texte.helfer}, höchstens ${R.helferMax}`)),
            stufen(helfer, 'Helfer', (d) => { merk.helfer = helfer + d; app.zeichne(); }, { max: helferMax, anzeige: vor(helfer) })),
          h('div', { class: 'zeile' }, h('span', {}, 'Bonus oder Abzug', h('small', {}, 'nur wenn ein Brief oder der Spielleiter es sagt')),
            stufen(bonus, 'Bonus oder Abzug', (d) => { merk.extra = bonus + d; app.zeichne(); }, { min: -3, max: 2, anzeige: vor(bonus) })),
          h('div', { class: 'proben' }, Object.entries(fertigkeiten).filter(([id]) => geprueft(id)).map(([id, name]) => {
            const n = Math.max(1, ich.wuerfel[id] + extra);
            return h('button', { type: 'button', disabled: zu, onclick: () => (id === 'drohen' && folgen ? (merk.drohen = true, app.zeichne()) : wuerfle(id)) },
              h('b', {}, name), h('span', {}, `${n} Würfel`), helfer > 0 && h('small', {}, 'Helfer schon dabei'), id === 'reden' && rufText && h('small', {}, rufText), id === 'drohen' && h('small', {}, `kostet ${R.drohenRuf} Ruf`));
          })),
          merk.drohen && !zu && h('div', { class: 'blatt ruf-auf' }, h('p', { class: 'warnung' }, `Drohen ${folgen}. Wirklich drohen?`),
            h('div', { class: 'knoepfe' }, knopf('Ja, drohen', () => wuerfle('drohen'), 'zweit'), knopf('Lieber nicht', () => { merk.drohen = false; app.zeichne(); }, 'leise'))),
          zu && h('p', { class: 'hinweis' }, ich.leben === 0 ? 'Du liegst am Boden und kannst nicht würfeln.'
            : !verbraucht ? 'Gewürfelt wird, sobald die Quest läuft.' : s.zug.probe ? 'Du hast in diesem Zug schon gewürfelt.' : 'Du hast keinen Aktionspunkt mehr.')),
        andere.length > 0 && h('section', {}, h('h2', {}, 'Letzte Würfe'), h('ul', { class: 'liste' }, andere.reverse().slice(0, 5).map((p) =>
          h('li', {}, `${s.helden.find((x) => x.id === p.held)?.name || '?'}: ${fertigkeiten[p.fertigkeit]}, ${erfolgeText(p.erfolge)}`)))),
      ];
    },
    dorf: () => [
      s.karte && spielfeld(s, app.karte),
      s.karte && h('p', { class: 'hinweis' }, s.texte.kartenHinweis),
      s.zug?.nach?.length > 0 && h('p', { class: 'hinweis' }, 'Laufen kannst du unter „Held“, bei „Dein Zug“.'),
      zettelbrett(),
      s.karte && h('details', { id: 'regeln' }, h('summary', {}, 'Dein Zug kurz erklärt'), h('p', {}, `Du hast ${s.punkte} Aktionspunkte. 1 Punkt kostet jeweils:`),
        h('ul', { class: 'punkte' }, ['ein Feld laufen', 'eine Probe oder ein Angriff (zusammen höchstens 1 pro Zug)', 'Beutel an jemanden auf deinem Feld geben', `rasten: ${R.rast} Leben zurück`, 'jemandem am Boden aufhelfen'].map((t) => h('li', {}, t))),
        s.abladen && h('p', {}, `Beutel zählen erst, wenn du sie ${s.abladen} legst. Das ist gratis, aber du musst dort stehen.`)),
      h('section', {}, h('h2', {}, 'Was geschah'), h('ul', { class: 'liste' }, [...s.protokoll].reverse().map((p) => h('li', {}, p.text)))),
    ],
  };
  return [h('header', { class: 'kopf' }, h('h1', {}, s.quest), zeitleiste(s), gruppenleiste(s), figurenwahl()), h('main', {}, postruf(), seiten[merk.tab]())];
}
