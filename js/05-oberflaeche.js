// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// Benutzeroberfläche: Tabelle, Auswahl, Listen (Abschnitt 4)
'use strict';
/* ===== 4. BENUTZEROBERFLÄCHE ===== */
let fx=[],sel=null,busy=false;
let msgPin=false;
function setBar(e,p){e.hidden=p==null;if(p!=null)e.firstElementChild.style.width=Math.max(2,Math.min(100,p))+'%'}
function mflash(t){try{if(!multi)return}catch(e){return}const b=$('#mb');b.textContent=t;clearTimeout(mflash.t);mflash.t=setTimeout(updMbar,3200)}
let baseMsg=null;
/* Fortschrittsanzeige für längere Arbeiten (Pläne, Etiketten, Patch-PDF, Vorschau) – mit kurzer Pause, damit der Bildschirm neu zeichnet */
function wp(t,p,sub){const e=$('#wprog');e.hidden=false;$('#wpt').textContent=t;const s=$('#wps');s.hidden=!sub;s.textContent=sub||'';const v=Math.max(2,Math.min(100,p||0));$('#wpb').style.width=v+'%';$('#wpp').textContent=Math.round(v)+' %'}
function wpEnd(){const e=$('#wprog');if(e)e.hidden=true}
const wpY=()=>new Promise(r=>{let d=0;const go=()=>{if(!d){d=1;setTimeout(r,0)}};requestAnimationFrame(go);setTimeout(go,60)});
async function wpStep(t,p){wp(t,p);await wpY()}
function toast(t){status.tmp=1;try{status(t)}finally{status.tmp=0}mflash(t);const m=$('#msg');m.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>{if(baseMsg){status.tmp=1;try{status(baseMsg.t,null,baseMsg.err)}finally{status.tmp=0}}m.hidden=!(msgPin||m.classList.contains('err'))},4500)}
function status(t,p,err){if(err)mflash(t);if(!status.tmp){clearTimeout(toast.t);baseMsg=p==null?{t,err:!!err}:null}const pc=p!=null?' · '+Math.round(p)+' %':'',m=$('#msg'),sm=$('#smsg');sm.textContent=m.textContent=t+pc;sm.className=m.className=err?'err':'';
 setBar($('#spg'),p);setBar($('#pg'),p);$('#start').classList.toggle('busy',p!=null);m.hidden=!(msgPin||err||p!=null)}
const cell=v=>(v==null||v==='')?'–':esc(v),st=f=>f.real?(f.notes.length?'⚠ teilweise':'✓ Modell'+(f.prim?' (GDTF-Form)':'')):'✗ kein Modell';
let sk='uni',sd=1,curList=[],fileName='';
function markClashes(){const by={};let n=0;fx.forEach(f=>{f.clash=false;f.cl=[];if(f.u&&f.a&&f.ch)(by[ukey(f)]=by[ukey(f)]||[]).push(f)});
 for(const u in by){const L=by[u].sort((x,y)=>x.a-y.a);for(let i=0;i<L.length;i++){const e=L[i].a+L[i].ch-1;for(let j=i+1;j<L.length&&L[j].a<=e;j++){L[i].cl.push(L[j]);L[j].cl.push(L[i]);L[i].clash=L[j].clash=true}}}
 fx.forEach(f=>{if(f.clash)n++});clashN=n;if(!n)onlyClash=false;return n}
/* allgemeiner Listen-Dialog: mit ok-Text als Rückfrage (Promise true/false), ohne als reine Anzeige */
function openList(title,html,ok){return new Promise(res=>{$('#cfi').hidden=true;$('#cfi').onclick=null;$('#cft').textContent=title;$('#cfb').innerHTML=html;$('#cfok').hidden=!ok;$('#cfok').textContent=ok||'';$('#cfno').textContent=ok?'Abbrechen':'Schließen';$('#cfd').hidden=false;
 const done=v=>{$('#cfd').hidden=true;$('#cfok').onclick=$('#cfno').onclick=$('#cfx').onclick=null;openList.done=null;res(v)};openList.done=done;$('#cfok').onclick=()=>done(true);$('#cfno').onclick=$('#cfx').onclick=()=>done(false)})}
function clashRow(f){return'<div class="r"><b style="color:'+esc(f.col)+';min-width:3.2em;font-size:17px">'+cell(fidT(f))+'</b><span>'+esc(f.name)+' · <b>'+f.u+'.'+f.a+'–'+(f.a+f.ch-1)+'</b> · '+esc(f.mode||'–')+' · '+f.ch+' Kanäle</span><button class="btn" data-cs="'+f.i+'" type="button">Anzeigen</button><button class="btn" data-cf="'+f.i+'" type="button">Freie Adresse</button></div>'}
function showClash(i){const f=fx[i];if(!f||!f.cl||!f.cl.length)return;openList('Adresskonflikt','<p>Diese Lampe:</p>'+clashRow(f)+'<p style="margin-top:12px">überschneidet sich mit '+(f.cl.length>1?f.cl.length+' Lampen':'dieser Lampe')+':</p>'+f.cl.map(clashRow).join('')+'<p id="cfa">„Freie Adresse“ schlägt für diese Lampe eine Adresse ohne Konflikt vor. „Alle beheben“ zeigt zuerst, was geändert würde.</p>','Alle Konflikte beheben …').then(y=>{if(y)autoFix()})}
/* Plan zum Beheben aller Adresskonflikte: Lampen ohne Konflikt bleiben stehen. Jede Gruppe sich überschneidender Lampen wird in ihrer Reihenfolge lückenlos hintereinander gesetzt – möglichst an der alten Stelle; reicht der Platz dahinter nicht, rückt die Gruppe so weit wie nötig nach vorn (auch die Lampe mit der niedrigsten Adresse). Was dann noch nicht passt, kommt in die erste freie Lücke, notfalls in ein anderes Universum. */
/* Systeme sind getrennt: je System ein eigener Plan */
function planFix(){return[...new Set(fx.map(f=>f.sys))].flatMap(planFix1)}
function planFix1(S){const by={},occ={},mv=[],left=[],O=u=>occ[u]||(occ[u]=new Uint8Array(514)),put=(o,a,n)=>{for(let q=a;q<Math.min(513,a+n);q++)o[q]=1},first=(o,n)=>{let run=0;for(let q=1;q<=512;q++){run=o[q]?0:run+1;if(run>=n)return q-n+1}return 0},
 set=(f,u,a)=>{put(O(u),a,f.ch||1);if(u!==f.u||a!==f.a)mv.push({f,u,a})};
 const RS=RES.filter(r=>r.sys===S);fx.forEach(f=>{if(f.u&&f.a&&f.sys===S)(by[f.u]=by[f.u]||[]).push(f)});RS.forEach(r=>put(O(r.u),r.a,r.ch||1));const us=Object.keys(by).map(Number).sort((a,b)=>a-b),wait={};
 for(const u of us){const o=O(u),L=by[u].sort((x,y)=>x.a-y.a||x.i-y.i),G=[];wait[u]=[];let g=null,end=0;
  for(const f of L){if(!f.clash){put(o,f.a,f.ch||1);continue}if(g&&f.a<=end){g.push(f);end=Math.max(end,f.a+f.ch-1)}else{g=[f];G.push(g);end=f.a+f.ch-1}}
  for(const g of G){const s0=Math.min(512,g[0].a),N=g.reduce((n,f)=>n+f.ch,0);if(o[s0]){wait[u].push(...g);continue}
   let lo=s0,hi=s0;while(lo>1&&!o[lo-1])lo--;while(hi<512&&!o[hi+1])hi++;let a=hi-lo+1>=N?Math.max(lo,Math.min(s0,hi-N+1)):lo;
   for(const f of g){if(a+f.ch-1<=hi){set(f,u,a);a+=f.ch}else wait[u].push(f)}}}
 for(const u of us)for(const f of wait[u]){const a=first(O(u),f.ch||1);if(a)set(f,u,a);else left.push(f)}
 for(const f of left){const n=f.ch||1;let done=false;for(const u of us){const a=first(O(u),n);if(a){set(f,u,a);done=true;break}}if(!done){const u=Math.max(...us,...RS.map(r=>r.u))+1;us.push(u);set(f,u,1)}}
 return mv}
