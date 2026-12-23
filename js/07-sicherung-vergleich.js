// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// Projekt-Sicherung, Gesamtsicherung, zwei MVRs vergleichen
'use strict';
/* ===== Projekt-Sicherung: Projekt mit allen MVRs und Notizen als eine Datei ===== */
/* Erinnerung an die Projekt-Sicherung: eigene Projekte liegen nur auf diesem Gerät (beim Deinstallieren oder Löschen der Browserdaten weg).
 Hinweis auf der Startseite, wenn ein Projekt Dateien hat, die nach der letzten Sicherung dazukamen, und die letzte Sicherung > 14 Tage her ist (höchstens einmal am Tag). */
const bakGet=()=>{try{return JSON.parse(localStorage.getItem('mvr-bak')||'{}')||{}}catch(e){return{}}};
function bakSet(id){const B=bakGet();B[id]=Date.now();try{localStorage.setItem('mvr-bak',JSON.stringify(B))}catch(e){}}
function bakHint(r,P){try{const B=bakGet(),now=Date.now(),D=864e5;let last=0;try{last=+localStorage.getItem('mvr-bakhint')||0}catch(e){}if(now-last<D)return;
 const due=P.filter(p=>{const F=r.f.filter(f=>f.pid===p.id);if(!F.length)return false;const ch=Math.max(...F.map(f=>f.added||0)),b=B[p.id]||0;return ch>b&&now-(b||p.created||ch)>14*D});
 if(!due.length)return;$('#smsg').textContent='Tipp: '+(due.length===1?'Projekt „'+due[0].name+'“ wurde':due.length+' Projekte wurden')+' länger nicht gesichert. Eigene Projekte liegen nur auf diesem Gerät – im Projekt auf „Sichern“ tippen und die Datei woanders aufbewahren.';
 try{localStorage.setItem('mvr-bakhint',String(now))}catch(e){}}catch(e){}}
/* Je Datei gemerkte Angaben: Bezugspunkte, Traversen-Korrektur, Seite der Bühne (ab 3.27 mit in der Projekt-Sicherung) */
const DATK=['mvr-tref','mvr-trov','mvr-buehne'],lsObj=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}')||{}}catch(e){return{}}},
 istO=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
/* b in a ergänzen: was es in a (Gerät) schon gibt, bleibt. tief = auch die Einträge je Datei ergänzen */
function erg(a,b,tief){const o=Object.assign({},istO(b)?b:{},istO(a)?a:{});if(tief&&istO(b))for(const k in b)if(istO(b[k])&&istO((a||{})[k]))o[k]=Object.assign({},b[k],a[k]);return o}
const lsErg=(k,b)=>{try{localStorage.setItem(k,JSON.stringify(erg(lsObj(k),b,k==='mvr-tref'||k==='mvr-trov')))}catch(e){}};
async function projPack(id){const r=await pList(),p=r.p.find(x=>x.id===id);if(!p)return null;const FA=r.f.filter(f=>f.pid===id).sort((a,b)=>a.added-b.added),F=FA.filter(f=>f.kind!=='pdf'),PD=FA.filter(f=>f.kind==='pdf'),out={},man={app:'MVR-Betrachter',format:1,version:VER,name:p.name,created:p.created,saved:Date.now(),files:[],pdfs:[],notes:{},plug:{},views:{},datei:{}},V=vwAll(),phK=new Set();for(let i=0;i<PD.length;i++){const b=await fGet(PD[i].id);if(!b)continue;const fn='pdf/'+i+'.pdf';out[fn]=[new Uint8Array(b),{level:6}];man.pdfs.push({file:fn,name:PD[i].name,added:PD[i].added})}
 for(let i=0;i<F.length;i++){status('Sichere „'+F[i].name+'“ … ('+(i+1)+' von '+F.length+')',10+80*i/F.length);await sleep();const buf=await fGet(F[i].id);if(!buf)continue;const fn='mvr/'+i+'.mvr';out[fn]=[new Uint8Array(buf),{level:0}];man.files.push({file:fn,name:F[i].name,added:F[i].added});if(V[F[i].name])man.views[F[i].name]=V[F[i].name];for(const k of DATK){const w=lsObj(k)[F[i].name];if(w)(man.datei[k]=man.datei[k]||{})[F[i].name]=w}
  try{readPatch(buf).forEach(x=>{if(NOTES[x.uuid])man.notes[x.uuid]=NOTES[x.uuid];if(PLUGS[x.uuid])man.plug[x.uuid]=PLUGS[x.uuid];if(PHN[x.uuid])phK.add(x.uuid)})}catch(e){}}
 man.photos={};for(const k of phK){const A=await phGet(k);if(!A.length)continue;man.photos[k]=A.map((b,i)=>{const fn='foto/'+k+'_'+i+'.jpg';out[fn]=[new Uint8Array(b),{level:0}];return fn})}
 out['projekt.json']=[new TextEncoder().encode(JSON.stringify(man)),{level:6}];return{zip:fflate.zipSync(out),man,name:p.name}}
