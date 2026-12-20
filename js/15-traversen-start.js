// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// Traversen-Reiter; ganz am Ende der Programmstart
'use strict';
/* ===== Traversen: Stückelung, eigener Reiter, 3D je Traverse ===== */
let trTabOn=PC,TVL=true;try{const t=localStorage.getItem('mvr-trtab');if(t)trTabOn=t==='1';TVL=localStorage.getItem('mvr-trvl')!=='0'}catch(e){}   // Reiter „Traversen“: am PC standardmäßig an
/* Stücklänge genau aus der Geometrie des Stücks – keine Rundung auf Normlängen (es gibt z. B. 25-mm-Spacer); nur auf den Millimeter genau dargestellt */
const snapL=l=>Math.round(l*1000)/1000,lm=v=>{const r=Math.round(v*1000)/1000;return(Math.abs(r*100-Math.round(r*100))<1e-6?r.toFixed(2):r.toFixed(3)).replace('.',',')};
function pType(p){const el=p.o.userData.el;let v='';try{v=el?txt(el,'GDTFSpec'):''}catch(e){}return v?v.replace(/\.gdtf$/i,'').split('@').pop().trim():''}
/* Nicht längliche Teile (z. B. Beleuchtungsleiter, Bühne, Vorhang, Treppe – Quader nicht mindestens doppelt so lang wie breit) sind keine Traversen:
   sie bekommen keine Länge, zählen nicht als Traversenstück und nicht zur Gesamtlänge (ihre „Länge“ wäre nur eine Kante samt Rohrdicke).
   Die Zuordnung der Lampen bleibt davon unberührt. */
function pDims(o){const B=localBox(o,true);if(!B)return null;const s=B.getSize(new THREE.Vector3()),sc=new THREE.Vector3().setFromMatrixScale(o.matrixWorld);return[s.x*Math.abs(sc.x||1),s.y*Math.abs(sc.y||1),s.z*Math.abs(sc.z||1)].sort((a,b)=>b-a)}
function trPieces(g){if(g._pc)return g._pc;return g._pc=g.pcs.map(p=>{const t=p.c.clone().sub(g.o0).dot(g.d),d=pDims(p.o);return{p,t0:t-p.h,t1:t+p.h,len:snapL(2*p.h),ty:pType(p),fr:!!(d&&d[0]<2*d[1]&&d[1]>.3)}}).sort((a,b)=>a.t0-b.t0)}
const trFrame=g=>{const P=trPieces(g);return P.length>0&&P.every(x=>x.fr)},
 /* Stücke für Stückelung/Summen: ganze Nicht-Traversen fallen heraus; ein würfelförmiges Eckstück in einer Traverse zählt normal mit */
 trTruss=P=>P.length&&P.every(x=>x.fr)?[]:P,frTxt=()=>'kein Traversenteil';
function trSum(P){const m=new Map();trTruss(P).forEach(x=>{const k=x.ty+'|'+x.len.toFixed(3),e=m.get(k)||{len:x.len,ty:x.ty,n:0};e.n++;m.set(k,e)});return[...m.values()].sort((a,b)=>b.len-a.len||a.ty.localeCompare(b.ty))}
function trSumTxt(S){const one=new Set(S.map(e=>e.ty)).size<=1;return S.map(e=>e.n+'× '+lm(e.len)+' m'+(!one&&e.ty?' ('+e.ty+')':'')).join(', ')}
/* alle Traversen: zuerst die mit Lampen (wie im Hängeplan), dann die ohne */
function trAll(){const T=trs();if(T._all)return T._all;const L=T.ord.map(k=>T.G[k]),rest=T.G.filter(g=>!g.lamps.length&&g.pcs.length).sort((a,b)=>(a.vert-b.vert)||b.o.y-a.o.y||a.o.x-b.o.x),base=g=>g.en&&!/^(geometrie|geometry|truss|traverse)$/i.test(g.en)?g.en:g.vert?'Turm':'Traverse',cnt={},k={};
 rest.forEach(g=>{cnt[base(g)]=(cnt[base(g)]||0)+1});rest.forEach(g=>{const b=base(g);k[b]=(k[b]||0)+1;g.label=b+(cnt[b]>1?' '+k[b]:'')+' (ohne Lampen)';L.push(g)});
 return T._all=L}
