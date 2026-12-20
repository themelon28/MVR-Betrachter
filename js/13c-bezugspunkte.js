// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// Bezugspunkte der Traversen: eintippen (Traversen-Fenster und Liste) und im 3D anzeigen
'use strict';
/* Enden nach ihrer Lage benennen (Draufsicht: oben = hinten), schräge Traversen mit beidem */
function trEnds(g){if(g.vert)return['unten','oben'];if(Math.abs(g.d.x)>.26&&Math.abs(g.d.y)>.26){const p=g.o0,q=g.o0.clone().addScaledVector(g.d,g.len),n=(a,b)=>(a.y>b.y?'hinten':'vorne')+' '+(a.x<b.x?'links':'rechts');return[n(p,q),n(q,p)]}return g.quer?['links','rechts']:['hinten','vorne']}
/* Zeile mit Textfeld „2,50 m ab Ende links“ und Knöpfen für beide Enden und die Mitte */
const refRow=g=>{const e=trEnds(g);return'<div class="rfr"><input class="rfi" type="text" inputmode="decimal" autocomplete="off" maxlength="8" value="'+m2(g.ref)+'" aria-label="Bezugspunkt in Metern"><span>m ab Ende '+e[0]+'</span></div><div class="rfb"><button class="btn ghost" type="button" data-rf="0">Ende '+e[0]+'</button><button class="btn ghost" type="button" data-rf="'+(g.len/2)+'">Mitte</button><button class="btn ghost" type="button" data-rf="'+g.len+'">Ende '+e[1]+'</button></div>'};
/* Eingabe → Meter (Komma oder Punkt), auf die Traverse begrenzt; null = keine Zahl */
function refVal(s,len){s=String(s).trim().replace(',','.');if(!/^\d*\.?\d+$|^\d+\.$/.test(s))return null;return Math.min(len,parseFloat(s))}
function refApply(){TRS=null;FLY=null;dirty=true}
/* Traversen-Fenster: Feld oben in der Liste, die Abstände darunter rechnen beim Tippen mit */
function refBox(){const b=$('#trrf'),g=TV&&TV.g;if(!b)return;b.hidden=!g||g.vert;if(b.hidden){b.innerHTML='';return}b.innerHTML='<h4>Bezugspunkt (0 m)</h4>'+refRow(g)+'<p class="tm" id="rfm">Ab hier zählen alle Abstände, auch in Plänen und auf Etiketten.</p>';
 const inp=b.querySelector('.rfi'),set=v=>{const s=g.sig,k=TV.i;trefSet(s,+v.toFixed(3));refApply();const L=trAll();TV.g=L[k]&&L[k].sig===s?L[k]:L.find(x=>x.sig===s)||L[k];trvInfo(true)},msg=t=>{$('#rfm').textContent=t||'Ab hier zählen alle Abstände, auch in Plänen und auf Etiketten.';$('#rfm').classList.toggle('cr',!!t)};let t=0;
 const go=()=>{clearTimeout(t);const v=refVal(inp.value,g.len);if(v==null){msg('Bitte eine Länge in Metern eintippen, z. B. 2,50.');return false}msg(parseFloat(inp.value.replace(',','.'))>g.len+.005?'Die Traverse ist nur '+m2(g.len)+' m lang.':'');set(v);return true};
 inp.onfocus=()=>inp.select();inp.oninput=()=>{clearTimeout(t);t=setTimeout(go,250)};inp.onkeydown=e=>{if(e.key==='Enter')inp.blur()};inp.onchange=()=>{if(!TV||TV.g.sig!==g.sig)return;if(go()){renderTable();msg('')}inp.value=m2(TV.g.ref)};
 b.querySelectorAll('[data-rf]').forEach(x=>x.onclick=()=>{clearTimeout(t);set(+x.dataset.rf);inp.value=m2(TV.g.ref);msg('');renderTable()})}