function applyMoves(mv){const snap=mv.map(({f})=>({f,u:f.u,a:f.a,abs:f.abs,mode:f.mode,ch:f.ch,layer:f.layer,fid:f.fid,name:f.name,edited:!!f.edited,saved:!!f.saved,orig:f.orig}));
 mv.forEach(({f,u,a})=>{f.orig=f.orig||{u:f.u,a:f.a,mode:f.mode,layer:f.layer,fid:f.fid,name:f.name};f.u=u;f.a=a;f.abs=u&&a?(u-1)*512+a:null;f.edited=true;f.saved=false});undoS.push(snap);if(undoS.length>30)undoS.shift();
 markClashes();applyFilter(false);updNav();refreshDmx();if(sel!=null&&fx[sel]){setDet(sel);if(!$('#det3').hidden)panel(sel)}}
async function autoFix(){const mv=planFix();if(!mv.length){toast('Keine Adresskonflikte vorhanden.');return}
 const rows=mv.map(({f,u,a})=>'<div class="r"><b style="color:'+esc(f.col)+';min-width:3.2em;font-size:17px">'+cell(fidT(f))+'</b><span>'+esc(f.name)+'<br>Adresse '+f.u+'.'+f.a+' → <b>'+u+'.'+a+'</b>'+(u!==f.u?' (anderes Universum)':'')+'</span></div>').join('');
 if(!(await openList(mv.length+' Lampe'+(mv.length>1?'n':'')+' umpatchen','<p>So würden alle Adresskonflikte verschwinden. Lampen ohne Konflikt bleiben stehen; die anderen rücken lückenlos zusammen, wenn nötig auch nach vorn. Mit „Rückgängig“ im Menü lässt sich das zurücknehmen.</p>'+rows,'Übernehmen')))return;
 applyMoves(mv);toast(mv.length+' Lampe'+(mv.length>1?'n':'')+' umgepatcht – '+(clashN?clashN+' Konflikte übrig.':'keine Adresskonflikte mehr.'))}
$('#cbf').onclick=()=>autoFix();
$('#cfb').addEventListener('click',e=>{const b=e.target.closest('[data-cs],[data-cf]');if(!b)return;const i=+(b.dataset.cs||b.dataset.cf);if(openList.done)openList.done(false);if(b.dataset.cf!=null){openEdit([i]);$('#edf').click()}else{if(wide()&&!mx())select(i,'table');else toPatch(i);const tr=document.querySelector('#tb tr[data-i="'+i+'"]');if(tr)tr.scrollIntoView({block:'center'})}});
$('#cfd').addEventListener('click',e=>{if(e.target.id==='cfd'&&openList.done)openList.done(false)});
$('#cbo').onclick=()=>{onlyClash=!onlyClash;renderTable()};
const unsaved=()=>fx.filter(f=>f.edited&&!f.saved).length+(ROT!==ROT0?1:0);
if(!window.AndroidBridge)addEventListener('beforeunload',e=>{if(unsaved()){e.preventDefault();e.returnValue=''}});
async function saveBlob(blob,name){if(window.AndroidBridge){const u=new Uint8Array(await blob.arrayBuffer());AndroidBridge.begin(name,(blob.type||'application/octet-stream').split(';')[0]);
  for(let i=0;i<u.length;i+=393216){const c=u.subarray(i,i+393216);let t='';for(let j=0;j<c.length;j+=8192)t+=String.fromCharCode.apply(null,c.subarray(j,j+8192));AndroidBridge.chunk(btoa(t))}AndroidBridge.end();return}
 if(saveAsk.need())return saveAsk(blob,name);dlBlob(blob,name)}
function dlBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
/* Handy im Browser (Web-Fassung, ab 3.16): Nach längerer Arbeit (PDF erzeugen) ist die Berührung des Nutzers „verbraucht“ – iPhone/iPad starten dann keinen
 Download, in der Home-Bildschirm-App gibt es gar keine Downloads. Darum erscheint „Datei fertig“: der Tipp auf „Teilen / Sichern“ ist eine neue Berührung
 und öffnet das Teilen-Menü (iPhone: „In Dateien sichern“), „Herunterladen“ geht den normalen Weg. Android-Browser mit noch gültiger Berührung lädt direkt. */
const isIOS=()=>/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
saveAsk.need=()=>{if(window.AndroidBridge)return false;if(isIOS())return true;if(!/Android/i.test(navigator.userAgent))return false;const u=navigator.userActivation;return!(u&&u.isActive)};
function saveAsk(blob,name){return new Promise(res=>{let f=null;try{f=new File([blob],name,{type:blob.type||'application/octet-stream'})}catch(e){}let sh=false;try{sh=!!(f&&navigator.canShare&&navigator.share&&navigator.canShare({files:[f]}))}catch(e){}
 const kb=blob.size/1024;$('#svt').textContent='„'+name+'“ ('+(kb<1024?Math.max(1,Math.round(kb))+' KB':(kb/1024).toFixed(1).replace('.',',')+' MB')+') ist fertig.';$('#svsh').hidden=!sh;$('#svh').hidden=!sh||!isIOS();$('#svdl').className=sh?'btn ghost':'btn';
 const done=()=>{$('#svd').hidden=true;$('#svsh').onclick=$('#svdl').onclick=$('#svx').onclick=null;res()};
 $('#svsh').onclick=()=>{navigator.share({files:[f],title:name}).then(done,e=>{if(e&&e.name==='AbortError')return;toast('Teilen nicht möglich – bitte „Herunterladen“ wählen.')})};
 $('#svdl').onclick=()=>{dlBlob(blob,name);done()};$('#svx').onclick=done;$('#svd').hidden=false})}
window.appBack=()=>{if(OPTL){OPTL=2;return true}if(xsCur){xsClose();return true}if(!$('#qsv').hidden){camClose();return true}if(!$('#nmd').hidden){$('#nmx').click();return true}if(!$('#start').hidden&&!$('#cfd').hidden){$('#cfno').click();return true}if(!$('#start').hidden){if(!$('#proj').hidden&&!fx.length){showHome(true);return true}if(fx.length){$('#start').hidden=true;return true}return false}if(!$('#cfd').hidden){$('#cfno').click();return true}if(!$('#lpd').hidden){lpClose();return true}const o=['#menu','#xsl','#qrv','#qsv','#ntv','#jml','#vwl','#pvd','#cld','#pxd','#edd','#crd','#fld','#exd','#pld','#std','#skd','#dgd','#dmxd'].map($).find(x=>!x.hidden);if(o){o.hidden=true;return true}if(!$('#nmd').hidden){$('#nmx').click();return true}if(!$('#bx').hidden&&$('#crd').hidden){areaEnd();return true}if(document.body.classList.contains('dmxo')){setDmx(false);return true}if(measOn){setMeas(false);return true}if(TZ){tzEnd();return true}if(!$('#det3').hidden){closePanel();return true}if(TV){trZu();return true}if(multi){setMulti(false);return true}if(unsaved()&&!window.appBack.w){window.appBack.w=1;setTimeout(()=>{window.appBack.w=0},4000);toast('Ungespeicherte Änderungen – zum Beenden noch einmal „Zurück“ drücken.');return true}return false};
function exportCsv(){if(!curList.length){status('Keine Geräte zum Exportieren.',null,true);return}
 const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"',H=['FID','Name','Universum','Adresse','Modus','Kanäle','Layer','Hersteller','Typ','Adress-Überschneidung','Plugbox','Notiz'].concat(sysMulti()?['System']:[]),
 t='\ufeff'+[H].concat(curList.map(f=>[f.fid,f.name,f.u,f.a,f.mode,f.ch,f.layer,f.mfr,f.type,f.clash?'ja':'',plug(f),note(f)].concat(sysMulti()?[f.sys]:[]))).map(r=>r.map(q).join(';')).join('\r\n'),
 _=0;
 saveBlob(new Blob([t],{type:'text/csv;charset=utf-8'}),(fileName||'patch').replace(/\.mvr$/i,'')+'_patch.csv')}
