// Reine Spiellogik: kein DOM, kein Netz. Zustand ist JSON.
function zufall(z){ z.seed=(z.seed*48271)%2147483647; return z.seed; }
export const wurf=(z,seiten=20)=>zufall(z)%seiten+1;

export function neuesSpiel(abenteuer,helden,ids,seed=1){
  const wahl=ids.map(id=>helden.find(h=>h.id===id));
  if(wahl.length<1||wahl.length>5||wahl.includes(undefined)) throw new Error('1 bis 5 Helden');
  return {seed:(seed%2147483646)+1,runde:1,dran:0,bewegt:false,status:'laeuft',siegel:0,
    helden:wahl.map(h=>({...h,max:h.leben,ort:abenteuer.start,aussetzen:false})),
    offen:[abenteuer.start],gegner:{},besiegt:[],wurf:null,szene:null,log:['Die Reise beginnt in Nebelfurt.']};
}
export const nachbarn=(ab,ort)=>ab.wege.filter(w=>w.includes(ort)).map(w=>w[0]===ort?w[1]:w[0]);
export const feld=(ab,id)=>ab.felder.find(f=>f.id===id);
export const gegnerHier=(z)=>z.gegner[z.helden[z.dran].ort];

function naechster(z){
  if(z.status!=='laeuft') return;
  for(let i=0;i<20;i++){
    z.dran++; z.bewegt=false;
    if(z.dran>=z.helden.length){
      z.dran=0; z.runde++;
      if(z.runde>z._runden){ z.status='verloren'; z.log.push('Die Zeit ist abgelaufen.'); return; }
    }
    const h=z.helden[z.dran];
    if(!h.aussetzen) return;
    h.aussetzen=false; z.log.push(h.name+' erholt sich und setzt aus.');
  }
}
function angriffGegner(z,ab,h){
  const g={...ab.kampf,name:feld(ab,h.ort).wesen.name},w=wurf(z);
  if(w!==1&&(w===20||w+g.angriff>=h.ruestung)){
    const s=g.schaden*(w===20?2:1); h.leben-=s; z.log.push(`${g.name} trifft ${h.name}: ${s} Schaden.`);
  } else z.log.push(`${g.name} verfehlt ${h.name}.`);
  if(h.leben<=0){ h.leben=Math.ceil(h.max/2); h.ort=ab.start; h.aussetzen=true;
    z.log.push(h.name+' wird ohnmächtig und ins Dorf getragen.'); }
}
function loesen(z,ab,ort){
  delete z.gegner[ort]; z.besiegt.push(ort);
  if(feld(ab,ort).siegel){ z.siegel++; z.log.push(`Siegel gefunden (${z.siegel}/${ab.siegelNoetig}).`); }
}
function pruefeSieg(z,ab){
  if(z.siegel>=ab.siegelNoetig&&z.helden.some(h=>h.ort===ab.ziel)){ z.status='gewonnen'; z.log.push('Die Schatten sind gebannt!'); }
}

export function anwenden(alt,ab,aktion){
  const z=structuredClone(alt); z._runden=ab.runden;
  if(z.status!=='laeuft') return z;
  const h=z.helden[z.dran], g=z.gegner[h.ort];
  if(aktion.typ==='bewegen'){
    if(z.bewegt||g||!nachbarn(ab,h.ort).includes(aktion.ziel)) return z;
    h.ort=aktion.ziel; z.bewegt=true;
    const f=feld(ab,h.ort);
    if(!z.offen.includes(f.id)){
      z.offen.push(f.id); z.log.push(`${h.name} entdeckt: ${f.name}.`);
      z.szene=f.id; z.wurf=null;
      if(f.wesen) z.gegner[f.id]={leben:ab.kampf.leben+ab.kampf.lebenJeWeiterenHeld*(z.helden.length-1)};
    }
    pruefeSieg(z,ab);
    if(!z.gegner[h.ort]) naechster(z);
  } else if(aktion.typ==='rasten'){
    if(z.bewegt||g) return z;
    h.leben=Math.min(h.max,h.leben+2); z.log.push(h.name+' rastet.'); naechster(z);
  } else if(aktion.typ==='reden'){
    if(!g||g.geredet) return z;
    g.geredet=true;
    if(aktion.antwort===feld(ab,h.ort).wesen.frage.richtig){ z.log.push('Richtige Antwort! Das Wesen gibt den Weg frei.'); loesen(z,ab,h.ort); pruefeSieg(z,ab); }
    else { z.log.push('Falsche Antwort!'); angriffGegner(z,ab,h); }
    naechster(z);
  } else if(aktion.typ==='kaempfen'){
    if(!g) return z;
    g.geredet=true;
    const w=wurf(z); z.wurf=w;
    if(w!==1&&(w===20||w+h.angriff>=ab.kampf.ruestung)){
      const s=h.schaden*(w===20?2:1); g.leben-=s; z.log.push(`${h.name} würfelt ${w}: ${s} Schaden.`);
    } else z.log.push(`${h.name} würfelt ${w}: daneben.`);
    if(g.leben<=0){ z.log.push(feld(ab,h.ort).wesen.name+' ist besiegt.'); loesen(z,ab,h.ort); pruefeSieg(z,ab); }
    else angriffGegner(z,ab,h);
    naechster(z);
  }
  return z;
}
