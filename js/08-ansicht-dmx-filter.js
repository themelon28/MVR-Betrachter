// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// Geteilte Ansicht, DMX-Detailansicht, Filter nach Layer/Typ
'use strict';
/* ===== Trennlinie der geteilten Ansicht ziehen ===== */
(()=>{const h=$('#split'),m=document.querySelector('main');let on=false;try{const v=parseFloat(localStorage.getItem('mvr-split'));if(v>=25&&v<=70)document.body.style.setProperty('--sp',v+'%')}catch(e){}
 const set=e=>{const r=m.getBoundingClientRect(),col=getComputedStyle(m).flexDirection==='column',v=Math.max(25,Math.min(70,(col?(r.bottom-e.clientY)/r.height:(r.right-e.clientX)/r.width)*100));document.body.style.setProperty('--sp',v.toFixed(1)+'%');return v};
 h.addEventListener('pointerdown',e=>{on=true;document.body.classList.add('drag');try{h.setPointerCapture(e.pointerId)}catch(x){}e.preventDefault()});h.addEventListener('pointermove',e=>{if(on)set(e)});
 h.addEventListener('pointerup',e=>{if(!on)return;on=false;document.body.classList.remove('drag');try{localStorage.setItem('mvr-split',set(e).toFixed(1))}catch(x){}});h.addEventListener('pointercancel',()=>{on=false;document.body.classList.remove('drag')});
 h.addEventListener('dblclick',()=>{document.body.style.setProperty('--sp','45%');try{localStorage.removeItem('mvr-split')}catch(x){}})})();
$('#mdiag').onclick=showDiag;$('#mtheme').onclick=()=>setTheme(!light,true);$('#mdesign').onclick=()=>setDesign(!DESB,true);smpTxt();$('#msimp').onclick=()=>{SMPON=!SMPON;try{localStorage.setItem('mvr-simp',SMPON?'1':'0')}catch(e){}smpTxt();pxDirty();status(SMPON?'Detailreiche Modelle werden vereinfacht dargestellt (flüssigeres Drehen).':'Modelle werden in voller Detailtreue gezeichnet.')};setTheme(light);$('#dgx').onclick=()=>{$('#dgd').hidden=true};
$('#dgc').onclick=async()=>{const t=$('#dgt').textContent;try{await navigator.clipboard.writeText(t);$('#dgc').textContent='Kopiert ✓'}catch(e){const r=document.createRange();r.selectNodeContents($('#dgt'));const s=getSelection();s.removeAllRanges();s.addRange(r);try{document.execCommand('copy');$('#dgc').textContent='Kopiert ✓'}catch(x){$('#dgc').textContent='Text ist markiert – bitte kopieren'}}setTimeout(()=>{$('#dgc').textContent='Text kopieren'},2500)};
/* Bedienhinweis unten im 3D: nur bei den ersten 3 Starts und nur bis man das 3D zum ersten Mal bedient hat (+4 s) */
let HINTX=false;try{const n=+localStorage.getItem('mvr-hintn')||0;HINTX=n>=3;localStorage.setItem('mvr-hintn',String(n+1))}catch(e){}
$('#c').addEventListener('pointerdown',()=>{if(!HINTX&&!updHint.t)updHint.t=setTimeout(()=>{HINTX=true;updHint()},4000)});
function updHint(){let m=false;try{m=multi}catch(e){}$('#hint').style.opacity=(!HINTX&&$('#det3').hidden&&$('#nav').hidden&&!m)?'':'0'}
updHint();
/* breite Bildschirme: die Leiste der Mehrfachauswahl liegt nur über dem 3D-Bild, solange es sichtbar ist */
function placeMbar(){const b=$('#mbar'),v=wide()&&!document.body.classList.contains('xv');let on=false;try{on=multi}catch(e){}if(v){const r=$('#view').getBoundingClientRect();b.style.left=(r.left+8)+'px';b.style.right=Math.max(8,innerWidth-r.right+8)+'px';b.style.bottom=Math.max(8,innerHeight-r.bottom+8)+'px'}else b.style.left=b.style.right=b.style.bottom='';
 document.body.style.setProperty('--mbh',on&&!v?(b.offsetHeight+16)+'px':'8px')}
new MutationObserver(updHint).observe($('#view'),{attributes:true,attributeFilter:['hidden'],subtree:true});
function setNav(on){navOn=on;$('#nav').hidden=true;document.body.classList.toggle('navon',on);updNav();placePanel();if(sel!=null&&fx[sel]&&(on||!$('#det3').hidden))panel(sel);upPnav()}
function updNav(){const f=sel!=null&&fx[sel];$('#navl').innerHTML=f?'<b style="color:'+esc(f.col)+'">FID '+esc(fidT(f)||'–')+'</b> · '+esc(f.name):'Noch keine Lampe gewählt – ein Pfeil wählt die erste.'}
function navTo(i){select(i,'nav');const tr=document.querySelector('#tb tr[data-i="'+i+'"]');if(tr)tr.scrollIntoView({block:'nearest'});if(!$('#det3').hidden||navOn)panel(i);updNav()}
/* ===== Steppen ◀ ▶ (neu ab 3.17) =====
 Alle Lampen liegen in festen „Strecken“: zuerst je Traverse in Hängereihenfolge (wie im Hängeplan), danach die Lampen ohne Traverse als Reihen/Bögen/Kreise
 (freeRows). Am Ende einer Strecke geht es auf der nächsten weiter, und zwar an deren näherem Ende; ab da läuft ▶ von diesem Ende weg (NAVD.flip).
 Weil die Reihenfolge fest ist, führt ◀ immer genau zurück. Platzhalter ohne FID, Adresse und Modell werden übersprungen. */
