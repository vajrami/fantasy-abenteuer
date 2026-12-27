import {neuesSpiel,anwenden,nachbarn,gegnerHier} from './regeln.js';
const SYMBOL={dorf:'M-11 8V-2L0 -11L11 -2V8ZM-3 8V1H3V8',wiese:'M-10 7q3-12 5 0M-2 7q3-16 5 0M6 7q2-10 4 0',
 wald:'M-6 9V4M-13 4L-6 -10L1 4ZM6 10V6M0 6L7 -7L13 6Z',wasser:'M-12 -3q4-5 8 0t8 0t8 0M-12 5q4-5 8 0t8 0t8 0',
 haus:'M-7 10V-8H-3V-4H3V-8H7V10ZM-2 10V3H2V10',berg:'M-13 8L-4 -9L2 1L6 -5L13 8Z',ruine:'M-12 10V-8H-7V-2L-3 -5V10M3 10V-1L7 -6L12 -10V10M-12 10H12'};
export function starte(wurzel,ab,helden){
  let z=null; const wahl=new Set(['krieger']);
  const tu=a=>{z=anwenden(z,ab,a);zeichne();};
  const knopf=(text,fn,aus)=>{const b=document.createElement('button');b.textContent=text;b.onclick=fn;b.disabled=!!aus;return b;};
  const el=(tag,text,klasse)=>{const e=document.createElement(tag);e.textContent=text||'';if(klasse)e.className=klasse;return e;};
  function start(){
    wurzel.replaceChildren(el('h1',ab.name),el('p','Wählt 1 bis 5 Helden.'));
    for(const h of helden){
      const b=knopf(`${h.zeichen} ${h.name} · ${h.leben} Leben`,()=>{wahl.has(h.id)?wahl.delete(h.id):wahl.add(h.id);start();});
      if(wahl.has(h.id)) b.className='gewaehlt';
      wurzel.append(b);
    }
    wurzel.append(knopf('Abenteuer beginnen',()=>{z=neuesSpiel(ab,helden,[...wahl],Date.now()%100000);zeichne();},!wahl.size));
  }
  function karte(){
    const h=z.helden[z.dran];
    const ziele=z.status==='laeuft'&&!gegnerHier(z)?nachbarn(ab,h.ort):[];
    const F=Object.fromEntries(ab.felder.map(f=>[f.id,f]));
    let s='<svg viewBox="0 0 360 490" role="group" aria-label="Karte">';
    for(const [a,b] of ab.wege) s+=`<path class="weg" d="M${F[a].x} ${F[a].y}Q${(F[a].x+F[b].x)/2+8} ${(F[a].y+F[b].y)/2-6} ${F[b].x} ${F[b].y}"/>`;
    for(const f of ab.felder){
      const auf=z.offen.includes(f.id)||f.id===ab.ziel;
      s+=`<g class="feld ${ziele.includes(f.id)?'ziel':''}" data-id="${f.id}" transform="translate(${f.x} ${f.y})" tabindex="0" aria-label="${auf?f.name:'Unbekanntes Feld'}"><circle r="27"/>`;
      s+=auf?`<path class="bild" d="${SYMBOL[f.art]}"/>`:'<text y="7" class="frage">?</text>';
      if(auf) s+=`<text y="41" class="name">${f.name}</text>`;
      if(z.gegner[f.id]) s+='<text x="20" y="-17" class="feind">☠</text>';
      const da=z.helden.filter(x=>x.ort===f.id);
      da.forEach((x,i)=>{const px=(i-(da.length-1)/2)*15;s+=`<circle class="figur ${x.id===h.id?'aktiv':''}" cx="${px}" cy="-24" r="10" fill="${x.farbe}"/><text class="marke" x="${px}" y="-20">${x.zeichen}</text>`;});
      s+='</g>';
    }
    return s+'</svg>';
  }
  function zeichne(){
    const h=z.helden[z.dran];
    wurzel.replaceChildren(el('div',`Runde ${z.runde}/${ab.runden} · Siegel ${z.siegel}/${ab.siegelNoetig}`,'kopf'));
    const k=document.createElement('div');k.innerHTML=karte();wurzel.append(k);
    k.querySelectorAll('.feld.ziel').forEach(g=>{const los=()=>tu({typ:'bewegen',ziel:g.dataset.id});g.onclick=los;g.onkeydown=e=>{if(e.key==='Enter')los();};});
    const tafel=el('div','','tafel');wurzel.append(tafel);
    if(z.status!=='laeuft'){tafel.append(el('h2',z.status==='gewonnen'?'Gewonnen!':'Verloren!'),knopf('Neues Spiel',start));}
    else{
      tafel.append(el('h2',`${h.zeichen} ${h.name} ist dran · ${h.leben}/${h.max} Leben`));
      const g=gegnerHier(z);
      if(!g) tafel.append(el('p','Tippe auf ein leuchtendes Feld.'),knopf('Rasten (+2 Leben)',()=>tu({typ:'rasten'})));
      else{
        tafel.append(el('p',`☠ ${ab.gegner.name} · ${g.leben} Leben`));
        if(!g.geredet){tafel.append(el('p',ab.gegner.frage.text));
          ab.gegner.frage.antworten.forEach((t,i)=>tafel.append(knopf('Reden: '+t,()=>tu({typ:'reden',antwort:i}))));}
        tafel.append(knopf('Kämpfen (W20)',()=>tu({typ:'kaempfen'})));
      }
    }
    const log=el('ul','','log');z.log.slice(-4).reverse().forEach(t=>log.append(el('li',t)));wurzel.append(log);
  }
  start();
}
