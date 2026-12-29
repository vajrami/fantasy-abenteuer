// Kleine Bauteile für beide Ansichten. Texte von Menschen landen immer als Text im Dokument, nie als HTML.

// Zahlen und Namen kommen vom Server (supabase/functions/spiel/werte.js).
export let R;
export const setzeRegeln = (regeln) => { R = regeln; };
export const punkteText = (n) => (n === 1 ? '1 Punkt' : `${n} Punkte`);
export const erfolgeText = (n) => (n === 1 ? '1 Erfolg' : `${n} Erfolge`);
export function h(name, eigenschaften, ...kinder) {
  const e = document.createElement(name);
  for (const [k, v] of Object.entries(eigenschaften || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'svg') e.innerHTML = v;
    else if (k === 'value') e.value = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kinder.flat(3).filter((x) => x != null && x !== false));
  return e;
}

// Zeichnet neu, lässt aber das Feld stehen, in dem gerade getippt wird.
// Würde es ersetzt, klappt am Handy die Tastatur zu und die Worterkennung bricht ab.
export function ersetze(wurzel, kinder, feld) {
  const neu = h('div', {}, kinder);
  const ziel = feld && neu.querySelector(`#${CSS.escape(feld.id)}`);
  const kette = [];
  for (let a = feld, b = ziel; a && b && a.tagName === b.tagName; a = a.parentNode, b = b.parentNode) {
    kette.push([a, b]);
    if (a.parentNode !== wurzel || b.parentNode !== neu) continue;
    for (const [alt, frisch] of kette) {
      const eltern = alt.parentNode, davor = [...frisch.parentNode.childNodes];
      const stelle = davor.indexOf(frisch);
      [...eltern.childNodes].forEach((x) => { if (x !== alt) x.remove(); });
      alt.before(...davor.slice(0, stelle));
      alt.after(...davor.slice(stelle + 1));
      if (alt !== feld) for (const { name, value } of frisch.attributes) alt.setAttribute(name, value);
    }
    if (feld.value !== ziel.value) feld.value = ziel.value;
    return;
  }
  wurzel.replaceChildren(...neu.childNodes);
}