let NAVT=null,NAVD=null;
const navDummy=f=>!f.real&&!f.fid&&!f.u,navPos=f=>new THREE.Vector3().setFromMatrixPosition(f.g.matrixWorld);
/* Lampen ohne Traverse zu Reihen verbinden: kürzeste Verbindungen zuerst, höchstens zwei je Lampe, keine scharfen Knicke, keine großen Lücken */
function freeRows(F){const n=F.length,P=F.map(navPos),near=new Array(n).fill(1e9),C=[],N=F.map(()=>[]),par=F.map((_,i)=>i),find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i},num=f=>/^\d+$/.test(f.fid||'')?+f.fid:NaN;
 for(let i=0;i<n;i++){const c=[];for(let j=0;j<n;j++)if(j!==i){const d=P[i].distanceTo(P[j]);if(d>.02&&d<near[i])near[i]=d;if(d<=8)c.push([d,j])}c.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);C.push(c.slice(0,14))}
 const seen=new Set(),Q=[];C.forEach((c,x)=>c.forEach(([d,y])=>{const i=Math.min(x,y),j=Math.max(x,y),k=i*n+j;if(seen.has(k))return;seen.add(k);if(d>Math.max(2,3*Math.min(near[i],near[j])))return;
  /* aufeinanderfolgende FIDs und gleicher Typ gehören eher in eine Reihe; Höhensprünge und fremde Typen aus einem anderen FID-Block eher nicht */
  Q.push([i,j,(d+.5*Math.abs(P[i].z-P[j].z)+.01)*(Math.abs(num(F[i])-num(F[j]))===1?.15:1)*((F[i].type||'')===(F[j].type||'')?.9:Math.abs(num(F[i])-num(F[j]))>20?4:1)])}));
 Q.sort((x,y)=>x[2]-y[2]||x[0]-y[0]||x[1]-y[1]);const a=new THREE.Vector3(),b=new THREE.Vector3(),straight=(i,j)=>N[i].every(k=>{a.subVectors(P[i],P[k]);b.subVectors(P[j],P[i]);return a.length()<.02||b.length()<.02||a.normalize().dot(b.normalize())>.45});
 for(const[i,j]of Q){if(N[i].length>1||N[j].length>1||find(i)===find(j)||!straight(i,j)||!straight(j,i))continue;N[i].push(j);N[j].push(i);par[find(i)]=find(j)}
 const done=new Set(),R=[];for(let i=0;i<n;i++){if(done.has(i)||N[i].length>1)continue;const c=[i];done.add(i);for(let k=i,q;(q=N[k].find(x=>!done.has(x)))!=null;k=q){c.push(q);done.add(q)}
  const s=c[0],e=c[c.length-1],gap=P[s].distanceTo(P[e]),step=c.length>1?P[c[0]].distanceTo(P[c[1]]):0;
  if(c.length>=5&&gap<=Math.max(1.2,2*step)){/* Kreis: bei der kleinsten FID beginnen, zur kleineren Nachbar-FID hin */
   let m=0;c.forEach((x,k)=>{const q=F[x].fid,w=F[c[m]].fid;if(q&&(!w||nat(q,w)<0))m=k});let r=c.slice(m).concat(c.slice(0,m));if(nat(F[r[r.length-1]].fid,F[r[1]].fid)<0)r=[r[0]].concat(r.slice(1).reverse());R.push(r)}
  else{/* wie bei Traversen: von links, von oben (Draufsicht), senkrecht von unten */
   const v=b.subVectors(P[e],P[s]),x=Math.abs(v.x),y=Math.abs(v.y),z=Math.abs(v.z);if(z>x&&z>y?v.z<0:x>=y?v.x<0:v.y>0)c.reverse();R.push(c)}}
 const key=r=>r.map(i=>F[i].fid||'').filter(Boolean).sort(nat)[0]||'';return R.map(r=>({k:key(r),p:P[r[0]],L:r.map(i=>F[i])})).sort((q,w)=>(!q.k-!w.k)||nat(q.k,w.k)||w.p.y-q.p.y||q.p.x-w.p.x||q.p.z-w.p.z)}
function navTracks(){const T=trs();if(NAVT&&NAVT.T===T)return NAVT;wUpd();const S=T.ord.map(k=>({L:T.G[k].lamps.filter(f=>!navDummy(f)),n:T.G[k].label})).filter(s=>s.L.length);
 freeRows(fx.filter(f=>!navDummy(f)&&T.of.get(f.i).g<0)).forEach(r=>S.push({L:r.L,n:''}));const at=new Map();S.forEach((s,k)=>s.L.forEach(f=>at.set(f.i,k)));return NAVT={T,S,at}}
/* Zweite Pfeilreihe ▲ ▼ (ab 4.1): Standard = vorige/nächste Lampe desselben Typs entlang der Traverse (tp/tn), umschaltbar auf Patch-Reihenfolge (up/dn) */
let NAVTY=true;try{NAVTY=localStorage.getItem('mvr-navtyp')!=='0'}catch(e){}
const navArt=f=>f.type||f.spec||f.name||'',navK=k=>NAVTY?(k==='up'?'tp':'tn'):k;
function setNavTy(on){NAVTY=!!on;try{localStorage.setItem('mvr-navtyp',NAVTY?'1':'0')}catch(e){}if(sel!=null&&fx[sel]&&!$('#det3').hidden&&navOn&&!ANSEL)panel(sel)}
function navCalc(k,b){const f0=fx[b];if(!f0)return null;const ty=k==='tp'||k==='tn';if(ty)k=k==='tn'?'next':'prev';if(k==='up'||k==='dn'){const j=curList.indexOf(f0)+(k==='dn'?1:-1);return curList[j]&&j>=0?{j:curList[j].i}:null}
 const N=navTracks(),ti=N.at.get(b);if(ti==null)return null;const D=!TV&&NAVD&&NAVD.at===b?NAVD:{},dir=k==='next'?1:-1,art=navArt(f0),on=f=>shown(f)&&f.g.visible&&(!ty||navArt(f)===art),vis=s=>s.L.filter(f=>f===f0||on(f)),L=vis(N.S[ti]),q=L.indexOf(f0)+(D.flip?-dir:dir),nm=t=>N.S[t].n||'Ohne Traverse';
 if(L[q])return{j:L[q].i,flip:!!D.flip,from:D.from};
 /* im Traversen-Fenster: weiter mit der nächsten Traverse (Reihenfolge wie ◀ ▶ oben), vorwärts ab ihrem Anfang, rückwärts ab ihrem Ende */
 if(TV){const A=trAll();for(let t=TV.i+dir;A[t];t+=dir){const M=A[t].lamps.filter(f=>shown(f)&&!navDummy(f)&&(!ty||navArt(f)===art));if(M.length)return{j:M[dir>0?0:M.length-1].i,flip:false,to:A[t].label,tv:t}}return null}
 /* über das Ende hinaus: zurück, woher man gerade kam – sonst zur nächsten Strecke, an ihr näheres Ende */
 const R=D.from;if(R&&R.dir===-dir&&R.e===b&&fx[R.j]&&on(fx[R.j]))return{j:R.j,flip:R.flip,from:R.from,to:nm(N.at.get(R.j))};
 for(let t=ti+dir;N.S[t];t+=dir){const M=vis(N.S[t]);if(!M.length)continue;const o=navPos(f0),e=M[M.length-1],end=M.length>1&&navPos(e).distanceTo(o)<navPos(M[0]).distanceTo(o)-.01,j=(end?e:M[0]).i;
  return{j,flip:M.length>1?(end?dir>0:dir<0):!!D.flip,to:nm(t),from:{j:b,e:j,flip:!!D.flip,dir,from:D.from}}}
 return null}
function navStep(k){if(!fx.length)return;if(sel==null||!fx[sel]||!shown(fx[sel])||!fx[sel].g.visible){const f=curList.find(f=>f.g.visible);if(f)navTo(f.i);return}
 const r=navCalc(k,sel);if(!r){const t=k==='dn'?'Ende der Liste':k==='up'?'Anfang der Liste':TV?'Ende der Traverse erreicht':k==='tn'||k==='tp'?'Keine weitere Lampe dieses Typs':k==='next'?'Letzte Lampe erreicht':'Erste Lampe erreicht';$('#navl').textContent=t;if(!$('#det3').hidden)toast(t);return}
 NAVD=/^(next|prev|tn|tp)$/.test(k)?{at:r.j,flip:r.flip,from:r.from}:null;panel.dir=/^(next|dn|tn)$/.test(k)?1:-1;if(TV&&r.tv!=null){const d=panel.dir;trvOpen(r.tv);panel.dir=d}navTo(r.j)}