/* Nicht-Traversen (Beleuchtungsleiter u. ä.) nicht „Turm“ nennen, sondern nach ihrem Namen in der MVR. Wird von trussMap (13) direkt nach der
   Erkennung aufgerufen, damit Patch-Tabelle, Etiketten, Pläne und Liste dieselbe Bezeichnung zeigen. Ändert nur die Bezeichnung, nie die Zuordnung. */
function trFrameLabels(G,ord){try{const F=ord.map(k=>G[k]).filter(g=>g.lamps.length&&trFrame(g)),fb=g=>g.en&&!/^(geometrie|geometry|truss|traverse)$/i.test(g.en)?g.en:'Gestell',fc={},fk={};
 F.forEach(g=>{fc[fb(g)]=(fc[fb(g)]||0)+1});F.forEach(g=>{const b=fb(g);fk[b]=(fk[b]||0)+1;g.label=b+(fc[b]>1?' '+fk[b]:'')})}catch(e){console.error('Gestell-Namen:',e)}}
function trBar(c,g){const dp=Math.min(devicePixelRatio||1,2);if(c.clientWidth){c.width=Math.round(c.clientWidth*dp);c.height=Math.round(c.clientHeight*dp)}const x=c.getContext('2d'),W=c.width,H=c.height,P=trPieces(g),sc=W/Math.max(.01,g.len);x.fillStyle=cssv('--cell');x.fillRect(0,0,W,H);
 if(trFrame(g)){x.fillStyle='#8a94a6';x.fillRect(0,0,W,H);x.fillStyle='#111';x.font='bold '+Math.round(H*.48)+'px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('kein Traversenteil',W/2,H/2)}else
 P.forEach((p,k)=>{const a=Math.max(0,p.t0*sc),b=Math.min(W,p.t1*sc);x.fillStyle=k%2?'#7fd3ff':'#ffb547';x.fillRect(a,0,Math.max(1,b-a),H);x.fillStyle='#111';x.fillRect(a,0,2,H);if(b-a>40*dp){x.font='bold '+Math.round(H*.48)+'px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(lm(p.len),(a+b)/2,H/2)}});
 const T=trs();g.lamps.forEach(f=>{const r=T.of.get(f.i);if(!r)return;const px=(r.s+g.ref)*sc;x.fillStyle=f.col;x.beginPath();x.moveTo(px-5*dp,H);x.lineTo(px+5*dp,H);x.lineTo(px,H-8*dp);x.closePath();x.fill()})}
function showTrv(){const box=$('#trvl');if(!fx.length||!world){box.innerHTML='';$('#trvs').textContent='';return}const L=trAll();let np=0;L.forEach(g=>{np+=trTruss(trPieces(g)).length});
 $('#trvs').textContent=L.length?L.length+' Traverse'+(L.length===1?'':'n')+' · '+np+' Stück'+(np===1?'':'e'):'Keine Traversen erkannt.';$('#trpdf').disabled=$('#trpv').disabled=!L.length;
 box.innerHTML=L.map((g,k)=>SYSA&&!g.lamps.some(sysOn)?'':'<div class="uc tc" data-g="'+k+'"><div class="uh"><b>'+esc(g.label)+'</b><span>'+(trFrame(g)?'':lm(g.len)+' m · ')+g.lamps.filter(sysOn).length+' Lampe'+(g.lamps.filter(sysOn).length===1?'':'n')+'</span><button class="btn" data-g="'+k+'" type="button">3D ⤢</button></div><canvas width="1024" height="28" data-k="'+k+'"></canvas><div class="ud"><b>'+esc(trFrame(g)?frTxt(g):trSumTxt(trSum(trPieces(g))))+'</b>'+(g.vert&&!trFrame(g)?' · senkrecht (Turm)':'')+'</div>'+(!trFrame(g)&&trOdd(g)?'<div class="trw">⚠ Prüfen: '+esc(trOdd(g))+'. Kommt nur in die Stückelung, wenn du es dort anhakst.</div>':'')+'</div>').join('')||'<div class="empty">In dieser MVR wurden keine Traversen erkannt.</div>';
 box.querySelectorAll('canvas').forEach(c=>trBar(c,L[+c.dataset.k]))}
$('#trvl').addEventListener('click',e=>{const c=e.target.closest('[data-g]');if(c)trvOpen(+c.dataset.g)});
function trTab(){const b=document.body;document.querySelectorAll('[data-t=truss],[data-rp=truss]').forEach(x=>x.hidden=!trTabOn);if(!trTabOn){if(b.dataset.max==='trv')applyMax('');if(b.dataset.tab==='truss')setTab('patch');if(b.dataset.rp==='truss'){b.dataset.rp='patch';layout()}}seg($('#tabs'));seg($('#rseg'))}
$('#mtrt').onclick=()=>{trTabOn=!trTabOn;try{localStorage.setItem('mvr-trtab',trTabOn?'1':'0')}catch(e){}trTab();if(trTabOn){setTab('truss');toast('Reiter „Traversen“ ist eingeblendet.')}};trTab();
/* --- Stückelung im 3D: jedes Stück abwechselnd orange/blau eingefärbt, Länge daran --- */
function stkClear(){if(STKG){if(Sc)Sc.remove(STKG);STKG.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()})}STKG=null;STL=[];const c=$('#stl3');c.innerHTML='';c.hidden=true}
/* je Stück: abwechselnd orange/blau, an jedem Stoß und an den Enden eine rote Scheibe; mittig über jeder Traverse ihre Gesamtlänge.
   Besteht eine Traverse aus mehreren Stücken, steht zusätzlich an jedem Stück dessen Länge. */
function stkBuild(){stkClear();if(!stkOn||!world||!Sc)return;const T=trs();wUpd();const G=new THREE.Group(),c=$('#stl3');G.userData.v=WU.v;G.userData.T=T;STKG=G;c.hidden=false;
 const vis=o=>{for(let x=o;x;x=x.parent){if(x===world)return true;if(!x.visible)return false}return true},col=[0xffb547,0x7fd3ff],mt=new THREE.Matrix4(),jm=new THREE.MeshBasicMaterial({color:0xff2d2d}),lab=(t,cl,p)=>{const lb=document.createElement('b');lb.textContent=t;if(cl)lb.className=cl;c.appendChild(lb);STL.push({p,e:lb,on:null,top:cl==='g'})};
 (TV?[TV.g]:trAll()).filter(g=>!trFrame(g)).forEach(g=>{const P=trPieces(g),WB=new THREE.Box3();let n=0;   // Rahmen haben keine Stückelung
  P.forEach((x,k)=>{const o=x.p.o;if(!TV&&!vis(o))return;const B=localBox(o,true);if(!B)return;n++;const sz=B.getSize(new THREE.Vector3()),sc=new THREE.Vector3().setFromMatrixScale(o.matrixWorld),S=[sc.x||1,sc.y||1,sc.z||1],e=.04,ctr=B.getCenter(new THREE.Vector3());
   WB.union(B.clone().applyMatrix4(o.matrixWorld));
   const geo=new THREE.BoxGeometry(sz.x+e/S[0],sz.y+e/S[1],sz.z+e/S[2]),m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:col[k%2],transparent:true,opacity:.4,depthWrite:false}));
   m.matrixAutoUpdate=false;m.matrix.copy(o.matrixWorld).multiply(mt.makeTranslation(ctr.x,ctr.y,ctr.z));m.renderOrder=5;G.add(m);
   /* Stoß: dünne Scheibe quer zur Traverse an beiden Enden des Stücks */
   const a=[sz.x,sz.y,sz.z],ax=a.indexOf(Math.max(...a)),d=a.map((v,q)=>q===ax?.02/S[q]:v+.09/S[q]);
   [B.min.getComponent(ax),B.max.getComponent(ax)].forEach(pv=>{const q=ctr.clone();q.setComponent(ax,pv);const j=new THREE.Mesh(new THREE.BoxGeometry(d[0],d[1],d[2]),jm);j.matrixAutoUpdate=false;j.matrix.copy(o.matrixWorld).multiply(mt.makeTranslation(q.x,q.y,q.z));j.renderOrder=6;G.add(j)});
   if(P.length>1)lab(lm(x.len)+' m',k%2?'o':'',x.p.c.clone())});
  if(n&&!WB.isEmpty()){const m=g.o0.clone().addScaledVector(g.d,g.len/2);if(!g.vert)m.z=WB.max.z+.08;else m.x=WB.max.x+.1;lab(lm(g.len)+' m'+(P.length>1?' · '+P.length+' Stücke':''),'g',m)}});
 Sc.add(G);dirty=true}
