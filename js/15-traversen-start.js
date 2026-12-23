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
function trAll(){const T=trs();if(T._all)return T._all;const L=T.ord.map(k=>T.G[k]),rest=restLabels(T.G);rest.forEach(g=>L.push(g));
 return T._all=L}
/* Traversen ohne Lampen sortieren und benennen */
function restLabels(G){const rest=G.filter(g=>!g.lamps.length&&g.pcs.length).sort((a,b)=>(a.vert-b.vert)||lageCmp(a.o0,b.o0)),base=g=>g.en&&!/^(geometrie|geometry|truss|traverse)$/i.test(g.en)?g.en:g.vert?'Turm':'Traverse',cnt={},k={};
 rest.forEach(g=>{cnt[base(g)]=(cnt[base(g)]||0)+1});rest.forEach(g=>{const b=base(g);k[b]=(k[b]||0)+1;g.label=b+(cnt[b]>1?' '+k[b]:'')+' (ohne Lampen)'});return rest}
/* Nicht-Traversen (Beleuchtungsleiter u. ä.) nicht „Turm“ nennen, sondern nach ihrem Namen in der MVR. Wird von trussMap (13) direkt nach der
   Erkennung aufgerufen, damit Patch-Tabelle, Etiketten, Pläne und Liste dieselbe Bezeichnung zeigen. Ändert nur die Bezeichnung, nie die Zuordnung. */
function trFrameLabels(G,ord){try{const F=ord.map(k=>G[k]).filter(g=>g.lamps.length&&trFrame(g)),fb=g=>g.en&&!/^(geometrie|geometry|truss|traverse)$/i.test(g.en)?g.en:'Gestell',fc={},fk={};
 F.forEach(g=>{fc[fb(g)]=(fc[fb(g)]||0)+1});F.forEach(g=>{const b=fb(g);fk[b]=(fk[b]||0)+1;g.label=b+(fc[b]>1?' '+fk[b]:'')})}catch(e){console.error('Gestell-Namen:',e)}}
/* Farbe je Stücklänge (und Typ), überall gleich: Reiter, Traversen-Fenster, Stückelungs-PDF, Traversen-Blatt. Erst die sicheren Traversen, damit das PDF die ersten Farben bekommt. */
const STKPAL=[[255,209,153],[173,208,245],[182,226,184],[245,184,196],[214,196,240],[250,232,140],[168,226,222],[222,206,186],[205,212,220],[200,230,130],[240,170,140],[150,190,190]],stkKey=x=>x.ty+'|'+x.len.toFixed(3),
 stkMap=L=>new Map(trSum(L.flatMap(g=>trTruss(trPieces(g)))).map((e,i)=>[stkKey(e),STKPAL[i]||[255,255,255]])),stkCss=c=>'rgb('+(c||[255,255,255]).join(',')+')';
