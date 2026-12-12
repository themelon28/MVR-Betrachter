// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// Traversen-Reiter; ganz am Ende der Programmstart
'use strict';
/* ===== Traversen: Stückelung, eigener Reiter, 3D je Traverse ===== */
let trTabOn=false,TVL=true;try{trTabOn=localStorage.getItem('mvr-trtab')==='1';TVL=localStorage.getItem('mvr-trvl')!=='0'}catch(e){}
/* Stücklänge genau aus der Geometrie des Stücks – keine Rundung auf Normlängen (es gibt z. B. 25-mm-Spacer); nur auf den Millimeter genau dargestellt */
const snapL=l=>Math.round(l*1000)/1000,lm=v=>{const r=Math.round(v*1000)/1000;return(Math.abs(r*100-Math.round(r*100))<1e-6?r.toFixed(2):r.toFixed(3)).replace('.',',')};
function pType(p){const el=p.o.userData.el;let v='';try{v=el?txt(el,'GDTFSpec'):''}catch(e){}return v?v.replace(/\.gdtf$/i,'').split('@').pop().trim():''}
function trPieces(g){if(g._pc)return g._pc;return g._pc=g.pcs.map(p=>{const t=p.c.clone().sub(g.o0).dot(g.d);return{p,t0:t-p.h,t1:t+p.h,len:snapL(2*p.h),ty:pType(p)}}).sort((a,b)=>a.t0-b.t0)}
function trSum(P){const m=new Map();P.forEach(x=>{const k=x.ty+'|'+x.len.toFixed(3),e=m.get(k)||{len:x.len,ty:x.ty,n:0};e.n++;m.set(k,e)});return[...m.values()].sort((a,b)=>b.len-a.len||a.ty.localeCompare(b.ty))}
function trSumTxt(S){const one=new Set(S.map(e=>e.ty)).size<=1;return S.map(e=>e.n+'× '+lm(e.len)+' m'+(!one&&e.ty?' ('+e.ty+')':'')).join(', ')}
/* alle Traversen: zuerst die mit Lampen (wie im Hängeplan), dann die ohne */
function trAll(){const T=trs();if(T._all)return T._all;const L=T.ord.map(k=>T.G[k]),rest=T.G.filter(g=>!g.lamps.length&&g.pcs.length).sort((a,b)=>(a.vert-b.vert)||b.o.y-a.o.y||a.o.x-b.o.x),base=g=>g.en&&!/^(geometrie|geometry|truss|traverse)$/i.test(g.en)?g.en:g.vert?'Turm':'Traverse',cnt={},k={};
 rest.forEach(g=>{cnt[base(g)]=(cnt[base(g)]||0)+1});rest.forEach(g=>{const b=base(g);k[b]=(k[b]||0)+1;g.label=b+(cnt[b]>1?' '+k[b]:'')+' (ohne Lampen)';L.push(g)});return T._all=L}