/* Pfeile im Lampen-Pop-up: jeder Knopf zeigt schon, wohin er springt (FID · Universum.Adresse) */
/* Eine Reihe ◀ ▶ entlang der Traverse; die Patch-Reihenfolge ▲ ▼ nur, wenn sie andere Lampen ansteuert (sonst doppelt) */
function navHtml(i){const lb=j=>{const f=fx[j];return'<b style="color:'+esc(f.col)+'">'+esc(fidT(f)||'–')+'</b><em>'+(f.u?f.u+'.'+f.a:'–')+'</em>'},bt=(k,ar,pre,r)=>'<button type="button" data-pn="'+k+'"'+(r?'':' disabled')+'><span class="pna">'+(pre?ar:'')+'</span><span class="pnt">'+(r?(r.to?'<small>'+esc(r.to)+'</small>':'')+lb(r.j):'<em>Ende</em>')+'</span><span class="pna">'+(pre?'':ar)+'</span></button>';
 const rp=navCalc('prev',i),rn=navCalc('next',i),U=navK('up'),V=navK('dn'),ru=navCalc(U,i),rd=navCalc(V,i),tch=matchMedia('(pointer:coarse)').matches;
 let h='<div class="pnc">'+(trOf(fx[i])?'Entlang der Traverse':'Benachbarte Lampen')+(tch?' <em>· auch wischen</em>':'')+'</div><div class="pnv">'+bt('prev','◀',1,rp)+bt('next','▶',0,rn)+'</div>';
 /* immer beide Reihen, damit nichts springt; Tipp auf die Überschrift wechselt zwischen gleichem Typ und Patch-Reihenfolge */
 h+='<button type="button" class="pnc pnu" data-nty title="Umschalten: gleicher Lampentyp oder Patch-Reihenfolge"><span>'+(NAVTY?'Gleicher Typ: '+esc(navArt(fx[i])||'–'):'Patch-Reihenfolge')+'</span><em>⇄ '+(NAVTY?'Patch':'Typ')+'</em></button><div class="pnv pn2">'+bt(U,'▲',1,ru)+bt(V,'▼',0,rd)+'</div>';return'<div class="pnw">'+h+'</div>'}
/* Wischen über das Pop-up: nach links = nächste Lampe, nach rechts = vorige */
{let w=null;const d=$('#det3');d.addEventListener('pointerdown',e=>{w=navOn&&e.isPrimary&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)?{x:e.clientX,y:e.clientY,t:Date.now()}:null});
 d.addEventListener('pointerup',e=>{const p=w;w=null;if(!p||Date.now()-p.t>700)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.abs(dx)<55||Math.abs(dx)<2*Math.abs(dy))return;panel.sw=Date.now();navStep(dx<0?'next':'prev')});d.addEventListener('pointercancel',()=>{w=null})}
function upPnav(){document.body.classList.toggle('pnav',navOn&&!$('#det3').hidden)}
addEventListener('keydown',e=>{if(!navOn||offen(true)||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName||''))return;const k={ArrowRight:'next',ArrowLeft:'prev',ArrowDown:navK('dn'),ArrowUp:navK('up')}[e.key];if(k){e.preventDefault();navStep(k)}});
document.querySelectorAll('#nav [data-n]').forEach(b=>b.onclick=()=>navStep(b.dataset.n));$('#navx').onclick=()=>setNav(false);
let selH=[],areaGeo=null;
function updMbar(){try{detRefresh()}catch(e){}markSel();clearTimeout(mflash.t);$('#mb').textContent=msel.size?(msel.size===1?'1 Lampe':msel.size+' Lampen')+' ausgewählt':'Lampen in Tabelle oder 3D antippen'}
function markSel(list){if(!R)return;selH.forEach(h=>Sc.remove(h));selH=[];(list||(multi?[...msel]:[])).slice(0,400).forEach(i=>{const f=fx[i];if(!f||!shown(f))return;const b=new THREE.Box3().setFromObject(f.g);if(b.isEmpty())return;b.expandByScalar(.05);const h=new THREE.Box3Helper(b,0x5fb4ff);Sc.add(h);selH.push(h)});dirty=true}
function setMulti(on){const was=multi;multi=on;if(on&&!was){navWas=navOn;if(navOn)setNav(false);closePanel();jumpList(false)}if(!on){msel.clear();areaGeo=null}document.body.classList.toggle('multi',on);pop($('#mbar'),on);updMbar();renderTable();
 updHint();placeMbar();requestAnimationFrame(placeMbar);if(!on&&was&&navWas){navWas=false;setNav(true)}}
function toggleM(i){msel.has(i)?msel.delete(i):msel.add(i);updMbar();const tr=document.querySelector('#tb tr[data-i="'+i+'"]');if(tr)tr.classList.toggle('m',msel.has(i))}
$('#mall').onclick=()=>{curList.forEach(f=>msel.add(f.i));updMbar();renderTable()};$('#mnone').onclick=()=>{msel.clear();updMbar();renderTable()};$('#medit2').onclick=()=>openEdit([...msel]);$('#mend').onclick=()=>setMulti(false);
function openEdit(ids){ids=ids.filter(i=>fx[i]);if(!ids.length){status('Bitte zuerst eine oder mehrere Lampen auswählen.',null,true);return}
 edT=ids;const L=ids.map(i=>fx[i]),one=L.length===1,f0=L[0];
 $('#edt').textContent=one?'Lampe bearbeiten':L.length+' Lampen bearbeiten';$('#edn').textContent=one?'FID '+(fidT(f0)||'–')+' · '+f0.name:'Leere Felder bleiben unverändert.'+(L.some(f=>!shown(f))?' Achtung: '+L.filter(f=>!shown(f)).length+' davon sind gerade ausgeblendet und werden mit geändert.':'');
 $('#edil').hidden=$('#ednl').hidden=!one;$('#edi').value=one?f0.fid||'':'';$('#ednm').value=one?(f0.name==='(ohne Name)'?'':f0.name):'';$('#edu').value=one&&f0.u||'';$('#eda').value=one&&f0.a||'';$('#edl').value=one?f0.layer||'':'';$('#edu').placeholder=$('#eda').placeholder=$('#edl').placeholder=one?'':'unverändert';
 const modes=[...new Set(L.flatMap(f=>f.modes?Object.keys(f.modes):[]))];
 $('#edm').innerHTML='<option value="">'+(one?'(unverändert: '+esc(f0.mode||'–')+')':'unverändert')+'</option>'+modes.map(m=>'<option>'+esc(m)+'</option>').join('');
 $('#edll').innerHTML=[...new Set(fx.map(f=>f.layer).filter(Boolean))].map(l=>'<option value="'+esc(l)+'">').join('');
 $('#edh').textContent=one?'':'Mit Adresse: Lampen werden fortlaufend ab dieser Adresse gepatcht (Reihenfolge wie in der Tabelle, Kanalzahl als Abstand, bei Überlauf nächstes Universum).';$('#edd').hidden=false;if(PC)setTimeout(()=>{if(!$('#edd').hidden){$('#eda').focus();$('#eda').select()}})}
const sig=f=>[f.u,f.a,f.mode,f.layer,f.fid,f.name].join('|');
/* erste freie Lücke im Universum u, in die need Kanäle passen (ex = Lampen, die gerade umgepatcht werden) */
function freeAddr(u,need,ex,sys=''){const occ=new Uint8Array(513);fx.forEach(f=>{if(ex.has(f.i)||f.u!==u||!f.a||(f.sys||'')!==sys)return;for(let s=f.a;s<=Math.min(512,f.a+(f.ch||1)-1);s++)occ[s]=1});RES.forEach(r=>{if(r.u===u&&(r.sys||'')===sys)for(let s=r.a;s<=Math.min(512,r.a+(r.ch||1)-1);s++)occ[s]=1});let run=0;for(let s=1;s<=512;s++){run=occ[s]?0:run+1;if(run>=need)return s-need+1}return 0}
$('#edf').onclick=()=>{const L=edT.map(i=>fx[i]).filter(Boolean);if(!L.length)return;const M=$('#edm').value,u=+$('#edu').value||L[0].u||1,need=L.reduce((n,f)=>n+((M&&f.modes&&f.modes[M]?f.modes[M].ch:f.ch)||1),0),a=u>=1&&u%1===0?freeAddr(u,need,new Set(edT),L[0].sys||''):0;
 if(a){$('#edu').value=u;$('#eda').value=a;$('#edh').textContent='Universum '+u+': ab Adresse '+a+' sind '+need+' Kanäle am Stück frei.'}else $('#edh').textContent='In Universum '+u+' gibt es keinen freien Block mit '+need+' Kanälen.'};