const nat=(a,b)=>String(a??'').localeCompare(String(b??''),'de',{numeric:true,sensitivity:'base'}),
byUni=(a,b)=>(sysMulti()?nat(a.sys||'~',b.sys||'~'):0)||((a.abs??1e9)-(b.abs??1e9))||nat(a.name,b.name),
SORT={uni:['Universum',byUni],fix:['Fixture',(a,b)=>nat(a.type||a.spec,b.type||b.spec)||nat(fidT(a)||a.name,fidT(b)||b.name)||byUni(a,b)],mode:['Modus',(a,b)=>nat(a.mode,b.mode)||byUni(a,b)],layer:['Layer',(a,b)=>nat(a.layer,b.layer)||byUni(a,b)],tr:['Traverse',(a,b)=>{const x=trKey(a),y=trKey(b);return x[0]-y[0]||x[1]-y[1]||byUni(a,b)}],plug:['Plugbox',(a,b)=>{const x=plug(a),y=plug(b);return(!x-!y)||nat(x,y)||byUni(a,b)}]};
function trKey(f){try{const T=trs(),r=T.of.get(f.i);return r&&r.g>=0?[T.ord.indexOf(r.g),r.s]:[1e6,0]}catch(e){return[1e6,0]}}
/* Eigene Dropdowns: das echte <select> bleibt (unsichtbar) erhalten, damit Werte und change-Ereignisse wie bisher laufen */
let xsCur=null;const xsPD=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value');
function xsClose(){if(xsCur){xsCur.b.classList.remove('on');xsCur=null}$('#xsl').hidden=true}
function xsel(sel){if(sel.classList.contains('xn'))return;const b=document.createElement('button');b.type='button';b.className='xsb';b.innerHTML='<b></b>';sel.classList.add('xn');sel.after(b);
 const upd=()=>{const o=sel.options[sel.selectedIndex];b.firstChild.textContent=o?o.textContent:'';b.disabled=sel.disabled;if(sel.getAttribute('aria-label'))b.setAttribute('aria-label',sel.getAttribute('aria-label'))};
 Object.defineProperty(sel,'value',{get(){return xsPD.get.call(sel)},set(v){xsPD.set.call(sel,v);upd()},configurable:true});sel.addEventListener('change',upd);new MutationObserver(upd).observe(sel,{childList:true,subtree:true,characterData:true,attributes:true});upd();
 b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(xsCur&&xsCur.b===b){xsClose();return}xsClose();const l=$('#xsl');l.innerHTML=[...sel.options].map((o,i)=>o.hidden?'':'<button class="mi'+(i===sel.selectedIndex?' on':'')+'" data-x="'+i+'" type="button"'+(o.disabled?' disabled':'')+'><b>'+esc(o.textContent)+'</b></button>').join('');
  l.hidden=false;l.style.maxHeight='none';const r=b.getBoundingClientRect(),dg=b.closest('.dlg'),q=dg?dg.getBoundingClientRect():{top:0,bottom:innerHeight,left:0,right:innerWidth},T=Math.max(q.top,0)+6,B=Math.min(q.bottom,innerHeight)-6,Lf=Math.max(q.left,0)+6,Rt=Math.min(q.right,innerWidth)-6,w=Math.min(Rt-Lf,Math.max(r.width,dg?300:180));
  /* erst die Breite setzen, dann die Höhe messen – lange Einträge brechen um und brauchen dann mehr Platz */
  l.style.width=w+'px';l.style.minWidth=l.style.maxWidth='';l.style.left=Math.max(Lf,Math.min(r.right-w,Rt-w))+'px';const below=B-r.bottom-4,above=r.top-T-4,need=l.scrollHeight+2,up=below<Math.min(need,220)&&above>below,h=Math.max(90,Math.min(need,up?above:below));
  l.style.maxHeight=h+'px';l.style.top=(up?r.top-4-h:r.bottom+4)+'px';l.style.transformOrigin=up?'50% 100%':'50% 0';
  b.classList.add('on');xsCur={b,sel};const on=l.querySelector('.on');if(on)on.scrollIntoView({block:'nearest'})})}
$('#xsl').addEventListener('click',e=>{const m=e.target.closest('[data-x]');if(!m||!xsCur)return;const sel=xsCur.sel,i=+m.dataset.x,ch=sel.selectedIndex!==i;sel.selectedIndex=i;xsClose();if(ch){sel.dispatchEvent(new Event('input',{bubbles:true}));sel.dispatchEvent(new Event('change',{bubbles:true}))}});
document.addEventListener('click',e=>{if(xsCur&&!$('#xsl').contains(e.target))xsClose()});addEventListener('resize',xsClose);document.addEventListener('scroll',e=>{if(xsCur&&e.target!==$('#xsl'))xsClose()},true);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&xsCur){xsClose();e.stopPropagation()}},true);
document.querySelectorAll('select').forEach(xsel);
new ResizeObserver(()=>$('#tw').style.setProperty('--tww',$('#tw').clientWidth+'px')).observe($('#tw'));
/* Handy: beim Herunterscrollen der Liste verschwinden Kopf, Reiter, Suche und Leisten; beim Hochscrollen kommen sie sofort zurück */
(()=>{const tw=$('#tw'),B=document.body;let last=0,lock=0;const ph=()=>{const p=!wide();B.classList.toggle('mob1',p);if(!p)B.classList.remove('sch')};ph();addEventListener('resize',ph);
 const set=on=>{if(B.classList.contains('sch')===on)return;B.classList.toggle('sch',on);lock=Date.now()+420};window.schOff=()=>set(false);
 tw.addEventListener('scroll',()=>{const y=tw.scrollTop;if(wide()||multi){last=y;return}if(Date.now()<lock){last=y;return}const d=y-last;if(Math.abs(d)<8)return;last=y;if(d>0&&y>60&&tw.scrollHeight-tw.clientHeight>320)set(true);else if(d<0)set(false)},{passive:true})})();
function fillJump(h,cnt){$('#jml').innerHTML=h.length?h.map((k,i)=>'<button class="mi" data-g="'+i+'" type="button"><b>'+esc(k)+'</b><i>'+cnt[k]+'</i></button>').join(''):'<div class="empty">Keine Abschnitte</div>'}
function jumpList(on){const l=$('#jml'),b=$('#jmp');if(on){const r=b.getBoundingClientRect();l.style.left=r.left+'px';l.style.width=r.width+'px';l.style.top=(r.bottom+4)+'px';l.style.maxHeight=Math.max(140,innerHeight-r.bottom-16)+'px'}pop(l,on);b.classList.toggle('on',on)}
$('#jmp').onclick=e=>{e.stopPropagation();jumpList(!isOpen($('#jml')))};
$('#jml').onclick=e=>{const b=e.target.closest('[data-g]');if(!b)return;const r=document.querySelector('#tb tr.gh[data-g="'+b.dataset.g+'"]');jumpList(false);if(r)r.scrollIntoView({block:'start',behavior:'smooth'})};
document.addEventListener('click',e=>{const l=$('#jml');if(isOpen(l)&&!l.contains(e.target))jumpList(false)});
function sortBar(){const c=$('#sbs');if(!c.querySelector('.sbt')){c.innerHTML='<i class="sg"></i>'+Object.keys(SORT).map(k=>'<button class="sbt" data-k="'+k+'" type="button"></button>').join('');new ResizeObserver(()=>seg(c)).observe(c)}
 if(sk==='plug'&&!plugAny()){sk='uni';sd=1}c.querySelectorAll('.sbt').forEach(b=>{const k=b.dataset.k;if(k==='plug')b.hidden=!plugAny();b.classList.toggle('on',k===sk);b.textContent=SORT[k][0]+(k===sk?(sd>0?' ▲':' ▼'):'')});seg(c)}
$('#sb').onclick=e=>{const k=e.target.dataset.k;if(!k)return;if(k===sk)sd=-sd;else{sk=k;sd=1}sortBar();renderTable()};
const TC=new Map(),TM=new Map(),
tcol=k=>{if(!TC.has(k))TC.set(k,Math.round((205+TC.size*137.508)%360));return'hsl('+dhue(TC.get(k))+',75%,58%)'},phue=f=>{tcol(f.type||f.spec||'?');return TC.get(f.type||f.spec||'?')},
tint=(o,c)=>o.traverse(x=>{if(!x.isMesh)return;const arr=Array.isArray(x.material),a=arr?x.material:[x.material],b=a.map(m=>{m=m||(tint.d=tint.d||new THREE.MeshStandardMaterial({color:0x9aa3ad,roughness:.6,metalness:.1}));const k=m.uuid+c;
 if(!TM.has(k)){const n=m.clone();if(n.color)n.color.set(c);n.map=null;n.transparent=false;n.opacity=1;n.visible=true;if('metalness' in n)n.metalness=Math.min(n.metalness,.3);n.needsUpdate=true;TM.set(k,n)}return TM.get(k)});x.material=arr?b:b[0]}),