/* Beschriftungen nachführen; überdecken sich zwei, bleibt die der Kamera nähere stehen (Gesamtlängen vor Stücklängen) */
function stkLbl(){if(!STL.length||!Cam)return;const cv=$('#c'),w=cv.clientWidth,h=cv.clientHeight,v=new THREE.Vector3(),R=[];
 for(const l of STL){v.copy(l.p).project(Cam);l.vis=v.z>-1&&v.z<1&&Math.abs(v.x)<1.05&&Math.abs(v.y)<1.05;l.sx=(v.x+1)/2*w;l.sy=(1-v.y)/2*h;l.sz=v.z;if(l.vis&&!l.w){l.e.style.display='';l.w=l.e.offsetWidth||60;l.h=l.e.offsetHeight||16}}
 STL.slice().sort((a,b)=>(b.top-a.top)||a.sz-b.sz).forEach(l=>{let on=l.vis;if(on){const x0=l.sx-l.w/2,y0=l.sy-(l.top?l.h:l.h/2),r=[x0-2,y0-2,x0+l.w+2,y0+l.h+2];if(R.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]))on=false;else R.push(r)}
  if(on)l.e.style.transform='translate('+l.sx.toFixed(1)+'px,'+l.sy.toFixed(1)+'px) translate(-50%,'+(l.top?'-100%':'-50%')+')';if(on!==l.on){l.on=on;l.e.style.display=on?'':'none'}})}