function undoEdit(){const S=undoS.pop();if(!S){toast('Nichts rückgängig zu machen.');return}
 S.forEach(x=>{const f=x.f;if('fid' in x){f.fid=x.fid;f.name=x.name}f.u=x.u;f.a=x.a;f.abs=x.abs;f.mode=x.mode;f.ch=x.ch;f.layer=x.layer;const sync=f.wr==null||f.wr===sig(f);f.edited=x.edited||!sync;f.saved=f.edited&&x.saved&&sync;if(!f.edited&&f.wr==null)f.orig=x.orig});
 markClashes();applyFilter(false);updNav();refreshDmx();mkLabels();if(sel!=null&&fx[sel]){setDet(sel);if(!$('#det3').hidden)panel(sel)}toast('Letzte Änderung zurückgenommen ('+S.length+' Lampe'+(S.length>1?'n':'')+').')}
function applyEdit(){const U=$('#edu').value.trim(),A=$('#eda').value.trim(),M=$('#edm').value,LY=$('#edl').value.trim(),u=U?+U:null,a=A?+A:null;
 if((U&&!(u>=1&&u%1===0))||(A&&!(a>=1&&a<=512&&a%1===0))){$('#edh').textContent='Ungültig: Universum ab 1, Adresse 1–512 (ganze Zahlen).';return}
 if(u!=null&&a==null&&edT.length===1&&!fx[edT[0]].a){$('#edh').textContent='Diese Lampe hat noch keine Adresse. Bitte auch eine Adresse eintragen.';return}
 const L=edT.map(i=>fx[i]).sort((x,y)=>{const p=curList.indexOf(x),q=curList.indexOf(y);return(p<0?1e9:p)-(q<0?1e9:q)||x.i-y.i});
 let cu=u??(L[0].u||1),ca=a,n=0,skip=0,ohneA=0,dupF='';const GE=new Set(),snap=L.map(f=>({f,u:f.u,a:f.a,abs:f.abs,mode:f.mode,ch:f.ch,layer:f.layer,fid:f.fid,name:f.name,edited:!!f.edited,saved:!!f.saved,orig:f.orig}));
 L.forEach(f=>{f.orig=f.orig||{u:f.u,a:f.a,mode:f.mode,layer:f.layer,fid:f.fid,name:f.name};let ch=false;
  if(M){if(f.modes&&M in f.modes){if(f.mode!==M){f.mode=M;f.ch=f.modes[M].ch;ch=true}}else skip++}
  if(LY&&LY!==f.layer){f.layer=LY;ch=true}
  if(L.length===1){const FI=$('#edi').value.trim(),NM=$('#ednm').value.trim();if(FI!==String(f.fid||'')){f.fid=FI;ch=true;if(FI&&fx.some(o=>o!==f&&o.sys===f.sys&&String(o.fid||'')===FI))dupF=FI}if(NM&&NM!==f.name){f.name=NM;ch=true}}
  if(a!=null){const w=f.ch||1;if(L.length>1&&ca+w-1>512){cu++;ca=1}if(f.u!==cu||f.a!==ca){f.u=cu;f.a=ca;ch=true}ca+=w}else if(u!=null&&!f.a)ohneA++;else if(u!=null&&u!==f.u){f.u=u;ch=true}
  if(f.u&&f.a)f.abs=(f.u-1)*512+f.a;if(ch){f.edited=true;f.saved=false;n++;GE.add(f)}});
 if(n){undoS.push(snap.filter(x=>GE.has(x.f)));if(undoS.length>30)undoS.shift()}
 $('#edd').hidden=true;markClashes();applyFilter(false);updNav();refreshDmx();mkLabels();if(sel!=null&&fx[sel]){setDet(sel);if(!$('#det3').hidden)panel(sel)}
 const ueb=L.filter(f=>GE.has(f)&&f.a&&f.a+(f.ch||1)-1>512).length;if(!n&&!skip&&!ohneA){toast('Nichts geändert.');return}
 toast(n+' Lampe'+(n===1?'':'n')+' geändert'+(ohneA?' · '+ohneA+' ohne Adresse übersprungen':'')+(ueb?' · Achtung: '+(ueb===1?'eine Lampe ragt':ueb+' Lampen ragen')+' über Adresse 512 hinaus':'')+(skip?' · '+skip+' ohne passenden Modus':'')+(dupF?' · Achtung: FID '+dupF+' ist jetzt doppelt vergeben':'')+(a!=null&&L.some(f=>resAt(f.u,f.a,f.ch,f.sys||'').length)?' · Achtung: Adresse ist schon durch eine nicht geladene Lampe belegt':'')+' – über ☰ speichern oder rückgängig machen.')}
$('#edok').onclick=applyEdit;$('#edno').onclick=()=>{$('#edd').hidden=true};$('#edd').onclick=e=>{if(e.target.id==='edd')$('#edd').hidden=true};
const uid=()=>(crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:r&3|8).toString(16)})).toUpperCase();
function mat2s(m){const e=m.elements,r=n=>{const v=+n.toFixed(6);return Object.is(v,-0)?0:v};return'{'+[e[0],e[1],e[2]].map(r)+'}{'+[e[4],e[5],e[6]].map(r)+'}{'+[e[8],e[9],e[10]].map(r)+'}{'+[e[12]*1000,e[13]*1000,e[14]*1000].map(r)+'}'}
/* Fragen, wie gespeichert wird: als neue Datei oder – bei einer MVR aus einem Projekt – die geöffnete ersetzen */
function saveHow(){return new Promise(res=>{let v=null;const inP=!!(curFile&&curFile.id);openList('Wie speichern?','<p>'+(inP?''+(curFile.srv?'„'+esc(fileName)+'“ ist die Serverfassung – sie bleibt unverändert. Deine Änderung landet in deiner eigenen Kopie des Projekts (unter „Eigene Projekte“): als neue Datei oder als Ersatz dieser Datei in der Kopie.':'„'+esc(fileName)+'“ liegt im Projekt. Die Änderungen als neue Datei speichern oder die geöffnete Datei im Projekt ersetzen?')+'':'Diese MVR ist einzeln geöffnet (nicht aus einem Projekt) – die App kann die Originaldatei nicht überschreiben. Sie wird als neue Datei gespeichert.')+'</p><div class="sqb"><button class="btn" data-sv="new" type="button">Als neue Datei speichern</button>'+(inP?'<button class="btn ghost" data-sv="replace" type="button">Geöffnete Datei ersetzen</button>':'')+'</div>').then(()=>res(v));$('#cfb').querySelectorAll('[data-sv]').forEach(b=>{b.onclick=()=>{v=b.dataset.sv;if(openList.done)openList.done(true)}})}).then(v=>v==='replace'?new Promise(r=>openList('Datei ersetzen?','<p>'+(curFile&&curFile.srv?'In deiner eigenen Kopie wird „'+esc(fileName)+'“ durch die geänderte Fassung ersetzt (die Serverfassung bleibt).':'„'+esc(fileName)+'“ wird im Projekt durch die geänderte Fassung ersetzt.')+' Das lässt sich nicht rückgängig machen – auf Wunsch vorher „Als neue Datei“ wählen.</p>','Ersetzen').then(ok=>r(ok?'replace':null))):v)}
async function fReplace(id,buf){await dbTx(['files','data'],'readwrite',t=>{const fs=t.objectStore('files');fs.get(id).onsuccess=e=>{const m=e.target.result;if(m)fs.put(Object.assign({},m,{size:buf.byteLength,changed:Date.now(),srvName:undefined,srvHash:undefined}))};t.objectStore('data').put({id,data:buf})})}
/* Ganze MVR um 90° drehen (um die senkrechte Achse durch den Nullpunkt): Ansicht, Pläne und Abstände drehen sofort mit;
   in der Datei bekommt jedes Objekt direkt unter einem Layer die gedrehte Matrix, so stimmt es auch in anderen Programmen. */