GRP={uni:f=>f.u?uname(f.sys,f.u):'Ohne Adresse',fix:f=>f.type||f.spec||'Unbekannter Typ',mode:f=>f.mode||'Ohne Modus',layer:f=>f.layer||'Ohne Layer',tr:f=>{try{const t=trOf(f);return t?t.g.label:'Ohne Traverse'}catch(e){return'Ohne Traverse'}},plug:f=>plug(f)?'Plugbox '+(plugBox(f)||'–'):'Ohne Plugbox'};
function legend(){const m=new Map();fx.forEach(f=>{if(FL.lay.has(f.layer)||!sysOn(f))return;const k=f.type||f.spec||'?';m.set(k,(m.get(k)||0)+1)});
 $('#lg').hidden=!fx.length;$('#lg').innerHTML='<button class="lh" id="lgt" type="button" title="Legende ein- oder ausklappen">'+(lgOpen?'▾ Lampentypen':'▸ Lampentypen ('+m.size+')')+'</button>'+(lgOpen?[...m].map(([k,n])=>'<button type="button" class="le'+(FL.typ.has(k)?' off':'')+'" data-t="'+esc(k)+'" title="Tippen: ein-/ausblenden · lange halten: alle auswählen"><span class="sw" style="background:'+esc(tcol(k))+'"></span>'+esc(k)+' ('+n+')</button>').join(''):'')}
function selType(k){if(!multi)setMulti(true);let n=0;fx.forEach(f=>{if((f.type||f.spec||'?')===k&&shown(f)){msel.add(f.i);n++}});updMbar();renderTable();toast(n+' Lampen vom Typ „'+k+'“ ausgewählt.')}
(()=>{const lg=$('#lg');let t=0,lp=false,p0=null;
 lg.addEventListener('pointerdown',e=>{const b=e.target.closest('.le');lp=false;clearTimeout(t);p0=null;if(!b)return;p0=[e.clientX,e.clientY];const k=b.dataset.t;t=setTimeout(()=>{lp=true;selType(k)},550)});
 lg.addEventListener('pointermove',e=>{if(p0&&Math.hypot(e.clientX-p0[0],e.clientY-p0[1])>8)clearTimeout(t)});['pointerup','pointercancel','pointerleave'].forEach(n=>lg.addEventListener(n,()=>clearTimeout(t)));lg.addEventListener('contextmenu',e=>e.preventDefault());
 lg.addEventListener('click',e=>{if(lp){lp=false;return}if(e.target.closest('#lgt')){lgOpen=!lgOpen;try{localStorage.setItem('mvr-lg',lgOpen?'1':'0')}catch(x){}legend();return}const b=e.target.closest('.le');if(!b)return;const k=b.dataset.t;FL.typ.has(k)?FL.typ.delete(k):FL.typ.add(k);applyFilter(false)})})();
/* Spalten der Patch-Liste: Reihenfolge und Sichtbarkeit sind einstellbar und werden auf dem Gerät gemerkt */
const TCOL=[['type','Typ','Typ'],['u','Universum','Univ.'],['a','Adresse','Adr.'],['plug','Plugbox','Plugbox'],['mode','Modus','Modus'],['name','Name','Name'],['ch','Kanäle','Kanäle'],['layer','Layer','Layer'],['mfr','Hersteller','Hersteller'],['tr','Traverse','Traverse'],['note','Notiz','Notiz'],['d3','3D-Modell','3D']],TDEF=['type','u','a','plug','mode'];   // Plugbox (ab 3.17) erscheint nur, wenn für diese MVR Daten importiert sind.   // Standard ab 3.16: FID, Typ, Universum, Adresse, Modus (gespeicherte eigene Auswahl mvr-cols bleibt)
let TCF={ord:TCOL.map(c=>c[0]),on:TDEF.slice()};try{const o=plugMig(JSON.parse(localStorage.getItem('mvr-cols')||'null'),'a');if(o&&Array.isArray(o.ord)&&Array.isArray(o.on)){const all=TCOL.map(c=>c[0]),ord=o.ord.filter(k=>all.includes(k));all.forEach(k=>{if(!ord.includes(k))ord.push(k)});TCF={ord,on:o.on.filter(k=>all.includes(k))}}}catch(e){}
let bigOn=false;try{bigOn=localStorage.getItem('mvr-big')==='1'}catch(e){}document.body.classList.toggle('big',bigOn);
const tcols=()=>bigOn?['ua']:TCF.ord.filter(k=>TCF.on.includes(k)&&(k!=='plug'||plugAny())),thead=k=>k==='ua'?'U / A':TCOL.find(c=>c[0]===k)[2];
function tcell(f,i,k){switch(k){case'ua':return'<td class="ua ie">'+(f.clash?'<button class="cw" data-cw="'+i+'" type="button" aria-label="Adresskonflikt anzeigen" title="Adresskonflikt anzeigen">!</button>':'')+(f.u?f.u+' / '+f.a:'–')+(note(f)?' <span class="nt" title="'+esc(note(f))+'">✎</span>':'')+'</td>';case'name':return'<td class="nm ie">'+cell(f.name)+(note(f)?'<span class="nt" title="'+esc(note(f))+'">✎</span>':'')+(PHN[nkey(f)]?'<span class="nt" title="'+PHN[nkey(f)]+' Foto(s)">▣</span>':'')+'</td>';
  case'a':return'<td class="ie">'+(f.clash?'<button class="cw" data-cw="'+i+'" type="button" aria-label="Adresskonflikt anzeigen" title="Adresskonflikt anzeigen">!</button>':'')+cell(f.a)+'</td>';case'd3':return'<td>'+st(f)+'</td>';case'type':return'<td>'+cell(f.type)+(TCF.on.includes('name')&&!bigOn?'':(note(f)?'<span class="nt" title="'+esc(note(f))+'">✎</span>':'')+(PHN[nkey(f)]?'<span class="nt" title="'+PHN[nkey(f)]+' Foto(s)">▣</span>':''))+'</td>';case'tr':{const t=trOf(f);return'<td>'+(t?esc(t.g.label)+' · '+m2(t.s)+' m':'–')+'</td>'}case'note':return'<td>'+cell(note(f))+'</td>';case'plug':return'<td><b>'+cell(plug(f))+'</b></td>'}return(k==='u'||k==='mode'?'<td class="ie">':'<td>')+cell(f[k])+'</td>'}
function colList(){$('#clf').innerHTML=TCF.ord.map(k=>{const c=TCOL.find(x=>x[0]===k);return'<div class="sr" data-row="'+k+'"><label><input type="checkbox" data-k="'+k+'"'+(TCF.on.includes(k)?' checked':'')+'><span>'+c[1]+'</span></label><span class="gr" role="button" aria-label="Halten und ziehen, um die Reihenfolge zu ändern" title="Halten und ziehen">≡</span></div>'}).join('')}
function colSave(){try{localStorage.setItem('mvr-cols',JSON.stringify(TCF))}catch(e){}renderTable()}
function renderTable(){if((sk==='plug'&&!plugAny())||($('#sbs .sbt[data-k=plug]')||{}).hidden===plugAny())sortBar();const q=$('#q').value.trim().toLowerCase(),QF=qParse(ansQ(q)),cmp=SORT[sk][1],gk=GRP[sk];legend();
 const UM=sk==='uni'?new Map(dmxModel().map(m=>[m.key,m])):null;$('#cbar').hidden=!(SYSA?fx.some(f=>f.clash&&sysOn(f)):clashN);$('#cbt').textContent='⚠ '+(SYSA?fx.filter(f=>f.clash&&sysOn(f)).length:clashN)+' Lampen mit Adresskonflikt';$('#cbo').textContent=onlyClash?'alle zeigen':'nur diese zeigen';
 const L=fx.map((f,i)=>({f,i})).filter(({f})=>(QF.sys?shownB(f)&&f.sys===QF.sys:shown(f))&&(!onlyClash||f.clash)&&qMatch(f,QF)).sort((x,y)=>sd*cmp(x.f,y.f)),cnt={};curList=L.map(x=>x.f);
 L.forEach(({f})=>{const k=gk(f);cnt[k]=(cnt[k]||0)+1});let last=null;const heads=[],K=tcols();$('#thr').innerHTML='<th>FID</th>'+K.map(k=>'<th>'+thead(k)+'</th>').join('');
 $('#tb').innerHTML=ansZeilen(q,K.length)+L.map(({f,i})=>{const k=gk(f);let h='';
  if(k!==last){last=k;h='<tr class="gh" data-g="'+(heads.push(k)-1)+'"><td colspan="'+(K.length+1)+'"><div class="ghw">'+(sk==='fix'?'<span class="sw" style="background:'+esc(f.col)+'"></span>':'')+esc(k)+'<span class="n">'+cnt[k]+' Fixtures'+(UM&&f.u&&UM.get(ukey(f))?' · '+UM.get(ukey(f)).used+' / 512 belegt · '+UM.get(ukey(f)).free+' frei':'')+'</span>'+'<button class="gsl" data-gs="'+(heads.length-1)+'" type="button" title="Alle Lampen dieses Abschnitts auswählen oder abwählen">☑ alle</button>'+'</div></td></tr>'}
  return h+'<tr data-i="'+i+'" class="'+(i===sel?'s ':'')+(msel.has(i)?'m ':'')+(f.edited&&!f.saved?'ed':'')+'"><td class="fid" style="--c:'+esc(f.col)+'">'+cell(fidT(f))+'</td>'+K.map(k=>tcell(f,i,k)).join('')+'</tr>'}).join('');curHeads=heads;fillJump(heads,cnt);if(multi&&msel.size)try{detMulti()}catch(e){}qnUpd()}