function setStk(on){stkOn=!!on;$('#stkb').classList.toggle('act',stkOn);if(stkOn)stkBuild();else{stkClear();dirty=true}}
$('#stkb').onclick=()=>{if(!fx.length||!world)return;if(!stkOn&&!trs().G.some(g=>g.pcs.length)){toast('In dieser MVR wurden keine Traversen erkannt.');return}setStk(!stkOn);if(stkOn){const n=(TV?[TV.g]:trAll()).reduce((q,g)=>q+trTruss(trPieces(g)).length,0);toast(n+' Traversenstück'+(n===1?'':'e')+' eingefärbt – abwechselnd orange und blau, Länge steht daran.')}};
/* --- 3D je Traverse: die normale 3D-Ansicht wandert in das Traversen-Fenster, dort ist nur diese Traverse (und wahlweise ihre Lampen) zu sehen --- */
function trvOpen(gi){const L=trAll();if(!L[gi]||!R)return;if(AR)try{areaEnd()}catch(e){}if(measOn)try{setMeas(false)}catch(e){}tzEnd();if(multi)setMulti(false);closePanel();
 if(!TV){const v=$('#view');TV={home:v.parentNode,next:v.nextSibling,cam:[Cam.position.clone(),Ctl.target.clone(),lastAll,curPre],hid:[]};$('#trdv').appendChild(v);document.body.classList.add('trdo');$('#trd').hidden=false}
 TV.i=gi;TV.g=L[gi];trvVis();trvInfo();lastAll=true;setCam('start')}
function trvVis(){const g=TV.g,ids=new Set(TVL?g.lamps.map(f=>f.i):[]);pxDirty();TV.hid.forEach(o=>{o.visible=true});TV.hid=[];
 fx.forEach(f=>{f.g.visible=ids.has(f.i)});for(const n in SM)SM[n].forEach(m=>{m.visible=false});
 (function rec(o){if(o.userData.fid!==undefined)return;if((o.isLine||o.isPoints)&&o.visible){o.visible=false;TV.hid.push(o)}o.children.forEach(rec)})(world);
 g.pcs.forEach(p=>(function rec(x){if(x!==p.o&&(x.userData.fid!==undefined||x.userData.el))return;if(x.isMesh||x.isLine||x.isPoints)x.visible=true;x.children.forEach(rec)})(p.o));
 if(sel!=null&&fx[sel]&&!fx[sel].g.visible)mark3d(null);markSel([]);if(stkOn)stkBuild();mkLabels();dirty=true}