function stkCI(){const T=trs();if(T._ci)return T._ci;const A=trAll().filter(g=>!trFrame(g)),S=[...trSum(A.filter(g=>!trOdd(g)).flatMap(trPieces)),...trSum(A.filter(trOdd).flatMap(trPieces))],M=new Map();S.forEach(e=>{const k=stkKey(e);if(!M.has(k))M.set(k,STKPAL[M.size]||[255,255,255])});return T._ci=M}
function trBar(c,g){const CI=stkCI();const dp=Math.min(devicePixelRatio||1,2);if(c.clientWidth){c.width=Math.round(c.clientWidth*dp);c.height=Math.round(c.clientHeight*dp)}const x=c.getContext('2d'),W=c.width,H=c.height,P=trPieces(g),sc=W/Math.max(.01,g.len);x.fillStyle=cssv('--cell');x.fillRect(0,0,W,H);
 if(trFrame(g)){x.fillStyle='#8a94a6';x.fillRect(0,0,W,H);x.fillStyle='#111';x.font='bold '+Math.round(H*.48)+'px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('kein Traversenteil',W/2,H/2)}else
 P.forEach((p,k)=>{const a=Math.max(0,p.t0*sc),b=Math.min(W,p.t1*sc);x.fillStyle=stkCss(CI.get(stkKey(p)));x.fillRect(a,0,Math.max(1,b-a),H);x.fillStyle='#111';x.fillRect(a,0,2,H);if(b-a>40*dp){x.font='bold '+Math.round(H*.48)+'px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(lm(p.len),(a+b)/2,H/2)}});
 const T=trs();g.lamps.forEach(f=>{const r=T.of.get(f.i);if(!r)return;const px=(r.s+g.ref)*sc;x.fillStyle=f.col;x.beginPath();x.moveTo(px-5*dp,H);x.lineTo(px+5*dp,H);x.lineTo(px,H-8*dp);x.closePath();x.fill()})}
/* „zusammen …“ nur, wenn gleiche Stücke in der Baufolge getrennt stehen */
function trZus(g){if(trFrame(g))return'';const S=trSum(trPieces(g)),n=stkRun(stkSeq(g).filter(x=>!x.gap)).split(' + ').length;return n>S.length?'<div class="tm">zusammen '+esc(trSumTxt(S))+'</div>':''}
function showTrv(){const box=$('#trvl');if(!fx.length||!world){box.innerHTML='';$('#trvs').textContent='';return}const L=trAll();let np=0;L.forEach(g=>{np+=trTruss(trPieces(g)).length});
 $('#trvs').textContent=L.length?L.length+' Traverse'+(L.length===1?'':'n')+' · '+np+' Stück'+(np===1?'':'e'):'Keine Traversen erkannt.';$('#trpdf').disabled=$('#trpv').disabled=!L.length;
 box.innerHTML=L.map((g,k)=>SYSA&&!g.lamps.some(sysOn)?'':'<div class="uc tc" data-g="'+k+'"><div class="uh"><b>'+esc(g.label)+'</b><span>'+(trFrame(g)?'':lm(g.len)+' m · ')+g.lamps.filter(sysOn).length+' Lampe'+(g.lamps.filter(sysOn).length===1?'':'n')+'</span><button class="btn" data-g="'+k+'" type="button">3D ⤢</button></div><canvas width="1024" height="28" data-k="'+k+'"></canvas><div class="ud"><b>'+esc(trFrame(g)?frTxt(g):stkRun(stkSeq(g)))+'</b>'+trZus(g)+(g.vert&&!trFrame(g)?' · senkrecht (Turm)':'')+ansKurz(g)+'</div>'+(!trFrame(g)&&trOdd(g)?'<div class="trw">⚠ Prüfen: '+esc(trOdd(g))+'. Kommt nur in die Stückelung, wenn du es dort anhakst.</div>':'')+'</div>').join('')||'<div class="empty">In dieser MVR wurden keine Traversen erkannt.</div>';
 box.querySelectorAll('canvas').forEach(c=>trBar(c,L[+c.dataset.k]))}
$('#trvl').addEventListener('click',e=>{const c=e.target.closest('[data-g]');if(c)trvOpen(+c.dataset.g)});
function trTab(){const b=document.body;document.querySelectorAll('[data-t=truss],[data-rp=truss]').forEach(x=>x.hidden=!trTabOn);if(!trTabOn){if(b.dataset.max==='trv')applyMax('');if(b.dataset.tab==='truss')setTab('patch');if(b.dataset.rp==='truss'){b.dataset.rp='patch';layout()}}seg($('#tabs'));seg($('#rseg'))}
$('#mtrt').onclick=()=>{trTabOn=!trTabOn;try{localStorage.setItem('mvr-trtab',trTabOn?'1':'0')}catch(e){}trTab();if(trTabOn){setTab('truss');toast('Reiter „Traversen“ ist eingeblendet.')}};trTab();
/* --- Stückelung im 3D: jedes Stück abwechselnd orange/blau eingefärbt, Länge daran --- */
function stkClear(){if(STKG){if(Sc)Sc.remove(STKG);STKG.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()})}STKG=null;STL=[];const c=$('#stl3');c.innerHTML='';c.hidden=true}
/* je Stück: abwechselnd orange/blau, an jedem Stoß und an den Enden eine rote Scheibe; mittig über jeder Traverse ihre Gesamtlänge.
   Besteht eine Traverse aus mehreren Stücken, steht zusätzlich an jedem Stück dessen Länge. */
function stkBuild(){stkClear();if(!stkOn||!world||!Sc)return;const T=trs();wUpd();const G=new THREE.Group(),c=$('#stl3');G.userData.v=WU.v;G.userData.T=T;STKG=G;c.hidden=false;
 const vis=o=>{for(let x=o;x;x=x.parent){if(x===world)return true;if(!x.visible)return false}return true},col=STKF().map(c=>parseInt(c.slice(1),16)),mt=new THREE.Matrix4(),jm=new THREE.MeshBasicMaterial({color:0xff2d2d}),lab=(t,cl,p)=>{const lb=document.createElement('b');lb.textContent=t;if(cl)lb.className=cl;c.appendChild(lb);STL.push({p,e:lb,on:null,top:cl==='g'})};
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
 const neu=!TV.g,k=neu?'start':(document.querySelector('#cams [data-c].on')||{dataset:{c:'start'}}).dataset.c;   // beim Durchsteppen bleibt die gewählte Ansicht
 TV.i=gi;TV.g=L[gi];if(neu)trUp(false);trvVis();trvInfo();lastAll=true;setCam(k)}
/* „Start“ für eine einzelne Traverse: quer zu ihrer Länge aus Publikumsrichtung, leicht schräg von oben – nie der Länge nach (dann verdeckt das vordere Ende alles).
   Im Hochformat stärker gedreht, damit lange Traversen nicht nur ein dünner Strich sind. */
function trvBlick(){const g=TV.g,hoch=Cam.aspect<.9;if(g.vert)return[.35,.3];let a=Math.atan2(g.d.y,g.d.x);if(Math.cos(a)<-1e-3)a+=Math.PI;return[a+(hoch?.6:.25),hoch?.5:.4]}
/* Liste mit FIDs und Maßen als Blatt von unten: unten bleibt nur die Griffzeile, das 3D hat den ganzen Platz. Hochziehen, antippen oder darauf scrollen
   schiebt sie ganz herein; Griff oder Listenanfang nach unten ziehen, Zurück und Esc schieben sie wieder weg. */
function trUp(on){document.body.classList.toggle('trup',on);$('#trsh').style.transform='';$('#trdi').inert=!on;$('#trgr').setAttribute('aria-expanded',on);$('#trga').textContent=on?'▼ zurück zum 3D':'▲ FIDs und Maße';if(!on)$('#trdi').scrollTop=0}
function trZu(){if(document.body.classList.contains('trup'))trUp(false);else trvClose()}
{const sh=$('#trsh'),gr=$('#trgr'),li=$('#trdi'),up=()=>document.body.classList.contains('trup');let P=null;
 const los=(y,t)=>{P={y,y0:y,ly:y,t,lt:t,v:0,h:sh.offsetHeight-gr.offsetHeight,b:up()?0:sh.offsetHeight-gr.offsetHeight};sh.style.transition='none'},
 zieh=(y,t)=>{if(t>P.lt)P.v=(y-P.ly)/(t-P.lt);P.ly=y;P.lt=t;sh.style.transform='translateY('+Math.max(0,Math.min(P.h,P.b+y-P.y0))+'px)'},
 ende=()=>{const d=P.ly-P.y0,v=P.v,war=up();P=null;sh.style.transition='';if(Math.abs(d)<6)return false;trUp(Math.abs(v)>.35?v<0:war?d<sh.offsetHeight*.2:d<-sh.offsetHeight*.15);return true};
 gr.addEventListener('pointerdown',e=>{if(e.button)return;los(e.clientY,e.timeStamp);try{gr.setPointerCapture(e.pointerId)}catch(x){}});
 gr.addEventListener('pointermove',e=>{if(P)zieh(e.clientY,e.timeStamp)});
 gr.addEventListener('pointerup',()=>{if(P&&!ende())trUp(!up())});gr.addEventListener('pointercancel',()=>{if(P){P=null;sh.style.transition='';trUp(up())}});
 gr.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();trUp(!up())}});
 let rad=0;gr.addEventListener('wheel',e=>{e.preventDefault();if(e.timeStamp-rad>400&&(e.deltaY>0)!==up()){rad=e.timeStamp;trUp(e.deltaY>0)}},{passive:false});
 li.addEventListener('wheel',e=>{const r=e.timeStamp-rad;rad=e.timeStamp;if(e.deltaY<0&&li.scrollTop<=0&&r>400)trUp(false)},{passive:true});
 /* in der Liste: am Anfang nach unten ziehen schiebt sie weg, sonst scrollt sie normal */
 let y0=null;li.addEventListener('touchstart',e=>{y0=e.touches.length===1&&li.scrollTop<=0&&!e.target.closest('input')?e.touches[0].clientY:null},{passive:true});
 li.addEventListener('touchmove',e=>{if(P){e.preventDefault();zieh(e.touches[0].clientY,e.timeStamp);return}if(y0==null)return;const d=e.touches[0].clientY-y0;if(d<-4)y0=null;else if(d>8&&e.cancelable){e.preventDefault();los(e.touches[0].clientY,e.timeStamp)}},{passive:false});
 ['touchend','touchcancel'].forEach(n=>li.addEventListener(n,()=>{y0=null;if(P&&!ende())trUp(true)}));
 $('#trdrf').onclick=()=>$('#trrf').scrollIntoView({block:'start',behavior:'smooth'})}
