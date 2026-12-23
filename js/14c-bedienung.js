// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// Bedienung am PC (ab 3.29, in beiden Designs gleich): direkt in der Tabelle ändern, Hervorheben beim Überfahren, Treffer der Suche, Tastenkürzel
'use strict';
/* Offene Fenster, vor denen Tastenkürzel der Hauptansicht schweigen. trv=true: die 3D-Ansicht einer Traverse zählt nicht (dort sollen die Pfeiltasten gehen) */
const OFFEN=['#start','#wprog','#menu','#xsl','#qrv','#qsv','#ntv','#jml','#vwl','#pvd','#cld','#pxd','#edd','#crd','#fld','#exd','#pld','#std','#skd','#dgd','#dmxd','#nmd','#cfd','#lpd','#svd'];
function offen(trv){return OFFEN.some(q=>{const x=$(q);return x&&!x.hidden})||(!trv&&!$('#trd').hidden)}
const maus=e=>e.pointerType==='mouse'||e.pointerType==='pen';

/* ===== Direkt in der Tabelle ändern: Doppelklick (Maus/Stift) oder F2. Auf dem Handy bewusst nicht – dort bleibt „Bearbeiten“, damit nichts versehentlich verstellt wird =====
 Übernommen wird über openEdit/applyEdit, also mit denselben Regeln wie im Fenster (Rückgängig, Konflikte, doppelte FID, fortlaufend bei mehreren). */
let IE=null;   // {i,k,td,alt,el}
const ieK=()=>['fid',...tcols()],IEOK=new Set(['fid','u','a','ua','mode','name']);
const ieRow=i=>document.querySelector('#tb tr[data-i="'+i+'"]');
function ieVal(f,k){return k==='ua'?(f.u?f.u+'.'+(f.a||''):''):k==='name'?(f.name==='(ohne Name)'?'':f.name||''):String(f[k]==null?'':f[k])}
function ieOpen(i,k){if(IE&&!ieEnd(true))return false;const f=fx[i],tr=ieRow(i),c=ieK().indexOf(k);if(!f||!tr||c<0||!IEOK.has(k))return false;const td=tr.cells[c];
 let el;if(k==='mode'){const M=f.modes?Object.keys(f.modes):[];if(!M.length||M.length===1&&M[0]===f.mode){toast('Für diese Lampe ist kein weiterer Modus bekannt.');return false}
  el=document.createElement('select');if(!M.includes(f.mode))el.add(new Option(f.mode||'–',''));M.forEach(m=>el.add(new Option(m+(f.modes[m].ch?' · '+f.modes[m].ch+' Kanäle':''),m)));el.value=M.includes(f.mode)?f.mode:''}
 else{el=document.createElement('input');el.type='text';el.value=ieVal(f,k);el.maxLength=k==='name'?80:20;if(/^(u|a|ua)$/.test(k))el.inputMode='decimal';el.autocomplete='off';el.spellcheck=false}
 el.className='iei';el.setAttribute('aria-label',{fid:'FID',u:'Universum',a:'DMX-Adresse',ua:'Universum.Adresse',mode:'Modus',name:'Name'}[k]);
 IE={i,k,td,alt:td.innerHTML,el,v0:el.value,pd:false};td.style.width=td.offsetWidth+'px';td.textContent='';td.classList.add('ied');td.append(el);el.focus();if(el.select)el.select();
 el.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();ieEnd(true)}else if(e.key==='Escape'){e.preventDefault();ieEnd(false)}else if(e.key==='Tab'){e.preventDefault();ieTab(e.shiftKey?-1:1)}
  else if((e.ctrlKey||e.metaKey)&&/^[sf]$/i.test(e.key))e.preventDefault()});
 ['pointerdown','click','dblclick'].forEach(n=>el.addEventListener(n,e=>e.stopPropagation()));
 if(k==='mode')el.addEventListener('change',()=>ieEnd(true));else el.addEventListener('input',iePruef);
 /* Klick daneben übernimmt. Erst nach dem Loslassen neu zeichnen, sonst ginge der Klick auf die neue Zeile verloren. */
 el.addEventListener('blur',()=>{const me=IE;if(!me||me.el!==el)return;const go=()=>{if(IE===me&&!ieEnd(true,true))ieEnd(false)};if(iePD)addEventListener('pointerup',()=>setTimeout(go,40),{once:true});else setTimeout(go,0)});
 return true}
