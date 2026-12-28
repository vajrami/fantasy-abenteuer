import { ARTEN, FERTIGKEITEN, gruppenleiste, h, herzen, knopf, stufen, wappen, wurfbild, zeichen, zeitleiste } from './bauteile.js';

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

  const seiten = {
    held: () => [
      gelegenheit(),
      s.phase === 'lobby' && h('p', { class: 'hinweis' }, 'Du bist dabei. Sobald alle da sind, startet der Spielleiter die Quest.'),
      s.ergebnis && h('section', { class: 'blatt' }, h('h2', {}, 'Die Quest ist vorbei'), h('p', {}, `König P.P. sagt: ${s.ergebnis.text}`),
        h('p', {}, s.ergebnis.gold ? `Du bekommst ${s.ergebnis.gold} Gold.` : 'Diesmal gibt es kein Gold.')),
      h('section', { class: 'blatt charakter' },
        h('header', {}, wappen(ich.id), h('div', {}, h('h2', {}, ich.name), h('p', {}, ich.klasse))),
        h('div', { class: 'zeile' }, herzen(ich.leben, ich.max), stufen(ich.leben, 'Leben', (menge) => tu({ typ: 'leben', menge }), { max: ich.max })),
        ich.leben === 0 && h('p', { class: 'warnung' }, 'Du liegst am Boden. Hilft dir jemand auf, stehst du mit 3 Leben wieder auf.'),
        h('div', { class: 'zeile' }, h('span', { class: 'mitbild' }, zeichen('beutel'), 'Beutel bei dir'), stufen(ich.beutel, 'Beutel', (menge) => tu({ typ: 'beutel', menge }))),
        ich.beutel > 0 && s.phase === 'quest' && s.runde <= s.runden && knopf(`${ich.beutel} Beutel in den Karren legen`, () => tu({ typ: 'abladen' }), 'zweit'),
        h('dl', {}, h('dt', {}, 'Vorteil'), h('dd', {}, ich.vorteil), h('dt', {}, 'Gold'), h('dd', {}, String(ich.gold)))),
      h('section', {}, h('h2', {}, 'Die Gruppe'), h('ul', { class: 'gruppe-liste' }, s.helden.filter((x) => x.id !== ich.id).map((x) =>
        h('li', {}, wappen(x.id), h('div', {}, h('b', {}, x.name), h('small', {}, x.klasse)), h('span', {}, x.leben ? `${x.leben} von ${x.max} Leben` : 'am Boden', h('br'), `${x.beutel} Beutel`)))),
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
      const zu = s.phase !== 'quest' || ich.leben === 0;
      return [
        gelegenheit(),
        letzte && h('section', { class: 'blatt' }, h('h2', {}, `${s.helden.find((x) => x.id === letzte.held)?.name || '?'}: ${FERTIGKEITEN[letzte.fertigkeit]}`), wurfbild(letzte)),
        h('section', {}, h('h2', {}, 'Probe würfeln'), h('p', {}, 'Jede 4, 5 oder 6 ist ein Erfolg. Eine Probe kostet 1 Aktionspunkt, höchstens eine pro Zug.'),
          h('div', { class: 'zeile' }, h('span', {}, 'Würfel dazu', h('small', {}, '1 für jeden Helden auf deinem Feld, höchstens 2')),
            stufen(extra, 'Würfel dazu', (d) => { merk.extra = extra + d; app.zeichne(); }, { min: -3, max: 4, anzeige: extra > 0 ? `+${extra}` : String(extra) })),
          h('div', { class: 'proben' }, Object.entries(FERTIGKEITEN).map(([id, name]) => {
            const n = Math.max(1, ich.wuerfel[id] + extra);
            return h('button', { type: 'button', disabled: zu, onclick: async () => { if (await tu({ typ: 'probe', fertigkeit: id, extra })) { merk.extra = 0; app.zeichne(true); } } },
              h('b', {}, name), h('span', {}, `${n} Würfel`), id === 'drohen' && h('small', {}, 'kostet 1 Ruf'));
          })),
          zu && h('p', { class: 'hinweis' }, ich.leben === 0 ? 'Du liegst am Boden und kannst nicht würfeln.' : 'Gewürfelt wird, sobald die Quest läuft.')),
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
  return [h('header', { class: 'kopf' }, h('h1', {}, s.quest), zeitleiste(s), gruppenleiste(s)), h('main', {}, seiten[merk.tab]())];
}