async function projExport(id){const k=await projPack(id);if(!k)return;await saveBlob(new Blob([k.zip],{type:'application/octet-stream'}),safeName(k.name)+'.mvrprojekt');
 bakSet(id);status('Projekt „'+k.name+'“ gesichert: '+k.man.files.length+' MVR, '+Object.keys(k.man.notes).length+' Notizen.')}
async function projUnpack(u8){const z=fflate.unzipSync(u8),mj=z['projekt.json'];if(!mj)throw new Error('Das ist keine Projekt-Sicherung des MVR-Betrachters (projekt.json fehlt).');const man=JSON.parse(new TextDecoder().decode(mj));if(man.app!=='MVR-Betrachter'||!Array.isArray(man.files))throw new Error('Die Sicherung hat ein unbekanntes Format.');
  const r=await pList(),names=new Set(r.p.map(x=>x.name));let nm=String(man.name||'Projekt').slice(0,60);if(names.has(nm)){let k=2;while(names.has(nm+' ('+k+')'))k++;nm+=' ('+k+')'}const id=pid();await dbTx(['projects'],'readwrite',t=>{t.objectStore('projects').put({id,name:nm,created:man.created||Date.now()})});let n=0,alt=0;
  try{
  for(const f of man.files){const b=z[f.file];if(!b)continue;status('Lege „'+f.name+'“ ins Projekt … ('+(n+1)+' von '+man.files.length+')',15+80*n/man.files.length);await sleep();await fAdd(id,String(f.name||'Datei.mvr'),b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));n++}
  for(const f of man.pdfs||[]){const b=z[f.file];if(b)await fAdd(id,String(f.name||'Plan.pdf'),b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'pdf')}
  }catch(e){/* halb angelegtes Projekt wieder entfernen, sonst gilt es beim nächsten Einlesen als „schon da“ */try{const ids=(await pList()).f.filter(f=>f.pid===id).map(f=>f.id);await dbTx(['projects','files','data'],'readwrite',t=>{t.objectStore('projects').delete(id);ids.forEach(i=>{t.objectStore('files').delete(i);t.objectStore('data').delete(i)})})}catch(x){}throw e}
  /* Lampendaten nur ergänzen: Was auf diesem Gerät schon eingetragen ist, bleibt (ab 3.27; vorher überschrieb eine alte Sicherung neuere Notizen und Fotos) */
  for(const k in man.photos||{}){if((await phGet(k)).length)continue;const A=(man.photos[k]||[]).map(fn=>z[fn]).filter(Boolean).map(b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));if(A.length)await phPut(k,A)}
  for(const k in man.notes||{})if(NOTES[k]&&NOTES[k]!==man.notes[k])alt++;NOTES=erg(NOTES,man.notes);PLUGS=erg(PLUGS,man.plug);plugSave();for(const k of DATK)if(man.datei&&man.datei[k])lsErg(k,man.datei[k]);TRS=null;try{localStorage.setItem('mvr-notes',JSON.stringify(NOTES));localStorage.setItem('mvr-views',JSON.stringify(erg(vwAll(),man.views)))}catch(e){}
  return{id,nm,n,man,alt}}
async function projImport(file){try{status('Lese Sicherung „'+file.name+'“ …',10);await sleep();const u8=new Uint8Array(await file.arrayBuffer());
 if(fflate.unzipSync(u8,{filter:x=>x.name==='sicherung.json'})['sicherung.json'])return allImport(file);const r=await projUnpack(u8);
 await showProj(r.id);status('Sicherung eingelesen: Projekt „'+r.nm+'“ mit '+r.n+' MVR, '+Object.keys(r.man.notes||{}).length+' Notizen'+(r.alt?' ('+r.alt+' davon nicht übernommen, weil hier schon eine andere Notiz steht)':'')+'.')}catch(e){status('Sicherung konnte nicht gelesen werden: '+(e.message||e),null,true)}}