let iePD=false;addEventListener('pointerdown',()=>{iePD=true},true);['pointerup','pointercancel'].forEach(n=>addEventListener(n,()=>{iePD=false},true));
/* Eingabe lesen: {u,a} bzw. {v}; null = ungültig */
function ieRead(k,v){v=v.trim();const U=n=>n>=1&&n%1===0,A=n=>U(n)&&n<=512;if(k==='ua'){const m=/^(\d+)\s*[.,\/ ]\s*(\d+)$/.exec(v);return m&&U(+m[1])&&A(+m[2])?{u:+m[1],a:+m[2]}:null}if(k==='u')return U(+v)?{u:+v}:null;if(k==='a')return A(+v)?{a:+v}:null;return{v}}
const ieIds=()=>multi&&msel.size>1&&msel.has(IE.i)&&!/^(fid|name)$/.test(IE.k)?[...msel]:[IE.i];
/* schon beim Tippen: ungültig = rot, belegt = Hinweis mit FID */
function iePruef(){if(!IE)return;const f=fx[IE.i],v=IE.el.value,r=v.trim()?ieRead(IE.k,v):{};let t='';if(!r)t=IE.k==='u'?'Universum: ganze Zahl ab 1':IE.k==='ua'?'Universum.Adresse, z. B. 2.101':'Adresse: 1 bis 512';
 else if((r.u||r.a)&&ieIds().length===1){const u=r.u||f.u||1,a=r.a||f.a,e=a+(f.ch||1)-1,o=a&&fx.find(x=>x!==f&&x.u===u&&(x.sys||'')===(f.sys||'')&&x.a&&x.a<=e&&x.a+(x.ch||1)-1>=a);if(o)t='Belegt durch FID '+(fidT(o)||'–')+' ('+o.u+'.'+o.a+')'}
 IE.el.classList.toggle('bad',!!t);IE.el.title=t}
/* Ende: ok=true übernimmt. Liefert false, wenn die Eingabe ungültig ist (Feld bleibt offen). still=true: ohne Feld offen zu halten */
function ieEnd(ok,still){if(!IE)return true;const{i,k,td,alt,el,v0}=IE,zu=()=>{IE=null;if(td.isConnected){td.innerHTML=alt;td.classList.remove('ied');td.style.width=''}};if(!ok||!td.isConnected){zu();return true}
 const v=el.value;if(v===v0||!v.trim()){zu();return true}const r=ieRead(k,v);if(!r){iePruef();toast('Nicht übernommen – '+(el.title||'ungültige Eingabe')+'.');if(!still)el.focus();return false}
 const ids=ieIds();zu();openEdit(ids);if(r.u)$('#edu').value=r.u;if(r.a)$('#eda').value=r.a;if(k==='mode')$('#edm').value=v;else if(k==='fid')$('#edi').value=r.v;else if(k==='name')$('#ednm').value=r.v;applyEdit();
 const f=fx[i],tr=ieRow(i);if(tr)tr.scrollIntoView({block:'nearest'});if(f.clash&&/^(u|a|ua|mode)$/.test(k))toast('Geändert – Achtung: Adresskonflikt mit FID '+(f.cl||[]).slice(0,3).map(x=>fidT(x)||'–').join(', ')+'. Rückgängig über ☰.');return true}