function mkLabels(){const c=$('#fl3');c.hidden=!lblOn||!fx.length;c.innerHTML='';LB=[];if(c.hidden||!world)return;wUpd();const bb=new THREE.Box3();
 fx.forEach(f=>{if(!f.fid)return;bb.setFromObject(f.g);const p=bb.isEmpty()?new THREE.Vector3().setFromMatrixPosition(f.g.matrixWorld):new THREE.Vector3((bb.min.x+bb.max.x)/2,(bb.min.y+bb.max.y)/2,bb.max.z),e=document.createElement('b');e.textContent=fidT(f);e.style.setProperty('--c',f.col);c.appendChild(e);LB.push({f,p,e,on:null})});dirty=true}
function updLabels(){if(!lblOn||!LB.length||!Cam)return;const cv=$('#c'),w=cv.clientWidth,h=cv.clientHeight,v=new THREE.Vector3();
 for(const l of LB){let on=l.f.g.visible&&shown(l.f);if(on){v.copy(l.p).project(Cam);on=v.z>-1&&v.z<1&&Math.abs(v.x)<1.05&&Math.abs(v.y)<1.05}
  if(on)l.e.style.transform='translate('+((v.x+1)/2*w).toFixed(1)+'px,'+((1-v.y)/2*h).toFixed(1)+'px) translate(-50%,-115%)';if(on!==l.on){l.on=on;l.e.style.display=on?'':'none'}}}
const MXT={view:'view3d',side:'patch',dmx:'dmx',trv:'truss'},TMX={view3d:'view',patch:'side',dmx:'dmx',truss:'trv'};
/* legt fest, welche der drei Ansichten (3D, Patch, DMX) gerade zu sehen sind */
function layout(){const b=document.body,w=wide(),m=w?(b.dataset.max||''):'',rp=b.dataset.rp||'patch',show=w?(m?MXT[m]:null):(b.dataset.tab||'patch');
 b.classList.toggle('xv',!!show&&show!=='view3d');b.classList.toggle('xs',show?show!=='patch':rp!=='patch');b.classList.toggle('xd',show?show!=='dmx':rp!=='dmx');b.classList.toggle('xt',show?show!=='truss':rp!=='truss');b.classList.toggle('split',w&&!m);b.classList.toggle('maxed',w&&!!m);
 const cur=show||b.dataset.tab;document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('on',x.dataset.t===cur));document.querySelectorAll('.rt').forEach(x=>x.classList.toggle('on',x.dataset.rp===rp));seg($('#tabs'));seg($('#rseg'));
 if(!b.classList.contains('xd'))showDmx();if(!b.classList.contains('xt'))try{showTrv()}catch(e){}if(R){resize();dirty=true}try{placeMbar()}catch(e){}}
/* Reiterwechsel (ab 3.17) ohne Gleiten/Überblenden: alles steht sofort. Früher änderte sich die Größe der 3D-Ansicht dabei in jedem Bild → ruckelte. */
const TPANE={view3d:'view',patch:'side',dmx:'dmx',truss:'trv'};
function noAnim(){const c=document.body.classList;c.add('tabsw');clearTimeout(noAnim.t);noAnim.t=setTimeout(()=>c.remove('tabsw'),120)}
function setTab(t){noAnim();if(window.schOff)schOff();const b=document.body;b.dataset.tab=t;if(wide()){if(b.dataset.max)b.dataset.max=TMX[t];else if(t!=='view3d')b.dataset.rp=t}else if(t!=='view3d')b.dataset.rp=t;layout();
 document.querySelectorAll('.mx').forEach(x=>{const on=b.dataset.max===x.dataset.m;x.textContent=on?'⤡':'⤢'});if(!b.classList.contains('xv')&&R){resize();if(pendFit)fit(lastAll,curPre);dirty=true}}
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>setTab(b.dataset.t));new ResizeObserver(()=>seg($('#tabs'))).observe($('#tabs'));
const dmxOn=()=>!document.body.classList.contains('xd');
function setDmx(on){setTab(on?'dmx':'patch')}
$('#rseg').onclick=e=>{const x=e.target.closest('[data-rp]');if(x)setTab(x.dataset.rp)};new ResizeObserver(()=>seg($('#rseg'))).observe($('#rseg'));
try{matchMedia('(min-width:700px) and (min-height:500px)').addEventListener('change',()=>layout())}catch(e){}
function placePanel(){}
/* kleines Pop-up: FID, Universum, Adresse, Modus – alles Weitere hinter dem „i“ */
function panel(i){const d=$('#det3'),f=fx[i];f.g.updateMatrixWorld(true);const p=f.g.getWorldPosition(new THREE.Vector3()),
 r=[['Typ',f.type],['Hersteller',f.mfr],['Layer',f.layer],['Position m (X/Y/Z)',p.x.toFixed(2)+' / '+p.y.toFixed(2)+' / '+p.z.toFixed(2)]];if(!f.real)r.push(['3D','kein Modell darstellbar']);
 /* Pfeile stehen ganz unten: das Pop-up hängt am unteren Rand, so bleiben sie bei jeder Lampe genau an derselben Stelle (blind weitertippen); beim Weiterschalten gleitet nur der Inhalt in Klickrichtung herein */
 const dir=panel.dir||0,was=!d.hidden,st=d.scrollTop;panel.dir=0;
 d.hidden=false;d.innerHTML='<div class="pcn'+(was&&dir?(dir>0?' snr':' snl'):'')+'"><div class="ph"><button class="ib'+(pMore?' on':'')+'" id="pi" type="button" aria-label="Weitere Infos ein- oder ausblenden" title="Weitere Infos">i</button><span class="pt" style="color:'+esc(f.col)+'">FID '+cell(fidT(f))+'</span><button class="xb" id="cl" type="button" aria-label="Schließen" title="Schließen">✕</button></div>'
 +'<div class="pv"><div><i>Universum</i><b>'+cell(f.u)+'</b></div><div><i>Adresse</i><b>'+cell(f.a)+'</b></div></div><div class="pm"><i>Modus:</i> '+cell(f.mode)+(f.ch?' · '+f.ch+' Kanäle':'')+'</div>'+(plug(f)?'<div class="pm"><i>Plugbox:</i> '+ansKn(f)+'</div>':'')+'</div>'
 +(f.clash?'<button class="lk cr" id="pc" type="button">⚠ Adresskonflikt mit '+(f.cl.length>1?f.cl.length+' Lampen':'FID '+esc(fidT(f.cl[0])||'–'))+' – anzeigen</button>':'')
 +'<div id="pmore"'+(pMore?' class="open"':'')+'><b><span class="sw" style="background:'+esc(f.col)+'"></span>'+esc(f.name)+'</b>'+r.map(([k,v])=>'<div><i>'+k+':</i> '+cell(v)+'</div>').join('')+(f.notes.length?'<div class="w">'+f.notes.map(esc).join('<br>')+'</div>':'')+(nkey(f)?'<label class="nl">Notiz (nur auf diesem Gerät)<textarea id="pn" rows="2" maxlength="300" placeholder="z. B. Gobo defekt, Kabel tauschen …">'+esc(note(f))+'</textarea></label><div class="phr" id="phr"></div><div class="phb"><button class="btn ghost" id="phc" type="button">Foto aufnehmen</button><button class="btn ghost" id="phf" type="button">Bild wählen</button></div>':'')+'</div>'
 +'<div class="bt">'+(showJump()?'<button class="btn" id="jp" type="button">Im Patch anzeigen</button>':'')+'<button class="btn" id="pe" type="button">Bearbeiten</button></div>'
 +(navOn?navHtml(i):'');
 const jp=$('#jp'),pc=$('#pc');$('#pe').onclick=()=>openEdit([i]);if(jp)jp.onclick=()=>toPatch(i);if(pc)pc.onclick=()=>showClash(i);$('#pi').onclick=()=>{pMore=!pMore;$('#pmore').classList.toggle('open',pMore);$('#pi').classList.toggle('on',pMore)};const pn=$('#pn');if(pn){pn.oninput=()=>setNote(f,pn.value);pn.onchange=()=>{setNote(f,pn.value);renderTable();if(sel===i)setDet(i)}}phBind(f);d.querySelectorAll('[data-pn]').forEach(x=>x.onclick=()=>{if(Date.now()-(panel.sw||0)>400)navStep(x.dataset.pn)});$('#cl').onclick=()=>{d.hidden=true;mark3d(null);voUpd()};d.scrollTop=was?st:0;placePanel();upPnav();voUpd()}