let ROT=0,ROT0=0,ROTB=0;   // ROT0 = zuletzt gespeichert, ROTB = Ausrichtung der Datei unter fileName
function rotMvr(deg){if(!fx.length||!mvrDoc||!world)return;if(TV)trvClose();const R=new THREE.Matrix4().makeRotationZ(-deg*Math.PI/180),TR=trefGet(),alt=trs().G.filter(g=>!g.vert).map(g=>({o:g.pcs[0].o,v:TR[g.sig],p:g.o0.clone().addScaledVector(g.d,g.ref)}));
 mvrDoc.querySelectorAll('Scene > Layers > Layer').forEach(ly=>{const L=mvrMat(ly),K=L.clone().invert().multiply(R).multiply(L),cl=kid(ly,'ChildList');if(!cl)return;[...cl.children].forEach(el=>{let mt=kid(el,'Matrix');const N=K.clone().multiply(mvrMat(el));if(!mt){mt=mvrDoc.createElement('Matrix');el.insertBefore(mt,el.firstChild)}mt.textContent=mat2s(N)})});
 world.rotation.z-=deg*Math.PI/180;wUpd();ROT=((ROT+deg)%360+360)%360;TRS=null;FLY=null;closePanel();ansDreh(R);
 /* Bezugspunkte bleiben an derselben Stelle der Traverse, auch wenn sich ihr Anfang durch das Drehen ändert */
 {const T=trefAll(),k=trefKey(),N={};trs().G.forEach(g=>{const a=alt.find(a=>g.pcs.some(p=>p.o===a.o));if(!a||!a.v)return;const s=+Math.max(0,Math.min(g.len,a.p.applyMatrix4(R).sub(g.o0).dot(g.d))).toFixed(4);if(typeof a.v==='object')N[g.sig]={m:a.v.m,s};else if(s)N[g.sig]=s});if(T[k]&&T[k]._ud)N._ud=T[k]._ud;if(Object.keys(N).length||T[k]){T[k]=N;try{localStorage.setItem('mvr-tref',JSON.stringify(T))}catch(e){}}TRS=null}
 try{if(measOn)setMeas(false)}catch(e){}try{if(AR)areaEnd()}catch(e){}try{mkLabels();markSel()}catch(e){}renderTable();if(sel!=null&&fx[sel]){setDet(sel);if(!$('#det3').hidden)panel(sel)}try{fit(lastAll,curPre)}catch(e){}dirty=true}
function rotDlg(){const txt=()=>'<p>Dreht die ganze MVR um die senkrechte Achse (von oben gesehen). Draufsicht, Vorder-/Seitenansicht, Pläne, Hängeplan und die Zählrichtung der Abstände drehen mit.</p><p style="font-size:18px">Aktuell: <b>'+(ROT?ROT+'° gedreht':'wie in der Datei')+'</b></p><div class="sqb"><button class="btn" data-rt="-90" type="button">↺ 90° links</button><button class="btn" data-rt="90" type="button">↻ 90° rechts</button><button class="btn ghost w" data-rt="180" type="button">180° drehen</button>'+(ROT?'<button class="btn ghost w" data-rt="0" type="button">Zurück wie in der Datei</button>':'')+'</div>'+(ROT!==ROT0?'<div class="sqb"><button class="btn w" data-rs="1" type="button">Mit neuer Ausrichtung speichern …</button></div><p>Du wirst gefragt, ob eine neue Datei entsteht oder – bei einer MVR aus dem Projekt – die geöffnete ersetzt wird.</p>':''),
 bind=()=>{const sb=$('#cfb').querySelector('[data-rs]');if(sb)sb.onclick=()=>{if(openList.done)openList.done(false);saveMvr()};$('#cfb').querySelectorAll('[data-rt]').forEach(b=>{b.onclick=()=>{const d=+b.dataset.rt;rotMvr(d===0?(360-ROT)%360:d);$('#cfb').innerHTML=txt();bind();toast(ROT?'MVR um '+ROT+'° gedreht.':'Ausrichtung wie in der Datei.')}})};
 openList('MVR drehen',txt());bind()}
$('#mrot').onclick=rotDlg;
/* Speichern: schreibt Adressen, Modus und Layer in eine NEUE MVR-Datei (Original bleibt unverändert) */
function writeEdits(){const E=fx.filter(f=>f.edited&&f.el);if(!E.length)return 0;wUpd();const doc=mvrDoc,layers=[...doc.querySelectorAll('Scene > Layers > Layer')];
  for(const f of E){const el=f.el;
   if(f.u&&f.a){let A=kid(el,'Addresses');if(!A){A=doc.createElement('Addresses');el.appendChild(A)}
    let ad=kids(A,'Address').find(x=>(x.getAttribute('break')||'0')==='0')||kids(A,'Address')[0];if(!ad){ad=doc.createElement('Address');ad.setAttribute('break','0');A.appendChild(ad)}
    ad.textContent=ad.textContent.includes('.')?f.u+'.'+f.a:String((f.u-1)*512+f.a)}
   else{/* Lampe hat keine Adresse (mehr), z. B. nach Rückgängig: früher geschriebene entfernen */const A=kid(el,'Addresses'),ad=A&&(kids(A,'Address').find(x=>(x.getAttribute('break')||'0')==='0')||kids(A,'Address')[0]);if(ad&&addr(ad.textContent)){ad.remove();if(!A.children.length)A.remove()}}
   const gm=kid(el,'GDTFMode');if(gm&&f.mode)gm.textContent=f.mode;
   let fe=kid(el,'FixtureID');const fv=String(f.fid||'');if(fe){if(fe.textContent.trim()!==fv)fe.textContent=fv}else if(fv){fe=doc.createElement('FixtureID');fe.textContent=fv;el.appendChild(fe)}const fn=kid(el,'FixtureIDNumeric');if(fn&&/^\d+$/.test(fv)&&fn.textContent.trim()!==fv)fn.textContent=fv;
   if(f.name&&f.name!=='(ohne Name)'&&el.getAttribute('name')!==f.name)el.setAttribute('name',f.name);
   let cur=el.parentNode;while(cur&&cur.tagName!=='Layer')cur=cur.parentNode;
   if(f.layer&&(!cur||(cur.getAttribute('name')||LEER)!==f.layer)){let ly=layers.find(l=>(l.getAttribute('name')||LEER)===f.layer);
    if(!ly){ly=doc.createElement('Layer');ly.setAttribute('uuid',uid());ly.setAttribute('name',f.layer);const m0=doc.createElement('Matrix');m0.textContent='{1,0,0},{0,1,0},{0,0,1},{0,0,0}';ly.appendChild(m0);doc.querySelector('Scene > Layers').appendChild(ly);layers.push(ly)}
    let cl=kid(ly,'ChildList');if(!cl){cl=doc.createElement('ChildList');ly.appendChild(cl)}
    let mt=kid(el,'Matrix');if(!mt){mt=doc.createElement('Matrix');el.insertBefore(mt,el.firstChild)}
    mt.textContent=mat2s(mvrMat(ly).invert().multiply(f.g.matrixWorld)); /* Weltposition bleibt erhalten */cl.appendChild(el)}
   f.wr=sig(f)}
  return E.length}