function trvVis(){const g=TV.g,ids=new Set(TVL?g.lamps.map(f=>f.i):[]);pxDirty();TV.hid.forEach(o=>{o.visible=true});TV.hid=[];
 fx.forEach(f=>{f.g.visible=ids.has(f.i)});for(const n in SM)SM[n].forEach(m=>{m.visible=false});
 (function rec(o){if(o.userData.fid!==undefined)return;if((o.isLine||o.isPoints)&&o.visible){o.visible=false;TV.hid.push(o)}o.children.forEach(rec)})(world);
 g.pcs.forEach(p=>(function rec(x){if(x!==p.o&&(x.userData.fid!==undefined||x.userData.el))return;if(x.isMesh||x.isLine||x.isPoints)x.visible=true;x.children.forEach(rec)})(p.o));
 if(sel!=null&&fx[sel]&&!fx[sel].g.visible)mark3d(null);markSel([]);if(stkOn)stkBuild();mkLabels();dirty=true}
/* nur = true: Bezugspunkt-Feld stehen lassen (es wird gerade darin getippt) */
function trvInfo(nur){if(!TV)return;if(!nur)refBox();const L=trAll(),g=TV.g,P=trPieces(g),T=trs(),ty=[...new Set(P.map(x=>x.ty).filter(Boolean))];$('#trdt').textContent=g.label;
 const fr=trFrame(g);$('#trds').textContent=(TV.i+1)+' / '+L.length+' · '+(fr?'kein Traversenteil':lm(g.len)+' m · '+P.length+' Stück'+(P.length===1?'':'e'))+' · '+g.lamps.length+' Lampe'+(g.lamps.length===1?'':'n')+(carTxt(g)?' · '+carTxt(g):'');$('#trdl').checked=TVL;$('#trgt').textContent=g.lamps.filter(sysOn).length+' Lampe'+(g.lamps.filter(sysOn).length===1?'':'n');$('#trdrf').hidden=!!g.vert;$('#trdp').disabled=$('#trdn').disabled=L.length<2;
 const z=zaehlT(g);
 $('#trdc').innerHTML='<div class="tra">'+(fr?'<h4>Kein Traversenteil</h4><p class="tm">Dieses Teil (z. B. Beleuchtungsleiter, Bühne, Treppe) ist keine Traverse und zählt nicht zur Stückelung. Lampen-Abstände unten in m ab dem Bezugspunkt.</p><canvas width="1024" height="34"></canvas>'
  :'<h4>Stückelung</h4><p class="tsum">'+esc(stkRun(stkSeq(g)))+'</p>'+trZus(g)+(ty.length===1?'<p class="tm">Typ: '+esc(ty[0])+'</p>':'')+'<canvas width="1024" height="34"></canvas><p class="tm">Reihenfolge '+z+', Angaben in m ab dem Bezugspunkt:</p><ol>'+P.map((x,k)=>'<li><i style="background:'+stkCss(stkCI().get(stkKey(x)))+'"></i><b>'+lm(x.len)+' m</b><span>'+lm(x.t0-g.ref)+' bis '+lm(x.t1-g.ref)+(ty.length>1&&x.ty?' · '+esc(x.ty):'')+'</span></li>').join('')+'</ol>')
  +ansListe(g)+'</div><div class="trl"><h4>Lampen an dieser Traverse</h4>'+(g.lamps.some(sysOn)?'<table><tbody>'+g.lamps.filter(sysOn).map(f=>{const r=T.of.get(f.i);return'<tr data-i="'+f.i+'"><td class="fid" style="--c:'+esc(f.col)+'"><b style="color:'+esc(f.col)+'">'+esc(fidT(f)||'–')+'</b></td><td>'+(f.u?f.u+'.'+f.a:'–')+'</td><td>'+esc(tpTxt(Object.assign({},r,{g})))+'</td>'+(plugAny()?'<td><b>'+esc(plug(f)||'–')+'</b></td>':'')+'<td>'+esc(f.name)+'</td></tr>'}).join('')+'</tbody></table>':'<p class="tm">Keine Lampen erkannt.</p>')+'</div>';
 trBar($('#trdi canvas'),g)}