function ieTab(d){const{i,k}=IE,L=ieK().filter(x=>IEOK.has(x));let j=L.indexOf(k)+d;if(!ieEnd(true))return;for(;L[j];j+=d)if(!(L[j]==='mode'&&Object.keys(fx[i].modes||{}).length<2)){ieOpen(i,L[j]);return}}
/* Doppelklick: es zählt die Zelle des ersten Klicks – durch das Auswählen kann die Tabelle etwas nach unten rutschen */
let ieD=null;$('#tb').addEventListener('pointerdown',e=>{if(!maus(e)||e.button)return;const td=e.target.closest('td'),tr=td&&td.parentNode;if(!tr||tr.dataset.i===undefined||e.target.closest('button')){ieD=null;return}
 if(ieD&&e.timeStamp-ieD.t<600)return;ieD={t:e.timeStamp,i:+tr.dataset.i,k:ieK()[td.cellIndex]}});
$('#side').addEventListener('dblclick',e=>{const d=ieD;ieD=null;if(!d||e.timeStamp-d.t>900||IE||!e.target.closest('#tw,#det')||e.target.closest('button'))return;if(!IEOK.has(d.k))return;const s=getSelection();if(s)s.removeAllRanges();if(!multi&&sel!==d.i)select(d.i,'table');ieOpen(d.i,d.k)});

/* ===== Überfahren mit der Maus: Lampe hervorheben =====
 Rahmen und Infobox sind normale Seitenelemente über dem 3D-Bild. Es wird dafür nie ein 3D-Bild neu gezeichnet und keine Farbe einer Lampe verändert.
 Suche der Lampe: zuerst Strahl gegen die (gemerkten) Hüllquader, genau geprüft werden nur die getroffenen, von vorn nach hinten. */
