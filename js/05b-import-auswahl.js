// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// Import-Auswahl beim Öffnen einer MVR: was soll geladen werden?
'use strict';
/* ===== Import-Auswahl (ab 3.18) =====
 Vor dem Aufbau wird gefragt, welche Objektarten (und darin Layer, Lampentypen, Klassen) geladen werden.
 Nicht Gewähltes wird gar nicht erst aufgebaut (schneller, weniger Speicher), bleibt aber in der MVR-Datei: „Geänderte MVR speichern“ schreibt es
 unverändert mit. Ein Zuschnitt enthält nur Geladenes. Auswahl = Liste des ABgewählten je Datei: {c:{art:1}, l:{art:[Layer]}, t:{art:[Typ/Klasse]}}. */
let RES=[];   // nicht geladene Lampen {name,fid,u,a,ch}: ihre Adressen gelten weiter als belegt
const resAt=(u,a,n,s='')=>RES.filter(r=>r.u===u&&(r.sys||'')===s&&r.a<a+(n||1)&&a<r.a+(r.ch||1));
let IMPQ=true,IMPSKIP=[],IMPN=null,OPN=null;   // IMPQ=false: nie fragen, alles laden (automatische Tests) · OPN = zuletzt geöffnete Datei (für „Import-Auswahl ändern“)
const IMPC=[['lamp','Lampen'],['truss','Traversen'],['motor','Motoren / Aufhängungen'],['video','Video (Leinwände, Projektoren)'],['scene','Szenerie'],['focus','Fokuspunkte']],IMPOBJ=/^(SceneObject|FocusPoint|Fixture|Support|Truss|VideoScreen|Projector)$/,LEER='(ohne Name)';
/* Traverse schon an Art, Name oder Layer erkennbar? (gleiche Regel wie classify in 08; dort kommt die Form dazu) */
const trName=(el,ly)=>el.tagName==='Truss'||TRX.test(el.getAttribute('name')||'')||/rigg|truss|travers/i.test(ly);
function impCat(el,ly){const t=el.tagName;if(t==='Fixture'||kid(el,'Addresses'))return'lamp';if(isMot(el))return'motor';if(t==='VideoScreen'||t==='Projector')return'video';if(t==='FocusPoint')return'focus';return trName(el,ly)&&!isPod(el)?'truss':'scene'}
const impTyp=(el,c,K)=>{if(c==='lamp'){const s=txt(el,'GDTFSpec');return(s.split('@')[1]||s).replace(/\.gdtf$/i,'').split('@')[0].trim()||'(ohne GDTF)'}return K[(txt(el,'Classing')||'').toLowerCase()]||'(ohne Klasse)'};
function impClasses(doc){const K={};for(const e of doc.querySelectorAll('AUXData > Class'))K[(e.getAttribute('uuid')||'').toLowerCase()]=e.getAttribute('name')||'';return K}
/* alle Objekte auflisten. Was weder Art, Name noch Layer als Traverse ausweist, wird an der Form geprüft (gleiche Regel wie classify in 08),
   damit Traversen und übrige Szenerie schon im Fenster richtig getrennt sind. Die Modelle werden dafür gelesen und später wiederverwendet. */
async function impScan(P,prog){if(P.I)return P.I;const K=impClasses(P.doc),OV=trovOf(P.name),I=[],F=[];
 for(const ly of P.doc.querySelectorAll('Scene > Layers > Layer')){const l=ly.getAttribute('name')||LEER;(function rec(list){if(list)for(const el of list.children){const g=el.tagName==='GroupObject';if(!g&&!IMPOBJ.test(el.tagName)||kid(el,'ChildPosition'))continue;if(!g){let c=impCat(el,l);const ov=OV[trovId(el)];if(ov!=null&&(c==='truss'||c==='scene'))c=ov?'truss':'scene';const x={el,c,l,t:impTyp(el,c,K)};I.push(x);if(c==='scene'&&ov==null)F.push(x)}rec(kid(el,'ChildList'))}})(kid(ly,'ChildList'))}
 let y=performance.now();for(let i=0;i<F.length;i++){const x=F[i],g=new THREE.Group(),s=txt(x.el,'GDTFSpec');await P.geos(kid(x.el,'Geometries'),g,0);if(s)try{g.add((await(await P.gdtf(s)).tpl(txt(x.el,'GDTFMode'))).g.clone(true))}catch(e){}
  g.updateMatrixWorld(true);if(isPod(x.el)){const B=localBox(g,true);if(B)PODB.set(x.el,B)}else if(slimObj(g))x.c='truss';if(performance.now()-y>60){if(prog)prog('Erkenne Traversen … '+i+' von '+F.length,19);await sleep();y=performance.now()}}
 return P.I=I}