$('#trdi').addEventListener('click',e=>{const r=e.target.closest('tr[data-i]');if(!r)return;const i=+r.dataset.i;if(!fx[i]||!fx[i].g.visible){toast('Lampen sind ausgeblendet – „Lampen zeigen“ einschalten.');return}trUp(false);select(i,'nav');panel(i)});
function trvClose(quiet){if(!TV)return;const t=TV;TV=null;closePanel();t.hid.forEach(o=>{o.visible=true});const v=$('#view');t.home.insertBefore(v,t.next&&t.next.parentNode===t.home?t.next:null);document.body.classList.remove('trdo','trup');$('#trd').hidden=true;
 if(quiet||!world)return;pxDirty();fx.forEach(f=>{f.g.visible=shownB(f)});for(const n in SM){const on=!FL.lay.has(n);SM[n].forEach(m=>{m.visible=on})}
 fit(t.cam[2],t.cam[3]);cancelAnimationFrame(fly);Cam.position.copy(t.cam[0]);Ctl.target.copy(t.cam[1]);Cam.lookAt(Ctl.target);Ctl.update();if(stkOn)stkBuild();mkLabels();markSel();dirty=true}
$('#trdx').onclick=()=>trvClose();$('#trdp').onclick=()=>{const n=trAll().length;trvOpen((TV.i+n-1)%n)};$('#trdn').onclick=()=>{const n=trAll().length;trvOpen((TV.i+1)%n)};
$('#trdl').onchange=()=>{TVL=$('#trdl').checked;try{localStorage.setItem('mvr-trvl',TVL?'1':'0')}catch(e){}if(TV){if(!TVL)closePanel();trvVis()}};
addEventListener('keydown',e=>{if(e.key!=='Escape'||!TV)return;if(document.querySelector('#cfd:not([hidden]),#nmd:not([hidden]),#pvd:not([hidden]),#menu:not([hidden]),#edd:not([hidden]),#std:not([hidden]),#skd:not([hidden])')||!$('#det3').hidden)return;e.stopImmediatePropagation();trZu()},true);
/* --- Stückelung als PDF: Liste 1 = Materialbedarf je Strecke (nur Anzahl × Länge) mit Gesamtbedarf, Liste 2 = Reihenfolge der Stücke wie gezeichnet --- */
/* Unplausible Strecken – nur ohne Lampen (mit Lampen ist es sicher eine Traverse): Rigging-Name, untypischer Querschnitt, Einzelstück > 6 m. Leer = plausibel */
const TRNO=/kettenzug|hoist|motor|chain|bridle|anschlag|haken|hook|seil|rope|sling|sch[äa]kel|shackle/i,skCm=v=>v<.01?'<1':Math.round(v*100),skNm=g=>g.label.replace(/\s*\(ohne Lampen\)/i,'').replace(/\s*\d+\b/g,'').trim()||'Traverse';
function trOdd(g){if(g._odd!==undefined)return g._odd;let r='';if(!g.lamps.length)for(const x of trTruss(trPieces(g))){const o=x.p.o,el=o.userData.el,n=el.getAttribute('name')||'';
  if(trovOf(fileName)[trovId(el)]===1)continue;if(TRNO.test(n)){r='Name „'+n+'“ – eher Rigging als Traverse';break}if(el.tagName==='Truss'||TRX.test(n))continue;const d=pDims(o);if(!d)continue;
  if(d[1]<.15){r='Querschnitt nur '+skCm(d[1])+' × '+skCm(d[2])+' cm – eher Rohr oder Deko';break}if(d[1]>.8){r='Querschnitt '+skCm(d[1])+' × '+skCm(d[2])+' cm – sehr breit';break}
  if(d[2]<.6*d[1]){r='flacher Querschnitt '+skCm(d[1])+' × '+skCm(d[2])+' cm';break}if(x.len>6.05){r='Einzelstück '+lm(x.len)+' m – länger als übliche Traversenteile';break}}
 return g._odd=r}
