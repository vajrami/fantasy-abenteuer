import { abschlussBlatt, erfolgeText, gruppenleiste, h, herzen, knopf, punktbild, R, stufen, wappen, wurfbild, zeichen, zeitleiste } from './bauteile.js';
import { brettLeitung, zeigeKnopf } from './ansicht-brett.js';
import { regelSeite } from './ansicht-regeln.js';

export const TABS = [['jetzt', 'Jetzt', 'jetzt'], ['orte', 'Orte', 'dorf'], ['brett', 'Spielfeld', 'ziel'], ['helden', 'Helden', 'helden'], ['post', 'Post', 'brief'], ['regeln', 'Regeln', 'regler']];
const NAMEN = { ruf: 'Ruf', loyal: 'Loyalität', beutel: 'Beutel', leben: 'Leben' };
export const fluestern = (s) => s.nachrichten.filter((n) => n.von !== 'sl');

export function leiterAnsicht(s, app) {
  const { tu, merk, inhalt } = app;
  const name = (id) => s.helden.find((x) => x.id === id)?.name || 'Alle';
  const { arten: ARTEN, fertigkeiten: FERTIGKEITEN } = R;
  const folgeText = (f = {}) => Object.entries(f).filter(([, v]) => v)
    .map(([k, v]) => `${NAMEN[k] || inhalt.zaehler[k]?.text || k} ${v > 0 ? '+' : '−'}${Math.abs(v)}`).join(', ');
  // Für wen gebucht wird: vorgewählt ist, wer zuletzt gewürfelt hat.
  const wurf = s.proben.at(-1);
  if (wurf && merk.wurfNr !== wurf.nr) { merk.wurfNr = wurf.nr; merk.wer = wurf.held; }
  const wer = s.helden.find((x) => x.id === merk.wer) || s.helden[0];
  const buchbar = (id) => inhalt.zaehler[id]?.je || inhalt.zaehler[id]?.kostet;
  const fuerWen = () => h('fieldset', {}, h('legend', {}, 'Für wen wird gebucht?'),
    s.helden.map((x) => knopf(x.name, () => { merk.wer = x.id; app.zeichne(); }, 'wahl', { 'aria-pressed': String(x.id === wer?.id) })));
  const zaehler = (id, platz) => {
    const c = s.zaehler[id], regel = inhalt.zaehler[id];
    const buche = (menge) => tu({ typ: 'zaehler', id, menge, held: wer?.id });
    const dazu = [regel.kostet && `zieht ${regel.kostet} Punkt ab`, regel.je && `gibt ${folgeText(regel.je)}`, regel.auch && `zählt auch ${inhalt.zaehler[regel.auch].text}`].filter(Boolean).join(', ');
    // Jeder Wurf dieser Runde, der hier passt, lässt sich mit einem Tipp eintragen, jeder nur einmal.
    const passend = s.proben.filter((p) => p.runde === s.runde && p.erfolge > 0 && regel.proben?.includes(p.fertigkeit)
      && (!platz || !p.ort || p.ort === platz) && (!regel.nurWahl || s.wahl?.gilt?.[p.held] === regel.nurWahl) && !merk.gebucht?.includes(`${id}:${p.nr}`));
    // "runter": Erfolge ziehen ab, z. B. von der Macht eines Gegners.
    const richtung = regel.runter ? -1 : 1;
    return h('div', {}, h('div', { class: 'zeile' }, h('span', { class: 'mitbild' }, c.bild && zeichen(c.bild), h('span', {}, c.text, dazu && h('small', {}, `+1 ${dazu}`))),
      stufen(c.stand, c.text, buche, { max: c.max, anzeige: c.ziel == null ? String(c.stand) : `${c.stand} von ${c.ziel}` })),
    (regel.runter ? c.stand > 0 : c.stand < c.max) && passend.map((p) => knopf(`${erfolgeText(p.erfolge)} von ${name(p.held)} ${regel.runter ? 'abziehen' : 'eintragen'}`, async () => {
      if (await tu({ typ: 'zaehler', id, menge: richtung * p.erfolge, held: p.held })) { (merk.gebucht ||= []).push(`${id}:${p.nr}`); app.zeichne(); }
    }, 'leise')));
  };

  const wahl = inhalt.wahl;
  const zweig = s.wahl?.zweig || null;
  const nameBetroffen = () => (s.betroffen ? name(s.betroffen) : wahl?.betroffen?.sonst || '');
  // Schicken mit Rückmeldung, an wen es ging.
  const schicke = async (nachricht) => {
    if (!await tu({ typ: 'nachricht', ...nachricht })) return false;
    app.melde(`Geschickt an ${nachricht.an ? name(nachricht.an) : 'alle'}.`);
    return true;
  };
  const fuelle = (t) => t.replaceAll('{betroffen}', () => nameBetroffen());
  const bearbeite = (n, an) => { merk.entwurf = { an: an || '', art: n.art, text: n.text, vorschlag: n.id }; merk.tab = 'post'; app.zeichne(true); };
  const vorschlag = (n, an) => {
    const weg = s.gesendet.includes(n.jeHeld ? `${n.id}:${an}` : n.id);
    return h('article', { class: `vorschlag a-${n.art}${weg ? ' erledigt' : ''}` },
      h('small', {}, h('b', {}, ARTEN[n.art][0]), ` an ${an ? name(an) : 'alle'}`, weg && ' · gesendet'), h('p', {}, n.text),
      (n.notiz || folgeText(n.folge)) && h('small', { class: 'fuer-dich' }, n.notiz || `Beim Senden: ${folgeText(n.folge)}`),
      h('div', { class: 'knoepfe' }, knopf(weg ? 'Noch einmal senden' : 'Senden', () => schicke({ an, art: n.art, text: n.text, vorschlag: n.id }), 'zweit', { disabled: weg && !!n.folge }),
        !(weg && n.folge) && knopf('Ändern', () => bearbeite(n, an), 'leise')));
  };

  const entscheidung = (id) => {
    const e = inhalt.entscheidungen[id];
    const da = s.erledigt.filter((x) => x.id === id);
    const gesperrt = (wer) => s.erledigt.some((x) => (x.id === id || (e.statt && inhalt.entscheidungen[x.id]?.statt === e.statt)) && (!e.jeHeld || x.held === wer));
    const offen = e.gruppe ? !gesperrt(null) : s.helden.some((x) => !gesperrt(x.id));
    return h('article', { class: `entscheidung${da.length ? ' gewaehlt' : offen ? '' : ' aus'}` },
      h('b', {}, e.text), h('small', {}, [e.hinweis, folgeText(e.folge)].filter(Boolean).join(' ')),
      da.map((x) => h('div', { class: 'zeile' }, h('span', {}, x.held ? `Entschieden: ${name(x.held)}` : 'Entschieden'), knopf('Zurücknehmen', () => tu({ typ: 'entscheidung_zurueck', id, held: x.held }), 'leise'))),
      offen && h('div', { class: 'knoepfe' }, e.gruppe ? knopf(`Eintragen: ${e.text}`, () => tu({ typ: 'entscheidung', id }), 'zweit')
        : s.helden.map((x) => knopf(x.name, () => tu({ typ: 'entscheidung', id, held: x.id }), 'zweit', { disabled: gesperrt(x.id), 'aria-label': `${e.text}: ${x.name}` }))));
  };

  // Manche Abschnitte gelten nur vor der Wahl, nur in einem ihrer Zweige oder je nachdem, wen es trifft.
  // "nach" und "nichtNach": je nach Entscheidung. In einer Runde zählt nur, was schon vorher entschieden war,
  // damit ein Abschnitt nicht verschwindet, während man in ihm tippt.
  const passt = (a) => {
    const war = (ids) => s.erledigt.some((x) => ids.includes(x.id) && (typeof a.wann !== 'number' || x.runde < s.runde));
    return (!a.zweig || [].concat(a.zweig).includes(zweig)) && !(a.vorWahl && zweig)
      && (!a.betroffen || (s.betroffen != null && (a.betroffen === 'held') === !!s.betroffen))
      && (!a.nach || war(a.nach)) && !(a.nichtNach && war(a.nichtNach));
  };

  // Woran die App erinnert, z. B. an den Gegenschlag im Kampf.
  const erinnerungen = (platz) => ((s.phase === 'quest' && inhalt.erinnerungen) || []).filter((e) => (!platz || e.platz === platz)
    && Object.entries(e.ab || {}).every(([id, n]) => s.zaehler[id].stand >= n)
    && !(e.bisZiel && s.zaehler[e.bisZiel].stand >= s.zaehler[e.bisZiel].ziel)
    && !s.erledigt.some((x) => e.nichtNach?.includes(x.id))).map((e) => {
    const da = s.helden.filter((x) => x.ort === e.platz);
    return h('section', { class: 'blatt ruf-auf' }, h('b', {}, 'Nicht vergessen'), h('p', {}, e.text),
      e.treffer && h('div', { class: 'knoepfe' }, (da.length ? da : s.helden).map((x) =>
        knopf(`${x.name} −1 Leben`, () => tu({ typ: 'wert', held: x.id, feld: 'leben', menge: -1 }), 'zweit', { disabled: !x.leben }))));
  });

  const hier = (platz) => s.helden.filter((x) => platz && x.ort === platz).map((x) => x.name).join(', ');
  const zumOrt = (id) => {
    merk.tab = 'orte'; app.zeichne(true);
    const d = document.getElementById(`ort-${id}`);
    if (d) { d.open = true; d.scrollIntoView(); }
  };
  // Wo alle stehen, mit einem Tipp zum passenden Ort.
  const standorte = () => {
    const plaetze = [...new Set(s.helden.map((x) => x.ort).filter(Boolean))];
    if (!plaetze.length || !s.runde) return null;
    return h('section', { class: 'blatt' }, h('b', {}, 'Wo sind die Helden?'), plaetze.map((p) => {
      const a = inhalt.abschnitte.find((x) => x.ort && x.platz === p && passt(x));
      return h('div', { class: 'zeile' }, h('span', {}, s.orte[p], h('small', {}, hier(p))), a && knopf('Ansehen', () => zumOrt(a.id), 'zweit', { 'aria-label': `${s.orte[p]} ansehen` }));
    }));
  };

  // Nachrichten "jeHeld" gibt es für jeden Helden, dessen Loyalität passt.
  const vorschlaege = (ids = []) => ids.map((id) => inhalt.nachrichten.find((n) => n.id === id)).flatMap((n) => {
    if (n.jeHeld) return s.helden.filter((x) => x.loyal >= (n.loyalAb ?? 0) && x.loyal <= (n.loyalBis ?? R.rufMax)).map((x) => vorschlag(n, x.id));
    return !n.an || s.helden.some((x) => x.id === n.an) ? vorschlag(n, n.an) : [];
  });

  // Zufallstabelle zum Antippen. Nur das Handy des Spielleiters merkt sich den Wurf.
  const tabelle = (a) => {
    const t = a.tabelle, wurf = merk.wuerfe?.[a.id];
    return h('div', { class: 'vorschlag' }, wurf != null && h('p', {}, h('b', {}, `${wurf + 1}: `), t.eintraege[wurf]),
      knopf(t.knopf || 'Würfeln', () => { (merk.wuerfe ||= {})[a.id] = Math.floor(Math.random() * t.eintraege.length); app.zeichne(); }, 'zweit'));
  };

  const trifft = () => h('div', { class: 'blatt' }, h('b', {}, s.betroffen == null ? 'Wen trifft es?' : `Es trifft: ${nameBetroffen()}`),
    !s.wahl && h('div', { class: 'knoepfe' }, knopf('Vorschlag der App', () => tu({ typ: 'betroffen', held: 'auto' }), 'zweit'),
      [...s.helden, { id: '', name: wahl.betroffen.sonst }].map((x) => knopf(x.name, () => tu({ typ: 'betroffen', held: x.id }), 'wahl', { 'aria-pressed': String(s.betroffen === x.id) }))),
    !s.wahl && h('small', {}, `Die App schlägt den Helden mit der niedrigsten Loyalität vor, wenn sie höchstens ${wahl.betroffen.loyalBis} ist.`));

  const wahlfeld = () => {
    const w = s.wahl;
    if (!w) return h('div', { class: 'blatt ruf-auf' }, h('b', {}, wahl.frage), knopf('Wahl an die Handys schicken', () => tu({ typ: 'wahl_oeffnen' }), 'haupt', { disabled: !!wahl.betroffen && s.betroffen == null }));
    const zurueck = knopf('Wahl zurücknehmen', () => tu({ typ: 'wahl_zuruecknehmen' }), 'leise');
    if (!w.zweig) {
      return h('div', { class: 'blatt ruf-auf' }, h('b', {}, wahl.frage),
        h('ul', { class: 'liste' }, s.helden.map((x) => h('li', {}, `${x.name}: ${w.stimmen[x.id] ? 'hat gewählt' : 'überlegt noch'}`))),
        knopf('Alle aufdecken', () => tu({ typ: 'wahl_aufdecken' }, true), 'haupt'), zurueck);
    }
    return h('section', { class: 'blatt' }, h('h2', {}, wahl.zweige?.[w.zweig]?.name || 'Aufgedeckt'),
      h('ul', { class: 'liste' }, s.helden.filter((x) => w.gilt[x.id]).map((x) => h('li', {}, `${x.name}: ${((x.id === s.betroffen && wahl.betroffenOptionen) || wahl.optionen)[w.gilt[x.id]]}`,
        w.gezwungen.includes(x.id) && h('small', {}, `Gezwungen. ${wahl.zwang.text}`)))),
      zurueck);
  };

  const abschnitt = (a) => [
    a.vorlesen?.length > 0 && h('div', { class: 'brief vorlesen' }, a.vorlesen.map((t) => h('p', {}, fuelle(t))), zeigeKnopf(s, app, a.vorlesen.map(fuelle).join('\n\n'))),
    a.notiz?.length > 0 && h('ul', { class: 'punkte' }, a.notiz.map((t) => h('li', {}, fuelle(t)))),
    a.feld === 'betroffen' && wahl?.betroffen && trifft(),
    a.feld === 'wahl' && wahl && !zweig && wahlfeld(),
    a.tabelle && tabelle(a),
    a.zaehler?.some(buchbar) && s.helden.length > 0 && fuerWen(),
    a.zaehler?.map((id) => zaehler(id, a.platz)),
    a.fragen?.length > 0 && h('details', { id: `fragen-${a.id}` }, h('summary', {}, 'Antworten auf Nachfragen'), h('dl', {}, a.fragen.map(([f, t]) => [h('dt', {}, fuelle(f)), h('dd', {}, fuelle(t))]))),
    a.eine && a.nachrichten?.some((id) => s.gesendet.includes(id))
      ? [vorschlaege(a.nachrichten.filter((id) => s.gesendet.includes(id))),
        h('details', { id: `mehr-${a.id}` }, h('summary', {}, 'Weitere Vorschläge'), vorschlaege(a.nachrichten.filter((id) => !s.gesendet.includes(id))))]
      : vorschlaege(a.nachrichten),
    a.entscheidungen?.length > 0 && h('div', { class: 'entscheidungen' }, h('h3', {}, 'Was tun die Helden?'), a.entscheidungen.map(entscheidung)),
  ];

  const gelegenheit = (empfohlen) => {
    const g = s.gelegenheit;
    const ueblich = inhalt.abschnitte.filter((a) => a.gelegenheit && !(a.wann < s.runde)).map((a) => a.wann).join(' und ');
    const mitte = !g ? [h('p', {}, empfohlen ? 'In dieser Runde ist eine Gelegenheit dran. Ein zufälliger Held würfelt auf Wahrnehmung.' : `Ein Held bemerkt vielleicht etwas.${ueblich ? ` Üblich in Runde ${ueblich}.` : ''}`),
      h('div', { class: 'knoepfe' }, knopf('Zufälliger Held', () => tu({ typ: 'gelegenheit' }), 'zweit'), s.helden.map((x) => knopf(x.name, () => tu({ typ: 'gelegenheit', held: x.id }), 'leise', { disabled: !x.leben })))]
      : g.status === 'wartet' ? [h('p', {}, `${name(g.held)} würfelt gerade am Handy.`), knopf('Abbrechen', () => tu({ typ: 'gelegenheit_schliessen' }), 'leise')]
        : g.status === 'nichts' ? [h('p', {}, `${name(g.held)} hat nichts bemerkt.`), knopf('Gut', () => tu({ typ: 'gelegenheit_schliessen' }), 'zweit')]
          : [h('p', {}, `${name(g.held)} hat etwas bemerkt! Vorschlag Nummer ${g.wurf}:`), vorschlag(inhalt.gelegenheiten[g.wurf - 1], g.held), knopf('Nichts senden', () => tu({ typ: 'gelegenheit_schliessen' }), 'leise')];
    return h('section', { class: `blatt${empfohlen || g ? ' ruf-auf' : ''}` }, h('h2', {}, 'Gelegenheit'), mitte);
  };

  const einladung = () => h('section', { class: 'blatt einladung' }, h('h2', {}, 'Raumcode'), h('p', { class: 'code' }, app.code),
    h('p', {}, 'Deine Freunde öffnen die Seite und geben diesen Code ein.'),
    knopf(merk.kopiert ? 'Link ist kopiert' : 'Einladungslink kopieren', app.kopiereLink, 'zweit'));

  // Vor dem Start und nach dem Ende kann die Quest gewechselt werden.
  const questwahl = () => s.quests.length > 1 && h('section', { class: 'blatt' }, h('h2', {}, s.phase === 'ende' ? 'Nächste Quest' : 'Welche Quest?'),
    h('div', { class: 'knoepfe' }, s.quests.map((q) => knopf(q.titel, () => tu({ typ: 'quest_waehlen', quest: q.id }, true), 'wahl', { 'aria-pressed': String(q.id === s.questId), disabled: q.id === s.questId }))),
    s.phase === 'ende' && h('small', {}, 'Ruf, Gold und Loyalität bleiben. Leben ist wieder voll.'));

  const ergebnis = () => {
    const c = inhalt.ergebnisZaehler && s.zaehler[inhalt.ergebnisZaehler];
    return h('section', { class: 'blatt' }, h('h2', {}, 'Ergebnis'),
      h('p', {}, c ? `${c.text}: ${c.stand}. ` : '', `${s.ergebnis.gold} Gold für jeden. ${s.texte.sagt}: ${s.ergebnis.text}`),
      knopf('Quest wieder öffnen', () => tu({ typ: 'wieder_oeffnen' }), 'leise'));
  };

  // Zählt kein Zähler das Ergebnis, wählt der Spielleiter den Ausgang.
  const beenden = () => (inhalt.ergebnisZaehler ? knopf('Quest beenden und Gold verteilen', () => tu({ typ: 'beenden' }, true), 'haupt')
    : h('section', { class: 'blatt' }, h('h2', {}, 'Wie ging es aus?'), inhalt.ergebnis.filter(passt).map((e) => knopf(e.name, () => tu({ typ: 'beenden', wahl: e.id }, true), 'zweit'))));

  const seiten = {
    jetzt: () => {
      if (s.phase === 'lobby') {
        return [einladung(),
          h('section', { class: 'blatt' }, h('b', {}, 'Habt ihr einen Fernseher oder Laptop?'), h('p', {}, 'Dort sehen alle die Karte mit den Figuren.'),
            knopf('Link zum Spielfeld kopieren', app.kopiereBrettLink, 'zweit')),
          questwahl(), h('section', {}, h('h2', {}, `Dabei: ${s.helden.length} von 5`), h('ul', { class: 'gruppe-liste' }, s.helden.map((x) => h('li', {}, wappen(x.id), h('div', {}, h('b', {}, x.name), h('small', {}, x.klasse)), knopf('Entfernen', () => tu({ typ: 'platz_freigeben', held: x.id }), 'leise'))))),
          knopf('Quest starten', () => tu({ typ: 'starten' }, true), 'haupt', { disabled: !s.helden.length }), h('p', { class: 'hinweis' }, 'Die Zahl der Runden richtet sich danach, wie viele jetzt dabei sind.')];
      }
      const wann = s.phase === 'ende' ? 'ende' : s.runde > s.runden ? 'glocke' : s.runde;
      const inRunde = s.phase === 'quest' && s.runde > 0 && s.runde <= s.runden;
      const dran = inhalt.abschnitte.filter((a) => (a.wann === wann || (a.wann === 'letzte' && wann === s.runden) || (a.wann === 'jede' && inRunde)) && passt(a));
      const vorDerWahl = wahl && !zweig;
      const letzte = s.proben.at(-1);
      return [
        s.ergebnis && ergebnis(),
        zweig && s.phase === 'quest' && wahlfeld(),
        letzte && h('section', { class: 'blatt schmal' }, h('b', {}, `${name(letzte.held)}: ${FERTIGKEITEN[letzte.fertigkeit]}`), wurfbild(letzte)),
        inRunde && standorte(),
        s.helden.some((x) => x.punkte != null) && h('section', { class: 'blatt schmal' }, h('b', {}, 'Offene Punkte'),
          s.helden.map((x) => h('span', { class: 'mitbild' }, x.name, punktbild(x.punkte, s.punkte)))),
        dran.map((a) => h('section', {}, h('h2', {}, a.titel), abschnitt(a))),
        !dran.length && h('section', {}, h('h2', {}, s.runde === s.runden ? 'Letzte Runde' : `Runde ${s.runde}`), h('p', {}, 'Nichts Festes geplant. Frag die Helden: „Was macht ihr als Nächstes?“')),
        // Erst die Schlussszenen, dann die nächste Quest.
        s.ergebnis && inhalt.abschluss && [knopf(s.abschluss ? 'Schlussseite wieder ausblenden' : `„${inhalt.abschluss.titel}“ allen zeigen`, () => tu({ typ: 'abschluss_zeigen' }), s.abschluss ? 'zweit' : 'haupt'), abschlussBlatt(s)],
        s.ergebnis && questwahl(),
        inRunde && inhalt.gelegenheiten.length > 0 && gelegenheit(dran.some((a) => a.gelegenheit) && !merk.gelegenheitIn?.includes(s.runde)),
        erinnerungen(),
        s.phase === 'quest' && !vorDerWahl && h('div', { class: 'weiter' },
          s.runde > s.runden ? beenden()
            : knopf(s.runde === s.runden ? s.texte.schlussKnopf : s.runde ? `Runde ${s.runde + 1} beginnen` : s.texte.ankunft, () => tu({ typ: 'runde' }, true), 'haupt'),
          s.texte.vorzeitig && s.runde < s.runden && knopf(s.texte.vorzeitig, () => tu({ typ: 'runde', zumEnde: true }, true), 'zweit'),
          s.runde > 0 && knopf('Einen Schritt zurück', () => tu({ typ: 'runde', zurueck: true }), 'leise')),
      ];
    },
    orte: () => [!s.karte && h('p', { class: 'hinweis' }, 'In dieser Quest gibt es keine Orte.'), s.karte && h('p', { class: 'hinweis' }, 'Tippe auf den Ort, an dem die Helden stehen.'), inhalt.abschnitte.filter((a) => a.ort && passt(a)).map((a) => h('details', { class: 'ort', id: `ort-${a.id}` },
      h('summary', {}, a.titel, hier(a.platz) && h('small', {}, `Hier: ${hier(a.platz)}`)), erinnerungen(a.platz || '-'), abschnitt(a))),
      s.karte && h('details', { class: 'ort', id: 'ort-karte' }, h('summary', {}, 'Dorfkarte'), h('div', { class: 'karte', svg: app.karte }))],
    brett: () => brettLeitung(s, app),
    helden: () => [
      h('section', { class: 'blatt' }, h('h2', {}, 'Für alle'),
        h('div', { class: 'zeile' }, h('span', {}, 'Ruf'), stufen(s.ruf, 'Ruf', (menge) => tu({ typ: 'ruf', menge }), { max: R.rufMax })),
        s.offen.map((c) => zaehler(c.id))),
      s.helden.map((x) => {
        const wert = (feld) => (menge) => tu({ typ: 'wert', held: x.id, feld, menge });
        const [lmin, lmax] = x.loyalGrenzen;
        return h('section', { class: 'blatt charakter' }, h('header', {}, wappen(x.id), h('div', {}, h('h2', {}, x.name), h('p', {}, x.frei ? `${x.klasse}, Platz ist frei` : x.klasse))),
          h('div', { class: 'zeile' }, herzen(x.leben, x.max), stufen(x.leben, `Leben ${x.name}`, wert('leben'), { max: x.max })),
          x.punkte != null && h('div', { class: 'zeile' }, h('span', {}, 'Aktionspunkte'), stufen(x.punkte, `Aktionspunkte ${x.name}`, wert('punkte'), { max: s.punkte })),
          h('div', { class: 'zeile' }, h('span', {}, 'Beutel'), stufen(x.beutel, `Beutel ${x.name}`, wert('beutel'))),
          h('div', { class: 'zeile' }, h('span', {}, 'Loyalität', h('small', {}, 'siehst nur du')), stufen(x.loyal, `Loyalität ${x.name}`, wert('loyal'), { min: lmin, max: lmax })),
          h('div', { class: 'zeile' }, h('span', {}, 'Gold'), stufen(x.gold, `Gold ${x.name}`, wert('gold'))),
          h('p', { class: 'wuerfelwerte' }, Object.entries(FERTIGKEITEN).map(([f, n]) => `${n} ${x.wuerfel[f]}`).join(' · ')),
          !x.frei && s.phase !== 'lobby' && h('details', { id: `platz-${x.id}` }, h('summary', {}, 'Neues Handy?'), h('p', {}, `${x.name} kann dann mit dem Raumcode neu beitreten und behält alle Werte.`), knopf('Platz freigeben', () => tu({ typ: 'platz_freigeben', held: x.id }), 'zweit')));
      }),
      s.chronik.length > 0 && h('details', { id: 'chronik' }, h('summary', {}, 'Frühere Quests'), s.chronik.map((c) => [h('h3', {}, c.titel), c.ausgang && h('p', {}, `Ausgang: ${c.ausgang}`), h('ul', { class: 'liste' }, c.entscheidungen.map((t) => h('li', {}, t)))])),
      h('details', { id: 'einladen' }, h('summary', {}, `Raumcode: ${app.code}`), einladung()),
      h('details', { id: 'protokoll' }, h('summary', {}, 'Was bisher geschah'), h('ul', { class: 'liste' }, [...s.protokoll].reverse().map((p) => h('li', {}, p.runde > 0 && p.runde <= s.runden ? `Runde ${p.runde}: ` : '', p.text)))),
    ],
    regeln: () => regelSeite(s, app),
    post: () => {
      const e = merk.entwurf;
      if (e.an && !s.helden.some((x) => x.id === e.an)) e.an = '';
      const original = inhalt.nachrichten.concat(inhalt.gelegenheiten).find((n) => n.id === e.vorschlag);
      return [
        h('section', { class: 'blatt' }, h('h2', {}, 'Nachricht schreiben'),
          h('fieldset', {}, h('legend', {}, 'An'), [['', 'Alle'], ...s.helden.map((x) => [x.id, x.name])].map(([id, n]) => knopf(n, () => { e.an = id; app.zeichne(); }, 'wahl', { 'aria-pressed': String(e.an === id) }))),
          h('fieldset', {}, h('legend', {}, 'Art'), Object.entries(ARTEN).map(([id, [n]]) => knopf(n, () => { e.art = id; app.zeichne(); }, `wahl a-${id}`, { 'aria-pressed': String(e.art === id) }))),
          h('label', { for: 'entwurf' }, ARTEN[e.art][1]),
          h('textarea', { id: 'entwurf', rows: 4, maxlength: 600, value: e.text, oninput: (x) => { merk.entwurf.text = x.target.value; } }),
          original?.folge && e.an && h('small', { class: 'fuer-dich' }, `Beim Senden: ${folgeText(original.folge)}`),
          s.helden.some((x) => x.id === e.an && x.frei) && h('small', { class: 'warnung' }, `${name(e.an)} hat gerade kein Handy. Die Nachricht wartet, bis jemand den Platz wieder übernimmt.`),
          // Empfänger und Art bleiben stehen, damit die nächste Nachricht nicht aus Versehen an alle geht.
          knopf(`An ${e.an ? name(e.an) : 'alle'} senden`, async () => { if (await schicke({ an: e.an || null, art: e.art, text: e.text, vorschlag: e.vorschlag })) { merk.entwurf = { an: e.an, art: e.art, text: '' }; app.zeichne(); } }, 'haupt')),
        h('section', {}, h('h2', {}, 'Verlauf'), !s.nachrichten.length && h('p', { class: 'hinweis' }, 'Noch keine Nachrichten.'),
          [...s.nachrichten].reverse().slice(0, 40).map((n) => (n.von === 'sl'
            ? h('article', { class: `brief a-${n.art}` }, h('small', {}, h('b', {}, ARTEN[n.art][0]), ` an ${n.an ? name(n.an) : 'alle'}, `, n.an ? (n.gelesen.length ? 'gelesen' : 'noch zu') : `${n.gelesen.length} von ${s.helden.length} gelesen`), h('p', {}, n.text))
            : h('article', { class: 'brief von-mir' }, h('small', {}, h('b', {}, `${name(n.von)} flüstert dir zu`)), h('p', {}, n.text), knopf('Antworten', () => { merk.entwurf = { an: n.von, art: 'geheim', text: '' }; app.zeichne(true); }, 'leise'))))),
      ];
    },
  };
  return [h('header', { class: 'kopf' }, h('h1', {}, s.quest), zeitleiste(s), gruppenleiste(s)), h('main', {}, seiten[merk.tab]())];
}