function closePanel(){ansAus();const d=$('#det3');if(!d.hidden){d.hidden=true;mark3d(null)}voUpd()}
new ResizeObserver(()=>voUpd()).observe($('#det3'));   // Pop-up wächst/schrumpft („i“, ausgeblendet) → Bildmitte nachführen
/* Auswahl-Feld bei Mehrfachauswahl: Anzahl und Überblick, „Bearbeiten“ gilt für alle ausgewählten Lampen */
function detMulti(){const L=[...msel].map(i=>fx[i]).filter(Boolean),n=L.length,T=new Map(),U=new Set();let ch=0;L.forEach(f=>{const k=f.type||f.name||'?';T.set(k,(T.get(k)||0)+1);if(f.u)U.add(f.u);ch+=f.ch||0});const ts=[...T].sort((a,b)=>b[1]-a[1]),us=[...U].sort((a,b)=>a-b);
 $('#det').innerHTML='<b style="color:var(--a);font-size:22px">'+n+'</b> <b>Lampe'+(n===1?'':'n')+' ausgewählt</b> · '+ts.slice(0,3).map(([k,c])=>c+'× '+esc(k)).join(', ')+(ts.length>3?' und '+(ts.length-3)+' weitere Typen':'')+'<br>Universen: <b>'+(us.length?us.slice(0,8).join(', ')+(us.length>8?' …':''):'–')+'</b> · Kanäle zusammen: '+ch+'<div class="bt"><button class="btn" id="dem">Alle '+n+' bearbeiten</button>'+'</div>';
 $('#dem').onclick=()=>openEdit([...msel])}
function detRefresh(){if(multi&&msel.size)detMulti();else if(sel!=null&&fx[sel])setDet(sel);else if(ANSEL)ansDet();else $('#det').textContent='Kein Gerät ausgewählt.'}
function setDet(i){if(multi&&msel.size){detMulti();return}const f=fx[i];$('#det').innerHTML='<b style="color:'+esc(f.col)+';font-size:22px">'+cell(fidT(f))+'</b> <b>'+esc(f.name||'–')+'</b>'+(f.type&&!String(f.name||'').toLowerCase().includes(String(f.type).toLowerCase())?' · '+esc(f.type):'')+(()=>{let t=null;try{t=trOf(f)}catch(e){}return' · Traverse: '+(t?esc(t.g.label)+(t.g.pipe?' · <b>'+esc(tpTxt(t))+'</b>'+(t.g.car?' (Pipe hängt '+esc(carTxt(t.g))+')':''):''):'–')})()+'<br>Adresse: <b>'+(f.u?f.u+'.'+f.a:'–')+'</b> · Modus: <b>'+esc(f.mode||'–')+'</b> · Kanäle: '+(f.ch??'–')+(plug(f)?' · Plugbox: '+ansKn(f):'')+(note(f)?'<br><span class="dn">✎ '+esc(note(f))+'</span>':'')+'<div class="bt">'+(showJump()?'<button class="btn" id="to3">In 3D zeigen</button>':'')+'<button class="btn ghost" id="dch">Kanäle / DIP</button><button class="btn" id="de">Bearbeiten</button></div>';$('#dch').onclick=()=>chShow(i);const t3=$('#to3');if(t3)t3.onclick=()=>to3d(i);$('#de').onclick=()=>openEdit([i])}
function hi(i){sel=i;if(!$('#tb tr[data-i="'+i+'"]')&&$('#q').value){$('#q').value='';renderTable()}
 document.querySelectorAll('#tb tr.s').forEach(r=>r.classList.remove('s'));const tr=$('#tb tr[data-i="'+i+'"]');if(tr)tr.classList.add('s');return tr}
function select(i,src){ansAus();if(SYSA&&fx[i]&&fx[i].sys!==SYSA)setSys(fx[i].sys,true);if(multi&&src!=='nav'&&src!=='patch'){toggleM(i);return}mark3d(fx[i].g,src!=='3d'&&$('#view').clientWidth>0,src==='table'?true:src==='nav'?'nav':false);const tr=hi(i);setDet(i);if(src==='3d'&&wide()&&tr)tr.scrollIntoView({block:'center'});if(src==='3d'||wide())panel(i)}
function toPatch(i){if(mx())applyMax('side');setTab('patch');select(i,'patch');const tr=hi(i);if(tr)tr.scrollIntoView({block:'center'})}
function to3d(i){if(mx())applyMax('view');setTab('view3d');select(i,'3d');if(!multi)mark3d(fx[i].g,true,true)}
sortBar();
async function openFile(file,stored,how){
 if(busy||!file)return;if(/\.(xlsx?|csv)$/i.test(file.name)){plugImport(file);return}if(/\.mvrprojekt$/i.test(file.name))return projImport(file);if(/\.mvrsicherung$/i.test(file.name))return allImport(file);const un=unsaved();if(un&&!(await openList('Ungespeicherte Änderungen','<p>'+un+' geänderte Lampe'+(un>1?'n sind':' ist')+' noch nicht als MVR gespeichert. Beim Öffnen einer anderen Datei gehen diese Änderungen verloren.</p>','Verwerfen und öffnen'))){status('Öffnen abgebrochen – die Änderungen bleiben erhalten.');return}if(busy)return;busy=true;
 const mb=(file.size/1048576).toFixed(1).replace('.',','),ld=(t,p)=>{status(t,p);if(p!=null){if(ld.v===2)p=60+p*.4;ld.p=Math.max(ld.p||0,p)}wp(t,ld.p||2,file.name+' · '+mb+' MB')};
 /* zuerst fragen, was geladen wird – bei „Abbrechen“ bleibt die bisherige Datei offen */
 let buf,P,IS;{const bm=baseMsg;try{ld('Lese Datei …',3);buf=await file.arrayBuffer();await sleep();VWXB=null;if(/\.vwx$/i.test(file.name)){ld.v=1;const q=await vwxDatei(file,buf,(t,p)=>ld(t,3+p*.57));if(!q){busy=false;if(bm)status(bm.t,null,bm.err);else status('Import abgebrochen.');return}file=q;ld.v=2;buf=await q.arrayBuffer()}P=await prepScene(buf,ld);P.name=file.name;trovUd(P.doc,P.name);if(how&&how.imp){IS=how.imp;await impScan(P,ld);impSet(file,IS)}else IS=await impPick(file,P,ld,!!(stored||how&&how.again),how&&how.force);if(IS===null){wpEnd();busy=false;if(bm)status(bm.t,null,bm.err);else status('Import abgebrochen.');return}}catch(e){wpEnd();busy=false;status('Fehler: '+(e&&e.message||e),null,true);return}}
 const t0=performance.now();fileName=file.name;curFile=stored||null;OPN={file,stored};
 try{setMeas(false);tzEnd();if(AR)try{areaEnd()}catch(e){}ansAus();ANS=[];clear3d();fx=[];TRS=null;FLY=null;undoS=[];onlyClash=false;pMore=false;LB=[];$('#fl3').hidden=true;$('#cbar').hidden=true;TC.clear();TM.clear();DIAG={};$('#lg').hidden=true;$('#dmxb').hidden=true;document.body.classList.remove('dmxo');if(document.body.dataset.tab==='dmx')setTab('patch');$('#dmxd').hidden=true;try{trvClose(true)}catch(e){}try{setStk(false)}catch(e){}NAVT=NAVD=null;if(AR){AR=null;Cam.fov=45;Cam.updateProjectionMatrix()}$('#bx').hidden=true;$('#menub').hidden=true;$('#menu').hidden=true;$('#nav').hidden=true;$('#mbar').hidden=true;sel=null;$('#tb').innerHTML='';$('#det').textContent='Kein Gerät ausgewählt.';$('#det3').hidden=true;$('#wn').hidden=true;
  ld('Baue Szene …',20);await sleep();const M=await buildScene(P,ld,IS);IMPSKIP=M.skip;RES=M.res;IMPN=M.total;const t1=performance.now();ld('Bereite Ansicht vor …',97);await sleep();fx=M.fx;mvrDoc=M.doc;mvrZ=M.z;mvrL=M.L;LAYS=M.layers;ROT=ROT0=ROTB=0;FL.lay.clear();FL.typ.clear();setMulti(false);SYSA='';udApply(mvrDoc);sysInit();const nc=markClashes();setWorld(M.world);indexScene();updFbar();renderTable();mkLabels();addRecent(file,stored,buf);$('#start').hidden=true;$('#dmxb').hidden=!fx.length;$('#menub').hidden=!fx.length&&!M.skip.length;leiLade({name:file.name,mb,auf:t1-t0,ansicht:performance.now()-t1});
  const re=fx.filter(f=>f.real).length,w=$('#wn');
  status(file.name+' · '+(file.size/1048576).toFixed(1)+' MB · MVR '+(M.ver||'Version unbekannt')+(M.prov?' · '+M.prov:'')+' · '+fx.length+' Geräte ('+re+' mit echtem 3D-Modell, '+(fx.length-re)+' ohne 3D-Modell)'+(M.skip.length?' · Import-Auswahl: '+M.skip.length+' von '+M.total+' Objekten nicht geladen':'')+(nc?' · ⚠ '+nc+' mit überschneidenden DMX-Adressen':'')+(M.warns.length?' · '+M.warns.length+' Hinweise':''));
  if(M.warns.length){w.hidden=false;w.innerHTML='<summary>Hinweise ('+M.warns.length+')</summary>'+M.warns.map(m=>'<div>'+esc(m)+'</div>').join('')}udHinweis(w);
  if(!(how&&how.still))await optWarte(file.name+' · '+mb+' MB');
 }catch(e){console.error(e);clear3d();fx=[];renderTable();status('Fehler: '+(e&&e.message||e),null,true)}
 finally{busy=false;wpEnd()}if(IMPQ&&VWXB&&fx.length&&!(how&&how.still))vwxBericht()}
