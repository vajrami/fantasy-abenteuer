import { ARTEN, FERTIGKEITEN, gruppenleiste, h, herzen, knopf, punktbild, stufen, wappen, wurfbild, zeichen, zeitleiste } from './bauteile.js';

export const TABS = [['held', 'Held', 'helden'], ['post', 'Post', 'brief'], ['proben', 'Würfeln', 'wuerfel'], ['dorf', 'Dorf', 'dorf']];
export const ungelesen = (s) => s.nachrichten.filter((n) => n.von === 'sl' && !n.gelesen).length;

export function spielerAnsicht(s, app) {
  const { tu, merk } = app;
  const ich = s.ich;

  const gelegenheit = () => {
    if (s.gelegenheit?.status === 'wartet') {
      return h('section', { class: 'blatt ruf-auf' }, h('h2', {}, 'Moment mal …'), h('p', {}, 'Irgendetwas stimmt hier nicht. Würfle auf deine Wahrnehmung. Das kostet nichts.'),
        knopf(`Hinschauen (${ich.wuerfel.wahrnehmung} Würfel)`, () => tu({ typ: 'gelegenheit' }), 'haupt'));
    }
    if (s.gelegenheit?.status === 'erfolg') return h('section', { class: 'blatt ruf-auf' }, h('h2', {}, 'Du hast etwas bemerkt!'), h('p', {}, 'Gleich kommt Post vom Spielleiter.'));
    if (s.gelegenheit?.status === 'nichts') return h('section', { class: 'blatt ruf-auf' }, h('h2', {}, 'Hm.'), h('p', {}, 'Kurz war dir, als wäre da etwas.'));
    return null;
  };

  const TATEN = { schritt: 'Schritt', rasten: 'Rasten', aufhelfen: 'Aufhelfen', heilen: 'Heilen', geben: 'Beutel geben', anderes: 'Etwas anderes' };
  const punkteText = (n) => (n === 1 ? '1 Punkt' : `${n} Punkte`);

  const zugblatt = () => {
    const zug = s.zug;
    if (!zug) return null;
    const unten = ich.leben === 0;
    const leer = unten || !zug.punkte;
    const tat = (name, mehr, aktion, aus = leer) => h('button', { type: 'button', disabled: aus, onclick: () => tu({ typ: 'zug', ...aktion }) }, h('b', {}, name), h('small', {}, mehr));
    const andere = s.helden.filter((x) => x.id !== ich.id);
    const menge = Math.min(Math.max(1, merk.geben || 1), ich.beutel);
    return h('section', { class: 'blatt' },
      h('div', { class: 'zeile' }, h('h2', {}, 'Dein Zug'), punktbild(zug.punkte)),
      h('p', {}, unten ? 'Du liegst am Boden.' : `Noch ${punkteText(zug.punkte)}. Tippe an, was du am Tisch tust.`),
      h('div', { class: 'taten' },
        tat('Schritt', zug.gratis ? 'gratis' : '1 Punkt', { tat: 'schritt' }, unten || (!zug.punkte && !zug.gratis)),
        tat('Rasten', '2 Leben zurück', { tat: 'rasten' }, leer || ich.leben === ich.max),
        andere.filter((x) => !x.leben).map((x) => tat(`${x.name} aufhelfen`, '1 Punkt', { tat: 'aufhelfen', ziel: x.id })),
        ich.id === 'heiler' && s.helden.filter((x) => x.leben < x.max && (x.leben || x.id === ich.id)).map((x) => tat(x.id === ich.id ? 'Dich heilen' : `${x.name} heilen`, '3 Leben', { tat: 'heilen', ziel: x.id })),
        tat('Etwas anderes', '1 Punkt', { tat: 'anderes' })),
      ich.beutel > 0 && andere.length > 0 && !unten && h('details', { id: 'geben' }, h('summary', {}, 'Beutel weitergeben (1 Punkt)'),
        h('div', { class: 'zeile' }, h('span', {}, 'Wie viele?'), stufen(menge, 'Beutel zum Weitergeben', (d) => { merk.geben = menge + d; app.zeichne(); }, { min: 1, max: ich.beutel })),
        h('div', { class: 'knoepfe' }, andere.map((x) => knopf(`an ${x.name}`, () => tu({ typ: 'zug', tat: 'geben', ziel: x.id, menge }), 'zweit', { disabled: !zug.punkte })))),
      h('small', {}, zug.probe ? 'Gewürfelt hast du in diesem Zug schon.' : 'Eine Probe kostet auch 1 Punkt. Würfle unter „Würfeln“.'),
      zug.letzte && knopf(`„${TATEN[zug.letzte]}“ zurücknehmen`, () => tu({ typ: 'zug_zurueck' }), 'leise'));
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

  const seiten = {
    held: () => [
      gelegenheit(),
      s.phase === 'lobby' && h('p', { class: 'hinweis' }, 'Du bist dabei. Sobald alle da sind, startet der Spielleiter die Quest.'),
      s.ergebnis && h('section', { class: 'blatt' }, h('h2', {}, 'Die Quest ist vorbei'), h('p', {}, `König P.P. sagt: ${s.ergebnis.text}`),
        h('p', {}, s.ergebnis.gold ? `Du bekommst ${s.ergebnis.gold} Gold.` : 'Diesmal gibt es kein Gold.')),
      zugblatt(),
      h('section', { class: 'blatt charakter' },
        h('header', {}, wappen(ich.id), h('div', {}, h('h2', {}, ich.name), h('p', {}, ich.klasse))),
        h('div', { class: 'zeile' }, herzen(ich.leben, ich.max), stufen(ich.leben, 'Leben', (menge) => tu({ typ: 'leben', menge }), { max: ich.max })),
        ich.leben === 0 && h('p', { class: 'warnung' }, 'Du liegst am Boden. Hilft dir jemand auf, stehst du mit 3 Leben wieder auf.'),
        h('div', { class: 'zeile' }, h('span', { class: 'mitbild' }, zeichen('beutel'), 'Beutel bei dir'), stufen(ich.beutel, 'Beutel', (menge) => tu({ typ: 'beutel', menge }))),
        ich.beutel > 0 && s.phase === 'quest' && s.runde <= s.runden && knopf(`${ich.beutel} Beutel in den Karren legen`, () => tu({ typ: 'abladen' }), 'zweit'),
        h('dl', {}, h('dt', {}, 'Vorteil'), h('dd', {}, ich.vorteil), h('dt', {}, 'Gold'), h('dd', {}, String(ich.gold)))),
      s.phase === 'lobby' && s.meine.length > 1 && s.meine.filter((m) => m.id !== ich.id).map((m) => knopf(`${m.name} wieder abgeben`, () => tu({ typ: 'figur_abgeben', held: m.id }), 'leise')),
      zweite(),
      h('section', {}, h('h2', {}, 'Die Gruppe'), h('ul', { class: 'gruppe-liste' }, s.helden.filter((x) => x.id !== ich.id).map((x) =>
        h('li', {}, wappen(x.id), h('div', {}, h('b', {}, x.name), h('small', {}, x.klasse)), h('span', {}, x.leben ? `${x.leben} von ${x.max} Leben` : 'am Boden', h('br'), `${x.beutel} Beutel`, x.punkte != null && [h('br'), `noch ${punkteText(x.punkte)}`])))),
      s.helden.length < 2 && h('p', { class: 'hinweis' }, 'Noch ist niemand sonst da.')),
    ],
    post: () => [
      [...s.nachrichten].reverse().map((n) => {
        if (n.von !== 'sl') return h('article', { class: 'brief von-mir' }, h('small', {}, 'Du an den Spielleiter'), h('p', {}, n.text));
        const [art, was] = ARTEN[n.art];
        if (!n.gelesen) {
          return h('button', { type: 'button', class: `brief zu a-${n.art}`, onclick: () => tu({ typ: 'gelesen', nr: n.nr }) },
            h('span', { class: 'siegel' }, 'P.P.'), h('span', {}, h('b', {}, `Neue Nachricht: ${art}`), h('small', {}, n.art === 'geheim' ? 'Halte dein Handy verdeckt und tippe.' : 'Tippe, um das Siegel zu brechen.')));
        }
        return h('article', { class: `brief a-${n.art}` }, h('small', {}, h('b', {}, art), ` · ${n.alle ? 'an alle' : was}`), h('p', {}, n.text));
      }),
      !s.nachrichten.length && h('p', { class: 'hinweis' }, 'Noch keine Post. Hier kommen Nachrichten an, die nur du siehst.'),
      h('section', { class: 'blatt' }, h('h2', {}, 'Dem Spielleiter flüstern'),
        h('label', { for: 'fluestern' }, 'Die anderen sehen das nicht.'),
        h('textarea', { id: 'fluestern', rows: 2, maxlength: 300, value: merk.texte.fluestern || '', oninput: (e) => { merk.texte.fluestern = e.target.value; } }),
        knopf('Flüstern', async () => { if (await tu({ typ: 'fluestern', text: merk.texte.fluestern || '' })) { merk.texte.fluestern = ''; app.zeichne(); } }, 'zweit')),
    ],
    proben: () => {
      const extra = merk.extra || 0;
      const letzte = s.proben.at(-1);
      const verbraucht = s.zug && (s.zug.probe || !s.zug.punkte);
      const zu = s.phase !== 'quest' || ich.leben === 0 || verbraucht;
      return [
        gelegenheit(),
        letzte && h('section', { class: 'blatt' }, h('h2', {}, `${s.helden.find((x) => x.id === letzte.held)?.name || '?'}: ${FERTIGKEITEN[letzte.fertigkeit]}`), wurfbild(letzte)),
        h('section', {}, h('h2', {}, 'Probe würfeln'), h('p', {}, 'Jede 4, 5 oder 6 ist ein Erfolg. Eine Probe kostet 1 Aktionspunkt, höchstens eine pro Zug.'),
          s.zug && h('div', { class: 'zeile' }, h('span', {}, `Noch ${punkteText(s.zug.punkte)}`), punktbild(s.zug.punkte)),
          h('div', { class: 'zeile' }, h('span', {}, 'Würfel dazu', h('small', {}, '1 für jeden Helden auf deinem Feld, höchstens 2')),
            stufen(extra, 'Würfel dazu', (d) => { merk.extra = extra + d; app.zeichne(); }, { min: -3, max: 4, anzeige: extra > 0 ? `+${extra}` : String(extra) })),
          h('div', { class: 'proben' }, Object.entries(FERTIGKEITEN).map(([id, name]) => {
            const n = Math.max(1, ich.wuerfel[id] + extra);
            return h('button', { type: 'button', disabled: zu, onclick: async () => { if (await tu({ typ: 'probe', fertigkeit: id, extra })) { merk.extra = 0; app.zeichne(true); } } },
              h('b', {}, name), h('span', {}, `${n} Würfel`), id === 'drohen' && h('small', {}, 'kostet 1 Ruf'));
          })),
          zu && h('p', { class: 'hinweis' }, ich.leben === 0 ? 'Du liegst am Boden und kannst nicht würfeln.'
            : !verbraucht ? 'Gewürfelt wird, sobald die Quest läuft.' : s.zug.probe ? 'Du hast in diesem Zug schon gewürfelt.' : 'Du hast keinen Aktionspunkt mehr.')),
        s.proben.length > 1 && h('section', {}, h('h2', {}, 'Letzte Würfe'), h('ul', { class: 'liste' }, s.proben.slice(0, -1).reverse().slice(0, 5).map((p) =>
          h('li', {}, `${s.helden.find((x) => x.id === p.held)?.name || '?'}: ${FERTIGKEITEN[p.fertigkeit]}, ${p.erfolge === 1 ? '1 Erfolg' : p.erfolge + ' Erfolge'}`)))),
      ];
    },
    dorf: () => [
      h('div', { class: 'karte', svg: app.karte }),
      h('p', { class: 'hinweis' }, 'Jeder Weg zwischen zwei Orten ist ein Schritt.'),
      h('details', { id: 'regeln' }, h('summary', {}, 'Dein Zug kurz erklärt'), h('p', {}, 'Du hast 3 Aktionspunkte. 1 Punkt kostet jeweils:'),
        h('ul', { class: 'punkte' }, ['ein Feld laufen', 'eine Probe oder ein Angriff (zusammen höchstens 1 pro Zug)', 'Beutel an jemanden auf deinem Feld geben', 'rasten: 2 Leben zurück', 'jemandem am Boden aufhelfen'].map((t) => h('li', {}, t))),
        h('p', {}, 'Beutel zählen erst im Karren. Das Hineinlegen ist gratis, aber du musst dort stehen.')),
      h('section', {}, h('h2', {}, 'Was geschah'), h('ul', { class: 'liste' }, [...s.protokoll].reverse().map((p) => h('li', {}, p.text)))),
    ],
  };
  return [h('header', { class: 'kopf' }, h('h1', {}, s.quest), zeitleiste(s), gruppenleiste(s), figurenwahl()), h('main', {}, seiten[merk.tab]())];
}