/* nur = true: Bezugspunkt-Feld stehen lassen (es wird gerade darin getippt) */
function trvInfo(nur){if(!TV)return;if(!nur)refBox();const L=trAll(),g=TV.g,P=trPieces(g),T=trs(),ty=[...new Set(P.map(x=>x.ty).filter(Boolean))];$('#trdt').textContent=g.label;
 const fr=trFrame(g);$('#trds').textContent=(TV.i+1)+' / '+L.length+' · '+(fr?'kein Traversenteil':lm(g.len)+' m · '+P.length+' Stück'+(P.length===1?'':'e'))+' · '+g.lamps.length+' Lampe'+(g.lamps.length===1?'':'n')+(carTxt(g)?' · '+carTxt(g):'');$('#trdl').checked=TVL;$('#trdp').disabled=$('#trdn').disabled=L.length<2;
 const z=g.vert?'von unten nach oben':g.quer?'von links nach rechts':'von oben nach unten';
 $('#trdc').innerHTML=(fr?'<h4>Kein Traversenteil</h4><p class="tm">Dieses Teil (z. B. Beleuchtungsleiter, Bühne, Treppe) ist keine Traverse und zählt nicht zur Stückelung. Lampen-Abstände unten in m ab dem Bezugspunkt.</p><canvas width="1024" height="34"></canvas>'
  :'<h4>Stückelung</h4><p class="tsum">'+esc(trSumTxt(trSum(P)))+'</p>'+(ty.length===1?'<p class="tm">Typ: '+esc(ty[0])+'</p>':'')+'<canvas width="1024" height="34"></canvas><p class="tm">Reihenfolge '+z+', Angaben in m ab dem Bezugspunkt:</p><ol>'+P.map((x,k)=>'<li><i'+(k%2?' class="o"':'')+'></i><b>'+lm(x.len)+' m</b><span>'+lm(x.t0-g.ref)+' bis '+lm(x.t1-g.ref)+(ty.length>1&&x.ty?' · '+esc(x.ty):'')+'</span></li>').join('')+'</ol>')
  +'<h4>Lampen an dieser Traverse</h4>'+(g.lamps.some(sysOn)?'<table><tbody>'+g.lamps.filter(sysOn).map(f=>{const r=T.of.get(f.i);return'<tr data-i="'+f.i+'"><td class="fid" style="--c:'+esc(f.col)+'"><b style="color:'+esc(f.col)+'">'+esc(fidT(f)||'–')+'</b></td><td>'+(f.u?f.u+'.'+f.a:'–')+'</td><td>'+esc(tpTxt(Object.assign({},r,{g})))+'</td>'+(plugAny()?'<td><b>'+esc(plug(f)||'–')+'</b></td>':'')+'<td>'+esc(f.name)+'</td></tr>'}).join('')+'</tbody></table>':'<p class="tm">Keine Lampen erkannt.</p>');
 trBar($('#trdi canvas'),g)}
