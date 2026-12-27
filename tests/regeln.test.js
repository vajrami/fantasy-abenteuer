import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {neuesSpiel,anwenden,nachbarn,gegnerHier} from '../spiel/js/regeln.js';
const lade=p=>JSON.parse(fs.readFileSync(new URL('../spiel/daten/'+p,import.meta.url)));
const ab=lade('abenteuer-01.json'), helden=lade('helden.json');

test('nur Nachbarfelder, dann ist der Nächste dran',()=>{
  const z=neuesSpiel(ab,helden,['krieger','dieb']);
  assert.equal(anwenden(z,ab,{typ:'bewegen',ziel:'ruine'}).helden[0].ort,'dorf');
  const n=anwenden(z,ab,{typ:'bewegen',ziel:'kreuz'});
  assert.equal(n.helden[0].ort,'kreuz'); assert.equal(n.dran,1);
});
test('richtige Antwort löst die Begegnung',()=>{
  let z=neuesSpiel(ab,helden,['krieger']);
  for(const ziel of ['feld','wald']) z=anwenden(z,ab,{typ:'bewegen',ziel});
  assert.ok(gegnerHier(z));
  z=anwenden(z,ab,{typ:'reden',antwort:ab.felder.find(f=>f.id==='wald').wesen.frage.richtig});
  assert.ok(!gegnerHier(z));
});
test('1 bis 5 Helden: Partien enden immer',()=>{
  for(let n=1;n<=5;n++) for(let seed=1;seed<200;seed++){
    let z=neuesSpiel(ab,helden,helden.slice(0,n).map(h=>h.id),seed), i=0;
    while(z.status==='laeuft'){
      assert.ok(++i<500);
      const ziele=nachbarn(ab,z.helden[z.dran].ort);
      z=anwenden(z,ab,gegnerHier(z)?{typ:'kaempfen'}:{typ:'bewegen',ziel:ziele[(seed+i)%ziele.length]});
    }
  }
});
