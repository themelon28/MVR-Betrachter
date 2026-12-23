// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// Vereinfachte Modelle auf dem Gerät merken (nur Beschleunigung, jederzeit löschbar) und versteckte Leistungsanzeige
'use strict';
/* ===== Speicher für vereinfachte Modelle =====
 smpMake rechnet je Modell einmal; das Ergebnis (auch „lohnt nicht“) wird unter dem Inhalt des Modells abgelegt (Prüfsumme über Punkte und
 Flächen + Maßstab + Stufe). Dasselbe Modell in einer anderen oder geänderten MVR wird so ebenfalls gefunden. Eigene Datenbank „mvr-schnell“,
 getrennt von den Projekten; höchstens SMK_MAX, das am längsten Unbenutzte fliegt raus. Fehlt sie oder klemmt sie, wird einfach neu gerechnet.
 Wird smpMake geändert, SMK_V erhöhen. */
const SMK_V=1,SMK_MAX=60e6;let SMKON=true,SMKP=null,SMKN=[],SMKH=new Map(),SMKT=0,SMKST={treffer:0,neu:0};
const smkDb=()=>SMKP||(SMKP=new Promise((ok,no)=>{let r;try{r=indexedDB.open('mvr-schnell',1)}catch(e){return no(e)}r.onupgradeneeded=()=>{r.result.createObjectStore('m');r.result.createObjectStore('i')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(new Error('blockiert'))}));
/* Prüfsumme 2 × 32 Bit; null = Modell nicht merkbar (z. B. verschachtelte Puffer) */
function smkKey(g,sc,lim){const P=g.attributes.position,ix=g.index;if(!P||P.isInterleavedBufferAttribute||!(P.array instanceof Float32Array)||P.normalized||P.itemSize!==3)return null;
 let h=g.userData.smk;if(!h){let a=0x811c9dc5|0,b=0x9e3779b9|0;const mix=A=>{for(let i=0;i<A.length;i++){const v=A[i]|0;a=Math.imul(a^v,0x01000193);a^=a>>>15;b=Math.imul(b+v|0,0x85ebca6b);b^=b>>>13}};
  mix(new Int32Array(P.array.buffer,P.array.byteOffset,P.array.length));if(ix)mix(ix.array);h=g.userData.smk=(a>>>0).toString(36)+'_'+(b>>>0).toString(36)+'_'+P.count+'_'+(ix?ix.count:0)}
 return SMK_V+'|'+h+'|'+(+sc).toPrecision(9)+'|'+(lim||0)}
/* vor dem Rechnen: gemerkte Ergebnisse für die nächsten Aufträge holen */
async function smkLade(Q){if(!SMKON||!Q.length)return;const K=[];Q.forEach(q=>{if(q.k0)return;q.k0=1;(q.c?SMC_LIM:[0]).forEach(l=>{const k=smkKey(q.g,q.s,l);if(k&&!SMKH.has(k))K.push(k)})});if(!K.length)return;
 try{const d=await smkDb(),t=d.transaction('m').objectStore('m');await Promise.all(K.map(k=>new Promise(ok=>{const r=t.get(k);r.onsuccess=()=>{if(r.result!==undefined)SMKH.set(k,r.result);ok()};r.onerror=e=>{e.preventDefault();ok()}})))}catch(e){SMKON=false}}
function smkMake(g,sc,lim){const k=SMKON?smkKey(g,sc,lim):null,v=k?SMKH.get(k):undefined;
 if(v!==undefined){SMKH.delete(k);SMKST.treffer++;SMKN.push([k,null]);smkSpar();if(v===0)return null;const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(v.p,3));G.setAttribute('normal',new THREE.BufferAttribute(v.n,3));G.setIndex(new THREE.BufferAttribute(v.i,1));G.computeBoundingSphere();Object.assign(G.userData,{smp:v.smp,dev:v.dev,src:g,sc:v.sc});return G}
 const G=smpMake(g,sc,lim);if(k){SMKST.neu++;SMKN.push([k,G?{p:G.attributes.position.array.slice(),n:G.attributes.normal.array.slice(),i:G.index.array.slice(),smp:G.userData.smp,dev:G.userData.dev,sc:G.userData.sc}:0]);smkSpar()}return G}