/* MVR-Archiv aus einem (ggf. zugeschnittenen) Dokument bauen; trim=true lässt nicht mehr benötigte GDTF-/Modelldateien weg */
function packMvr(doc,trim,extra){let xs=new XMLSerializer().serializeToString(doc);if(!xs.startsWith('<?xml'))xs='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'+xs;
 const rk=mvrL['generalscenedescription.xml'],out={},refs=new Set(),bn=x=>x.toLowerCase().replace(/^.*[\\/]/,'');
 if(trim){for(const e of doc.getElementsByTagName('GDTFSpec')){const v=bn(e.textContent.trim());if(v){refs.add(v);refs.add(v+'.gdtf')}}
  for(const e of doc.getElementsByTagName('Geometry3D')){const v=bn(e.getAttribute('fileName')||'');if(v){refs.add(v);refs.add(v+'.3ds')}}}
 for(const k in mvrZ){if(k===rk){out[k]=[new TextEncoder().encode(xs),{level:9}];continue}if(trim&&/\.(gdtf|3ds|glb|gltf)$/i.test(k)&&!refs.has(bn(k)))continue;out[k]=[mvrZ[k],{level:/\.(png|jpe?g)$/i.test(k)?0:9}]}
 if(extra)extra.forEach(v=>{out[v.file]=[v.bytes,{level:9}]});
 return fflate.zipSync(out)}