$('#trdi').addEventListener('click',e=>{const r=e.target.closest('tr[data-i]');if(!r)return;const i=+r.dataset.i;if(!fx[i]||!fx[i].g.visible){toast('Lampen sind ausgeblendet – „Lampen zeigen“ einschalten.');return}select(i,'nav');panel(i)});
function trvClose(quiet){if(!TV)return;const t=TV;TV=null;closePanel();t.hid.forEach(o=>{o.visible=true});const v=$('#view');t.home.insertBefore(v,t.next&&t.next.parentNode===t.home?t.next:null);document.body.classList.remove('trdo');$('#trd').hidden=true;
 if(quiet||!world)return;pxDirty();fx.forEach(f=>{f.g.visible=shownB(f)});for(const n in SM){const on=!FL.lay.has(n);SM[n].forEach(m=>{m.visible=on})}
 fit(t.cam[2],t.cam[3]);cancelAnimationFrame(fly);Cam.position.copy(t.cam[0]);Ctl.target.copy(t.cam[1]);Cam.lookAt(Ctl.target);Ctl.update();if(stkOn)stkBuild();mkLabels();markSel();dirty=true}
{let ni=false;try{ni=localStorage.getItem('mvr-trdni')==='1'}catch(e){}const ap=()=>{document.body.classList.toggle('trdni',ni);$('#trdlist').textContent=ni?'Liste einblenden':'Liste ausblenden'};ap();$('#trdlist').onclick=()=>{ni=!ni;try{localStorage.setItem('mvr-trdni',ni?'1':'0')}catch(e){}ap()}}
$('#trdx').onclick=()=>trvClose();$('#trdp').onclick=()=>{const n=trAll().length;trvOpen((TV.i+n-1)%n)};$('#trdn').onclick=()=>{const n=trAll().length;trvOpen((TV.i+1)%n)};
$('#trdl').onchange=()=>{TVL=$('#trdl').checked;try{localStorage.setItem('mvr-trvl',TVL?'1':'0')}catch(e){}if(TV){if(!TVL)closePanel();trvVis()}};
addEventListener('keydown',e=>{if(e.key!=='Escape'||!TV)return;if(document.querySelector('#cfd:not([hidden]),#nmd:not([hidden]),#pvd:not([hidden]),#menu:not([hidden]),#edd:not([hidden]),#std:not([hidden]),#skd:not([hidden])')||!$('#det3').hidden)return;trvClose()},true);
/* --- Stückelung als PDF: je Traverse „3× 4,00 m, 2× 1,00 m“, dazu der Gesamtbedarf --- */
/* Unplausible Strecken – nur ohne Lampen (mit Lampen ist es sicher eine Traverse): Rigging-Name, untypischer Querschnitt, Einzelstück > 6 m. Leer = plausibel */
const TRNO=/kettenzug|hoist|motor|chain|bridle|anschlag|haken|hook|seil|rope|sling|sch[äa]kel|shackle/i,skCm=v=>v<.01?'<1':Math.round(v*100),skNm=g=>g.label.replace(/\s*\(ohne Lampen\)/i,'').replace(/\s*\d+\b/g,'').trim()||'Traverse';
function trOdd(g){if(g._odd!==undefined)return g._odd;let r='';if(!g.lamps.length)for(const x of trTruss(trPieces(g))){const o=x.p.o,el=o.userData.el,n=el.getAttribute('name')||'';
  if(trovOf(fileName)[trovId(el)]===1)continue;if(TRNO.test(n)){r='Name „'+n+'“ – eher Rigging als Traverse';break}if(el.tagName==='Truss'||TRX.test(n))continue;const d=pDims(o);if(!d)continue;
  if(d[1]<.15){r='Querschnitt nur '+skCm(d[1])+' × '+skCm(d[2])+' cm – eher Rohr oder Deko';break}if(d[1]>.8){r='Querschnitt '+skCm(d[1])+' × '+skCm(d[2])+' cm – sehr breit';break}
  if(d[2]<.6*d[1]){r='flacher Querschnitt '+skCm(d[1])+' × '+skCm(d[2])+' cm';break}if(x.len>6.05){r='Einzelstück '+lm(x.len)+' m – länger als übliche Traversenteile';break}}
 return g._odd=r}