const bild = (inhalt, klasse = '', box = 24) => `<svg class="bild ${klasse}" viewBox="0 0 ${box} ${box}" aria-hidden="true">${inhalt}</svg>`;
const STRICH = {
  krieger: '<path d="M5 4l9 9M4 5l9 9M4 4l1 1M11 16l5-5M14 14l5 5.4M13 15l5.4 5"/><path d="M19 4c-3 .6-5 .6-7-.2M12 4c-.2 4 1.6 7 4 8.4C19 10.5 19.8 8 19 4z" transform="translate(1.5 -.5)"/>',
  magierin: '<path d="M6 21L14.5 9M16 3l1.2 3.1L20.5 7l-3.2 1.2L16 11.5l-1.2-3.2L11.5 7l3.3-1zM6 5v4M4 7h4M20 14v3M18.5 15.5h3"/>',
  schurke: '<circle cx="8" cy="8" r="4.3"/><path d="M11 11l9 9M16.5 16.5l2.5-2.3M19 19l1.8-1.8M8 6.5v3"/>',
  heiler: '<path d="M12 21c-.5-6 .2-9 0-12M12 14c-5 .5-7-2-7.5-6C9 8 11.5 10 12 14zM12 11c.2-4.5 2.5-7 7.5-7.5C20 8 17 11 12 11z"/>',
  waldlaeufer: '<path d="M6 3c9 2 13 7 15 15M6 3l15 15M3 21L15 9M15 9l-4 .5M15 9l-.5 4M3 21l.3-3.5M3 21l3.5-.3"/>',
  herz: '<path d="M12 20.5C5 15.5 3 12 3.2 8.5 3.5 4.5 9 3 12 7.5c3-4.5 8.5-3 8.8 1C21 12 19 15.5 12 20.5z"/>',
  beutel: '<path d="M9 7.5C5 11 3.5 14 4 17.5 4.5 21 19.5 21 20 17.5c.4-3.5-1-6.5-5-10M8.5 7.7h7M9.2 7.5L7.5 3.5c3 1 6 1 9 0l-1.7 4M12 12v5M10.3 13.5h3.2M10.5 15.7h3"/>',
  brief: '<path d="M3 6.2c6-.5 12-.4 18 0 .3 4 .2 8 0 12-6 .4-12 .4-18 0-.3-4-.3-8 0-12zM3 6.5l9 7 9-7"/>',
  wuerfel: '<path d="M4 7.5L12.2 3 20 7.3l-.2 9.2L12 21l-7.8-4.3zM4 7.5l8 4.3 8-4.5M12 11.8V21"/><path d="M12 7.3v.1M8 14.5v.1M15.5 13v.1M16.5 16v.1" stroke-width="2.2"/>',
  dorf: '<path d="M2.5 20.5h19M4 20.3v-8l5-4.5 5 4.5v8M7.8 20.3v-4h2.6v4M14 13l3.5-3 3.5 3v7.3M11.5 5.5V9"/>',
  jetzt: '<path d="M6 3h12M6 21h12M7.5 3c0 5 3 6.5 4.5 9-1.5 2.5-4.5 4-4.5 9M16.5 3c0 5-3 6.5-4.5 9 1.5 2.5 4.5 4 4.5 9M9.5 18.5h5"/>',
  helden: '<circle cx="8.5" cy="8" r="3.6"/><path d="M2.5 20c.3-5 3-7 6-7s5.7 2 6 7M15 5c4-1 5.5 5 1.5 6.5M17 13.5c2.8.5 4.3 2.5 4.5 6"/>',
  person: '<circle cx="12" cy="7.5" r="4"/><path d="M4.5 20.5c.4-5.5 3.6-8 7.5-8s7.1 2.5 7.5 8c-5 .5-10 .5-15 0z"/>',
  gegner: '<path d="M5 3.5l14 14M19 3.5l-14 14M3.5 15l5.5 5.5M20.5 15L15 20.5M3.5 20.5l3-3M20.5 20.5l-3-3"/>',
  ding: '<path d="M4 9.5c2-4 14-4 16 0v10.5c-5 .5-11 .5-16 0zM4 12.5h16M10.5 11v4h3v-4"/>',
  ziel: '<path d="M6 21.5V3M6 4c5-2 7 2.5 13 .5l-2.5 4 2.5 4c-6 2-8-2.5-13-.5"/>',
  karren: '<path d="M2 7h3l2.5 8.5h11L21 8H6M8 11.5h12"/><circle cx="9.5" cy="18.5" r="2.3"/><circle cx="17" cy="18.5" r="2.3"/>',
  regler: '<path d="M3 6h9M17 6h4M3 12h4M12 12h9M3 18h11M19 18h2"/><circle cx="14.5" cy="6" r="2.4"/><circle cx="9.5" cy="12" r="2.4"/><circle cx="16.5" cy="18" r="2.4"/>',
  krone: '<path d="M4 18.5L2.8 7.5l5 4L12 4.5l4.2 7 5-4L20 18.5c-5 .6-11 .6-16 0zM4.5 15.5c5 .5 10 .5 15 0"/>',
  glocke: '<path d="M4.5 17.5c2.5-2 2-5 2.5-8C7.6 6 9.5 4.5 12 4.5s4.4 1.5 5 5c.5 3 0 6 2.5 8-5 .5-10 .5-15 0zM12 4.5V2.8M10 20c1 1.5 3 1.5 4 0"/>',
};
export const zeichen = (name, klasse) => h('span', { class: 'zeichen', svg: bild(STRICH[name], klasse) });
export const wappen = (id) => h('span', { class: `wappen w-${id}`, svg: bild(STRICH[id]) });

export const knopf = (text, onclick, klasse = '', mehr = {}) => h('button', { type: 'button', class: klasse, onclick, ...mehr }, text);

// Minus, Wert, Plus. "wofuer" ist der Name für Vorleseprogramme.
export const stufen = (wert, wofuer, aendere, { min = 0, max = 99, anzeige } = {}) => h('span', { class: 'stufen' },
  knopf('−', () => aendere(-1), 'klein', { 'aria-label': `${wofuer} weniger`, disabled: wert <= min }),
  h('output', { 'aria-label': wofuer }, anzeige ?? String(wert)),
  knopf('+', () => aendere(1), 'klein', { 'aria-label': `${wofuer} mehr`, disabled: wert >= max }));

export const herzen = (leben, max) => h('span', { class: 'herzen', role: 'img', 'aria-label': `${leben} von ${max} Leben` },
  Array.from({ length: max }, (_, i) => zeichen('herz', i < leben ? 'voll' : 'leer')));

