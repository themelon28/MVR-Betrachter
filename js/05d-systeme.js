// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// Systeme (A, B, C …): getrennte Anlagen in einer Datei. Eindeutig ist eine Lampe erst durch System UND FID.
'use strict';
/* Das System kommt aus Vectorworks (Feld „System“, als UserData in der umgewandelten MVR) oder aus der Excel-Liste und liegt wie die Plugbox je Lampe in PLUGS (y).
   Universum und Adresse zählen je System getrennt. Hat eine Datei nur ein System, bleibt alles wie ohne: kein Umschalter, kein Buchstabe vor der FID (Nutzer-Vorgabe). */
let SYSL=[],SYSA='';   // Systeme der Datei, gewähltes System ('' = alle)
const sysMulti=()=>SYSL.length>1,sysOn=f=>!SYSA||f.sys===SYSA,fidT=f=>sysMulti()&&f.sys?f.sys+' '+(f.fid||'–'):f.fid,
 ukey=f=>(f.sys||'')+'|'+f.u,uname=(s,u)=>(sysMulti()?(s?'System '+s:'Ohne System')+' · ':'')+'Universum '+u;
function sysInit(){const S=new Set();fx.forEach(f=>{f.sys=(PLUGS[plugKey(f)]||{}).y||'';if(f.sys)S.add(f.sys)});RES.forEach(r=>{r.sys=(PLUGS[(r.uuid||'').toLowerCase()]||{}).y||'';if(r.sys)S.add(r.sys)});SYSL=[...S].sort(nat);if(!sysMulti()||!SYSL.includes(SYSA))SYSA='';sysBar()}
function sysBar(){const b=$('#sysb');b.hidden=!sysMulti();if(b.hidden){b.innerHTML='';return}const n={};fx.forEach(f=>{n[f.sys]=(n[f.sys]||0)+1});b.innerHTML='<span>System</span>'+[['','Alle',fx.length]].concat(SYSL.map(s=>[s,s,n[s]||0])).map(([k,t,c])=>'<button type="button" data-sy="'+esc(k)+'" class="'+(k===SYSA?'on':'')+'" aria-pressed="'+(k===SYSA)+'">'+esc(t)+' <small>'+c+'</small></button>').join('');
 const o=b.querySelector('.on');if(o)b.scrollLeft=Math.max(0,o.offsetLeft-b.clientWidth/2+o.offsetWidth/2)}
/* in ein System springen: alle Ansichten zeigen nur noch dieses, im 3D bleiben die anderen Lampen grau stehen und das Bild fährt hin */
function setSys(s,bleib){if(!sysMulti()||s===SYSA)return;SYSA=s;sysBar();if(!$('#dmxd').hidden&&s&&!String(dxU).startsWith(s+'|'))$('#dmxd').hidden=true;sysGrau();applyFilter(!bleib);refreshDmx()}
let SYSM=null;
function sysGrau(){tzEnd();/* „Traversen korrigieren“ tauscht dieselben Materialien */pxDirty();SYSM=SYSM||new THREE.MeshStandardMaterial({color:0x4a525e,roughness:.8,metalness:.1});fx.forEach(f=>{const g=!sysOn(f);if(!!f.grau===g)return;f.grau=g;f.g.traverse(m=>{if(!m.isMesh)return;if(g){m.userData.mo=m.material;m.material=SYSM}else if(m.userData.mo){m.material=m.userData.mo;delete m.userData.mo}})})}
$('#sysb').onclick=e=>{const b=e.target.closest('[data-sy]');if(b)setSys(b.dataset.sy)};
