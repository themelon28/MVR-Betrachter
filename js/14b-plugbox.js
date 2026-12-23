// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// Import „Patch by FX“ (Excel/CSV): Plugbox und Steckplatz je Lampe
'use strict';
/* ===== Plugbox-Import (ab 3.17). Werte liegen wie Notizen je Lampe (UUID) auf dem Gerät (PLUGS in 03-3d.js), Anzeige „Plugbox.Steckplatz“, z. B. C.1 ===== */
const xTags=(n,t)=>[...n.getElementsByTagNameNS('*',t)];
/* .xlsx → [{name, rows:[[Text, …], …]}]. Nur Werte, keine Formeln/Formate. */
async function xlsxRead(buf){const z=await unzipA(buf,'Die Excel-Datei'),L=lmap(z),get=p=>pick(z,L,p),wb=get('xl/workbook.xml');if(!wb)throw new Error('Das ist keine Excel-Datei (.xlsx).');
 const ssb=get('xl/sharedStrings.xml'),txtOf=n=>xTags(n,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join(''),SS=ssb?xTags(parseXml(ssb,'sharedStrings.xml'),'si').map(txtOf):[],
 rb=get('xl/_rels/workbook.xml.rels'),R={};if(rb)xTags(parseXml(rb,'workbook.xml.rels'),'Relationship').forEach(r=>{R[r.getAttribute('Id')]=r.getAttribute('Target')});
 const out=[];xTags(parseXml(wb,'workbook.xml'),'sheet').forEach((s,i)=>{const id=s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||s.getAttribute('r:id'),t=R[id]||'worksheets/sheet'+(i+1)+'.xml',b=get(t[0]==='/'?t.slice(1):'xl/'+t);if(!b)return;
  const rows=[];xTags(parseXml(b,t),'row').forEach(r=>{const row=[];let c=-1;xTags(r,'c').forEach(x=>{const m=/^([A-Z]+)/.exec(x.getAttribute('r')||'');c=m?[...m[1]].reduce((n,q)=>n*26+q.charCodeAt(0)-64,0)-1:c+1;const ty=x.getAttribute('t'),v=xTags(x,'v')[0];let s='';
    if(ty==='inlineStr')s=txtOf(x);else if(v){s=v.textContent;if(ty==='s')s=SS[+s]||'';else if(!ty||ty==='n'){const q=+s;if(s!==''&&isFinite(q))s=String(+q.toFixed(6))}}
    row[c]=s.trim()});for(let k=0;k<row.length;k++)if(row[k]==null)row[k]='';rows.push(row)});
  if(rows.some(r=>r.some(Boolean)))out.push({name:s.getAttribute('name')||'Blatt '+(i+1),rows})});
 if(!out.length)throw new Error('In der Excel-Datei stehen keine Daten.');return out}
function csvRead(buf){let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch(e){t=new TextDecoder('windows-1252').decode(buf)}t=t.replace(/^\ufeff/,'');
 const l0=t.split(/\r?\n/,1)[0],sep=[';','\t',','].sort((a,b)=>l0.split(b).length-l0.split(a).length)[0],rows=[];let row=[],c='',q=false;
 for(let i=0;i<t.length;i++){const h=t[i];if(q){if(h==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=h}else if(h==='"'&&!c)q=true;else if(h===sep){row.push(c.trim());c=''}else if(h==='\n'){row.push(c.trim());rows.push(row);row=[];c=''}else if(h!=='\r')c+=h}
 if(c||row.length){row.push(c.trim());rows.push(row)}if(!rows.some(r=>r.some(Boolean)))throw new Error('Die CSV-Datei ist leer.');return[{name:'CSV',rows}]}
/* Welche Spalte ist was? Reihenfolge = Vorrang. Zuletzt gewählte Überschriften (mvr-plugcols) gehen vor. */
const PXF=[['b','plugbox|plug box|stromkreisname|stromkreis name|verteiler|circuit name|box'],['s','steckplatz|plugbox steckplatz|stromkreisnummer|stromkreis nr|circuit number|circuit|stromkreis|slot|kreis'],['fid','pultkanal|fixture id|fixtureid|fid|channel|kanal'],['u','universum|universe|univ'],['a','dmx-adresse|dmx adresse|adresse|address|dmx'],['sys','system|dmx system|anlage']];
let PLX=null;
/* Überschriftenzeile: die mit den meisten bekannten Namen und Texten */
function plxHead(rows){let best=0,bs=-1;rows.slice(0,20).forEach((r,i)=>{const s=r.filter(c=>c&&isNaN(+c.replace(',','.'))).length+3*PXF.filter(f=>r.some(c=>f[1].split('|').includes(c.toLowerCase()))).length;if(s>bs){bs=s;best=i}});return best}
function plxGuess(H){let o={};try{o=JSON.parse(localStorage.getItem('mvr-plugcols')||'{}')||{}}catch(e){}const l=H.map(h=>h.toLowerCase()),used=new Set(),C={};
 PXF.forEach(([k,w])=>{let j=o[k]?l.indexOf(String(o[k]).toLowerCase()):-1;for(const ex of[true,false])for(const q of w.split('|')){if(j>=0)break;j=l.findIndex((h,i)=>h&&!used.has(i)&&(ex?h===q:q.length>4&&h.includes(q)))}C[k]=j;if(j>=0)used.add(j)});return C}
const plxId=v=>{const s=String(v==null?'':v).trim();return/^\d+$/.test(s)?s.replace(/^0+(?=\d)/,''):s.toLowerCase()};
/* Zeilen den Lampen zuordnen: über die FID (Nutzer-Vorgabe). Gibt es dieselbe FID mehrfach in der MVR, entscheidet die Adresse. Nur ohne gewählte FID-Spalte
   wird über Universum/Adresse zugeordnet. diff = gleiche FID, aber andere Adresse in der Liste → der Nutzer muss wählen, welche gilt. */
function plxMatch(){const{rows,h,C}=PLX,at=(r,k)=>C[k]>=0?String(r[C[k]]||'').trim():'',byF=new Map(),byA=new Map(),add=(m,k,f)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(f)};
 fx.forEach(f=>{if(f.fid)add(byF,plxId(f.fid),f);if(f.u&&f.a)add(byA,f.u+'.'+f.a,f)});
 let D=rows.slice(h+1).filter(r=>r.some(Boolean));
 /* Summenzeile direkt unter der Überschrift (Vectorworks: nur Anzahlen) ist keine Lampe */
 const sum=D[0];if(sum&&D.length>2&&sum.every(c=>!c||!isNaN(+c))){const k=C.fid>=0?'fid':'b';if(C[k]>=0&&+at(sum,k)===D.slice(1).filter(r=>at(r,k)).length)D=D.slice(1)}
 const hit=new Map(),miss=[],diff=[],dbl=[],mehr=[];let empty=0,viaA=0,n=0;
 D.forEach(r=>{const b=at(r,'b'),s=at(r,'s'),fid=at(r,'fid');let u=at(r,'u'),a=at(r,'a');const m=/^(\d+)\s*[.\/:]\s*(\d+)$/.exec(a);if(m){u=m[1];a=m[2]}const ua=+u&&+a?+u+'.'+ +a:'';
  const y=at(r,'sys').toUpperCase();if(C.fid>=0?!fid:!ua)return;n++;if(!b&&!s&&!y){empty++;return}let L=fid?byF.get(plxId(fid))||[]:[];if(y&&L.some(f=>f.sys))L=L.filter(f=>f.sys.toUpperCase()===y);if(L.length>1&&ua){const q=L.filter(f=>f.u+'.'+f.a===ua);if(q.length)L=q}
  if(C.fid<0){L=byA.get(ua)||[];if(L.length)viaA++}
  const t={b,s,fid,ua,y};if(!L.length){miss.push(t);return}
  /* dieselbe FID in mehreren Systemen und weder System noch Adresse entscheiden: nichts eintragen statt raten */
  if(L.length>1&&(y||new Set(L.map(f=>f.sys)).size>1)){mehr.push(t);return}
  L.forEach(f=>{const o=hit.get(f);if(o&&(o.b!==b||o.s!==s))dbl.push(f);hit.set(f,t);if(ua&&L.length===1&&(f.u||0)+'.'+(f.a||0)!==ua)diff.push({f,ua,u:+u,a:+a})})});
 return{hit,miss,diff,dbl,mehr,empty,viaA,n}}
function plxDraw(){const{sheets,si,h,rows,C}=PLX,H=rows[h]||[];
 $('#pxs').innerHTML=sheets.map((s,i)=>'<option value="'+i+'">'+esc(s.name)+'</option>').join('');$('#pxs').value=String(si);$('#pxsl').hidden=sheets.length<2;
 PXF.forEach(([k])=>{const e=$('#px_'+k);e.innerHTML='<option value="-1">'+(k==='b'||k==='s'?'– keine –':'– nicht benutzen –')+'</option>'+H.map((c,j)=>'<option value="'+j+'">'+esc(c||'Spalte '+(j+1))+'</option>').join('');e.value=String(C[k])});plxInfo()}
function plxInfo(){const M=PLX.M=plxMatch(),C=PLX.C,ok=C.b>=0||C.s>=0||C.sys>=0,key=C.fid>=0||C.a>=0,n=M.hit.size,w=[],li=(L,fn)=>L.slice(0,6).map(fn).join(', ')+(L.length>6?' … (+'+(L.length-6)+')':'');
 if(!ok)w.push('Bitte die Spalte für Plugbox oder Steckplatz wählen.');if(!key)w.push('Bitte die FID-Spalte oder Universum und Adresse wählen, sonst lassen sich die Zeilen keiner Lampe zuordnen.');
 if(ok&&key){if(M.miss.length)w.push('⚠ '+M.miss.length+' Zeile'+(M.miss.length===1?'':'n')+' ohne passende Lampe in dieser MVR: '+li(M.miss,t=>esc(t.fid||t.ua)));
  if(M.diff.length)w.push('⚠ Patch stimmt bei '+M.diff.length+' von '+n+' Lampen nicht überein: '+li(M.diff,d=>'FID '+esc(fidT(d.f)||'–')+' (MVR '+(d.f.u?d.f.u+'.'+d.f.a:'–')+', Liste '+esc(d.ua)+')'));
  if(M.dbl.length)w.push('⚠ Mehrfach mit verschiedenen Werten in der Liste (die letzte Zeile gilt): '+li([...new Set(M.dbl)],f=>'FID '+esc(fidT(f)||'–')));
  if(M.mehr.length)w.push('⚠ '+M.mehr.length+' Zeilen nicht eingetragen, weil es die FID in mehreren Systemen gibt: '+li(M.mehr,t=>esc((t.y?t.y+' ':'')+t.fid))+'. Bitte die Spalte „System“ oder die Adresse wählen.');
  if(M.empty)w.push(M.empty+' Zeile'+(M.empty===1?'':'n')+' ohne Plugbox-Angabe übersprungen.');if(M.viaA)w.push(M.viaA+' Zeilen über die DMX-Adresse zugeordnet.')}
 const q=ok&&key&&M.diff.length>0;$('#pxq').hidden=!q;if(!q)$('#pxqs').value='';
 $('#pxn').innerHTML=ok&&key?'<b>'+n+' von '+fx.length+' Lampen</b> bekommen eine Plugbox ('+M.n+' Zeilen gelesen).':'';$('#pxw').innerHTML=w.map(t=>'<div>'+t+'</div>').join('');
 $('#pxt').innerHTML=ok&&key&&n?'<table><thead><tr><th>FID</th><th>Name</th><th>Plugbox</th></tr></thead><tbody>'+[...M.hit].slice(0,3).map(([f,t])=>'<tr><td>'+esc(fidT(f)||'–')+'</td><td>'+esc(f.name)+'</td><td><b>'+esc(plugTxt(t))+'</b></td></tr>').join('')+'</tbody></table>'+(n>3?'<small>… und '+(n-3)+' weitere</small>':''):'';
 plxGo();$('#pxdel').hidden=!plugAny()}
function plxGo(){const M=PLX&&PLX.M;$('#pxgo').disabled=!(M&&M.hit.size&&(PLX.C.b>=0||PLX.C.s>=0||PLX.C.sys>=0)&&(PLX.C.fid>=0||PLX.C.a>=0)&&($('#pxq').hidden||$('#pxqs').value))}
function plxSheet(i){PLX.si=i;PLX.rows=PLX.sheets[i].rows;PLX.h=plxHead(PLX.rows);PLX.C=plxGuess(PLX.rows[PLX.h]||[]);plxDraw()}
async function plugImport(file){if(!file)return;if(!fx.length){status('Bitte zuerst die passende MVR öffnen, dann die Excel-Liste importieren.',null,true);return}
 try{const b=new Uint8Array(await file.arrayBuffer());if(b[0]===0xD0&&b[1]===0xCF)throw new Error('Das ist das alte Excel-Format (.xls) oder eine Datei mit Kennwort. Bitte in Excel als .xlsx ohne Kennwort speichern.');
  const sheets=b[0]===0x50&&b[1]===0x4B?await xlsxRead(b):csvRead(b);PLX={sheets};$('#pxqs').value='';
  /* zuerst das Blatt mit den meisten erkannten Spalten */
  let bi=0,bs=-1;sheets.forEach((s,i)=>{const C=plxGuess(s.rows[plxHead(s.rows)]||[]),q=Object.values(C).filter(j=>j>=0).length;if(q>bs){bs=q;bi=i}});plxSheet(bi);$('#pxf').textContent=file.name;$('#pxd').hidden=false}
 catch(e){PLX=null;status('Import nicht möglich: '+(e.message||e),null,true)}}
function plxClose(){$('#pxd').hidden=true;PLX=null}
function plxFresh(){sysInit();markClashes();sysGrau();applyFilter(false);sortBar();renderTable();try{detRefresh()}catch(e){}refreshDmx();if(!$('#det3').hidden&&sel!=null&&fx[sel])panel(sel)}
$('#mplug').onclick=()=>{$('#fpx').value='';$('#fpx').click()};$('#fpx').onchange=e=>plugImport(e.target.files[0]);
$('#pxs').addEventListener('change',()=>plxSheet(+$('#pxs').value));PXF.forEach(([k])=>$('#px_'+k).addEventListener('change',()=>{PLX.C[k]=+$('#px_'+k).value;plxInfo()}));
$('#pxx').onclick=$('#pxc').onclick=plxClose;$('#pxd').addEventListener('click',e=>{if(e.target.id==='pxd')plxClose()});
$('#pxqs').addEventListener('change',plxGo);
$('#pxgo').onclick=()=>{const M=PLX.M,mv=$('#pxq').hidden||$('#pxqs').value!=='liste'?[]:M.diff.map(({f,u,a})=>({f,u,a})),H=PLX.rows[PLX.h],o={},n=M.hit.size;M.hit.forEach((t,f)=>{const a=PLUGS[plugKey(f)]||{},y=t.y||a.y;PLUGS[plugKey(f)]=Object.assign(t.b||t.s?{b:t.b,s:t.s}:{b:a.b||'',s:a.s||''},y?{y}:{})});const ok=plugSave();PXF.forEach(([k])=>{if(PLX.C[k]>=0)o[k]=H[PLX.C[k]]});try{localStorage.setItem('mvr-plugcols',JSON.stringify(o))}catch(e){}
 plxClose();if(mv.length)applyMoves(mv);if(!TCF.on.includes('plug')){TCF.on.push('plug');colSave()}plxFresh();ansNeu();
 if(ok)toast('Plugbox bei '+n+' Lampe'+(n===1?'':'n')+' eingetragen.'+(mv.length?' '+mv.length+' Adresse'+(mv.length===1?'':'n')+' aus der Liste übernommen – über „Rückgängig“ im Menü wieder zurück.':''));else status('Plugbox-Daten konnten nicht dauerhaft gespeichert werden (Speicher voll).',null,true)};
$('#pxdel').onclick=async()=>{plxClose();if(!await openList('Plugbox-Daten entfernen','<p>Alle Plugbox-Angaben der Lampen dieser MVR löschen?</p>','Entfernen'))return;fx.forEach(f=>{const y=(PLUGS[plugKey(f)]||{}).y;if(y)PLUGS[plugKey(f)]=Object.assign({b:'',s:'',y},(PLUGS[plugKey(f)]||{}).d?{d:1}:{});else delete PLUGS[plugKey(f)]});plugSave();plxFresh();ansNeu();toast('Plugbox-Daten dieser MVR entfernt.')};