$('#f').onchange=e=>{openFile(e.target.files[0]);e.target.value=''};$('#homeb').onclick=()=>showHome();
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();if(VHL&&!$('#cfd').hidden)VHL(e.dataTransfer.files);else openFile(e.dataTransfer.files[0])});
/* Android: Datei kommt von außen („Öffnen mit“ / „Teilen“). Die App hat sie in ihren Cache kopiert; hier stückweise abholen und öffnen. */
let inBusy=false;
window.appIncoming=async()=>{const A=window.AndroidBridge;if(inBusy||!A||typeof A.inName!=='function')return;const name=A.inName();if(!name)return;inBusy=true;
 try{while(busy)await new Promise(r=>setTimeout(r,200));const size=A.inSize(),buf=new Uint8Array(size),CH=3<<20;
  for(let o=0;o<size;o+=CH){status('Übernehme „'+name+'“ … '+Math.round(o/size*100)+' %',Math.max(1,o/size*3));wp('Übernehme Datei …',Math.max(1,o/size*3),name+' · '+(size/1048576).toFixed(1).replace('.',',')+' MB');const s=atob(A.inChunk(o,CH));for(let k=0;k<s.length;k++)buf[o+k]=s.charCodeAt(k);await sleep()}
  A.inDone();const file=new File([buf],name,{type:'application/octet-stream'});
  if(/\.mvrprojekt$/i.test(name))await projImport(file);else if(/\.mvrsicherung$/i.test(name))await allImport(file);else await openFile(file)}
 catch(e){status('Datei konnte nicht übernommen werden: '+(e&&e.message||e),null,true)}
 finally{inBusy=false;wpEnd()}};
beimStart(()=>setTimeout(()=>{try{window.appIncoming()}catch(e){}},0));
$('#inf').onclick=()=>{msgPin=!msgPin;$('#inf').classList.toggle('on',msgPin);$('#msg').hidden=!(msgPin||$('#msg').classList.contains('err')||!$('#pg').hidden)};
let qt;$('#q').oninput=()=>{clearTimeout(qt);qt=setTimeout(renderTable,150)};(()=>{const tb=$('#tb');let t=0,p0=null;const off=()=>{clearTimeout(t);p0=null};
 tb.addEventListener('pointerdown',e=>{off();tb._lp=0;const r=e.target.closest('tr[data-i]');if(!r||e.target.closest('button'))return;p0=[e.clientX,e.clientY];const i=+r.dataset.i;t=setTimeout(()=>{p0=null;tb._lp=1;if(!multi)setMulti(true);if(!msel.has(i))toggleM(i);try{if(navigator.vibrate)navigator.vibrate(15)}catch(x){}},550)});
 tb.addEventListener('pointermove',e=>{if(p0&&Math.hypot(e.clientX-p0[0],e.clientY-p0[1])>8)off()});['pointerup','pointercancel','pointerleave'].forEach(n=>tb.addEventListener(n,off));$('#tw').addEventListener('scroll',off,{passive:true});tb.addEventListener('contextmenu',e=>{if(multi||tb._lp)e.preventDefault()})})();


