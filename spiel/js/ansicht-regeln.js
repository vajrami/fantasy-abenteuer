// Der Reiter "Regeln" auf dem Handy des Spielleiters.
// Welche Einstellungen es gibt, sagt der Server (supabase/functions/spiel/einstellungen.js).
import { h, knopf, stufen, wappen } from './bauteile.js';

export function regelSeite(s, { tu }) {
  const e = s.einstellungen;
  if (!e) return h('p', { class: 'hinweis' }, 'Der Server kennt die Einstellungen noch nicht.');
  const inRunde = s.phase === 'quest' && s.runde > 0 && s.runde <= s.runden;
  const zeile = (r, wofuer, aendere) => h('div', { class: 'zeile' }, h('span', {}, r.name),
    stufen(r.wert, wofuer, aendere, { min: r.min, max: r.max, anzeige: r.id === 'rundenExtra' && r.wert > 0 ? `+${r.wert}` : String(r.wert) }));
  return [
    s.phase === 'quest' && h('section', { class: 'blatt' }, h('h2', {}, 'Eingreifen'),
      h('div', { class: 'knoepfe' }, knopf('Alle voll heilen', () => tu({ typ: 'alle_heilen' }), 'zweit'),
        inRunde && knopf('Alle Punkte auffüllen', () => tu({ typ: 'alle_punkte' }), 'zweit')),
      s.runden > 0 && h('small', {}, `Die Quest hat jetzt ${s.runden} Runden.`)),
    h('section', { class: 'blatt' }, h('h2', {}, 'Schwierigkeit'),
      h('div', { class: 'knoepfe' }, e.stufen.map((x) => knopf(x.name, () => tu({ typ: 'stufe', stufe: x.id }), 'wahl', { 'aria-pressed': String(e.stufe === x.id) }))),
      h('small', {}, e.stufe ? 'Ändert, ab wann ein Würfel zählt, Rasten, Aufhelfen und die Rundenzahl.' : 'Du hast eigene Zahlen eingestellt.')),
    h('section', { class: 'blatt' }, h('h2', {}, 'Zahlen'),
      e.regler.map((r) => zeile(r, r.name, (menge) => tu({ typ: 'regel', id: r.id, menge })))),
    h('section', { class: 'blatt' }, h('h2', {}, 'Was die Helden dürfen'),
      e.schalter.map((x) => h('div', { class: 'zeile' }, h('span', {}, x.name),
        knopf(x.an ? 'Ja' : 'Nein', () => tu({ typ: 'schalter', id: x.id, an: !x.an }), 'wahl', { 'aria-pressed': String(x.an), 'aria-label': x.name })))),
    h('section', {}, h('h2', {}, 'Werte der Helden'),
      e.helden.map((x) => h('details', { id: `werte-${x.id}` }, h('summary', {}, h('span', { class: 'mitbild' }, wappen(x.id), x.klasse)),
        h('div', { class: 'blatt' }, x.werte.map((r) => zeile(r, `${r.name} ${x.klasse}`, (menge) => tu({ typ: 'heldenregel', held: x.id, id: r.id, menge }))))))),
    knopf('Alle Regeln zurück auf Standard', () => tu({ typ: 'regeln_standard' }), 'leise'),
  ];
}
