import {neuesSpiel,anwenden,nachbarn,gegnerHier,feld} from './regeln.js';
const WESEN={
 wolf:'M14 62L20 30L14 8L34 22L46 22L66 8L60 30L66 62L40 74ZM28 38l8 4M52 38l-8 4M34 58l6 6l6-6',
 geist:'M18 74V34C18 2 62 2 62 34V74l-8-8l-7 8l-7-8l-7 8l-7-8ZM31 34v6M49 34v6M34 52q6 8 12 0',
 waechter:'M22 74L16 36L26 10H54L64 36L58 74ZM26 32h10M44 32h10M32 54h16M40 10l-4 14l6 8',
 licht:'M40 6C52 26 64 34 62 50C60 76 20 76 18 50C17 38 26 32 30 22C34 34 40 34 40 6ZM32 50v4M48 50v4',
 rabe:'M8 44L30 30C34 8 62 8 62 28L76 36L60 40C62 60 44 70 28 62L8 74L18 54ZM50 24h2M30 42q14 4 16 16'};
export function starte(wurzel,ab,helden,kartenbild){
  let z=null; const wahl=new Set(['krieger']);
  const tu=a=>{z=anwenden(z,ab,a);zeichne();};
  const el=(tag,text,klasse)=>{const e=document.createElement(tag);e.textContent=text||'';if(klasse)e.className=klasse;return e;};
  const knopf=(text,fn,klasse)=>{const b=el('button',text,klasse);b.onclick=fn;return b;};
  const siegel=n=>'✹'.repeat(n)+'✧'.repeat(Math.max(0,ab.siegelNoetig-n));
  function start(){
    const titel=el('header','','titel');
    titel.innerHTML='<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="66" r="34" fill="#f2c14e" opacity=".35"/><path d="M60 8v14M44 34l16-14l16 14M42 36h36M46 36l-4 56h36l-4-56M40 92h40v8H40z" fill="none" stroke="#2b2118" stroke-width="3" stroke-linejoin="round"/><path d="M60 50c14 16 10 32 0 32s-14-16 0-32z" fill="#d9822b" stroke="#2b2118" stroke-width="2"/></svg>';
    titel.append(el('h1',ab.name),el('p',ab.intro));
    wurzel.replaceChildren(titel,el('h2','Wer zieht los? (1–5)'));
    const liste=el('div','','helden');
    for(const h of helden){
      const b=knopf('',()=>{wahl.has(h.id)?wahl.delete(h.id):wahl.add(h.id);start();},wahl.has(h.id)?'held gewaehlt':'held');
      b.setAttribute('aria-pressed',wahl.has(h.id));
      const m=el('span',h.zeichen,'wappen');m.style.background=h.farbe;
      b.append(m,el('b',h.name),el('small',`♥ ${h.leben} · Angriff +${h.angriff}`));liste.append(b);
    }
    const los=knopf('Die Laterne ruft',()=>{z=neuesSpiel(ab,helden,[...wahl],Date.now()%100000);zeichne();scrollTo(0,0);},'haupt');
    los.disabled=!wahl.size; wurzel.append(liste,los);
  }
  function karte(){
    const h=z.helden[z.dran];
    const ziele=z.status==='laeuft'&&!gegnerHier(z)?nachbarn(ab,h.ort):[];
    let s='<svg class="ebene" viewBox="0 0 360 600" role="group" aria-label="Karte">';
    for(const f of ab.felder){
      const auf=z.offen.includes(f.id)||f.id===ab.ziel;
      s+=`<g class="feld${ziele.includes(f.id)?' ziel':''}${auf?' auf':''}" data-id="${f.id}" transform="translate(${f.x} ${f.y})" tabindex="0" aria-label="${auf?f.name:'Unbekannter Ort'}"><circle class="glut" r="24"/><circle class="ort" r="15"/>`;
      if(!auf) s+='<text y="6" class="frage">?</text>';
      else{ s+=`<text y="30" class="name">${f.name}</text>`; if(z.gegner[f.id]) s+='<text y="6" class="feind">☠</text>'; else if(f.siegel) s+='<text y="6">✹</text>'; }
      const da=z.helden.filter(x=>x.ort===f.id);
      da.forEach((x,i)=>{const px=(i-(da.length-1)/2)*17;s+=`<g transform="translate(${px} -19)"><g class="${x.id===h.id?'aktiv':''}"><path d="M0 14L-9 2A11 11 0 1 1 9 2Z" fill="${x.farbe}" stroke="#fff6dc" stroke-width="1.5"/><text class="marke" y="-1">${x.zeichen}</text></g></g>`;});
      s+='</g>';
    }
    return kartenbild+s+'</svg>';
  }
  function zeichne(){
    const h=z.helden[z.dran];
    const kopf=el('div','','kopf');kopf.append(el('span',`☾ Nacht ${Math.min(z.runde,ab.runden)}/${ab.runden}`),el('span',`Siegel ${siegel(z.siegel)}`));
    const k=el('div','','karte');k.innerHTML=karte();
    const tafel=el('section','','tafel');
    wurzel.replaceChildren(kopf,k,tafel);
    k.querySelectorAll('.feld.ziel').forEach(g=>{const los=()=>tu({typ:'bewegen',ziel:g.dataset.id});g.onclick=los;g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();los();}};});
    if(z.status!=='laeuft'){
      const sieg=z.status==='gewonnen';
      tafel.append(el('h2',sieg?'Die Laterne brennt!':'Der Neumond ist da'),el('p',sieg?'Warmes Licht flutet das Tal. In Nebelfurt läuten die Glocken.':'Der letzte Funke erlischt. Vielleicht wagt es ein neuer Trupp.'),knopf('Neue Reise',start,'haupt'));
    }else{
      const wer=el('div','','wer');const m=el('span',h.zeichen,'wappen');m.style.background=h.farbe;
      wer.append(m,el('b',`${h.name} ist dran`),el('span',`♥ ${h.leben}/${h.max}`,'leben'));tafel.append(wer);
      if(z.wurf) tafel.append(el('div',String(z.wurf),'w20'));
      const g=gegnerHier(z), ort=feld(ab,h.ort);
      if(!g){
        if(z.szene){const f=feld(ab,z.szene);tafel.append(el('h3',f.name),el('p',f.text));}
        tafel.append(el('p','Tippe auf einen leuchtenden Ort.','hinweis'),knopf('Am Feuer rasten (+2 ♥)',()=>tu({typ:'rasten'})));
      }else{
        const w=ort.wesen, b=el('div','','wesen');
        b.innerHTML=`<svg viewBox="0 0 80 80" aria-hidden="true"><path d="${WESEN[w.bild]}"/></svg>`;
        b.append(el('h3',w.name),el('small',`♥ ${g.leben}`));
        tafel.append(el('p',ort.text),b);
        if(!g.geredet){tafel.append(el('p',w.frage.text,'spruch'));
          w.frage.antworten.forEach((t,i)=>tafel.append(knopf('💬 '+t,()=>tu({typ:'reden',antwort:i}))));}
        tafel.append(knopf('⚔ Kämpfen',()=>tu({typ:'kaempfen'}),'haupt'));
      }
    }
    const log=el('ul','','log');z.log.slice(-4).reverse().forEach(t=>log.append(el('li',t)));tafel.append(log);
  }
  start();
}