const HV={i:-1,t:0,x:0,y:0,nx:0,box:new WeakMap(),rc:null};
function hovBox(f){let e=HV.box.get(f);if(!e||e.v!==WU.v){const b=new THREE.Box3().setFromObject(f.g);if(b.isEmpty())b.makeEmpty();e={v:WU.v,b};HV.box.set(f,e)}return e.b}
function hovPick(x,y){const r=$('#c').getBoundingClientRect(),rc=HV.rc||(HV.rc=new THREE.Raycaster()),p=new THREE.Vector3(),C=[];rc.setFromCamera(new THREE.Vector2((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1),Cam);wUpd();
 for(const f of fx){if(!f.g.visible||!shown(f))continue;const b=hovBox(f);if(b.isEmpty())continue;if(b.containsPoint(rc.ray.origin))C.push([0,f]);else if(rc.ray.intersectBox(b,p))C.push([p.distanceTo(rc.ray.origin),f])}
 C.sort((a,b)=>a[0]-b[0]);let best=null,bd=Infinity;for(const[d,f]of C){if(d>bd)break;const h=rc.intersectObject(f.g,true)[0];if(h&&h.distance<bd){bd=h.distance;best=f}}return best}
function hovRow(i){document.querySelectorAll('#tb tr.hv').forEach(r=>r.classList.remove('hv'));if(i>=0){const tr=ieRow(i);if(tr)tr.classList.add('hv')}}
function hovOff(){clearTimeout(HV.t);HV.t=0;if(HV.i<0)return;HV.i=-1;$('#hvr').hidden=$('#hvi').hidden=true;$('#c').style.cursor='';hovRow(-1)}
/* Rahmen um die Lampe auf dem Bildschirm; tab=true: Zeiger steht auf der Tabelle */
function hovShow(f,tab){const c=$('#c'),w=c.clientWidth,h=c.clientHeight,b=hovBox(f);if(!w||!h||b.isEmpty())return hovOff();const v=new THREE.Vector3();let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
 for(let k=0;k<8;k++){v.set(k&1?b.max.x:b.min.x,k&2?b.max.y:b.min.y,k&4?b.max.z:b.min.z).project(Cam);if(v.z>1||v.z<-1)return hovOff();const x=(v.x+1)/2*w,y=(1-v.y)/2*h;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
 if(x1<0||y1<0||x0>w||y0>h)return hovOff();const m=14;if(x1-x0<m){const q=(x0+x1)/2;x0=q-m/2;x1=q+m/2}if(y1-y0<m){const q=(y0+y1)/2;y0=q-m/2;y1=q+m/2}
 const R=$('#hvr'),I=$('#hvi');R.style.transform='translate('+(x0-3).toFixed(1)+'px,'+(y0-3).toFixed(1)+'px)';R.style.width=(x1-x0+6).toFixed(1)+'px';R.style.height=(y1-y0+6).toFixed(1)+'px';
 if(HV.i!==f.i){HV.i=f.i;I.innerHTML='<b>FID '+esc(fidT(f)||'–')+'</b><span><i class="sw" style="background:'+esc(f.col)+'"></i>'+esc(f.type||f.name||'?')+'</span>'+(f.u&&f.a?'<em>'+f.u+'.'+f.a+'</em>':'');if(!tab){hovRow(f.i);c.style.cursor='pointer'}}
 R.hidden=I.hidden=false;const iw=I.offsetWidth,ih=I.offsetHeight,oben=voTop()+4;let ix=Math.max(6,Math.min(w-iw-6,(x0+x1)/2-iw/2)),iy=y0-ih-9;if(iy<oben)iy=Math.min(h-ih-6,y1+9);I.style.transform='translate('+ix.toFixed(0)+'px,'+iy.toFixed(0)+'px)'}
const hovAus=()=>!world||!Cam||!fx.length||pxMoving()||measOn||AR||TZ||offen(true)||document.body.classList.contains('xv');
function hovRun(){HV.t=0;if(hovAus())return hovOff();const t=performance.now(),f=hovPick(HV.x,HV.y);if(f)hovShow(f);else hovOff();
 /* langsames Gerät: seltener prüfen, damit das Überfahren nie spürbar Zeit kostet */
 const d=performance.now()-t;HV.nx=performance.now()+Math.min(400,Math.max(35,d*6))}
(()=>{const c=$('#c');c.addEventListener('pointermove',e=>{if(!maus(e)||e.buttons)return;HV.x=e.clientX;HV.y=e.clientY;if(!HV.t)HV.t=setTimeout(hovRun,Math.max(0,HV.nx-performance.now()))});
 ['pointerleave','pointerdown','wheel'].forEach(n=>c.addEventListener(n,hovOff,{passive:true}));
 const tb=$('#tb');tb.addEventListener('pointerover',e=>{if(!maus(e)||e.buttons)return;const tr=e.target.closest('tr[data-i]'),i=tr?+tr.dataset.i:-1;if(i===HV.i)return;const f=fx[i];if(!f||hovAus()||!f.g.visible||!shown(f))return hovOff();wUpd();hovShow(f,true)});tb.addEventListener('pointerleave',hovOff);
 $('#tw').addEventListener('scroll',hovOff,{passive:true})})();
beimStart(()=>{if(Ctl)Ctl.addEventListener('change',()=>{if(HV.i>=0)hovOff()});leiste();segAll()});

/* ===== Suche: Treffer zählen, mit Enter / Pfeiltasten von Treffer zu Treffer ===== */
function qnUpd(){const n=$('#qn'),q=$('#q').value.trim();n.hidden=!q;if(!q)return;const k=sel==null?-1:curList.indexOf(fx[sel]),t=curList.length,b=t?0:ansTreffer(q).length;n.textContent=b?b+' Treffer':t?(k>=0&&t>1?(k+1)+' / '+t:t+' Treffer'):'nichts gefunden';n.classList.toggle('leer',!t&&!b)}
let qLast='';
function qGo(d){clearTimeout(qt);if(IE)ieEnd(false);const q=$('#q').value.trim();renderTable();if(multi)return;{/* reine Box-Treffer („box“, „xc“) der Reihe nach */const A=ansTreffer(q);if(A.length&&(!curList.length||q!==qLast)){const k=ANSEL?A.findIndex(a=>a.id===ANSEL.id):-1;qLast=q;ansSel(A[k<0?0:(k+d+A.length)%A.length],'table');qnUpd();return}}if(!curList.length)return;const k=sel==null?-1:curList.indexOf(fx[sel]);
 const j=q!==qLast||k<0?0:(k+d+curList.length)%curList.length;qLast=q;const f=curList[j];select(f.i,wide()&&!mx()?'table':'patch');const tr=ieRow(f.i);if(tr)tr.scrollIntoView({block:'center'});qnUpd()}
$('#q').addEventListener('keydown',e=>{if(!$('#q').value.trim())return;if(e.key==='Enter'){e.preventDefault();qGo(e.shiftKey?-1:1);if(!wide())$('#q').blur()}else if(e.key==='ArrowDown'){e.preventDefault();qGo(1)}else if(e.key==='ArrowUp'){e.preventDefault();qGo(-1)}});
function suche(){if(document.body.classList.contains('xs'))setTab('patch');if(window.schOff)schOff();const q=$('#q');q.focus();q.select()}

/* ===== Tastenkürzel ===== */
function deselect(){if(sel==null){if(ANSEL){closePanel();detRefresh();document.querySelectorAll('#tb tr.s').forEach(r=>r.classList.remove('s'))}return}sel=null;closePanel();mark3d(null);document.querySelectorAll('#tb tr.s').forEach(r=>r.classList.remove('s'));detRefresh();updNav();qnUpd()}
/* Strg+S: ungespeicherte Änderungen gehen zuerst in die MVR (mit der gewohnten Frage), sonst wird das Projekt als Sicherungsdatei gespeichert */
async function tasteSpeichern(){if(busy)return;try{const st=!$('#start').hidden;if(!st&&fx.length&&unsaved()){saveMvr();return}const id=st?curProj:curFile&&!curFile.srv&&curFile.pid;if(id){await projExport(id);return}
  toast(st?'Zum Sichern zuerst ein Projekt öffnen.':curFile&&curFile.srv?'Serverfassung ohne eigene Änderungen – es gibt nichts zu sichern.':'Keine ungespeicherten Änderungen. Diese Datei gehört zu keinem Projekt.')}catch(e){status('Sichern fehlgeschlagen: '+(e.message||e),null,true)}}
const TIPP=/^(INPUT|TEXTAREA|SELECT)$/,tippt=e=>TIPP.test((e.target||{}).tagName||'');
/* vor allen anderen Tastatur-Funktionen (capture): weiß dadurch, ob vor dem Tastendruck noch ein Fenster offen war */
addEventListener('keydown',e=>{if(IE||e.defaultPrevented)return;const cmd=(e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey,k=e.key.length===1?e.key.toLowerCase():e.key;
 if(cmd&&k==='s'){e.preventDefault();if(!offen()||!$('#start').hidden&&$('#cfd').hidden&&$('#wprog').hidden)tasteSpeichern();return}
 if(cmd&&k==='f'){if(!offen()&&fx.length){e.preventDefault();suche()}return}
 if(cmd&&k==='z'&&!tippt(e)&&!offen()&&undoS.length){e.preventDefault();undoEdit();return}
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(k==='Escape'){if(!$('#svd').hidden){$('#svx').click();return}if(offen(true)||AR||TZ||document.body.classList.contains('dmxo'))return;if(!$('#trd').hidden){$('#trdx').click();return}
  if(e.target===$('#q')){if($('#q').value){e.preventDefault();$('#q').value='';renderTable()}else $('#q').blur();return}if(tippt(e)){e.target.blur();return}
  if(measOn)setMeas(false);else if(multi)setMulti(false);else deselect();return}
 if(offen()||tippt(e))return;
 if(k==='F2'&&sel!=null&&fx[sel]&&!document.body.classList.contains('xs')){e.preventDefault();const L=ieK();if(!ieRow(sel))return;ieRow(sel).scrollIntoView({block:'nearest'});ieOpen(sel,L.includes('a')?'a':L.includes('ua')?'ua':'fid')}
 else if(k==='Delete'){if(measOn&&MS.pts.length){measClear();$('#mst').textContent='Messung gelöscht – ersten Punkt antippen.'}else if(multi&&msel.size){msel.clear();updMbar();renderTable()}}
 else if((k==='ArrowDown'||k==='ArrowUp')&&!navOn&&!multi&&fx.length){e.preventDefault();navStep(k==='ArrowDown'?'dn':'up')}
 else if(k==='?'||k==='F1'){e.preventDefault();showKeys()}},true);
/* Enter bestätigt das oberste Fenster. Rückfragen, bei denen etwas verloren geht, nur per Klick. */
const ENT=[['#nmd','#nmok'],['#cfd','#cfok'],['#pxd','#pxgo'],['#edd','#edok'],['#exd','#exgo'],['#pld','#plgo'],['#std','#stgo'],['#skd','#skgo'],['#fld','#flx'],['#cld','#clok']];
addEventListener('keydown',e=>{if(e.key!=='Enter'||e.defaultPrevented||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||IE)return;const t=e.target;if(t&&t.id==='pname'){$('#padd').click();return}if(t&&t.id==='pnew'){$('#pok').click();return}if(t&&t.id==='qsfi'){$('#qsfo').click();return}
 if(!$('#pvd').hidden||!$('#xsl').hidden||!$('#wprog').hidden)return;const E=ENT.find(([d])=>!$(d).hidden);if(!E||t.closest&&(t.closest('button,textarea,summary,a,select')||t!==document.body&&!t.closest(E[0])))return;const b=$(E[1]);
 if(E[0]==='#cfd'&&(tippt(e)&&!/^(checkbox|radio)$/.test(t.type)||/lösch|verwerf|ersetz|entfern|leeren/i.test(b.textContent)))return;if(b.hidden||b.disabled)return;e.preventDefault();b.click()});
function showKeys(){const T=(t,L)=>'<h4>'+t+'</h4><table class="kbt">'+L.map(([k,x])=>'<tr><td>'+k.split(' ').map(q=>/^(\+|oder|\/)$/.test(q)?q:'<kbd>'+q+'</kbd>').join(' ')+'</td><td>'+x+'</td></tr>').join('')+'</table>';
 openList('Tastenkürzel',T('Überall',[['Esc','Fenster schließen, sonst Messen, Mehrfachauswahl oder Auswahl beenden'],['Enter','Fenster bestätigen (nicht bei Rückfragen zum Löschen oder Ersetzen)'],['Strg + S','Geänderte MVR speichern – ohne Änderungen: Projekt sichern'],['Strg + F','Suche'],['Strg + Z','Letzte Änderung zurücknehmen'],['F1 oder ?','Diese Übersicht']])
 +T('Lampen',[['↑ ↓','Vorige / nächste Lampe der Liste'],['← →','Entlang der Traverse'],['F2','Adresse der ausgewählten Lampe direkt ändern'],['Entf','Mehrfachauswahl leeren bzw. Messung löschen']])
 +T('Suche',[['Enter oder ↓','Nächster Treffer – in Tabelle und 3D'],['Umschalt + Enter oder ↑','Voriger Treffer'],['Esc','Suche leeren']])
 +T('Direkt in der Tabelle ändern',[['Doppelklick','FID, Universum, Adresse, Modus oder Name'],['Enter','Übernehmen'],['Tab','Übernehmen und ins nächste Feld'],['Esc','Abbrechen']])
 +'<p>Bei Mehrfachauswahl gilt eine direkte Änderung für alle ausgewählten Lampen; Adressen laufen fortlaufend weiter. Am Mac steht ⌘ für Strg.</p>')}
$('#mkeys').onclick=showKeys;
