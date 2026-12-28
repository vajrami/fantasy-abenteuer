// Spielt Musik, Kulisse und Geräusche ab. Was klingen soll, steht im Spielfeld (s.brett.klang), die Dateien liegen in klang/.
// Browser lassen Ton erst nach einem Fingertipp zu: schalte(true) muss direkt aus einem Knopf kommen.
import { R } from './bauteile.js';

const ANTEIL = { musik: .7, kulisse: .6, geraeusch: 1 };
const BLENDE = 1.2; // Sekunden für das Überblenden

export function tonanlage() {
  let kontext = null, regler = null, soll = {}, gehoert = null, wurf = null, stand = null;
  const laufend = {}, dateien = {};
  const lade = (name) => (dateien[name] ||= fetch(`klang/${name}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(name))))
    .then((roh) => kontext.decodeAudioData(roh)).catch((e) => { delete dateien[name]; throw e; }));

  async function spiele(name, anteil, schleife) {
    const puffer = await lade(name);
    if (!kontext) return null;
    const quelle = kontext.createBufferSource(), laut = kontext.createGain();
    quelle.buffer = puffer; quelle.loop = schleife;
    laut.gain.value = schleife ? 0 : anteil;
    if (schleife) laut.gain.setTargetAtTime(anteil, kontext.currentTime, BLENDE / 3);
    quelle.connect(laut).connect(regler);
    quelle.start();
    return { quelle, laut };
  }
  function beende({ quelle, laut }) {
    laut.gain.setTargetAtTime(0, kontext.currentTime, BLENDE / 3);
    quelle.stop(kontext.currentTime + BLENDE);
  }
  // Eine Spur (Musik oder Kulisse) auf den gewünschten Namen umschalten.
  async function spur(art) {
    const name = soll[art] || '';
    if ((laufend[art]?.name || '') === name) return;
    if (laufend[art]?.ton) beende(laufend[art].ton);
    const neu = (laufend[art] = { name });
    if (!name) return;
    try {
      const ton = await spiele(name, ANTEIL[art], true);
      // Während des Ladens kann schon wieder etwas anderes gewählt sein.
      if (laufend[art] === neu) neu.ton = ton; else if (ton && kontext) ton.quelle.stop();
    } catch { if (laufend[art] === neu) delete laufend[art]; }
  }
  const einmal = (name) => { spiele(name, ANTEIL.geraeusch, false).catch(() => {}); };

  function anwenden() {
    if (!kontext) return;
    regler.gain.value = ((soll.laut || R.klaenge.lautStart) / R.klaenge.lautMax) ** 1.5;
    spur('musik'); spur('kulisse');
  }

  return {
    get an() { return !!kontext; },
    schalte(an) {
      if (an === !!kontext) return;
      if (an) {
        const Kontext = window.AudioContext || window.webkitAudioContext;
        if (!Kontext) return;
        // iPhone: auch bei stummgeschaltetem Klingelton spielen, wo der Browser das kennt.
        if (navigator.audioSession) navigator.audioSession.type = 'playback';
        kontext = new Kontext();
        regler = kontext.createGain();
        regler.connect(kontext.destination);
        kontext.resume();
        anwenden();
      } else {
        kontext.close();
        kontext = null;
        delete laufend.musik; delete laufend.kulisse;
      }
    },
    // Bei jedem neuen Stand aufrufen. Alte Geräusche und Würfe werden nicht nachgeholt.
    stelle(klang, probe) {
      soll = klang || {};
      const nr = soll.geraeusch?.nr || 0, neuerWurf = probe?.nr || 0;
      if (kontext) {
        kontext.resume();
        if (stand && nr > gehoert) einmal(soll.geraeusch.name);
        if (stand && neuerWurf > wurf) einmal('wuerfel');
      }
      gehoert = nr; wurf = neuerWurf; stand = true;
      anwenden();
    },
  };
}