$('#pexp').onclick=async()=>{if(!curProj)return;try{await projExport(curProj)}catch(e){status('Sichern fehlgeschlagen: '+(e.message||e),null,true)}};$('#fp').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)projImport(f)};
$('#mstat').onclick=showStats;$('#mhelp').onclick=showHelp;$('#mabout').onclick=showAbout;
/* ===== Gesamtsicherung: alle eigenen Projekte (je als .mvrprojekt im Inneren) + Einstellungen (localStorage mvr-*) in einer
 Datei „MVR-Betrachter Sicherung JJJJ-MM-TT.mvrsicherung“. Einlesen legt Projekte an (gleichnamige wahlweise überspringen),
 übernimmt Einstellungen auf Wunsch, ergänzt Notizen/Ansichten (Gerät hat Vorrang) und lädt dann neu. Löscht nie etwas. */
const ALL_SKIP=new Set(['mvr-bak','mvr-bakhint','mvr-updspaet','mvr-srvfb','mvr-recent','mvr-weiter','mvr-phn','mvr-lbpend']),ALL_MERGE=new Set(['mvr-notes','mvr-views','mvr-plug','mvr-tpl','mvr-imp','mvr-trovud',...DATK]);
async function allExport(){if(busy)return;busy=true;try{const r=await pList(),P=r.p.filter(p=>!p.srv).sort((a,b)=>a.created-b.created),out={},man={app:'MVR-Betrachter',kind:'alles',format:1,version:VER,saved:Date.now(),projekte:[],settings:{}};
 for(let i=0;i<P.length;i++){status('Sichere Projekt „'+P[i].name+'“ ('+(i+1)+' von '+P.length+') …',5+85*i/P.length);await sleep();const k=await projPack(P[i].id);if(!k)continue;const fn='projekte/'+i+'.mvrprojekt';out[fn]=[k.zip,{level:0}];man.projekte.push({file:fn,name:P[i].name,mvr:k.man.files.length})}
 for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^mvr-/.test(k)&&!ALL_SKIP.has(k))man.settings[k]=localStorage.getItem(k)}
 out['sicherung.json']=[new TextEncoder().encode(JSON.stringify(man)),{level:6}];status('Schreibe Sicherungsdatei …',95);await sleep();
 const d=new Date(),ds=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 await saveBlob(new Blob([fflate.zipSync(out)],{type:'application/octet-stream'}),'MVR-Betrachter Sicherung '+ds+'.mvrsicherung');
 P.forEach(p=>bakSet(p.id));status('Alles gesichert: '+man.projekte.length+' Projekt'+(man.projekte.length===1?'':'e')+' und die Einstellungen'+(window.AndroidBridge?' (Ordner Downloads/MVR-Betrachter).':'.'))}
 catch(e){status('Sichern fehlgeschlagen: '+(e.message||e),null,true)}finally{busy=false}}