const stkSel=()=>trAll().filter(g=>!trFrame(g)&&(!trOdd(g)||g._inc));   // fürs PDF: Traversen; unplausible nur, wenn im Dialog angehakt
async function stkPdf(pv,L0,nm0){const L=L0||stkSel(); /* Teile, die keine Traverse sind (Leiter, Bühne …), stehen nur im Reiter, nicht im Stückelungs-PDF */if(!L.length){toast('In dieser MVR wurden keine Traversen erkannt.');return}const bm=baseMsg,bs=[$('#trpdf'),$('#trpv'),$('#skgo'),$('#skpv')];bs.forEach(b=>b.disabled=true);
 try{await wpStep('Lade PDF-Bibliothek …',5);await pdfLibs();await wpStep('Erstelle Stückelung …',30);
  const{jsPDF}=window.jspdf,d=new jsPDF({orientation:'portrait',unit:'mm',format:'a4'}),W=d.internal.pageSize.getWidth(),H=d.internal.pageSize.getHeight(),nm=nm0?safeName(nm0).replace(/\.pdf$/i,''):safeName(fileName||'MVR')+'_Stueckelung',all=[];L.forEach(g=>all.push(...trTruss(trPieces(g))));const S=trSum(all),tot=all.reduce((n,x)=>n+x.len,0);
  pdfLogo(d,W-12,5.5,11);d.setFont('helvetica','bold');d.setTextColor(20);{let tt=pdfT('Traversen-Stückelung - '+safeName(fileName||'MVR')),sz=16;const mw=W-24-74;d.setFontSize(sz);while(sz>10&&d.getTextWidth(tt)>mw)d.setFontSize(--sz);if(d.getTextWidth(tt)>mw){while(tt.length>4&&d.getTextWidth(tt+'...')>mw)tt=tt.slice(0,-1);tt+='...'}d.text(tt,12,13)}
  d.setFont('helvetica','normal');d.setFontSize(9);d.setTextColor(90);d.text(pdfT(L.length+' Traversen · '+all.length+' Stücke · '+lm(tot)+' m gesamt · Reihenfolge: quer von links, längs von oben, Türme von unten'),12,19);
  const ts={fontSize:9,cellPadding:1.8,lineColor:[210,214,220],lineWidth:.1,overflow:'linebreak',textColor:30},hs={fillColor:[24,30,39],textColor:255},mg={top:14,left:12,right:12,bottom:14};
  await wpStep('Erstelle Tabelle ('+L.length+' Traversen) …',50);
  d.autoTable({head:[['Traverse','Länge','Stückelung','Reihenfolge der Stücke (m)','Lampen'].map(pdfT)],body:L.map(g=>{const P=trPieces(g);return trFrame(g)?[pdfT(g.label),'–',pdfT(frTxt(g)),'–',String(g.lamps.length)]:[pdfT(g.label),lm(g.len)+' m',pdfT(trSumTxt(trSum(P))),trTruss(P).map(x=>lm(x.len)).join(' + '),String(g.lamps.length)]}),startY:23,margin:mg,theme:'grid',styles:ts,headStyles:hs,columnStyles:{0:{fontStyle:'bold',cellWidth:42},1:{cellWidth:18},2:{fontStyle:'bold',textColor:[20,90,205]},4:{cellWidth:18,halign:'right'}}});
  {const hy=S.some(e=>e.ty),cut=r=>hy?r:r.filter((_,k)=>k!==1),B=1;d.autoTable({head:[cut(['Gesamtbedarf','Typ','Anzahl','Meter']).map(pdfT)],body:S.map(e=>cut([lm(e.len)+' m',pdfT(e.ty||'–'),e.n+'×',lm(e.n*e.len)+' m'])).concat([cut([{content:'Summe',styles:{fontStyle:'bold'}},'',{content:all.length+'×',styles:{fontStyle:'bold'}},{content:lm(tot)+' m',styles:{fontStyle:'bold'}}])]),startY:d.lastAutoTable.finalY+8,margin:mg,theme:'grid',styles:ts,headStyles:hs,columnStyles:hy?{0:{fontStyle:'bold',cellWidth:30},2:{cellWidth:20,halign:'right'},3:{cellWidth:24,halign:'right'}}:{0:{fontStyle:'bold',cellWidth:40},1:{cellWidth:24,halign:'right'},2:{cellWidth:28,halign:'right'}},tableWidth:hy?'auto':100})}
  d.setFontSize(7.5);d.setTextColor(120);d.text(pdfT('Längen genau aus der 3D-Geometrie der Traversenstücke in der MVR (ohne Rundung, Angabe auf den Millimeter).'),12,Math.min(H-10,d.lastAutoTable.finalY+6));
  const n=d.internal.getNumberOfPages();for(let i=1;i<=n;i++){d.setPage(i);d.setFontSize(8);d.setTextColor(120);d.text('Seite '+i+' / '+n,W-12,H-6,{align:'right'})}
  await pdfOut(d,nm+'.pdf',pv,'Vorschau · Traversen-Stückelung',()=>toast('Stückelung als PDF gespeichert ('+n+' Seite'+(n>1?'n':'')+').'));if(bm)status(bm.t,null,bm.err)}
 catch(e){status('Stückelung nicht möglich: '+(e.message||e),null,true)}finally{wpEnd();bs.forEach(b=>b.disabled=false)}}
/* Dialog vor dem PDF: Dateiname, Überblick, Rückfrage zu unplausiblen Strecken (gleichartige zusammengefasst), Vorschau */
let SKQ=[];
function skUpd(){const L=stkSel(),all=[];L.forEach(g=>all.push(...trTruss(trPieces(g))));const tot=all.reduce((n,x)=>n+x.len,0),q=SKQ.reduce((n,r)=>n+(r.G[0]._inc?r.G.length:0),0);
 $('#sks').textContent=L.length?L.length+' Traverse'+(L.length>1?'n':'')+' · '+all.length+' Stücke · '+lm(tot)+' m gesamt'+(q?' (davon '+q+' aus der Rückfrage)':''):'Keine Traverse ausgewählt.';$('#skgo').disabled=$('#skpv').disabled=!L.length}