const safeName=n=>n.replace(/\.mvr$/i,'').replace(/[\\/:*?"<>|]+/g,'_').trim()||'MVR';
/* freier Dateiname: nie wie die geöffnete Datei oder eine andere im Projekt p – Bezugspunkte, Ansichten usw. hängen am Dateinamen */
async function freiName(n,p){const S=new Set([fileName]);if(p)(await pList()).f.forEach(f=>{if(f.pid===p&&f.kind!=='pdf')S.add(f.name)});if(!S.has(n))return n;const b=safeName(n);let k=2;while(S.has(b+'_'+k+'.mvr'))k++;return b+'_'+k+'.mvr'}
async function saveMvr(){const E=fx.filter(f=>f.edited&&f.el),rd=((ROT-ROT0)%360+360)%360;if(!E.length&&!ROT){toast('Keine Änderungen vorhanden.');return}
 const rows=E.map(f=>{const o=f.orig||{},c=[];if(o.u!==f.u||o.a!==f.a)c.push('Adresse '+(o.u?o.u+'.'+o.a:'–')+' → <b>'+(f.u?f.u+'.'+f.a:'–')+'</b>');if(o.mode!==f.mode)c.push('Modus '+esc(o.mode||'–')+' → <b>'+esc(f.mode||'–')+'</b>');if(o.layer!==f.layer)c.push('Layer '+esc(o.layer||'–')+' → <b>'+esc(f.layer||'–')+'</b>');if('fid' in o&&o.fid!==f.fid)c.push('FID '+esc(o.fid||'–')+' → <b>'+esc(fidT(f)||'–')+'</b>');if('name' in o&&o.name!==f.name)c.push('Name '+esc(o.name||'–')+' → <b>'+esc(f.name)+'</b>');
  return'<div class="r"><b style="color:'+esc(f.col)+';min-width:3.2em;font-size:17px">'+cell(fidT(f))+'</b><span>'+esc(f.name)+'<br>'+(c.join(' · ')||'wie im Original')+'</span></div>'}).join('');
 if(!(await openList(E.length?E.length+' Lampe'+(E.length>1?'n':'')+' geändert':'Neue Ausrichtung','<p>Diese Änderungen kommen in die neue MVR. Das Original bleibt unverändert.</p>'+(ROT?'<div class="r"><b style="min-width:3.2em;font-size:17px">↻</b><span>Ganze MVR um <b>'+ROT+'°</b> gedreht (im Uhrzeigersinn, von oben gesehen)</span></div>':'')+rows,'Weiter')))return;
 const how=await saveHow();if(!how)return;if(how==='replace'){try{const n=writeEdits(),bytes=packMvr(udStand(),false);await projFor();await fReplace(curFile.id,bytes.buffer);{/* „Import-Auswahl ändern“ muss ab jetzt die neue Fassung öffnen, mit derselben Auswahl */const S=OPN&&impGet()[impKey(OPN.file)],nf=new File([bytes],fileName);OPN={file:nf,stored:curFile};if(S)impSet(nf,S)}fx.forEach(f=>{if(f.edited)f.saved=true});merkMit(fileName);ROT0=ROTB=ROT;TRS=null;renderTable();toast('„'+fileName+'“ im Projekt ersetzt'+(n?' ('+n+' Lampen geändert'+(ROT?', '+ROT+'° gedreht':'')+')':ROT?' (neue Ausrichtung)':'')+'.')}catch(e){status('Ersetzen fehlgeschlagen: '+(e.message||e),null,true)}return}
 const nm=await askName('Wie soll die geänderte MVR heißen?',safeName(fileName||'Patch')+(ROT&&!E.length?'_gedreht':'_bearbeitet'));if(nm==null)return;
 try{let p=null;if(curFile)try{p=await projFor()}catch(e){}const n=writeEdits(),bytes=packMvr(udStand(),false),name=await freiName(safeName(nm)+'.mvr',p);saveBlob(new Blob([bytes],{type:'application/octet-stream'}),name);
  let imP=!!p;if(p)try{await fAdd(p,name,bytes.buffer)}catch(e){imP=false}fx.forEach(f=>{if(f.edited)f.saved=true});if(name!==fileName)merkMit(name);ROT0=ROT;renderTable();
  toast((n?n+' geänderte Lampen':'Neue Ausrichtung')+(ROT&&n?' und Drehung um '+ROT+'°':'')+' in „'+name+'“ geschrieben (Original unverändert)'+(imP?' – liegt auch im Projekt.':curFile?'. Im Projekt konnte sie nicht abgelegt werden.':'.'))}
 catch(e){status('Speichern fehlgeschlagen: '+(e.message||e),null,true)}}
/* ===== DMX-Detailansicht je Universum (alle 512 Adressen, Bearbeiten) ===== */
let dxU=null,dxA=null;
const emptyU=k=>({key:k,sys:String(k).split('|')[0],u:+String(k).split('|')[1],name:uname(String(k).split('|')[0],String(k).split('|')[1]),l:[],r:[],ocr:new Uint16Array(512),occ:new Uint16Array(512),cnt:new Uint8Array(512),used:0,dbl:0,over:0,unk:0,mx:0,runs:[],fit:512,free:512});
function fxRow(f){return'<div class="r" data-f="'+f.i+'" style="cursor:pointer"><b style="color:'+esc(f.col)+';min-width:3.2em;font-size:17px">'+cell(fidT(f))+'</b><span>'+esc(f.name)+' · <b>'+f.u+'.'+f.a+(f.ch?'–'+(f.a+f.ch-1):'')+'</b> · '+esc(f.mode||'–')+' · '+(f.ch?f.ch+' Kanäle':'Kanalzahl unbekannt')+(plug(f)?' · Plugbox <b>'+esc(plug(f))+'</b>':'')+(f.clash?' · ⚠ Überschneidung':'')+'</span><button class="btn" data-e="'+f.i+'" type="button">Bearbeiten</button><button class="btn" data-g="'+f.i+'" type="button">In 3D</button></div>'}
/* k = Schlüssel „System|Universum“ (ukey) */
function showUni(k){dxU=k;const M=dmxModel(),m=M.find(x=>x.key===k)||emptyU(k),u=m.u,vor=x=>nat(x.sys||'~',m.sys||'~')||x.u-m.u,pv=(M.filter(x=>vor(x)<0).pop()||{}).key,nx=(M.find(x=>vor(x)>0)||{}).key;
 $('#dxt').textContent=m.name;$('#dxp').disabled=pv==null;$('#dxn').disabled=nx==null;$('#dxp').dataset.u=pv==null?'':pv;$('#dxn').dataset.u=nx==null?'':nx;
 $('#dxs').innerHTML=m.used+' / 512 belegt · '+(m.fit?'nächste freie Adresse <b>'+(m.mx+1)+'</b> · dort passen noch <b>'+m.fit+'</b> Kanäle':'<b>bis 512 belegt</b>')+(m.free!==m.fit?' · '+(m.free-m.fit)+' frei in Lücken':'')+(m.dbl?' · ⚠ '+m.dbl+' doppelt belegt':'')+(m.over?' · ⚠ '+m.over+' über 512 hinaus':'')+(m.unk?' · '+m.unk+' ohne Kanalzahl':'');
 let h='';for(let s=0;s<512;s++){const o=m.occ[s],q=m.ocr[s],f=o?fx[o-1]:q?Object.assign({col:'#7d8590'},m.r[q-1]):null,st=f&&(s===0||(o?m.occ[s-1]!==o:m.ocr[s-1]!==q||m.occ[s-1]));
  h+='<i data-a="'+(s+1)+'" class="'+(f?'o':'')+(st?' st':'')+(dxA===s+1?' sl':'')+(m.cnt[s]>1?' db':'')+'"'+(f?' style="background:'+esc(f.col)+'" title="'+esc('FID '+(fidT(f)||'–')+' · '+f.name+(o?'':' (nicht geladen)'))+'"':'')+'>'+(st?esc(f.fid||'•'):s+1)+'</i>'}
 $('#dxg').innerHTML=h;let inf='Tippe auf eine Adresse: Du siehst die Lampe und kannst Universum, Adresse, Modus und Layer ändern.';
 if(dxA){const hit=m.l.filter(f=>dxA>=f.a&&dxA<=f.a+(f.ch||1)-1);
  if(hit.length)inf='<b>Adresse '+u+'.'+dxA+'</b>'+(hit.length>1?' – ⚠ Überschneidung von '+hit.length+' Lampen':'')+hit.map(fxRow).join('')+(m.ocr[dxA-1]?'<br>⚠ auch '+resTxt(m.r[m.ocr[dxA-1]-1]):'');
  else if(m.ocr[dxA-1])inf='<b>Adresse '+u+'.'+dxA+'</b> '+resTxt(m.r[m.ocr[dxA-1]-1]);
  else{let n=0;for(let s=dxA-1;s<512&&!m.cnt[s];s++)n++;inf='<b>Adresse '+u+'.'+dxA+'</b> ist frei · ab hier '+n+' Kanäle am Stück frei'}}
 $('#dxi').innerHTML=inf;$('#dxl').innerHTML='<b>'+m.l.length+' Lampen in '+esc(m.name)+'</b>'+m.l.slice().sort((a,b)=>a.a-b.a).map(fxRow).join('');$('#dmxd').hidden=false}
function refreshDmx(){if(!document.body.classList.contains('xt'))try{showTrv()}catch(e){}if(TV)try{trvInfo()}catch(e){}if(dmxOn())showDmx();if(!$('#dmxd').hidden)showUni(dxU)}
$('#dmxl').addEventListener('click',e=>{const b=e.target.closest('[data-u]');if(b){dxA=null;showUni(b.dataset.u);$('#dxb').scrollTop=0}});
$('#dxg').onclick=e=>{const c=e.target.closest('i[data-a]');if(c){dxA=+c.dataset.a;showUni(dxU);const f=lpAt(dxU,dxA);if(f)lampPop(f.i)}};
$('#dxb').addEventListener('click',e=>{const b=e.target.closest('[data-e],[data-g]');if(!b){const r=e.target.closest('#dxi [data-f],#dxl [data-f]');if(r)lampPop(+r.dataset.f);return}if(b.dataset.e!=null)openEdit([+b.dataset.e]);else{$('#dmxd').hidden=true;document.body.classList.remove('dmxo');to3d(+b.dataset.g)}});
$('#dxp').onclick=$('#dxn').onclick=e=>{const u=e.currentTarget.dataset.u;if(u){dxA=null;showUni(u)}};$('#dxc').onclick=()=>pop($('#dmxd'),false);
/* ===== Filter: nur bestimmte Layer / Lampentypen zeigen ===== */
let LAYS=[],SM={},curFile=null;const FL={lay:new Set(),typ:new Set()},tkey=f=>f.type||f.spec||'?';
/* shownB: nach Layer/Typ sichtbar (andere Systeme stehen grau im 3D) · shown: gehört zusätzlich zum gewählten System */
function shownB(f){return!FL.lay.has(f.layer)&&!FL.typ.has(tkey(f))}
function shown(f){return shownB(f)&&sysOn(f)}
const TRX=/truss|travers|pipe|rohr|leiter|ladder|tower|rigg/i;
/* lang und schlank = Traverse/Rohr */
function slimObj(o){const B=new THREE.Box3(),tb=new THREE.Box3(),inv=new THREE.Matrix4(),mm=new THREE.Matrix4();inv.copy(o.matrixWorld).invert();
 (function rec(x){if(x!==o&&(x.userData.fid!==undefined||x.userData.el))return;if(x.isMesh&&x.geometry){if(!x.geometry.boundingBox)x.geometry.computeBoundingBox();if(!x.geometry.boundingBox.isEmpty())B.union(tb.copy(x.geometry.boundingBox).applyMatrix4(mm.multiplyMatrices(inv,x.matrixWorld)))}x.children.forEach(rec)})(o);
 if(B.isEmpty())return false;const d=B.getSize(new THREE.Vector3()).toArray().sort((a,b)=>b-a);/* 0,1 mm Spielraum: genau 1 m breite Teile dürfen nicht je nach Rundung mal so, mal so zählen */const e=1e-4;return d[0]>=2-e&&d[1]<=1+e&&d[0]>=4*d[1]-e}
function classify(){wUpd();const OV=trovOf(fileName);
 world.traverse(o=>{const el=o.userData.el;if(!el||o.userData.fid!==undefined)return;let ly='';for(let x=o;x;x=x.parent)if(x.userData.layer!=null){ly=x.userData.layer;break}
  const au=!isPod(el)&&(trName(el,ly)||slimObj(o)),ov=OV[trovId(el)],tr=ov==null?au:!!ov;o.userData.trA=au;
  o.userData.tr=tr;if(tr)o.userData.truss=1})}
function indexScene(){classify();SM={};world.children.forEach(L=>{const n=L.userData.layer;if(n==null)return;const a=SM[n]=SM[n]||[];(function rec(o){if(o.userData.fid!==undefined)return;if(o.isMesh)a.push(o);o.children.forEach(rec)})(L)})}
function updFbar(){const a=FL.lay.size,b=FL.typ.size;$('#fbar').hidden=!(a||b);$('#fbt').textContent='Filter aktiv: '+[a?a+' Layer':'',b?b+' Lampentyp'+(b>1?'en':''):''].filter(Boolean).join(' und ')+' ausgeblendet · '+fx.filter(shown).length+' von '+fx.length+' Lampen sichtbar'}
function applyFilter(refit){pxDirty();fx.forEach(f=>{f.g.visible=shownB(f)});for(const n in SM){const on=!FL.lay.has(n);SM[n].forEach(m=>{m.visible=on})}
 if(sel!=null&&fx[sel]&&!shown(fx[sel])){closePanel();mark3d(null);sel=null;$('#det').textContent='Kein Gerät ausgewählt.'}
 updFbar();renderTable();updNav();if(refit!==false&&R)fit(lastAll,curPre);if(TV)trvVis();else if(stkOn)try{stkBuild()}catch(e){}ansNeu();dirty=true}
function fillFilter(){const lc={},tc={};fx.forEach(f=>{lc[f.layer]=(lc[f.layer]||0)+1;tc[tkey(f)]=(tc[tkey(f)]||0)+1});
 const wt=n=>(lc[n]?0:(SM[n]||[]).length?1:2),names=[...new Set(LAYS.concat(Object.keys(lc)))].map((n,i)=>[n,i]).sort((a,b)=>wt(a[0])-wt(b[0])||a[1]-b[1]).map(x=>x[0]),row=(k,v,n,on,col)=>'<label><input type="checkbox" data-'+k+'="'+esc(v)+'"'+(on?' checked':'')+'>'+(col?'<span class="sw" style="background:'+esc(col)+';margin:0"></span>':'')+'<span>'+esc(v)+'</span><i>'+n+'</i></label>';
 $('#fllay').innerHTML=names.map(n=>row('lay',n,(lc[n]||0)+' Lampen'+((SM[n]||[]).length?' · Szene':''),!FL.lay.has(n))).join('')||'<div class="empty">Keine Layer</div>';
 $('#fltyp').innerHTML=Object.keys(tc).sort(nat).map(t=>row('typ',t,tc[t]+'×',!FL.typ.has(t),tcol(t))).join('')||'<div class="empty">Keine Lampen</div>';
 $('#flinfo').textContent=fx.filter(shown).length+' von '+fx.length+' Lampen sichtbar. Ausgeblendete Layer verschwinden samt Traversen aus dem 3D-Bild und der Patch-Liste; die DMX-Übersicht zeigt weiterhin alles.'}
function openFilter(){fillFilter();$('#fld').hidden=false}
$('#fld').addEventListener('change',e=>{const c=e.target;if(c.dataset.lay!==undefined)c.checked?FL.lay.delete(c.dataset.lay):FL.lay.add(c.dataset.lay);else if(c.dataset.typ!==undefined)c.checked?FL.typ.delete(c.dataset.typ):FL.typ.add(c.dataset.typ);else return;applyFilter();fillFilter()});
$('#fld').addEventListener('click',e=>{const b=e.target;if(b.id==='fld'){$('#fld').hidden=true;return}const k=b.dataset.all||b.dataset.none;if(!k)return;const S=FL[k];S.clear();
 if(b.dataset.none)document.querySelectorAll('#fl'+k+' input').forEach(i=>S.add(i.dataset[k]));applyFilter();fillFilter()});
$('#flx').onclick=$('#flx2').onclick=()=>{$('#fld').hidden=true};$('#mfilt').onclick=$('#fbe').onclick=openFilter;$('#fbr').onclick=()=>{FL.lay.clear();FL.typ.clear();applyFilter()};

/* Lampen-Info im DMX-Patch (ab 3.16): Tipp auf eine belegte Adresse (Raster), eine Lampe im Balken der Übersicht oder eine Zeile der Liste öffnet
 ein Pop-up mit allen Angaben. ◀ ▶ (oder Wischen, Pfeiltasten) = vorige/nächste Lampe im selben Universum nach Adresse. Schließen: ✕, daneben tippen,
 Esc oder Zurück. Die Liste unter dem Raster bleibt unverändert; das Raster markiert die gezeigte Lampe mit. */
let LP=null;
const lpAt=(k,a)=>fx.find(f=>ukey(f)===k&&f.a&&(f.ch?a>=f.a&&a<=f.a+f.ch-1:a===f.a));
function lampPop(i){const f=fx[i];if(!f)return;const L=fx.filter(x=>ukey(x)===ukey(f)&&x.a).sort((a,b)=>a.a-b.a||nat(fidT(a)||a.name,fidT(b)||b.name));let k=L.indexOf(f);if(k<0){L.unshift(f);k=0}LP={L,k};lpShow()}
function lpShow(){if(!LP)return;const{L,k}=LP,f=L[k];let pos=null,tr=null;try{f.g.updateMatrixWorld(true);const p=f.g.getWorldPosition(new THREE.Vector3());pos=p.x.toFixed(2)+' / '+p.y.toFixed(2)+' / '+p.z.toFixed(2)}catch(e){}try{tr=trOf(f)}catch(e){}
 const end=f.ch?f.a+f.ch-1:0,r=[['Universum',f.u],['Adresse',f.a+(end>f.a?' – '+end:'')],['Modus',f.mode],['Kanäle',f.ch||'unbekannt'],['Typ',f.type],['Hersteller',f.mfr],['Layer',f.layer],['Traverse',tr?tr.g.label:'–'],['Position m (X/Y/Z)',pos],['3D-Modell',f.real?'ja':'nicht darstellbar']];if(plug(f))r.splice(3,0,['Plugbox',plug(f)]);
 $('#lpt').textContent='Lampe '+(k+1)+' von '+L.length+' · '+uname(f.sys,f.u);$('#lpp').disabled=k<=0;$('#lpn').disabled=k>=L.length-1;$('#lpj').hidden=!showJump();
 $('#lpb').innerHTML='<div class="lph"><b style="color:'+esc(f.col)+'">'+cell(fidT(f))+'</b>'+esc(f.name||'')+'</div><div class="lpg">'+r.map(([a,b])=>'<i>'+a+'</i><span>'+cell(b)+'</span>').join('')+'</div>'
  +(f.clash&&f.cl&&f.cl.length?'<div class="lpw cr">⚠ Adressüberschneidung mit '+f.cl.map(c=>'<button class="lk" data-lp="'+c.i+'" type="button">FID '+esc(fidT(c)||'–')+' '+esc(c.name||'')+'</button>').join(', ')+'</div>':'')
  +(f.notes&&f.notes.length?'<div class="lpw">'+f.notes.map(esc).join('<br>')+'</div>':'')+(note(f)?'<div class="dn">✎ '+esc(note(f))+'</div>':'');
 $('#lpd').hidden=false;if(!$('#dmxd').hidden&&dxU===ukey(f)&&dxA!==f.a){dxA=f.a;showUni(dxU)}}
function lpClose(){$('#lpd').hidden=true;LP=null}
const lpStep=d=>{if(!LP)return;const k=LP.k+d;if(k<0||k>=LP.L.length)return;LP.k=k;lpShow()};
const lpGo=fn=>()=>{if(!LP)return;const i=LP.L[LP.k].i;lpClose();fn(i)};
$('#lpx').onclick=lpClose;$('#lpp').onclick=()=>lpStep(-1);$('#lpn').onclick=()=>lpStep(1);
$('#lpd').addEventListener('click',e=>{if(e.target.id==='lpd'){lpClose();return}const b=e.target.closest('[data-lp]');if(b)lampPop(+b.dataset.lp)});
$('#lpe').onclick=lpGo(i=>openEdit([i]));
$('#lp3').onclick=lpGo(i=>{$('#dmxd').hidden=true;document.body.classList.remove('dmxo');to3d(i)});
$('#lpj').onclick=lpGo(i=>{$('#dmxd').hidden=true;document.body.classList.remove('dmxo');toPatch(i)});
{let x0=null,y0=0;const d=$('#lpd');d.addEventListener('touchstart',e=>{const t=e.touches[0];x0=t.clientX;y0=t.clientY},{passive:true});
 d.addEventListener('touchend',e=>{if(x0==null)return;const t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;x0=null;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)lpStep(dx<0?1:-1)},{passive:true})}
addEventListener('keydown',e=>{if($('#lpd').hidden||/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||''))return;if(e.key==='ArrowLeft'){lpStep(-1);e.preventDefault()}else if(e.key==='ArrowRight'){lpStep(1);e.preventDefault()}else if(e.key==='Escape')lpClose()});