const stkSel=()=>trAll().filter(g=>!trFrame(g)&&(!trOdd(g)||g._inc));   // fürs PDF: Traversen; unplausible nur, wenn im Dialog angehakt
/* Balken einer Strecke: Stücke in gezeichneter Reihenfolge, Lücken ab 5 cm als eigenes Feld (gap) */
function stkSeq(g){const Q=[];let end=null;trTruss(trPieces(g)).forEach(x=>{if(end!=null&&x.t0-end>.05)Q.push({gap:true,len:snapL(x.t0-end)});Q.push(x);end=end==null?x.t1:Math.max(end,x.t1)});return Q}
/* Baufolge kurz: gleiche Stücke direkt hintereinander zusammengefasst, Reihenfolge bleibt („1× 0,50 m + 4× 3,00 m“) */
function stkRun(Q){const R=[];Q.forEach(x=>{const k=x.gap?'gap':x.ty+'|'+x.len.toFixed(3),l=R[R.length-1];if(l&&l.k===k&&!x.gap)l.n++;else R.push({k,n:1,x})});return R.map(r=>r.x.gap?'(Lücke '+lm(r.x.len)+' m)':r.n+'× '+lm(r.x.len)+' m').join(' + ')}
/* Breiten in mm: maßstäblich, aber nie schmaler als mn (sonst wäre die Länge nicht lesbar); passt es dann nicht mehr, geben die großen Stücke nach */
function stkWid(Q,sc,mw,mn){let k=sc,B;for(let i=0;i<40;i++){B=Q.map(x=>Math.max(mn,x.len*k));const t=B.reduce((n,v)=>n+v,0);if(t<=mw+.01)break;const big=B.reduce((n,v)=>n+(v>mn?v:0),0);k*=big>0?Math.max(.3,(mw-(t-big))/big):.5}return B}
/* Was ins PDF kommt: beide Listen, im Dialog einzeln abwählbar; grp = gleiche Strecken im Materialbedarf zusammenfassen */
let STKL={mat:true,seq:true,grp:true};try{STKL=Object.assign(STKL,JSON.parse(localStorage.getItem('mvr-stkl')||'{}'))}catch(e){}
async function stkPdf(pv,L0,nm0){const L=L0||stkSel(); /* Teile, die keine Traverse sind (Leiter, Bühne …), stehen nur im Reiter, nicht im Stückelungs-PDF */if(!L.length){toast('In dieser MVR wurden keine Traversen erkannt.');return}const bm=baseMsg,bs=[$('#trpdf'),$('#trpv'),$('#skgo'),$('#skpv')];bs.forEach(b=>b.disabled=true);
 try{await wpStep('Lade PDF-Bibliothek …',5);await pdfLibs();await wpStep('Erstelle Stückelung …',30);
  const{jsPDF}=window.jspdf,d=new jsPDF({orientation:'portrait',unit:'mm',format:'a4'}),X=12,W=d.internal.pageSize.getWidth(),H=d.internal.pageSize.getHeight(),CW=W-2*X,BOT=H-13,nm=nm0?safeName(nm0).replace(/\.pdf$/i,''):safeName(fileName||'MVR')+'_Stueckelung',all=[];
  L.forEach(g=>all.push(...trTruss(trPieces(g))));const S=trSum(all),tot=all.reduce((n,x)=>n+x.len,0),TY=[...new Set(all.map(x=>x.ty).filter(Boolean))],multi=new Set(all.map(x=>x.ty)).size>1;
  /* jede Länge (und Typ) hat in beiden Listen dieselbe Farbe – hell genug für schwarze Schrift, auch in Schwarzweiß lesbar */
  const key=stkKey,CI=L0?stkMap(L):stkCI();
  const f=(st,sz,c)=>{d.setFont('helvetica',st);d.setFontSize(sz);d.setTextColor(...(Array.isArray(c)?c:[c]))},fit=(t,mw)=>{t=pdfT(t);if(d.getTextWidth(t)<=mw)return t;while(t.length>1&&d.getTextWidth(t+'...')>mw)t=t.slice(0,-1);return t+'...'},ln=(y,c,w)=>{d.setDrawColor(c);d.setLineWidth(w);d.line(X,y,W-X,y)},
   nmO=g=>g.label.replace(/\s*\(ohne Lampen\)/i,''),st=n=>n+' Stück'+(n===1?'':'e'),oL=g=>g.lamps.length?'':' · ohne Lampen';
  let y=0,first=true;
  const page=(ti,sub)=>{if(!first)d.addPage();first=false;pdfLogo(d,W-X,5.5,11);f('bold',17,20);d.text(pdfT(ti),X,12.5);f('normal',9.5,90);d.text(fit(safeName(fileName||'MVR'),CW-72),X,18);d.text(fit(sub,CW),X,23);y=28};
  /* ---- Liste 1: Materialbedarf ---- */
  if(STKL.mat||!STKL.seq){await wpStep('Materialbedarf ('+L.length+' Strecken) …',45);
   const cQ=X+82,cL=X+91,cT=X+116,cM=W-X-2,RH=6.4,sub=L.length+' Strecke'+(L.length===1?'':'n')+' · '+st(all.length)+' · '+lm(tot)+' m'+(TY.length===1&&!multi?' · Typ '+TY[0]:''),head=()=>{d.setFillColor(24,30,39);d.rect(X,y,CW,7,'F');f('bold',9,255);d.text('Strecke',X+2,y+4.8);d.text(pdfT('Stück'),cQ,y+4.8,{align:'right'});d.text(pdfT('Länge'),cL,y+4.8);if(multi)d.text('Typ',cT,y+4.8);d.text(pdfT('Strecke gesamt'),cM,y+4.8,{align:'right'});y+=7},
    np=()=>{page('Materialbedarf je Strecke',sub);head()},
    /* ein Block = Name links, darunter nichts als „Anzahl × Länge“; lange Blöcke laufen auf der nächsten Seite weiter */
    block=(name,note,R,right,sum)=>{f('bold',11,20);const NL=sum?[name]:d.splitTextToSize(pdfT(name),68),h=Math.max(R.length*RH,NL.length*4.8+(note?5:1))+2.4;if(y+h>BOT&&(h<BOT-40||y+3*RH>BOT))np();let top=true;
     const lab=c=>{f('bold',sum?12:11,20);if(c)d.text(fit(name,50)+' (weiter)',X+2,y+5.4);else NL.forEach((t,i)=>d.text(fit(t,68),X+2,y+5.4+i*4.8));if(note&&!c){f('normal',8,110);d.text(fit(note,68),X+2,y+4.6+NL.length*4.8)}if(right&&!c){f('bold',sum?11:10,sum?20:70);d.text(right,cM,y+5.4,{align:'right'})}};
     if(sum){d.setFillColor(240,242,245);d.rect(X,y,CW,Math.min(h,BOT-y),'F')}
     const y0=y;lab(false);R.forEach(e=>{if(y+RH+1>BOT){np();lab(true)}d.setFillColor(...CI.get(key(e)));d.rect(cL-1.5,y+1.6,20,5,'F');f('bold',11,20);d.text(e.n+' ×',cQ,y+5.4,{align:'right'});d.text(lm(e.len)+' m',cL+17,y+5.4,{align:'right'});if(multi){f('normal',8.5,70);d.text(fit(e.ty||'ohne Typ',sum?42:cM-cT-26),cT,y+5.4)}y+=RH;top=false});
     y=Math.max(y+2.4,top||y>=y0+R.length*RH?y0+h:0);ln(y,sum?60:205,sum?.4:.2)};
   np();const GR=new Map();L.forEach((g,i)=>{const P=trTruss(trPieces(g)),R=trSum(P),k=STKL.grp===false?i:(g.vert?1:0)+'|'+lm(g.len)+'|'+R.map(e=>e.n+'x'+key(e)).join(';');if(!GR.has(k))GR.set(k,{G:[],P,R});GR.get(k).G.push(g)});
   GR.forEach(({G,P,R})=>{const g=G[0],n=G.length;block(G.map(nmO).join(', '),(n>1?n+' Strecken, je ':'')+st(P.length)+(g.vert?' · senkrecht':'')+(G.every(x=>!x.lamps.length)?oL(g):''),R,(n>1?'je ':'')+lm(g.len)+' m')});
   {const h=S.length*RH+8;if(y+h>BOT&&h<BOT-40)np();else y+=5}
   block('Gesamtbedarf',st(all.length)+' in '+L.length+' Strecke'+(L.length===1?'':'n'),S,lm(tot)+' m',true)}
  /* ---- Liste 2: Reihenfolge wie gezeichnet, alle Balken im selben Maßstab ---- */
  if(STKL.seq){await wpStep('Reihenfolge ('+L.length+' Strecken) …',65);
   const SQ=L.map(stkSeq),sc=Math.max(5,Math.min(18,CW/Math.max(.5,...SQ.map(Q=>Q.reduce((n,x)=>n+x.len,0))))),BH=9,RB=BH+7,MN=3.1,np=()=>page('Reihenfolge der Stücke','So gezeichnet, Stück für Stück. Längen in m, alle Strecken im selben Maßstab.');np();
   L.forEach((g,gi)=>{const Q=SQ[gi],E=stgEnds(g),P=Q.filter(x=>!x.gap),ch=[];{let c=null,b=0;Q.forEach(x=>{const w=Math.max(MN,x.len*sc);if(!c||b+w>CW+1){ch.push(c=[]);b=0}c.push(x);b+=w})}   /* sehr lange Strecken laufen in der nächsten Zeile weiter */
    const tyS=[...new Set(P.map(x=>x.ty||'ohne Typ'))];
    /* verschiedene Typen in der Strecke: Stücknummern je Typ */
    let tl='';if(multi){if(tyS.length===1)tl='Typ '+tyS[0];else{const R=[];P.forEach((x,i)=>{const t=x.ty||'ohne Typ',l=R[R.length-1];if(l&&l.t===t)l.b=i+1;else R.push({t,a:i+1,b:i+1})});tl='Typ: '+R.map(r=>(r.a===r.b?r.a:r.a+'-'+r.b)+' = '+r.t).join(', ')}}
    f('bold',11,20);const RL=d.splitTextToSize(pdfT(stkRun(Q)),CW);f('normal',8,90);const TL=tl?d.splitTextToSize(pdfT(tl),CW).slice(0,6):[],h=7+RL.length*4.8+1+ch.length*RB+TL.length*3.4+3;if(y+h>BOT)np();
    f('bold',11.5,20);const t=fit(nmO(g),95);d.text(t,X,y+4.6);const tw=d.getTextWidth(t);f('normal',9,90);d.text(pdfT(lm(g.len)+' m · '+st(P.length)+(g.vert?' · senkrecht':'')+oL(g)),X+tw+3,y+4.6);y+=7;f('bold',11,20);d.text(RL,X,y+3.2);y+=RL.length*4.8+1;
    let no=0;ch.forEach((C,ci)=>{const B=stkWid(C,sc,CW,MN);let x=X;C.forEach((p,i)=>{const w=B[i],s=lm(p.len);if(p.gap){d.setDrawColor(150);d.setLineWidth(.2);d.setLineDashPattern([1,1],0);d.rect(x,y,w,BH);d.setLineDashPattern([],0)}else{no++;d.setFillColor(...CI.get(key(p)));d.setDrawColor(40);d.setLineWidth(.25);d.rect(x,y,w,BH,'FD')}
      f(p.gap?'normal':'bold',9.5,p.gap?120:15);const txt=p.gap&&w>20?pdfT('Lücke '+s):s;let tw=d.getTextWidth(txt);if(tw+1<=w)d.text(txt,x+w/2,y+BH/2+1.2,{align:'center'});else{d.setFontSize(7.5);tw=d.getTextWidth(s);if(tw+.6<=w)d.text(s,x+w/2,y+BH/2+1,{align:'center'});else d.text(s,x+w/2+.95,y+BH/2+tw/2,{angle:90})}
      if(!p.gap&&P.length>1){f('normal',6.5,130);d.text(String(no),x+w/2,y+BH+2.6,{align:'center'})}x+=w});
     /* Enden: links unter dem ersten, rechts unter dem letzten Stück */
     f('bold',8,[20,90,205]);const e0=ci?'weiter':E[0],e1=ci<ch.length-1?'weiter':E[1],wl=d.getTextWidth(pdfT(e0)),wr=d.getTextWidth(pdfT(e1)),off=P.length>1?5.4:3.4;d.text(pdfT(e0),X,y+BH+off);d.text(pdfT(e1),Math.max(x-wr,X+wl+4),y+BH+off);y+=RB});
    if(TL.length){f('normal',8,90);d.text(TL,X,y+3);y+=TL.length*3.4}y+=3})}
  const n=d.internal.getNumberOfPages();for(let i=1;i<=n;i++){d.setPage(i);f('normal',7.5,120);d.text(pdfT('Längen genau aus der 3D-Geometrie, auf den Millimeter, nicht gerundet.'),X,H-6);d.setFontSize(8);d.text('Seite '+i+' / '+n,W-X,H-6,{align:'right'})}
  await pdfOut(d,nm+'.pdf',pv,'Vorschau · Traversen-Stückelung',()=>toast('Stückelung als PDF gespeichert ('+n+' Seite'+(n>1?'n':'')+').'));if(bm)status(bm.t,null,bm.err)}
 catch(e){status('Stückelung nicht möglich: '+(e.message||e),null,true)}finally{wpEnd();bs.forEach(b=>b.disabled=false)}}