const impHas=(S,c,k,v)=>!!(S[k]&&S[k][c]&&S[k][c].includes(v)),impIn=(S,c,l,t)=>!(S.c&&S.c[c])&&!impHas(S,c,'l',l)&&!impHas(S,c,'t',t);
const impAll=S=>!S||!Object.keys(S.c||{}).length&&![S.l,S.t].some(o=>Object.values(o||{}).some(a=>a.length));
/* Entscheidung beim Aufbau (buildScene): true = laden */
function impRule(S,I){const m=new Map(I.map(x=>[x.el,impIn(S,x.c,x.l,x.t)]));return el=>m.get(el)!==false}
/* gemerkte Auswahl je Datei (Name + Größe), die letzten 60 */
const impKey=f=>f.name+'|'+f.size,impGet=()=>{try{return JSON.parse(localStorage.getItem('mvr-imp')||'{}')||{}}catch(e){return{}}};
function impSet(f,S){const A=impGet(),k=impKey(f);delete A[k];A[k]=S;const ks=Object.keys(A);ks.slice(0,Math.max(0,ks.length-60)).forEach(x=>delete A[x]);try{localStorage.setItem('mvr-imp',JSON.stringify(A))}catch(e){}}
/* Vorlagen: Name + Liste des Abgewählten. Was eine MVR darüber hinaus enthält, wird importiert (nichts fehlt unbemerkt). */
const impTpl=()=>{try{const a=JSON.parse(localStorage.getItem('mvr-impv')||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}},impTplSet=a=>{a.sort((x,y)=>nat(x.n,y.n));try{localStorage.setItem('mvr-impv',JSON.stringify(a))}catch(e){toast('Vorlage konnte nicht gespeichert werden (Speicher voll).')}};
/* Fenster: liefert die Auswahl oder null (abgebrochen) */
async function impAsk(I,S0,name){const S={c:Object.assign({},S0&&S0.c),l:{},t:{}};IMPC.forEach(([c])=>{['l','t'].forEach(k=>{S[k][c]=((S0&&S0[k]&&S0[k][c])||[]).slice()})});
 const cats=IMPC.filter(([c])=>I.some(x=>x.c===c)),cnt=(c,k)=>{const m=new Map();I.forEach(x=>{if(x.c===c)m.set(x[k],(m.get(x[k])||0)+1)});return[...m].sort((a,b)=>nat(a[0],b[0]))},SUB={};
 const sub=(c,k,tt)=>{const L=cnt(c,k);if(L.length<2)return'';return'<div class="igh"><b>'+tt+'</b><button class="lk" type="button" data-ia="'+c+'|'+k+'|1">alle</button><button class="lk" type="button" data-ia="'+c+'|'+k+'|0">keine</button></div>'+L.map(([v,n],i)=>'<label><input type="checkbox" data-is="'+c+'|'+k+'|'+i+'"><span>'+esc(v)+'</span><i>'+n+'</i></label>').join('')};
 cats.forEach(([c])=>{SUB[c]={l:cnt(c,'l').map(x=>x[0]),t:cnt(c,'t').map(x=>x[0])}});
 const html='<p class="igf">'+esc(name)+'</p><div class="igq"><button class="btn ghost" type="button" data-iq="">Alles</button>'+(SUB.lamp?((SUB.truss||SUB.motor)&&cats.some(([c])=>!/^(lamp|truss|motor)$/.test(c))?'<button class="btn ghost" type="button" data-iq="lamp,truss,motor">Nur das Nötige</button>':'')+(SUB.truss&&cats.length>2&&SUB.motor?'<button class="btn ghost" type="button" data-iq="lamp,truss">Lampen + Traversen</button>':'')+'<button class="btn ghost" type="button" data-iq="lamp">Nur Lampen</button>':'')+'</div>'
  +'<div id="igv"></div>'+cats.map(([c,t])=>{const n=I.filter(x=>x.c===c).length,tn=c==='lamp'?'Lampentypen':'Klassen',h=sub(c,'l','Layer')+sub(c,'t',tn),w=[[SUB[c].l.length,'Layer'],[SUB[c].t.length,tn]].filter(x=>x[0]>1).map(x=>x[0]+' '+x[1]).join(' · ');
   return'<div class="ig"><label class="igm"><input type="checkbox" data-ic="'+c+'"><span>'+t+'</span><i data-in="'+c+'">'+n+'</i></label>'+(h?'<details><summary>'+w+'</summary>'+h+'</details>':'')+'</div>'}).join('')+'<p id="ign"></p>';
 const B=$('#cfb'),sum=c=>I.filter(x=>x.c===c&&impIn(S,c,x.l,x.t)).length,draw=()=>{let all=0;cats.forEach(([c])=>{const n=sum(c),m=I.filter(x=>x.c===c).length,b=B.querySelector('[data-ic="'+c+'"]');all+=n;b.checked=n>0;b.indeterminate=n>0&&n<m;B.querySelector('[data-in="'+c+'"]').textContent=n<m?n+' / '+m:String(m)});
   B.querySelectorAll('[data-is]').forEach(b=>{const[c,k,i]=b.dataset.is.split('|');b.checked=!S.c[c]&&!S[k][c].includes(SUB[c][k][+i])});$('#cfok').disabled=!all;
   const nl=SUB.lamp?sum('lamp'):0,ml=I.filter(x=>x.c==='lamp').length;$('#ign').innerHTML=(all?'':'Bitte mindestens eine Gruppe wählen. ')+(nl<ml?'Weggelassene Lampen fehlen in Patch und Plänen; ihre Adressen stehen in der DMX-Übersicht grau als belegt. ':'')+(all<I.length?'Weggelassenes bleibt in der MVR-Datei erhalten.':'')};
 /* Auswahl aufgeräumt: ganz leere Gruppen als abgewählt, Überflüssiges weg */
 const norm=()=>{const o={c:{},l:{},t:{}};cats.forEach(([c])=>{if(!sum(c)){o.c[c]=1;return}['l','t'].forEach(k=>{if(S[k][c].length)o[k][c]=S[k][c].slice()})});return o},
  use=T=>cats.forEach(([c])=>{if(T.c&&T.c[c])S.c[c]=1;else delete S.c[c];['l','t'].forEach(k=>{S[k][c]=((T[k]&&T[k][c])||[]).filter(v=>SUB[c][k].includes(v))})});
 let man=false,del=-1;const vd=()=>{const V=impTpl();if(!V.length)man=false;$('#igv').innerHTML=(V.length?'<div class="igh"><b>Meine Vorlagen</b><button class="lk" type="button" data-vm="1">'+(man?'fertig':'bearbeiten')+'</button></div>':'')+(man?V.map((v,i)=>'<div class="igh"><b>'+esc(v.n)+'</b><button class="lk" type="button" data-vr="'+i+'">umbenennen</button><button class="lk" type="button" data-vd="'+i+'">'+(del===i?'wirklich löschen?':'löschen')+'</button></div>').join(''):V.length?'<div class="igq">'+V.map((v,i)=>'<button class="btn ghost" type="button" data-vt="'+i+'">'+esc(v.n)+'</button>').join('')+'</div>':'')+(man?'':'<button class="lk" type="button" data-vs="1">Auswahl als Vorlage speichern …</button>')},
  onV=async d=>{const V=impTpl();if(d.vt!=null){if(V[+d.vt])use(V[+d.vt].s);draw();return}if(d.vm){man=!man;del=-1}else if(d.vd!=null){const i=+d.vd;if(del===i){V.splice(i,1);impTplSet(V);del=-1}else del=i}
   else{const i=d.vr!=null?+d.vr:-1,s=i<0?norm():null,n=await askName(i<0?'Wie soll die Vorlage heißen?':'Vorlage umbenennen',i<0?'':V[i].n,'Gibt es den Namen schon, wird die alte Vorlage ersetzt.');if(n==null||!$('#igv'))return;const W=V.filter((v,j)=>j!==i&&v.n!==n);W.push({n,s:s||V[i].s});impTplSet(W)}vd()};
 const p=openList('Was soll importiert werden?',html,'Importieren'),onC=e=>{const d=e.target.dataset;if(d.ic){const c=d.ic;if(e.target.checked){delete S.c[c];S.l[c]=[];S.t[c]=[]}else S.c[c]=1}
   else if(d.is){const[c,k,i]=d.is.split('|'),v=SUB[c][k][+i];if(e.target.checked){/* aus ganz abgewählter Gruppe: nur diesen Teil einschalten */if(S.c[c]){delete S.c[c];S[k][c]=SUB[c][k].slice()}S[k][c]=S[k][c].filter(x=>x!==v)}else S[k][c].push(v)}else return;draw()},
  onK=e=>{const b=e.target.closest('[data-vt],[data-vm],[data-vr],[data-vd],[data-vs]');if(b){onV(b.dataset);return}const q=e.target.closest('[data-iq]'),a=e.target.closest('[data-ia]');if(q){const w=q.dataset.iq?q.dataset.iq.split(','):null;cats.forEach(([c])=>{S.l[c]=[];S.t[c]=[];if(w&&!w.includes(c))S.c[c]=1;else delete S.c[c]})}else if(a){const[c,k,on]=a.dataset.ia.split('|');if(+on)delete S.c[c];S[k][c]=+on?[]:SUB[c][k].slice()}else return;draw()};
 B.addEventListener('change',onC);B.addEventListener('click',onK);vd();draw();let ok;try{ok=await p}finally{B.removeEventListener('change',onC);B.removeEventListener('click',onK);$('#cfok').disabled=false}
 if(!ok)return null;return norm()}
/* vor dem Laden: gemerkte Auswahl nehmen oder fragen. undefined = alles laden (nichts zu wählen), null = abgebrochen. */
async function impPick(file,P,prog,again,force){if(!IMPQ)return undefined;const A=impGet()[impKey(file)];if(again&&A&&!force)return A;const I=await impScan(P,prog);if(new Set(I.map(x=>x.c+'|'+x.l+'|'+x.t)).size<2)return undefined;
 wpEnd();const S=await impAsk(I,A,file.name);if(S)impSet(file,S);return S}
$('#mimp').onclick=()=>{if(OPN)openFile(OPN.file,OPN.stored,{force:1})};