/* Liste aller Traversen (Menü „Bearbeiten“) */
function trefDlg(){const T=trs(),G=T.ord.map(k=>T.G[k]).filter(g=>!g.vert),fix='<p style="margin-top:18px"><button class="lk" id="tzgo" type="button">Falsch erkannte Traversen korrigieren …</button></p>',go=()=>{$('#tzgo').onclick=()=>{if(openList.done)openList.done(false);tzStart()}};
 if(!G.length){openList('Bezugspunkte der Traversen','<p>Keine waagerechten Traversen mit Lampen erkannt.</p>'+fix);go();return}
 openList('Bezugspunkte der Traversen','<p>Von hier aus zählen die Abstände der Lampen (0 m, rotes X im Plan). Meter eintippen oder Ende / Mitte wählen. Lampen davor bekommen negative Werte.</p>'
  +G.map(g=>'<div class="rfg" data-sig="'+g.sig+'"><b>'+esc(g.label)+'</b> <small>'+m2(g.len)+' m lang</small>'+refRow(g)+'</div>').join('')
  +'<div class="r"><span><b>Toleranz Lampe ↔ Traverse: <em id="ttv">'+Math.round(ttol()*100)+' cm</em></b><br><small>So weit darf eine Lampe von der Traverse entfernt sein und wird ihr trotzdem zugeordnet (Standard 30 cm).</small><br><input id="tts" class="sl" type="range" min="0" max="60" step="5" value="'+Math.round(ttol()*100)+'" style="width:100%"></span><button class="btn ghost" id="ttr" type="button">30 cm</button></div>'+fix,'Übernehmen');go();
 const G2=new Map(G.map(g=>[g.sig,g])),ts=$('#tts'),tv=$('#ttv'),apply=v=>{try{localStorage.setItem('mvr-ttol',String(v/100))}catch(e){}refApply();slFill(ts);const T2=trs();tv.textContent=v+' cm · '+fx.filter(f=>T2.of.get(f.i).g>=0).length+' von '+fx.length+' Lampen an Traversen'};
 slFill(ts);ts.oninput=()=>{tv.textContent=ts.value+' cm'};ts.onchange=()=>{apply(+ts.value);renderTable()};$('#ttr').onclick=()=>{ts.value=30;apply(30);renderTable()};
 $('#cfb').querySelectorAll('.rfg').forEach(r=>{const inp=r.querySelector('.rfi'),g=G2.get(r.dataset.sig);inp.onfocus=()=>inp.select();inp.oninput=()=>inp.classList.toggle('bad',refVal(inp.value,g.len)==null);inp.onchange=()=>{const v=refVal(inp.value,g.len);if(v!=null)inp.value=m2(v)};r.querySelectorAll('[data-rf]').forEach(b=>b.onclick=()=>{inp.value=m2(+b.dataset.rf);inp.classList.remove('bad');inp.dataset.x=b.dataset.rf;})});
 $('#cfok').onclick=()=>{const bad=$('#cfb').querySelector('.rfi.bad');if(bad){bad.focus();return}$('#cfb').querySelectorAll('.rfg').forEach(r=>{const g=G2.get(r.dataset.sig),inp=r.querySelector('.rfi'),v=refVal(inp.value,g.len),x=inp.dataset.x!=null&&m2(+inp.dataset.x)===inp.value?+inp.dataset.x:v;/* unverändert: genauen Wert behalten */if(v!=null&&inp.value!==m2(g.ref))trefSet(g.sig,+x.toFixed(3))});refApply();if(openList.done)openList.done(true);renderTable();detRefresh();toast('Bezugspunkte übernommen. Pläne, Etiketten und Abstände rechnen ab jetzt damit.')}}
$('#mtref').onclick=trefDlg;
/* Anzeige im 3D: rotes X am Bezugspunkt jeder waagerechten Traverse mit Lampen (im Traversen-Fenster nur an dieser) */
let refOn=false,RFL=[],RFK=null;try{refOn=localStorage.getItem('mvr-refx')==='1'}catch(e){}
function refLbl(){const c=$('#rfx');if(!refOn||!fx.length||!world||!Cam){if(!c.hidden){c.hidden=true;c.innerHTML='';RFL=[];RFK=null}return}const T=trs(),cv=$('#c'),w=cv.clientWidth,h=cv.clientHeight,v=new THREE.Vector3();
 if(!RFK||RFK.T!==T||RFK.v!==WU.v||RFK.g!==(TV?TV.g.sig:'')){RFK={T,v:WU.v,g:TV?TV.g.sig:''};c.innerHTML='';RFL=(TV?[T.G.find(g=>g.sig===TV.g.sig)].filter(Boolean):T.ord.map(k=>T.G[k])).filter(g=>!g.vert).map(g=>{const e=document.createElement('b');e.textContent='✕';e.title='Bezugspunkt '+g.label;c.appendChild(e);return{g,e}});c.hidden=false}
 const vis=o=>{for(let x=o;x&&x!==world;x=x.parent)if(!x.visible)return false;return true};
 RFL.forEach(l=>{let on=l.g.pcs.some(p=>{let m=null;p.o.traverse(x=>{if(!m&&x.isMesh)m=x});return m&&vis(m)});if(on){v.copy(l.g.o).project(Cam);on=v.z>-1&&v.z<1&&Math.abs(v.x)<1.05&&Math.abs(v.y)<1.05}l.e.style.display=on?'':'none';if(on)l.e.style.transform='translate('+((v.x+1)/2*w).toFixed(1)+'px,'+((1-v.y)/2*h).toFixed(1)+'px) translate(-50%,-50%)'})}
$('#mrefx').onclick=()=>{refOn=!refOn;try{localStorage.setItem('mvr-refx',refOn?'1':'0')}catch(e){}dirty=true};
