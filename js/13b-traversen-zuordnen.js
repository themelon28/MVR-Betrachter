// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// Traversen-Erkennung von Hand korrigieren (selten gebraucht, darum nur über „Bezugspunkte der Traversen …“ erreichbar)
'use strict';
/* Korrekturen je Datei (Dateiname) und Objekt-UUID: 1 = Traverse, 0 = keine. classify (08) und impScan (05b) richten sich danach,
   damit alles, was auf userData.tr beruht (Reiter, Steppen, Hängeplan, Stückelung, Zuschnitt). Die MVR-Datei bleibt unverändert. */
function trovAll(){try{return JSON.parse(localStorage.getItem('mvr-trov')||'{}')||{}}catch(e){return{}}}
const trovOf=n=>trovAll()[n||'']||{},trovId=el=>(el.getAttribute('uuid')||'').toLowerCase();
function trovSet(O){const A=trovAll(),k=fileName||'';delete A[k];if(Object.keys(O).length)A[k]=O;try{localStorage.setItem('mvr-trov',JSON.stringify(A))}catch(e){toast('Zuordnung konnte nicht gespeichert werden (Speicher voll).')}}
/* Korrekturen aus einer Datei „für das Handy“ (UserData) je Datei nur einmal übernehmen, sonst käme ein „Zurücksetzen“ wieder. Das Gerät hat Vorrang. Läuft vor Import-Auswahl und Aufbau. */
function trovUd(doc,n){const D=udFind(doc),L=D?kids(D,'Zuordnung'):[];if(!L.length)return;const O={};L.forEach(e=>{const id=(e.getAttribute('uuid')||'').toLowerCase();if(id)O[id]=e.getAttribute('traverse')==='1'?1:0});const sig=JSON.stringify(O);
 try{const M=JSON.parse(localStorage.getItem('mvr-trovud')||'{}')||{};if(M[n]===sig)return;M[n]=sig;const A=trovAll();A[n]=Object.assign(O,A[n]);localStorage.setItem('mvr-trov',JSON.stringify(A));localStorage.setItem('mvr-trovud',JSON.stringify(M))}catch(e){}}
let TZ=null;   // Modus läuft: {mat: Map Netz → echtes Material, T/N/L: Farben, last: zuletzt getipptes Objekt}
const tzObjs=()=>{const a=[];world.traverse(o=>{if(o.userData.el&&o.userData.fid===undefined)a.push(o)});return a},
 tzOwn=(o,f)=>{(function rec(x){if(x!==o&&(x.userData.fid!==undefined||x.userData.el))return;if(x.isMesh)f(x);x.children.forEach(rec)})(o)},
 tzPaint=o=>tzOwn(o,m=>{m.material=o.userData.tr?TZ.T:TZ.N});
/* gleiche Teile: dieselben Modelldateien/Symbole, sonst gleicher Name und gleiche Maße (auf 1 cm) */
function tzSig(o){const g=kid(o.userData.el,'Geometries'),L=g?[...g.children].map(c=>(c.getAttribute('fileName')||c.getAttribute('symdef')||'').toLowerCase()).filter(Boolean).sort():[];return L.join('|')}
function tzDim(o){const b=localBox(o,true);return b?(o.userData.el.getAttribute('name')||'')+'|'+b.getSize(new THREE.Vector3()).toArray().map(v=>Math.round(v*100)).sort((a,c)=>a-c).join('x'):''}
function tzSame(o){const s=tzSig(o),d=tzDim(o);return tzObjs().filter(x=>x===o||s&&tzSig(x)===s||d&&tzDim(x)===d)}
function tzSet(L,on){const O=Object.assign({},trovOf(fileName));L.forEach(o=>{const id=trovId(o.userData.el);o.userData.tr=on;if(id){if(on===o.userData.trA)delete O[id];else O[id]=on?1:0}tzPaint(o)});trovSet(O);tzChanged()}
function tzChanged(){TRS=null;FLY=null;NAVT=NAVD=null;pxDirty();TZ.dirty=true;tzInfo()}
function tzInfo(){const L=tzObjs(),n=L.filter(o=>o.userData.tr).length,k=Object.keys(trovOf(fileName)).length,o=TZ.last,S=o?TZ.same:[],rest=S.filter(x=>x.userData.tr!==o.userData.tr).length;
 $('#tzt').innerHTML=(o?'<b>'+esc(o.userData.el.getAttribute('name')||'Teil ohne Namen')+'</b>: '+(o.userData.tr?'ist jetzt Traverse':'ist jetzt keine Traverse'):'Teil antippen: Traverse ja / nein')+'<br><span class="tzs"><i style="background:'+(DESB?'#F07828':'#ffb000')+'"></i>'+n+' Traversen <i style="background:#6b7482"></i>'+(L.length-n)+' andere'+(k?' · '+k+' von Hand geändert':'')+'</span>';
 /* Leiste bleibt immer gleich hoch, sonst schiebt sie sich nach dem ersten Tipp über das Teil */
 $('#tzall').disabled=!rest;$('#tzall').textContent=rest?rest+' gleiche auch':'Gleiche auch';$('#tzres').disabled=!k}
function tzStart(){if(!world||!R||!tzObjs().length){toast('Diese MVR enthält keine Traversen oder Szenen-Objekte.');return}if(TZ)return;if(measOn)setMeas(false);if(AR)try{areaEnd()}catch(e){}if(multi)setMulti(false);closePanel();
 if(!wide())setTab('view3d');else if(mx()&&mx()!=='view')applyMax('view');
 const mk=c=>new THREE.MeshLambertMaterial({color:c,side:THREE.DoubleSide});TZ={mat:new Map(),T:mk(FARB().ak),N:mk(0x6b7482),L:mk(0x2b3038),last:null,same:[],name:fileName};
 world.traverse(m=>{if(m.isMesh){TZ.mat.set(m,m.material);m.material=TZ.L}});tzObjs().forEach(tzPaint);pxDirty();$('#tzb').hidden=false;tzInfo()}
function tzEnd(){if(!TZ)return;const Z=TZ;TZ=null;$('#tzb').hidden=true;Z.mat.forEach((v,m)=>{m.material=v});[Z.T,Z.N,Z.L].forEach(m=>m.dispose());pxDirty();
 if(Z.dirty){renderTable();updNav();refreshDmx();toast('Traversen-Zuordnung gemerkt – gilt für „'+Z.name+'“.')}}
/* Tipp im 3D (h = Treffer) */
function tzTap(h){let o=h&&h.object;while(o&&!o.userData.el&&o.userData.fid===undefined)o=o.parent;if(!o||o.userData.fid!==undefined){if(o)toast('Das ist eine Lampe – hier geht es nur um Traversen und Szenerie.');return}
 TZ.last=o;TZ.same=tzSame(o);tzSet([o],!o.userData.tr)}
$('#tzall').onclick=()=>{if(TZ&&TZ.last)tzSet(TZ.same,TZ.last.userData.tr)};$('#tzx').onclick=tzEnd;
$('#tzres').onclick=()=>{if(!TZ)return;trovSet({});tzObjs().forEach(o=>{o.userData.tr=o.userData.trA;tzPaint(o)});TZ.last=null;tzChanged();toast('Wieder automatische Erkennung.')};