export const skala = (wert, name) => h('span', { class: 'skala', role: 'img', 'aria-label': `${name}: ${wert} von ${R.rufMax}` },
  Array.from({ length: R.rufMax }, (_, i) => h('i', { class: i < wert ? 'an' : null })));

const AUGEN = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };
export const wuerfel = (augen, ab = R.erfolgAb) => h('span', {
  class: `w6${augen >= ab ? ' erfolg' : ''}`, role: 'img', 'aria-label': `${augen}${augen >= ab ? ', Erfolg' : ''}`,
  svg: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 5.5c9-1.5 18-1 27 .5 1.3 9 1.2 18 .3 27-9 1.5-18 1.4-27.3.3C5.6 24 5.7 15 7 5.5z"/>${AUGEN[augen].map(([x, y]) => `<circle cx="${20 + x * 8}" cy="${20 + y * 8}" r="3.3"/>`).join('')}</svg>`,
});
// Neue Würfe rollen einmal, beim nächsten Zeichnen liegen sie still.
let gerollt = 0;
export const wurfbild = (p) => h('div', { class: `wurf${p.nr > gerollt && (gerollt = p.nr) ? ' frisch' : ''}` }, h('div', { class: 'wurfreihe' }, p.wuerfel.map((augen) => wuerfel(augen, p.ab))),
  h('strong', {}, erfolgeText(p.erfolge)));

export function zeitleiste(s) {
  if (!s.runden) return null;
  const jetzt = s.phase === 'ende' ? 'Die Quest ist vorbei' : s.runde > s.runden ? s.texte.vorbei : s.runde ? `Runde ${s.runde} von ${s.runden}` : s.texte.vorher;
  return h('div', { class: 'zeit' }, h('span', {}, jetzt), h('ol', { 'aria-hidden': 'true' },
    Array.from({ length: s.runden }, (_, i) => i + 1).map((r) => h('li', {
      class: [r < s.runde ? 'vorbei' : r === s.runde ? 'jetzt' : '', s.marken.includes(r) ? 'marke' : ''].join(' '),
    }, s.marken.includes(r) ? '!' : '')), h('li', { class: `ende${s.runde > s.runden ? ' jetzt' : ''}` }, zeichen('glocke'))));
}
const erklaerungen = (s) => [s.marken.some((r) => r > s.runde) && '! heißt: In dieser Runde passiert etwas.', ...s.offen.map((c) => c.hinweis)].filter(Boolean);
export const punktbild = (punkte, max = R.punkte) => h('span', { class: 'ap', role: 'img', 'aria-label': `${punkte} von ${max} Aktionspunkten` },
  Array.from({ length: max }, (_, i) => h('i', { class: i < punkte ? 'an' : null })));

export const gruppenleiste = (s, offen) => h('div', { class: 'gruppe' },
  h('div', {}, h('span', {}, `Ruf ${s.ruf}`), skala(s.ruf, 'Ruf der Gruppe')),
  s.offen.map((c) => h('div', {}, c.bild && zeichen(c.bild), h('span', {}, c.ziel == null ? `${c.text} ${c.stand}` : `${c.stand} von ${c.ziel} ${c.einheit || c.text}`))),
  offen ? erklaerungen(s).map((t) => h('small', { class: 'legende' }, t))
    : erklaerungen(s).length > 0 && h('details', { id: 'erklaerung', class: 'erklaerung' }, h('summary', { 'aria-label': 'Zeichen erklärt' }, '?'),
      h('div', {}, erklaerungen(s).map((t) => h('p', {}, t)))));

// Die Schlussseite, für Handys und großen Bildschirm gleich.
export const abschlussBlatt = (s) => s.abschluss && h('section', { class: 'brief abschluss' }, h('h2', {}, s.abschluss.titel), s.abschluss.text && h('p', {}, s.abschluss.text),
  s.abschluss.quests.map((q) => [h('h3', {}, q.titel), h('ul', { class: 'punkte' }, q.wirkung.map((t) => h('li', {}, t)))]),
  h('h3', {}, 'Am Ende'), h('p', {}, `Ruf der Gruppe: ${s.abschluss.ruf} von ${R.rufMax}`), h('p', {}, s.abschluss.gold.map((x) => `${x.name}: ${x.gold} Gold`).join(' · ')));