/* gesammelt schreiben, wenn gerade nichts gerechnet wird; dabei aufräumen */
function smkSpar(){clearTimeout(SMKT);SMKT=setTimeout(smkSchreib,1500)}
async function smkSchreib(){if(SMPQ.length||pxMoving()){smkSpar();return}const L=SMKN;SMKN=[];if(!L.length||!SMKON)return;
 try{const d=await smkDb(),t=d.transaction(['m','i'],'readwrite'),m=t.objectStore('m'),i=t.objectStore('i'),heute=Math.floor(Date.now()/864e5),fertig=new Promise((ok,no)=>{t.oncomplete=ok;t.onabort=t.onerror=()=>no(t.error||new Error('Speicher'))});
  L.forEach(([k,v])=>{if(v===null){const r=i.get(k);r.onsuccess=()=>{const o=r.result;if(o&&o.t!==heute){o.t=heute;i.put(o,k)}}}else{m.put(v,k);i.put({t:heute,n:v?v.p.byteLength+v.n.byteLength+v.i.byteLength+200:200},k)}});await fertig;
  if(L.some(x=>x[1]!==null)){const t2=d.transaction(['m','i'],'readwrite'),I=t2.objectStore('i'),M2=t2.objectStore('m'),A=[];let sum=0;I.openCursor().onsuccess=e=>{const c=e.target.result;if(c){A.push([c.key,c.value]);sum+=c.value.n;c.continue();return}
    if(sum>SMK_MAX){A.sort((a,b)=>a[1].t-b[1].t);for(const[k,o]of A){if(sum<=SMK_MAX*.75)break;sum-=o.n;I.delete(k);M2.delete(k)}}};await new Promise(ok=>{t2.oncomplete=t2.onabort=ok})}}
 catch(e){console.warn('Modelle merken nicht möglich:',e);SMKON=false}}

/* ===== Leistungsanzeige (versteckt): fünfmal auf die Versionsnummer tippen. Misst nur, verändert nichts. ===== */
const LEI={on:false,t:0,f:[],lade:null,opt:null,o0:0};
/* Zeiten der letzten Öffnung: q = {name,mb,auf,ansicht} in ms */
function leiLade(q){LEI.lade=q;LEI.opt=null;LEI.o0=0;SMKST.treffer=SMKST.neu=0}
function leiOpt(on){if(on){if(!LEI.o0)LEI.o0=performance.now()}else if(LEI.o0){LEI.opt=(LEI.opt||0)+performance.now()-LEI.o0;LEI.o0=0}}
/* aufgerufen je Durchlauf der Zeichenschleife; g = es wurde wirklich gezeichnet */
function leiBild(g){if(!LEI.on)return;const n=performance.now();if(g&&LEI.g)LEI.f.push(n-LEI.l);LEI.g=g;LEI.l=n;if(LEI.f.length>90)LEI.f.shift();if(n-LEI.t>500){LEI.t=n;leiZeig()}}
function leiText(){const s=v=>v==null?'–':(v/1000).toFixed(1).replace('.',',')+' s',F=LEI.f.slice().sort((a,b)=>a-b),md=F.length?F[F.length>>1]:0,p95=F.length?F[Math.floor(F.length*.95)]:0,L=LEI.lade,i=R?R.info.render:{},c=R?R.domElement:{},ms=v=>v.toFixed(0)+' ms';
 return['MVR-Betrachter '+VER+(window.AndroidBridge?' (App)':' (Browser)'),L?L.name+' · '+L.mb+' MB':'Keine Datei geöffnet',L?'Öffnen '+s(L.auf+L.ansicht)+' (Aufbau '+s(L.auf)+', Ansicht '+s(L.ansicht)+')':'','Optimieren '+(LEI.o0?'läuft …':s(LEI.opt))+' · '+SMKST.treffer+' gemerkt, '+SMKST.neu+' neu',
  F.length?'Bild beim Bewegen '+ms(md)+' (langsamste '+ms(p95)+') · '+Math.round(1000/md)+'/s':'Bild: bitte das 3D drehen','Dreiecke '+(i.triangles||0).toLocaleString('de-DE')+' · Aufrufe '+(i.calls||0)+' · Stufe '+pxQ,'Fläche '+c.width+'×'+c.height+' · Pixeldichte '+(devicePixelRatio||1)+(performance.memory?' · Speicher '+Math.round(performance.memory.usedJSHeapSize/1048576)+' MB':'')].filter(Boolean)}
function leiZeig(){const b=$('#lei pre');if(b)b.textContent=leiText().join('\n')}
function leiGpu(){try{const g=R.getContext(),x=g.getExtension('WEBGL_debug_renderer_info');return x?String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)):''}catch(e){return''}}
function leiSet(on){LEI.on=on;LEI.f=[];LEI.g=false;$('#lei').hidden=!on;if(on)leiZeig()}
{let n=0,t=0;const tip=()=>{const j=Date.now();n=j-t<900?n+1:1;t=j;if(n>=5){n=0;leiSet(!LEI.on);toast(LEI.on?'Leistungsanzeige an – jetzt eine Datei öffnen und das 3D drehen.':'Leistungsanzeige aus.')}};['#hver','#mver','#sver'].forEach(q=>$(q).addEventListener('click',tip))}
$('#leix').onclick=()=>leiSet(false);$('#leic').onclick=async()=>{const t=leiText().concat('Grafik: '+leiGpu(),navigator.userAgent).join('\n');try{await navigator.clipboard.writeText(t);toast('Messwerte kopiert.')}catch(e){openList('Messwerte','<textarea readonly style="width:100%;height:220px">'+esc(t)+'</textarea>')}};