async function allImport(file){if(busy)return;try{status('Lese Sicherung „'+file.name+'“ …',5);await sleep();
 const z=fflate.unzipSync(new Uint8Array(await file.arrayBuffer())),mj=z['sicherung.json'];
 if(!mj){if(z['projekt.json'])return projImport(file);throw new Error('Das ist keine Sicherung des MVR-Betrachters (sicherung.json fehlt).')}
 const man=JSON.parse(new TextDecoder().decode(mj));if(man.app!=='MVR-Betrachter'||man.kind!=='alles'||!Array.isArray(man.projekte))throw new Error('Die Sicherung hat ein unbekanntes Format.');
 const r=await pList(),have=new Set(r.p.filter(p=>!p.srv).map(x=>x.name)),dup=man.projekte.filter(p=>have.has(p.name)).length,ns=Object.keys(man.settings||{}).length;status('');
 const ok=await openList('Alles einlesen','<p>Sicherung vom '+esc(new Date(man.saved||0).toLocaleString('de-DE'))+' (Version '+esc(man.version||'?')+'): <b>'+man.projekte.length+' Projekt'+(man.projekte.length===1?'':'e')+'</b>'+(ns?' und Einstellungen':'')+'.</p>'
  +(dup?'<p><label><input type="checkbox" id="alskip" checked> '+dup+' davon gibt es hier schon (gleicher Name) – überspringen. Ohne Haken wird zusätzlich eine Kopie „Name (2)“ angelegt.</label></p>':'')
  +(ns?'<p><label><input type="checkbox" id="alset" checked> Einstellungen übernehmen (Design, Etiketten-Beschriftung, Scan-Fenster, Server, Spalten …). Notizen, Ansichten, Vorlagen und Bezugspunkte werden ergänzt, nicht ersetzt. Danach lädt die Seite neu.</label></p>':'')
  +'<p class="sup">Vorhandene Projekte und Dateien werden nicht verändert oder gelöscht.</p>','Einlesen');
 if(!ok){status('Einlesen abgebrochen – nichts geändert.');return}
 const skip=!!($('#alskip')&&$('#alskip').checked),set=!!($('#alset')&&$('#alset').checked);let n=0,s=0;const bad=[];busy=true;
 try{for(let i=0;i<man.projekte.length;i++){const p=man.projekte[i];if(skip&&have.has(p.name)){s++;continue}const b=z[p.file];if(!b){bad.push(p.name);continue}
   status('Lege Projekt „'+p.name+'“ an ('+(i+1)+' von '+man.projekte.length+') …',5+85*i/man.projekte.length);await sleep();
   try{await projUnpack(b);n++}catch(e){bad.push(p.name)}}
  if(set)for(const k in man.settings){if(!/^mvr-/.test(k)||ALL_SKIP.has(k))continue;const v=String(man.settings[k]);
   try{if(ALL_MERGE.has(k))lsErg(k,JSON.parse(v||'{}'));else if(k==='mvr-impv'){const a=impTpl(),b=JSON.parse(v||'[]');impTplSet(a.concat((Array.isArray(b)?b:[]).filter(x=>!a.some(y=>y.n===x.n))))}else localStorage.setItem(k,v)}catch(e){}}}finally{busy=false}
 const msg='Sicherung eingelesen: '+n+' Projekt'+(n===1?'':'e')+(s?', '+s+' übersprungen (gab es schon)':'')+(set?', Einstellungen übernommen':'')+(bad.length?'. Nicht lesbar: '+bad.join(', '):'')+'.';
 if(set){try{sessionStorage.setItem('mvr-allmsg',msg)}catch(e){}location.reload();return}
 await showHome(true);status(msg,null,bad.length>0)}catch(e){busy=false;status('Sicherung konnte nicht gelesen werden: '+(e.message||e),null,true)}}
$('#alexp').onclick=allExport;$('#fal').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)allImport(f)};
beimStart(()=>setTimeout(()=>{try{const m=sessionStorage.getItem('mvr-allmsg');if(m){sessionStorage.removeItem('mvr-allmsg');status(m)}}catch(e){}},1500));
/* ===== Zwei MVRs vergleichen: liest aus der zweiten Datei nur die Patch-Daten (kein 3D) ===== */
function readPatch(buf){const z=fflate.unzipSync(new Uint8Array(buf),{filter:f=>/(^|[\\/])generalscenedescription\.xml$/i.test(f.name)}),k=Object.keys(z)[0];if(!k)throw new Error('GeneralSceneDescription.xml fehlt – keine gültige MVR-Datei.');const doc=parseXml(z[k],'GeneralSceneDescription.xml'),out=[];
 for(const ly of doc.querySelectorAll('Scene > Layers > Layer')){const ln=ly.getAttribute('name')||LEER;for(const el of ly.getElementsByTagName('Fixture')){const ad=kids(kid(el,'Addresses'),'Address'),a=addr(((ad.find(x=>(x.getAttribute('break')||'0')==='0')||ad[0])||{}).textContent);
  out.push({uuid:(el.getAttribute('uuid')||'').toLowerCase(),fid:txt(el,'FixtureID')||txt(el,'FixtureIDNumeric'),name:el.getAttribute('name')||'(ohne Name)',u:a&&a.u,a:a&&a.a,mode:txt(el,'GDTFMode'),layer:ln,spec:txt(el,'GDTFSpec')})}}return out}