function trBar(c,g){const dp=Math.min(devicePixelRatio||1,2);if(c.clientWidth){c.width=Math.round(c.clientWidth*dp);c.height=Math.round(c.clientHeight*dp)}const x=c.getContext('2d'),W=c.width,H=c.height,P=trPieces(g),sc=W/Math.max(.01,g.len);x.fillStyle=cssv('--cell');x.fillRect(0,0,W,H);
 P.forEach((p,k)=>{const a=Math.max(0,p.t0*sc),b=Math.min(W,p.t1*sc);x.fillStyle=k%2?'#7fd3ff':'#ffb547';x.fillRect(a,0,Math.max(1,b-a),H);x.fillStyle='#111';x.fillRect(a,0,2,H);if(b-a>40*dp){x.font='bold '+Math.round(H*.48)+'px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(lm(p.len),(a+b)/2,H/2)}});
 const T=trs();g.lamps.forEach(f=>{const r=T.of.get(f.i);if(!r)return;const px=(r.s+g.ref)*sc;x.fillStyle=f.col;x.beginPath();x.moveTo(px-5*dp,H);x.lineTo(px+5*dp,H);x.lineTo(px,H-8*dp);x.closePath();x.fill()})}
function showTrv(){const box=$('#trvl');if(!fx.length||!world){box.innerHTML='';$('#trvs').textContent='';return}const L=trAll();let np=0;L.forEach(g=>{np+=trPieces(g).length});
 $('#trvs').textContent=L.length?L.length+' Traverse'+(L.length===1?'':'n')+' · '+np+' Stück'+(np===1?'':'e'):'Keine Traversen erkannt.';$('#trpdf').disabled=$('#trpv').disabled=!L.length;
 box.innerHTML=L.map((g,k)=>'<div class="uc tc" data-g="'+k+'"><div class="uh"><b>'+esc(g.label)+'</b><span>'+lm(g.len)+' m · '+g.lamps.length+' Lampe'+(g.lamps.length===1?'':'n')+'</span><button class="btn" data-g="'+k+'" type="button">3D ⤢</button></div><canvas width="1024" height="28" data-k="'+k+'"></canvas><div class="ud"><b>'+esc(trSumTxt(trSum(trPieces(g))))+'</b>'+(g.vert?' · senkrecht (Turm)':'')+'</div></div>').join('')||'<div class="empty">In dieser MVR wurden keine Traversen erkannt.</div>';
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
 (TV?[TV.g]:trAll()).forEach(g=>{const P=trPieces(g),WB=new THREE.Box3();let n=0;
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
$('#stkb').onclick=()=>{if(!fx.length||!world)return;if(!stkOn&&!trs().G.some(g=>g.pcs.length)){toast('In dieser MVR wurden keine Traversen erkannt.');return}setStk(!stkOn);if(stkOn){const n=(TV?[TV.g]:trAll()).reduce((q,g)=>q+trPieces(g).length,0);toast(n+' Traversenstück'+(n===1?'':'e')+' eingefärbt – abwechselnd orange und blau, Länge steht daran.')}};
/* --- 3D je Traverse: die normale 3D-Ansicht wandert in das Traversen-Fenster, dort ist nur diese Traverse (und wahlweise ihre Lampen) zu sehen --- */
function trvOpen(gi){const L=trAll();if(!L[gi]||!R)return;if(AR)try{areaEnd()}catch(e){}if(measOn)try{setMeas(false)}catch(e){}if(multi)setMulti(false);closePanel();
 if(!TV){const v=$('#view');TV={home:v.parentNode,next:v.nextSibling,cam:[Cam.position.clone(),Ctl.target.clone(),lastAll,curPre],hid:[]};$('#trdv').appendChild(v);document.body.classList.add('trdo');$('#trd').hidden=false}
 TV.i=gi;TV.g=L[gi];trvVis();trvInfo();lastAll=true;setCam('start')}
function trvVis(){const g=TV.g,ids=new Set(TVL?g.lamps.map(f=>f.i):[]);pxDirty();TV.hid.forEach(o=>{o.visible=true});TV.hid=[];
 fx.forEach(f=>{f.g.visible=ids.has(f.i)});for(const n in SM)SM[n].forEach(m=>{m.visible=false});
 (function rec(o){if(o.userData.fid!==undefined)return;if((o.isLine||o.isPoints)&&o.visible){o.visible=false;TV.hid.push(o)}o.children.forEach(rec)})(world);
 g.pcs.forEach(p=>(function rec(x){if(x!==p.o&&(x.userData.fid!==undefined||x.userData.el))return;if(x.isMesh||x.isLine||x.isPoints)x.visible=true;x.children.forEach(rec)})(p.o));
 if(sel!=null&&fx[sel]&&!fx[sel].g.visible)mark3d(null);markSel([]);if(stkOn)stkBuild();mkLabels();dirty=true}
function trvInfo(){if(!TV)return;const L=trAll(),g=TV.g,P=trPieces(g),T=trs(),ty=[...new Set(P.map(x=>x.ty).filter(Boolean))];$('#trdt').textContent=g.label;
 $('#trds').textContent=(TV.i+1)+' / '+L.length+' · '+lm(g.len)+' m · '+P.length+' Stück'+(P.length===1?'':'e')+' · '+g.lamps.length+' Lampe'+(g.lamps.length===1?'':'n');$('#trdl').checked=TVL;$('#trdp').disabled=$('#trdn').disabled=L.length<2;
 const z=g.vert?'von unten nach oben':g.quer?'von links nach rechts':'von oben nach unten';
 $('#trdi').innerHTML='<h4>Stückelung</h4><p class="tsum">'+esc(trSumTxt(trSum(P)))+'</p>'+(ty.length===1?'<p class="tm">Typ: '+esc(ty[0])+'</p>':'')+'<canvas width="1024" height="34"></canvas><p class="tm">Reihenfolge '+z+', Angaben in m ab dem Bezugspunkt:</p><ol>'+P.map((x,k)=>'<li><i'+(k%2?' class="o"':'')+'></i><b>'+lm(x.len)+' m</b><span>'+lm(x.t0-g.ref)+' bis '+lm(x.t1-g.ref)+(ty.length>1&&x.ty?' · '+esc(x.ty):'')+'</span></li>').join('')+'</ol>'
  +'<h4>Lampen an dieser Traverse</h4>'+(g.lamps.length?'<table><tbody>'+g.lamps.map(f=>{const r=T.of.get(f.i);return'<tr data-i="'+f.i+'"><td class="fid" style="--c:'+esc(f.col)+'"><b style="color:'+esc(f.col)+'">'+esc(f.fid||'–')+'</b></td><td>'+(f.u?f.u+'.'+f.a:'–')+'</td><td>'+esc(tpTxt(Object.assign({},r,{g})))+'</td><td>'+esc(f.name)+'</td></tr>'}).join('')+'</tbody></table>':'<p class="tm">Keine Lampen erkannt.</p>');
 trBar($('#trdi canvas'),g)}
$('#trdi').addEventListener('click',e=>{const r=e.target.closest('tr[data-i]');if(!r)return;const i=+r.dataset.i;if(!fx[i]||!fx[i].g.visible){toast('Lampen sind ausgeblendet – „Lampen zeigen“ einschalten.');return}select(i,'nav');panel(i)});
function trvClose(quiet){if(!TV)return;const t=TV;TV=null;closePanel();t.hid.forEach(o=>{o.visible=true});const v=$('#view');t.home.insertBefore(v,t.next&&t.next.parentNode===t.home?t.next:null);document.body.classList.remove('trdo');$('#trd').hidden=true;
 if(quiet||!world)return;pxDirty();fx.forEach(f=>{f.g.visible=shown(f)});for(const n in SM){const on=!FL.lay.has(n);SM[n].forEach(m=>{m.visible=on})}
 fit(t.cam[2],t.cam[3]);cancelAnimationFrame(fly);Cam.position.copy(t.cam[0]);Ctl.target.copy(t.cam[1]);Cam.lookAt(Ctl.target);Ctl.update();if(stkOn)stkBuild();mkLabels();markSel();dirty=true}
{let ni=false;try{ni=localStorage.getItem('mvr-trdni')==='1'}catch(e){}const ap=()=>{document.body.classList.toggle('trdni',ni);$('#trdlist').textContent=ni?'Liste einblenden':'Liste ausblenden'};ap();$('#trdlist').onclick=()=>{ni=!ni;try{localStorage.setItem('mvr-trdni',ni?'1':'0')}catch(e){}ap()}}
$('#trdx').onclick=()=>trvClose();$('#trdp').onclick=()=>{const n=trAll().length;trvOpen((TV.i+n-1)%n)};$('#trdn').onclick=()=>{const n=trAll().length;trvOpen((TV.i+1)%n)};
$('#trdl').onchange=()=>{TVL=$('#trdl').checked;try{localStorage.setItem('mvr-trvl',TVL?'1':'0')}catch(e){}if(TV){if(!TVL)closePanel();trvVis()}};
addEventListener('keydown',e=>{if(e.key!=='Escape'||!TV)return;if(document.querySelector('#cfd:not([hidden]),#nmd:not([hidden]),#pvd:not([hidden]),#menu:not([hidden]),#edd:not([hidden]),#std:not([hidden])')||!$('#det3').hidden)return;trvClose()},true);
/* --- Stückelung als PDF: je Traverse „3× 4,00 m, 2× 1,00 m“, dazu der Gesamtbedarf --- */
async function stkPdf(pv){const L=trAll();if(!L.length){toast('In dieser MVR wurden keine Traversen erkannt.');return}const bm=baseMsg,bs=[$('#trpdf'),$('#trpv')];bs.forEach(b=>b.disabled=true);
 try{await wpStep('Lade PDF-Bibliothek …',5);await pdfLibs();await wpStep('Erstelle Stückelung …',30);
  const{jsPDF}=window.jspdf,d=new jsPDF({orientation:'portrait',unit:'mm',format:'a4'}),W=d.internal.pageSize.getWidth(),H=d.internal.pageSize.getHeight(),nm=safeName(fileName||'MVR')+'_Stueckelung',all=[];L.forEach(g=>all.push(...trPieces(g)));const S=trSum(all),tot=all.reduce((n,x)=>n+x.len,0);
  pdfLogo(d,W-12,5.5,11);d.setFont('helvetica','bold');d.setTextColor(20);{let tt=pdfT('Traversen-Stückelung - '+safeName(fileName||'MVR')),sz=16;const mw=W-24-74;d.setFontSize(sz);while(sz>10&&d.getTextWidth(tt)>mw)d.setFontSize(--sz);if(d.getTextWidth(tt)>mw){while(tt.length>4&&d.getTextWidth(tt+'...')>mw)tt=tt.slice(0,-1);tt+='...'}d.text(tt,12,13)}
  d.setFont('helvetica','normal');d.setFontSize(9);d.setTextColor(90);d.text(pdfT(L.length+' Traversen · '+all.length+' Stücke · '+lm(tot)+' m gesamt · Reihenfolge: quer von links, längs von oben, Türme von unten'),12,19);
  const ts={fontSize:9,cellPadding:1.8,lineColor:[210,214,220],lineWidth:.1,overflow:'linebreak',textColor:30},hs={fillColor:[24,30,39],textColor:255},mg={top:14,left:12,right:12,bottom:14};
  await wpStep('Erstelle Tabelle ('+L.length+' Traversen) …',50);
  d.autoTable({head:[['Traverse','Länge','Stückelung','Reihenfolge der Stücke (m)','Lampen'].map(pdfT)],body:L.map(g=>{const P=trPieces(g);return[pdfT(g.label),lm(g.len)+' m',pdfT(trSumTxt(trSum(P))),P.map(x=>lm(x.len)).join(' + '),String(g.lamps.length)]}),startY:23,margin:mg,theme:'grid',styles:ts,headStyles:hs,columnStyles:{0:{fontStyle:'bold',cellWidth:42},1:{cellWidth:18},2:{fontStyle:'bold',textColor:[20,90,205]},4:{cellWidth:18,halign:'right'}}});
  {const hy=S.some(e=>e.ty),cut=r=>hy?r:r.filter((_,k)=>k!==1),B=1;d.autoTable({head:[cut(['Gesamtbedarf','Typ','Anzahl','Meter']).map(pdfT)],body:S.map(e=>cut([lm(e.len)+' m',pdfT(e.ty||'–'),e.n+'×',lm(e.n*e.len)+' m'])).concat([cut([{content:'Summe',styles:{fontStyle:'bold'}},'',{content:all.length+'×',styles:{fontStyle:'bold'}},{content:lm(tot)+' m',styles:{fontStyle:'bold'}}])]),startY:d.lastAutoTable.finalY+8,margin:mg,theme:'grid',styles:ts,headStyles:hs,columnStyles:hy?{0:{fontStyle:'bold',cellWidth:30},2:{cellWidth:20,halign:'right'},3:{cellWidth:24,halign:'right'}}:{0:{fontStyle:'bold',cellWidth:40},1:{cellWidth:24,halign:'right'},2:{cellWidth:28,halign:'right'}},tableWidth:hy?'auto':100})}
  d.setFontSize(7.5);d.setTextColor(120);d.text(pdfT('Längen genau aus der 3D-Geometrie der Traversenstücke in der MVR (ohne Rundung, Angabe auf den Millimeter).'),12,Math.min(H-10,d.lastAutoTable.finalY+6));
  const n=d.internal.getNumberOfPages();for(let i=1;i<=n;i++){d.setPage(i);d.setFontSize(8);d.setTextColor(120);d.text('Seite '+i+' / '+n,W-12,H-6,{align:'right'})}
  await pdfOut(d,nm+'.pdf',pv,'Vorschau · Traversen-Stückelung',()=>toast('Stückelung als PDF gespeichert ('+n+' Seite'+(n>1?'n':'')+').'));if(bm)status(bm.t,null,bm.err)}
 catch(e){status('Stückelung nicht möglich: '+(e.message||e),null,true)}finally{wpEnd();bs.forEach(b=>b.disabled=false)}}
$('#trpdf').onclick=()=>stkPdf(false);new MutationObserver(upPnav).observe($('#det3'),{attributes:true,attributeFilter:['hidden']});$('#trpv').onclick=()=>stkPdf(true);
addEventListener('error',e=>{if(/ResizeObserver/.test(e.message||''))return;status('Unerwarteter Fehler: '+(e.message||'unbekannt'),null,true)});
addEventListener('unhandledrejection',e=>status('Fehler: '+((e.reason&&e.reason.message)||e.reason||'unbekannt'),null,true));
document.addEventListener('visibilitychange',()=>{dirty=true});
$('#c').addEventListener('webglcontextlost',e=>{e.preventDefault();status('Die 3D-Grafik wurde vom Gerät angehalten. Seite neu laden, falls die Ansicht schwarz bleibt.',null,true)});
$('#c').addEventListener('webglcontextrestored',()=>{dirty=true});
// Programmstart: vorgemerkte Schritte in Reihenfolge ausführen (siehe beimStart in 01-grundlagen-dateien.js)
STARTQ.splice(0).forEach(f=>{try{f()}catch(e){console.error('Start:',e)}});