function stkOpen(){const A=trAll().filter(g=>!trFrame(g));if(!A.length){toast('In dieser MVR wurden keine Traversen erkannt.');return}
 const m=new Map();A.forEach(g=>{const r=trOdd(g);if(!r)return;const P=trTruss(trPieces(g)),k=skNm(g)+'|'+r+'|'+P.map(x=>lm(x.len)).join('+');if(!m.has(k))m.set(k,{n:skNm(g),r,P,G:[]});m.get(k).G.push(g)});SKQ=[...m.values()];
 $('#sknm').value=safeName(fileName||'MVR')+'_Stueckelung';$('#skq').hidden=!SKQ.length;
 {const n=SKQ.reduce((k,r)=>k+r.G.length,0);$('#skqh').innerHTML=SKQ.length?'<b>⚠ '+n+' Strecke'+(n>1?'n':'')+' ohne Lampen mit unplausiblen Maßen</b>Alle anderen Traversen sind schon dabei. Diese hier sind erst einmal <u>nicht</u> in der Stückelung – nur anhaken, wenn es doch Traversen sind. '+(PC?'Anklicken':'Antippen')+' des Textes zeigt sie in 3D.':''}
 $('#skl').innerHTML=SKQ.map((r,i)=>'<div class="skr"><input type="checkbox" data-i="'+i+'"'+(r.G[0]._inc?' checked':'')+' aria-label="mit in die Stückelung"><button type="button" class="skb" data-i="'+i+'"><b>'+r.G.length+'× '+esc(r.n)+'</b><em>'+esc(trSumTxt(trSum(r.P)))+' · '+esc(r.r)+'</em></button></div>').join('');
 skUpd();$('#skd').hidden=false}
$('#skl').onchange=e=>{const r=SKQ[+e.target.dataset.i];if(r)r.G.forEach(g=>g._inc=e.target.checked);skUpd()};
$('#skl').onclick=e=>{const b=e.target.closest('.skb');if(!b)return;const r=SKQ[+b.dataset.i];if(!r)return;const i=trAll().indexOf(r.G[0]);if(i<0)return;$('#skd').hidden=true;trvOpen(i);toast('Zurück zur Stückelung: „Stückelung (PDF)“ erneut antippen.')};
$('#ska').onclick=()=>{SKQ.forEach(r=>r.G.forEach(g=>g._inc=true));$('#skl').querySelectorAll('input').forEach(c=>c.checked=true);skUpd()};
$('#skn').onclick=()=>{SKQ.forEach(r=>r.G.forEach(g=>g._inc=false));$('#skl').querySelectorAll('input').forEach(c=>c.checked=false);skUpd()};
$('#skx').onclick=$('#skcc').onclick=()=>{$('#skd').hidden=true};$('#skd').onclick=e=>{if(e.target.id==='skd')$('#skd').hidden=true};
$('#skgo').onclick=async()=>{await stkPdf(false,null,$('#sknm').value.trim());$('#skd').hidden=true};$('#skpv').onclick=()=>stkPdf(true,null,$('#sknm').value.trim());
$('#trpdf').onclick=stkOpen;new MutationObserver(upPnav).observe($('#det3'),{attributes:true,attributeFilter:['hidden']});$('#trpv').onclick=()=>trAll().some(g=>!trFrame(g)&&trOdd(g))?stkOpen():stkPdf(true);
addEventListener('error',e=>{if(/ResizeObserver/.test(e.message||''))return;status('Unerwarteter Fehler: '+(e.message||'unbekannt'),null,true)});
addEventListener('unhandledrejection',e=>status('Fehler: '+((e.reason&&e.reason.message)||e.reason||'unbekannt'),null,true));
document.addEventListener('visibilitychange',()=>{dirty=true});
$('#c').addEventListener('webglcontextlost',e=>{e.preventDefault();status('Die 3D-Grafik wurde vom Gerät angehalten. Seite neu laden, falls die Ansicht schwarz bleibt.',null,true)});
$('#c').addEventListener('webglcontextrestored',()=>{dirty=true});
// Programmstart: vorgemerkte Schritte in Reihenfolge ausführen (siehe beimStart in 01-grundlagen-dateien.js)
STARTQ.splice(0).forEach(f=>{try{f()}catch(e){console.error('Start:',e)}});