async function compareWith(file){try{status('Vergleiche mit „'+file.name+'“ …',30);await sleep();const sk=new Set(IMPSKIP.map(e=>(e.getAttribute('uuid')||'').toLowerCase())),B=readPatch(await file.arrayBuffer()).filter(x=>!x.uuid||!sk.has(x.uuid)),A=fx.filter(f=>f.el&&f.el.tagName==='Fixture'),ns=x=>String(x||'').toLowerCase().replace(/\.gdtf$/,''),ad=x=>x.u?x.u+'.'+x.a:'–';
  const bu=new Map(B.map(b=>[b.uuid,b])),usedB=new Set(),pair=[],onlyA=[];A.forEach(f=>{const b=bu.get((f.uuid||'').toLowerCase());if(b&&!usedB.has(b)){usedB.add(b);pair.push([f,b])}else onlyA.push(f)});
  const cnt=(L,k)=>{const m=new Map();L.forEach(x=>{const v=String(k(x)||'');if(v)m.set(v,(m.get(v)||0)+1)});return m},restB=B.filter(b=>!usedB.has(b)),ca=cnt(onlyA,f=>f.fid),cb=cnt(restB,b=>b.fid),bf=new Map(restB.map(b=>[String(b.fid||''),b])),stillA=[];
  onlyA.forEach(f=>{const k=String(f.fid||''),b=k&&ca.get(k)===1&&cb.get(k)===1?bf.get(k):null;if(b){usedB.add(b);pair.push([f,b])}else stillA.push(f)});const onlyB=B.filter(b=>!usedB.has(b)),chg=[];
  pair.forEach(([f,b])=>{const d=[];if(String(f.fid||'')!==String(b.fid||''))d.push(['FID',f.fid||'–',b.fid||'–']);if(f.name!==b.name)d.push(['Name',f.name,b.name]);if(ad(f)!==ad(b))d.push(['Adresse',ad(f),ad(b)]);if((f.mode||'')!==(b.mode||''))d.push(['Modus',f.mode||'–',b.mode||'–']);if((f.layer||'')!==(b.layer||''))d.push(['Layer',f.layer||'–',b.layer||'–']);if(ns(f.spec)!==ns(b.spec))d.push(['Typ',f.spec||'–',b.spec||'–']);if(d.length)chg.push([f,b,d])});
  const fid=(v,c)=>'<b style="'+(c?'color:'+esc(c)+';':'')+'min-width:3.2em;font-size:17px">'+cell(v)+'</b>',cap=L=>L.length>300?'<p>… und '+(L.length-300)+' weitere (in der CSV vollständig).</p>':'',bn=esc(file.name);
  let h='<p>Geöffnet: <b>'+esc(fileName)+'</b> ('+A.length+' Lampen) · Vergleich: <b>'+bn+'</b> ('+B.length+' Lampen)<br>'+(pair.length-chg.length)+' Lampen sind in beiden Dateien gleich.</p>';
  h+='<h4>Unterschiedlich ('+chg.length+')</h4>'+(chg.length?chg.slice(0,300).map(([f,b,d])=>'<div class="r">'+fid(fidT(f),f.col)+'<span>'+esc(f.name)+'<br>'+d.map(x=>x[0]+': <b>'+esc(x[1])+'</b> · im Vergleich '+esc(x[2])).join('<br>')+'</span><button class="btn" data-cs="'+f.i+'" type="button">Anzeigen</button></div>').join('')+cap(chg):'<div class="empty">Keine Unterschiede bei gemeinsamen Lampen.</div>');
  h+='<h4>Nur in der geöffneten Datei ('+stillA.length+')</h4>'+(stillA.length?stillA.slice(0,300).map(f=>'<div class="r">'+fid(fidT(f),f.col)+'<span>'+esc(f.name)+' · '+ad(f)+' · '+esc(f.mode||'–')+'</span><button class="btn" data-cs="'+f.i+'" type="button">Anzeigen</button></div>').join('')+cap(stillA):'<div class="empty">Keine.</div>');
  h+='<h4>Nur in „'+bn+'“ ('+onlyB.length+')</h4>'+(onlyB.length?onlyB.slice(0,300).map(b=>'<div class="r">'+fid(b.fid)+'<span>'+esc(b.name)+' · '+ad(b)+' · '+esc(b.mode||'–')+' · Layer '+esc(b.layer||'–')+'</span></div>').join('')+cap(onlyB):'<div class="empty">Keine.</div>');
  status(fileName+' · Vergleich mit „'+file.name+'“: '+chg.length+' unterschiedlich, '+stillA.length+' nur hier, '+onlyB.length+' nur dort');
  if(await openList('MVR-Vergleich',h,'Als CSV speichern')){const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"',rows=[['Art','FID','Name','Feld','Geöffnete Datei','Vergleichsdatei']];
   chg.forEach(([f,b,d])=>d.forEach(x=>rows.push(['unterschiedlich',f.fid,f.name,x[0],x[1],x[2]])));stillA.forEach(f=>rows.push(['nur geöffnet',f.fid,f.name,'Adresse',ad(f),'']));onlyB.forEach(b=>rows.push(['nur Vergleich',b.fid,b.name,'Adresse','',ad(b)]));
   saveBlob(new Blob(['﻿'+rows.map(r=>r.map(q).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}),safeName(fileName||'MVR')+'_Vergleich.csv')}
 }catch(e){status('Vergleich nicht möglich: '+(e.message||e),null,true)}}
$('#mcmp').onclick=()=>$('#fc').click();$('#fc').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f&&fx.length)compareWith(f)};