var curHeads=[];
$('#tb').onclick=e=>{const gs=e.target.closest('[data-gs]');if(gs){const k=curHeads[+gs.dataset.gs],L=curList.filter(f=>GRP[sk](f)===k),all=multi&&L.every(f=>msel.has(f.i));if(!multi)setMulti(true);L.forEach(f=>{all?msel.delete(f.i):msel.add(f.i)});updMbar();renderTable();toast(all?'„'+k+'“ abgewählt.':'„'+k+'“: '+L.length+' Lampe'+(L.length===1?'':'n')+' ausgewählt.');return}if($('#tb')._lp){$('#tb')._lp=0;return}const an=e.target.closest('tr[data-an]');if(an){ansSel({id:an.dataset.an},'table');return}const w=e.target.closest('[data-cw]');if(w){showClash(+w.dataset.cw);return}const r=e.target.closest('tr');if(r&&r.dataset.i!==undefined)select(+r.dataset.i,'table')};const CAMS={start:null,front:[0,.05],top:[0,Math.PI/2-.012],obl:[Math.PI/4,.8]};
function setCam(k){document.querySelectorAll('#cams [data-c]').forEach(b=>b.classList.toggle('on',b.dataset.c===k));fit(lastAll,CAMS[k])}
document.querySelectorAll('#cams [data-c]').forEach(b=>b.onclick=()=>setCam(b.dataset.c));
$('#fitm').onclick=()=>{$('#fitm').textContent=lastAll?'◎ Geräte':'◎ Alles';fit(!lastAll,curPre)};
beimStart(()=>{if(!(window.THREE&&THREE.OrbitControls&&THREE.TDSLoader&&THREE.GLTFLoader&&window.fflate)){status('Bibliotheken (three.js, fflate) konnten nicht geladen werden. Internetverbindung prüfen und Seite neu laden.',null,true);$('#f').disabled=true}
else try{init3d(()=>fx.filter(f=>shown(f)&&f.g.visible).map(f=>f.g),i=>select(i,'3d'),closePanel,i=>{if(AR||measOn||TZ)return;closePanel();if(!multi)setMulti(true);if(!msel.has(i))toggleM(i);try{if(navigator.vibrate)navigator.vibrate(15)}catch(e){}},h=>{if(!h||multi||AR)return;let o=h.object;while(o&&o.userData.fid===undefined)o=o.parent;const c=h.point.clone();if(o){const b=new THREE.Box3().setFromObject(o);if(!b.isEmpty())b.getCenter(c)}setPivot(c)},(get,hit)=>{if(TZ){tzTap(hit());return true}if(!measOn)return false;if(MS.drag!=null||Date.now()-(MS.skip||0)<350)return true;const q=get();if(q)measPt(q);else toast('Dort ist nichts zum Messen – bitte auf Lampe, Traverse, Objekt oder Boden tippen.');return true});Ctl.addEventListener('start',()=>cancelAnimationFrame(fly));Ctl.addEventListener('start',()=>document.querySelectorAll('#cams .on').forEach(b=>b.classList.remove('on')))}catch(e){let w2=false;try{w2=!!document.createElement('canvas').getContext('webgl2')}catch(_){}status(w2?'3D-Darstellung nicht möglich (WebGL): '+(e.message||e):'3D-Darstellung nicht möglich: Dieses Gerät bzw. dieser Browser unterstützt kein WebGL 2 (nötig ab Version 3.12). Browser/System-WebView aktualisieren oder ein anderes Gerät verwenden.',null,true);$('#f').disabled=true}});
const resTxt=r=>'belegt durch nicht geladene Lampe: <b>FID '+esc(fidT(r)||'–')+'</b> '+esc(r.name)+' ('+r.a+(r.ch?'–'+(r.a+r.ch-1):'')+')';
function dmxModel(){const by={};const neu=f=>by[ukey(f)]=by[ukey(f)]||{u:f.u,sys:f.sys||'',key:ukey(f),name:uname(f.sys,f.u),l:[],r:[],unk:0};fx.forEach(f=>{if(f.u&&f.a&&sysOn(f))neu(f).l.push(f)});RES.forEach(r=>{if(sysOn(r))neu(r).r.push(r)});
 return Object.values(by).sort((a,b)=>nat(a.sys||'~',b.sys||'~')||a.u-b.u).map(m=>{const occ=new Uint16Array(512),ocr=new Uint16Array(512),cnt=new Uint8Array(512);let mx=0,over=0;
  m.r.forEach((r,k)=>{const e=Math.min(512,r.a+(r.ch||1)-1);for(let s=r.a;s<=e;s++){ocr[s-1]=k+1;cnt[s-1]++}mx=Math.max(mx,e)});
  m.l.forEach(f=>{if(!f.ch){m.unk++;return}const e=f.a+f.ch-1;if(e>512)over++;for(let s=f.a;s<=Math.min(e,512);s++){occ[s-1]=f.i+1;cnt[s-1]++}mx=Math.max(mx,Math.min(e,512))});
  let used=0,dbl=0,runs=[],st=-1;for(let s=0;s<=512;s++){const o=s<512&&cnt[s]>0;if(o){used++;if(cnt[s]>1)dbl++;if(st<0)st=s+1}else if(st>=0){runs.push(st===s?''+st:st+'–'+s);st=-1}}
  return Object.assign(m,{occ,ocr,cnt,used,dbl,over,mx,runs,fit:512-mx,free:512-used})})}
function showDmx(){const M=dmxModel(),box=$('#dmxl');$('#dmxs').textContent=M.length?M.length+' Universen · '+fx.filter(sysOn).length+' Fixtures'+(RES.length?' · '+RES.length+' nicht geladen (grau)':''):'Keine Patch-Adressen vorhanden.';
 box.innerHTML=M.map((m,k)=>'<div class="uc"><div class="uh"><b>'+esc(m.name)+'</b><span>'+m.used+' / 512 belegt</span><button class="btn" data-u="'+esc(m.key)+'" type="button">⤢ Vergrößern</button></div><canvas width="1024" height="28" data-k="'+k+'"></canvas><div class="ax"><span>1</span><span>128</span><span>256</span><span>384</span><span>512</span></div>'
  +'<div class="ud">'+(m.fit?'Nächste freie Adresse: <b>'+(m.mx+1)+'</b> · ab dort passen noch <b>'+m.fit+'</b> Kanäle'+(m.free!==m.fit?' (insgesamt frei: '+m.free+', davon '+(m.free-m.fit)+' in Lücken)':''):'<b>Universum voll</b>'+(m.free?' – '+m.free+' Kanäle in Lücken frei':''))
  +'<br>Belegt: '+(m.runs.length?esc(m.runs.slice(0,14).join(', ')+(m.runs.length>14?' …':'')):'–')
  +(m.dbl?'<br>⚠ '+m.dbl+' Adressen doppelt belegt':'')+(m.over?'<br>⚠ '+m.over+' Gerät(e) ragen über Kanal 512 hinaus':'')+(m.unk?'<br>'+m.unk+' Gerät(e) ohne bekannte Kanalzahl (nicht eingezeichnet)':'')+'</div><div class="ut">Tippe auf den Balken für Details – „Vergrößern“ zeigt alle 512 Adressen und erlaubt Bearbeiten.</div></div>').join('');
 box.querySelectorAll('canvas').forEach(c=>{const m=M[+c.dataset.k],x=c.getContext('2d');x.fillStyle=cssv('--cell');x.fillRect(0,0,1024,28);
  for(let s=0;s<512;s++)if(m.cnt[s]){x.fillStyle=m.cnt[s]>1?'#ff2a2a':m.occ[s]?fx[m.occ[s]-1].col:'#7d8590';x.fillRect(s*2,0,2,28);if(m.cnt[s]>1){x.fillStyle='#fff';x.fillRect(s*2,(s%4)*7,2,7)}if(s===0||m.occ[s-1]!==m.occ[s]||m.ocr[s-1]!==m.ocr[s]){x.fillStyle=cssv('--bg');x.fillRect(s*2,0,1,28)}}
  x.fillStyle=cssv('--tick');for(let t=64;t<512;t+=64)x.fillRect(t*2,0,1,28);
  c.onclick=e=>{const r=c.getBoundingClientRect(),a=Math.min(512,Math.max(1,Math.ceil((e.clientX-r.left)/r.width*512))),h=m.l.filter(f=>f.ch&&a>=f.a&&a<=f.a+f.ch-1);
   c.parentNode.querySelector('.ut').innerHTML='Adresse <b>'+m.u+'.'+a+'</b>: '+(h.length?h.map(f=>'<b style="color:'+esc(f.col)+'">FID '+esc(fidT(f)||'–')+'</b> '+esc(f.name)+' ('+f.a+'–'+(f.a+f.ch-1)+')').join(' ⚠ ')+(h.length>1?' – Überschneidung':''):m.ocr[a-1]?'':'frei')+(m.ocr[a-1]?(h.length?' ⚠ ':'')+resTxt(m.r[m.ocr[a-1]-1]):'');if(h.length)lampPop(h[0].i)}})}
$('#dmxb').onclick=()=>setDmx(true);$('#dmxc').onclick=()=>setDmx(false);
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#lpd').hidden)return;if(e.key==='Escape'){const o=['#menu','#xsl','#qrv','#qsv','#ntv','#jml','#vwl','#pvd','#cld','#pxd','#edd','#crd','#fld','#exd','#pld','#std','#skd','#dgd','#dmxd'].map($).find(x=>!x.hidden);if(!$('#nmd').hidden)$('#nmx').click();else if(!$('#cfd').hidden)$('#cfno').click();else if(o)o.hidden=true;else if(document.body.classList.contains('dmxo'))setDmx(false);else if(AR)areaEnd();else if(TZ)tzEnd()}});
const mx=()=>wide()?(document.body.dataset.max||''):'',showJump=()=>!wide()||!!mx();
function applyMax(k){const b=document.body,old=b.dataset.max||'';b.dataset.max=k;if(k)b.dataset.tab=MXT[k];else if(old==='dmx')b.dataset.rp='dmx';else if(old==='trv')b.dataset.rp='truss';else if(old==='side')b.dataset.rp='patch';
 document.querySelectorAll('.mx').forEach(x=>{const on=k===x.dataset.m,n={view:'3D-Ansicht',side:'Patch',dmx:'DMX',trv:'Traversen'}[x.dataset.m];x.textContent=on?'⤡':'⤢';x.title=n+(on?' verkleinern':' maximieren')});
 layout();if(sel!=null&&fx[sel]){setDet(sel);if(!$('#det3').hidden)panel(sel)}}
function setMax(k){applyMax(document.body.dataset.max===k?'':k)}
document.querySelectorAll('.mx').forEach(b=>b.onclick=()=>setMax(b.dataset.m));