/* Dialog vor dem PDF: Dateiname, Überblick, Rückfrage zu unplausiblen Strecken (gleichartige zusammengefasst), Vorschau */
let SKQ=[];
function skUpd(){const L=stkSel(),all=[];L.forEach(g=>all.push(...trTruss(trPieces(g))));const tot=all.reduce((n,x)=>n+x.len,0),q=SKQ.reduce((n,r)=>n+(r.G[0]._inc?r.G.length:0),0);
 $('#sks').textContent=L.length?L.length+' Traverse'+(L.length>1?'n':'')+' · '+all.length+' Stücke · '+lm(tot)+' m gesamt'+(q?' (davon '+q+' aus der Rückfrage)':''):'Keine Traverse ausgewählt.';$('#skgo').disabled=$('#skpv').disabled=!L.length||!(STKL.mat||STKL.seq)}
function stkOpen(){const A=trAll().filter(g=>!trFrame(g));if(!A.length){toast('In dieser MVR wurden keine Traversen erkannt.');return}
 const m=new Map();A.forEach(g=>{const r=trOdd(g);if(!r)return;const P=trTruss(trPieces(g)),k=skNm(g)+'|'+r+'|'+P.map(x=>lm(x.len)).join('+');if(!m.has(k))m.set(k,{n:skNm(g),r,P,G:[]});m.get(k).G.push(g)});SKQ=[...m.values()];
 $('#sknm').value=safeName(fileName||'MVR')+'_Stueckelung';$('#skq').hidden=!SKQ.length;
 {const n=SKQ.reduce((k,r)=>k+r.G.length,0);$('#skqh').innerHTML=SKQ.length?'<b>⚠ '+n+' Strecke'+(n>1?'n':'')+' ohne Lampen mit unplausiblen Maßen</b>Alle anderen Traversen sind schon dabei. Diese hier sind erst einmal <u>nicht</u> in der Stückelung – nur anhaken, wenn es doch Traversen sind. '+(PC?'Anklicken':'Antippen')+' des Textes zeigt sie in 3D.':''}
 $('#skl').innerHTML=SKQ.map((r,i)=>'<div class="skr"><input type="checkbox" data-i="'+i+'"'+(r.G[0]._inc?' checked':'')+' aria-label="mit in die Stückelung"><button type="button" class="skb" data-i="'+i+'"><b>'+r.G.length+'× '+esc(r.n)+'</b><em>'+esc(trSumTxt(trSum(r.P)))+' · '+esc(r.r)+'</em></button></div>').join('');
 $('#skma').checked=STKL.mat;$('#skse').checked=STKL.seq;$('#skgr').checked=STKL.grp!==false;skUpd();$('#skd').hidden=false}
$('#skma').onchange=$('#skse').onchange=$('#skgr').onchange=()=>{STKL={mat:$('#skma').checked,seq:$('#skse').checked,grp:$('#skgr').checked};try{localStorage.setItem('mvr-stkl',JSON.stringify(STKL))}catch(e){}skUpd()};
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
