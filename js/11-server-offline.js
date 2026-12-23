// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// MVR-Server, Offline-Speicher, Updates
'use strict';
/* ===== MVR-Server =====
 Server-Projekte: eine Serverfassung je Projekt – immer genau der Stand vom Server, wird nur durch „Aktualisieren“ verändert.
 Eigene Projekte: speichert man aus einer Serverfassung etwas (geänderte MVR, Zuschnitt, Plan, Etiketten …), entsteht automatisch
 eine eigene Kopie des Projekts, in der die neuen Dateien landen. Auf den Server gelangt nur, was man ausdrücklich hochlädt (Passwort). */
const SRV_EMB=!!window.MVRSRV;let SRV={base:'',info:null,list:null,err:'',t:0},SPW='',srvUpTarget=null;
const srvBase=()=>{if(SRV_EMB)return location.origin;try{return localStorage.getItem('mvr-srv')||''}catch(e){return''}},srvHost=b=>String(b||'').replace(/^https?:\/\//,'');
/* Eine https-Seite (Web-Fassung) darf keinen http-Server ansprechen, der Browser blockiert das: Namen dann immer mit https, bei IP-Adressen Hinweis (srvZu) */
const SRV_S=!SRV_EMB&&!window.AndroidBridge&&location.protocol==='https:',srvIp=h=>/^[\d.]+$|^\[/.test(h),srvZu=(b,s=SRV_S)=>s&&/^http:/i.test(b)&&!/^http:\/\/(localhost|127\.)/i.test(b);
function srvNorm(t,s=SRV_S){t=String(t||'').trim();if(!t)return'';if(!/^https?:\/\//i.test(t))t='http://'+t;try{const u=new URL(t);if(s&&u.protocol==='http:'&&!srvIp(u.hostname)&&u.hostname!=='localhost')return'https://'+u.hostname+(u.port&&u.port!=='8640'?':'+u.port:'');if(!u.port&&u.protocol==='http:')u.port='8640';return u.origin}catch(e){return''}}
const srvRecent=()=>{try{return JSON.parse(localStorage.getItem('mvr-srvs')||'[]')||[]}catch(e){return[]}};
function srvRemember(b,n){try{const L=srvRecent().filter(x=>x.b!==b);L.unshift({b,n:n||''});localStorage.setItem('mvr-srvs',JSON.stringify(L.slice(0,6)))}catch(e){}}
async function sFetch(p,o,ms){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms||8000);try{return await fetch((SRV.base||srvBase())+p,Object.assign({cache:'no-store',signal:c.signal},o||{}))}catch(e){throw new Error(e&&e.name==='AbortError'?'Server antwortet nicht':'Server nicht erreichbar')}finally{clearTimeout(t)}}
async function sJson(p,o,ms){const r=await sFetch(p,o,ms);let j=null;try{j=await r.json()}catch(e){}if(!r.ok){const e=new Error(j&&j.fehler||('Fehler '+r.status));e.code=r.status;throw e}return j}
function srvDiff(sp,LF){const add=sp.files.filter(s=>!LF.some(f=>f.srvName===s.name&&f.srvHash===s.hash)),rem=LF.filter(f=>!sp.files.some(s=>s.name===f.srvName&&s.hash===f.srvHash));return{add,rem,n:add.length+rem.length}}
async function srvRefresh(){SRV.base=srvBase();SRV.t=Date.now();if(!SRV.base){SRV.info=SRV.list=null;return srvRender()}
 $('#sst').textContent='Verbinde mit '+srvHost(SRV.base)+' …';
 try{let i;try{i=await sJson('/api/info',null,5000)}catch(e){const fb=srvFallback();if(!fb)throw e;SRV.base=fb;i=await sJson('/api/info',null,5000);try{localStorage.setItem('mvr-srv',fb)}catch(_){}}
  if(!i||i.app!=='MVR-Server')throw new Error('Unter dieser Adresse läuft kein MVR-Server');if(await srvHttps(i))i=await sJson('/api/info',null,5000);SRV.info=i;SRV.list=await sJson('/api/projekte',null,8000);SRV.err='';srvRemember(SRV.base,i.name)}catch(e){SRV.err=e.message;SRV.list=null}
 return srvRender()}
/* Hat der Server eine eigene https-Adresse (Let's Encrypt), dorthin wechseln: dann geht das Passwort verschlüsselt übers Netz.
 Die bisherige http-Adresse wird als Rückfall gemerkt, falls die https-Adresse später nicht erreichbar ist (z. B. DNS im Netz nicht eingerichtet). */
const srvFallback=()=>{try{const m=JSON.parse(localStorage.getItem('mvr-srvfb')||'{}');return m[SRV.base]||''}catch(e){return''}};
async function srvHttps(i){if(SRV_EMB||!/^http:/i.test(SRV.base)||!i.domain)return false;const hb='https://'+i.domain,c=new AbortController(),t=setTimeout(()=>c.abort(),4000);
 try{const r=await fetch(hb+'/api/info',{cache:'no-store',signal:c.signal}),j=await r.json();if(!j||j.app!=='MVR-Server'||j.serverId!==i.serverId)return false;
  try{const m=JSON.parse(localStorage.getItem('mvr-srvfb')||'{}');m[hb]=SRV.base;localStorage.setItem('mvr-srvfb',JSON.stringify(m));localStorage.setItem('mvr-srv',hb)}catch(e){}SRV.base=hb;return true}
 catch(e){return false}finally{clearTimeout(t)}}
function srvAuto(){if(Date.now()-SRV.t>4000)srvRefresh();else srvRender()}
async function srvRender(){const base=srvBase();$('#scon').textContent=SRV_EMB?'Neu prüfen':base?'Server wechseln':'Server wählen';$('#supl').hidden=!(SRV.list&&SRV.list.length);
 let r;try{r=await pList()}catch(e){r={p:[],f:[]}}const mir=r.p.filter(p=>p.srv),sid=SRV.info&&SRV.info.serverId,items=[];
 if(SRV.list){SRV.list.forEach(sp=>items.push({sp,lp:mir.find(p=>p.srv.sid===sid&&p.srv.pid===sp.id)}));mir.forEach(lp=>{if(!items.some(i=>i.lp===lp))items.push({lp,gone:lp.srv.sid===sid})})}else mir.forEach(lp=>items.push({lp}));
 const I=SRV.info;
 $('#sst').innerHTML=!base?'Kein Server gewählt. Am MVR-Server: „Server wählen“ und Adresse eingeben oder den QR-Code des Servers scannen.':
  !SRV.list?esc(SRV.err||'Server nicht erreichbar')+' ('+esc(srvHost(base))+'). Geladene Serverfassungen funktionieren offline weiter.':
  'Verbunden mit <b>'+esc(I.name||'MVR-Server')+'</b> ('+esc(srvHost(base))+')'+(SRV_EMB&&I.domain&&location.hostname!==I.domain?' · <a href="https://'+esc(I.domain)+'/">Neue Adresse: https://'+esc(I.domain)+'</a>':SRV_EMB&&!window.isSecureContext?' · Für Offline-Nutzung im Browser die eigene https-Adresse des Servers öffnen (steht auf dessen Einrichtungsseite)':'')+(SRV_EMB?'<br><span id="swst">'+swText()+'</span>':'');
 $('#sph').hidden=!items.length;
 $('#slist').innerHTML=items.map(it=>{const sp=it.sp,lp=it.lp,LF=lp?r.f.filter(f=>f.pid===lp.id&&f.srvName):[],d=sp&&lp?srvDiff(sp,LF):null,F=sp?sp.files:LF,np=F.filter(f=>f.kind==='pdf').length,nm=F.length-np;
  const inf=nm+' MVR'+(np?' · '+np+' PDF':'')+' · '+mb(F.reduce((a,f)=>a+f.size,0))+(d?d.n?' · <i class="sup">'+(d.add.length?d.add.length+' neu/geändert':'')+(d.add.length&&d.rem.length?', ':'')+(d.rem.length?d.rem.length+' entfernt':'')+'</i>':' · <i class="sok">✓ aktuell</i>':sp?' · noch nicht geladen':it.gone?' · <i class="sup">nicht mehr auf dem Server</i>':' · Stand '+dstr(lp.srv.synced||lp.created));
  const lab=sp?(lp?(d.n?'Aktualisieren':'Öffnen'):'Laden'):'Öffnen';
  return'<div class="pc sp"><b>'+esc(sp?sp.name:lp.name)+'</b><span>'+inf+'</span><button class="btn'+(lab==='Öffnen'?' ghost':'')+'" '+(sp?'data-sl="'+esc(sp.id)+'"':'data-lp="'+esc(lp.id)+'"')+' type="button">'+lab+'</button></div>'}).join('')+(SRV.list&&SRV.list.length>1?'<button class="btn ghost" data-sall="1" type="button">Alle laden / aktualisieren</button>':'')}
async function fAddS(p,s,buf){const id=pid();await dbTx(['files','data'],'readwrite',t=>{const m={id,pid:p,name:s.name,size:buf.byteLength,added:Date.now(),srvName:s.name,srvHash:s.hash};if(s.kind==='pdf')m.kind='pdf';t.objectStore('files').put(m);t.objectStore('data').put({id,data:buf})});return id}
async function fAddC(p,f,buf){const id=pid();await dbTx(['files','data'],'readwrite',t=>{const m={id,pid:p,name:f.name,size:buf.byteLength,added:Date.now(),copyOf:f.srvName||f.name};if(f.kind)m.kind=f.kind;t.objectStore('files').put(m);t.objectStore('data').put({id,data:buf})});return id}
/* Serverfassung holen bzw. abgleichen: neue/geänderte Dateien laden, auf dem Server entfernte auch hier entfernen */
async function srvSync(sp,quiet){if(busy)return null;busy=true;let lp;try{const r=await pList(),sid=SRV.info.serverId;lp=r.p.find(p=>p.srv&&p.srv.sid===sid&&p.srv.pid===sp.id);
  if(!lp)lp={id:pid(),name:sp.name,created:Date.now()};lp.name=sp.name;lp.srv=Object.assign({},lp.srv||{},{sid,pid:sp.id,base:SRV.base,name:sp.name});await dbTx(['projects'],'readwrite',t=>{t.objectStore('projects').put(lp)});
  const d=srvDiff(sp,r.f.filter(f=>f.pid===lp.id&&f.srvName));let k=0;
  for(const s of d.add){k++;status('Lade „'+s.name+'“ vom Server … ('+k+' von '+d.add.length+')',5+90*(k-1)/d.add.length);await sleep();const res=await sFetch('/api/datei/'+encodeURIComponent(sp.id)+'/'+encodeURIComponent(s.name),null,900000);if(!res.ok)throw new Error('„'+s.name+'“ konnte nicht geladen werden ('+res.status+')');await fAddS(lp.id,s,await res.arrayBuffer())}
  for(const f of d.rem){await fDel(f.id);if(curFile&&curFile.id===f.id)curFile=null}
  lp.srv.synced=Date.now();await dbTx(['projects'],'readwrite',t=>{t.objectStore('projects').put(lp)});
  if(!quiet)status(d.n?'Serverfassung „'+sp.name+'“ aktualisiert: '+d.add.length+' Datei'+(d.add.length===1?'':'en')+' geladen'+(d.rem.length?', '+d.rem.length+' alte entfernt':'')+'. Alles liegt jetzt auf diesem Gerät.':'„'+sp.name+'“ ist aktuell.')}
 catch(e){status('Laden vom Server fehlgeschlagen: '+(e.message||e)+' – bereits geladene Dateien bleiben erhalten.',null,true);lp=null}finally{busy=false}return lp&&lp.id}
/* eigene Kopie einer Serverfassung (einmal pro Server-Projekt), mit allen Dateien der Serverfassung */
async function ensureCopy(p){const r=await pList();let c=r.p.find(x=>!x.srv&&x.from&&x.from.sid===p.srv.sid&&x.from.pid===p.srv.pid);if(c)return c.id;
 c={id:pid(),name:p.name,created:Date.now(),from:{sid:p.srv.sid,pid:p.srv.pid,name:p.srv.name||p.name,base:p.srv.base}};await dbTx(['projects'],'readwrite',t=>{t.objectStore('projects').put(c)});
 const F=r.f.filter(f=>f.pid===p.id&&f.srvName);let k=0;for(const f of F){k++;status('Lege deine eigene Kopie von „'+p.name+'“ an … ('+k+' von '+F.length+')',10+85*k/Math.max(1,F.length));await sleep();const d=await fGet(f.id);if(d)await fAddC(c.id,f,d)}
 toast('Eigene Kopie von „'+p.name+'“ angelegt (unter „Eigene Projekte“) – die Serverfassung bleibt unverändert.');return c.id}
/* Ziel-Projekt für neue Dateien aus der geöffneten MVR: bei einer Serverfassung die eigene Kopie (die geöffnete Datei zeigt danach auf ihre Kopie) */
async function projFor(){if(!curFile)return null;const r=await pList(),p=r.p.find(x=>x.id===curFile.pid);if(!p||!p.srv)return curFile.pid;
 const cid=await ensureCopy(p),r2=await pList(),src=r.f.find(f=>f.id===curFile.id);
 let m=src&&r2.f.find(f=>f.pid===cid&&f.copyOf===(src.srvName||src.name)&&(f.kind||'')===(src.kind||''));
 if(!m&&src){const d=await fGet(src.id);if(d)m={id:await fAddC(cid,src,d)}}
 if(m)curFile={id:m.id,pid:cid,srv:false,name:src?src.name:fileName};return cid}
/* ältere Versionen: Dateien, die in einer Serverfassung lagen, aber nicht vom Server stammen, in die eigene Kopie verschieben */
async function srvMigrate(){const r=await pList();for(const p of r.p.filter(x=>x.srv)){const X=r.f.filter(f=>f.pid===p.id&&!f.srvName);if(!X.length)continue;const cid=await ensureCopy(p);await dbTx(['files'],'readwrite',t=>{const s=t.objectStore('files');X.forEach(f=>s.put(Object.assign({},f,{pid:cid})))})}}
$('#scon').onclick=()=>{if(SRV_EMB){srvRefresh();return}const cur=srvBase(),rec=srvRecent().filter(x=>x.b!==cur);
 const pr=openList('Server wählen','<p>Adresse des MVR-Servers – steht im Server-Fenster und auf dessen Einrichtungsseite, '+(SRV_S?'z. B. <b>mvr.cfjg.de</b>. Die Web-Fassung kann sich nur mit der eigenen Adresse (https) verbinden, nicht mit einer IP-Adresse wie 192.168.1.20.':'z. B. <b>192.168.1.20</b> oder die eigene Adresse wie <b>mvr.cfjg.de</b>.')+' Dein Gerät muss dafür im WLAN des Servers sein.</p><input id="sadr" type="text" inputmode="url" autocomplete="off" placeholder="'+(SRV_S?'mvr.cfjg.de':'192.168.1.20')+'" value="'+esc(srvHost(cur))+'" style="width:100%;height:44px;padding:0 12px;font-size:16px;border-radius:10px;border:1px solid var(--l);background:var(--p);color:var(--t)">'+(rec.length?'<p>Zuletzt benutzt:</p><div class="sqb">'+rec.map(x=>'<button class="btn ghost" data-sr="'+esc(x.b)+'" type="button">'+esc((x.n?x.n+' · ':'')+srvHost(x.b))+'</button>').join('')+'</div>':'')+'<div class="sqb"><button class="btn ghost" data-sq="qr" type="button">QR-Code des Servers scannen</button>'+(cur?'<button class="btn ghost" data-sq="off" type="button">Verbindung trennen</button>':'')+'</div><p style="font-size:13px">Geladene Serverfassungen liegen danach komplett auf diesem Gerät und funktionieren ohne Verbindung.</p>','Verbinden');
 const b=$('#cfb');b.querySelector('[data-sq=qr]').onclick=()=>{if(openList.done)openList.done(false);camOpen('scan')};const o=b.querySelector('[data-sq=off]');if(o)o.onclick=()=>{if(openList.done)openList.done(false);try{localStorage.removeItem('mvr-srv')}catch(e){}SRV.info=SRV.list=null;srvRefresh()};
 b.querySelectorAll('[data-sr]').forEach(x=>x.onclick=()=>{if(openList.done)openList.done(false);srvSet(x.dataset.sr)});
 setTimeout(()=>{try{$('#sadr').focus()}catch(e){}},80);$('#sadr').onkeydown=e=>{if(e.key==='Enter'&&openList.done){const v=$('#sadr').value;openList.done(false);srvSet(v)}};pr.then(ok=>{if(ok)srvSet($('#sadr').value)})};
async function srvSet(t){const b=srvNorm(t);if(!b){status('Ungültige Server-Adresse.',null,true);return}if(SRV_EMB&&b!==location.origin){status('Dieser Betrachter gehört zum Server '+srvHost(location.origin)+'.',null,true);return}
 if(srvZu(b)){status('Mit einer IP-Adresse geht es in der Web-Fassung nicht, der Browser erlaubt nur https. Bitte die eigene Adresse des Servers eingeben (z. B. mvr.cfjg.de) oder die Android-App benutzen.',null,true);return}
 status('Verbinde mit '+srvHost(b)+' …');SRV.base=b;try{const i=await sJson('/api/info',null,6000);if(!i||i.app!=='MVR-Server')throw new Error('Unter dieser Adresse läuft kein MVR-Server');try{localStorage.setItem('mvr-srv',b)}catch(e){}srvRemember(b,i.name);status('Verbunden mit '+(i.name||'MVR-Server')+'.');if(!$('#start').hidden&&!curProj)srvRefresh();else showHome(true)}
 catch(e){SRV.base=srvBase();status('Verbindung zu '+srvHost(b)+' fehlgeschlagen: '+e.message+'. Bist du im WLAN des Servers?',null,true)}}
$('#slist').onclick=async e=>{const b=e.target.closest('[data-sl],[data-sall],[data-lp]');if(!b)return;if(b.dataset.lp){showProj(b.dataset.lp);return}if(!SRV.list)return;
 if(b.dataset.sall){for(const sp of SRV.list)if(await srvSync(sp,true)==null)return;status('Alle Serverfassungen liegen jetzt auf diesem Gerät.');srvRender();return}
 const sp=SRV.list.find(x=>x.id===b.dataset.sl);if(!sp)return;const r=await pList(),lp=r.p.find(p=>p.srv&&p.srv.sid===SRV.info.serverId&&p.srv.pid===sp.id);
 if(lp&&!srvDiff(sp,r.f.filter(f=>f.pid===lp.id&&f.srvName)).n){showProj(lp.id);return}const id=await srvSync(sp);if(id)showProj(id)};
$('#supl').onclick=()=>srvUpDlg(null);
/* Projektansicht: Zeile für Serverfassungen und eigene Projekte */
function srvProjRow(p){const el=$('#psrv');
 if(p.srv){el.hidden=false;el.innerHTML='<div><i class="stag">Serverfassung</i> genau der Stand vom Server „'+esc(p.srv.name||p.name)+'“, zuletzt aktualisiert '+(p.srv.synced?new Date(p.srv.synced).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'–')+'. Speicherst du aus einer dieser Dateien etwas (geänderte MVR, Zuschnitt, Plan, Etiketten), landet es automatisch in deiner eigenen Kopie unter „Eigene Projekte“.</div><div class="hrow"><button class="btn ghost" data-ps="sync" type="button">Vom Server aktualisieren</button><button class="btn ghost" data-ps="up" type="button">Datei hochladen …</button><button class="btn ghost" data-ps="files" type="button">Dateien auf dem Server …</button></div>';return}
 const known=srvBase()||(p.from&&p.from.base);if(!p.from&&!known){el.hidden=true;el.innerHTML='';return}el.hidden=false;
 el.innerHTML='<div>'+(p.from?'<i class="stag">Kopie vom Server</i> eigene Kopie von „'+esc(p.from.name||p.name)+'“ – liegt nur auf diesem Gerät.':'Eigenes Projekt – liegt nur auf diesem Gerät.')+'</div><div class="hrow"><button class="btn ghost" data-ps="up" type="button">Dateien auf den Server hochladen …</button></div>'}
async function srvConn(p){SRV.base=srvBase()||(p&&p.srv&&p.srv.base)||(p&&p.from&&p.from.base)||SRV.base;if(!SRV.base){status('Kein Server gewählt – zuerst auf der Startseite „Server wählen“.',null,true);return false}
 try{SRV.info=await sJson('/api/info',null,5000);SRV.list=await sJson('/api/projekte',null,8000);return true}catch(e){status(e.message+' ('+srvHost(SRV.base)+'). Bist du im WLAN des Servers? Alles Geladene funktioniert offline weiter.',null,true);return false}}
async function srvFor(p){if(!await srvConn(p))return null;if(SRV.info.serverId!==p.srv.sid){status('Verbunden ist ein anderer MVR-Server als der, von dem dieses Projekt stammt.',null,true);return null}
 const sp=SRV.list.find(x=>x.id===p.srv.pid);if(!sp){status('Dieses Projekt gibt es auf dem Server nicht mehr. Die Serverfassung bleibt auf diesem Gerät.',null,true);return null}return sp}
async function srvPw(){if(SPW)return SPW;$('#nmi').type='password';let v;try{v=await askName('Passwort für den Server','','Das Passwort legt der Betreiber auf der Einrichtungsseite des Servers fest.')}finally{$('#nmi').type='text'}if(v==null)return null;
 try{await sJson('/api/pruefen',{method:'POST',headers:{'X-Passwort':encodeURIComponent(v)}},8000);SPW=v;return v}catch(e){status(e.code===401?'Passwort falsch.':e.message,null,true);return null}}
async function srvUpload(spid,items){const pw=await srvPw();if(!pw)return false;const fd=new FormData();items.forEach(x=>fd.append('datei',x.blob,x.name));
 status('Lade '+items.length+' Datei'+(items.length>1?'en':'')+' auf den Server …',30);
 try{const j=await sJson('/api/upload/'+encodeURIComponent(spid),{method:'POST',headers:{'X-Passwort':encodeURIComponent(pw)},body:fd},900000);
  SRV.list=await sJson('/api/projekte',null,8000);const sp=SRV.list.find(x=>x.id===spid),r=await pList();if(sp&&r.p.some(p=>p.srv&&p.srv.sid===SRV.info.serverId&&p.srv.pid===spid))await srvSync(sp,true);
  status((j.hinzugefuegt||[]).length+' Datei(en) auf den Server geladen'+((j.uebersprungen||[]).length?' (übersprungen: '+j.uebersprungen.join(', ')+')':'')+'.');return true}
 catch(er){if(er.code===401)SPW='';status('Hochladen fehlgeschlagen: '+er.message,null,true);return false}}
/* einfacher Upload: Ziel-Projekt auf dem Server wählen, Dateien aus dem eigenen Projekt ankreuzen oder vom Gerät wählen */
async function srvUpDlg(p){if(!await srvConn(p))return;if(!SRV.list.length){status('Auf dem Server gibt es noch kein Projekt – der Betreiber legt Projekte auf der Einrichtungsseite an.',null,true);return}
 const def=p?(p.srv?p.srv.pid:p.from&&p.from.pid):null,r=await pList(),own=p&&!p.srv?r.f.filter(f=>f.pid===p.id&&/\.(mvr|pdf)$/i.test(f.name)).sort((a,b)=>b.added-a.added):[];
 const pr=openList('Auf den Server hochladen','<p>Hochgeladen wird nur, was du hier auswählst. Dafür ist das Server-Passwort nötig.</p><label class="f w">Ziel-Projekt auf dem Server <select id="upT">'+SRV.list.map(sp=>'<option value="'+esc(sp.id)+'"'+(sp.id===def?' selected':'')+'>'+esc(sp.name)+'</option>').join('')+'</select></label>'+
  (own.length?'<p>Dateien aus „'+esc(p.name)+'“:</p>'+own.map(f=>'<label class="r"><input type="checkbox" data-uf="'+esc(f.id)+'"><span>'+esc(f.name)+' <small>'+mb(f.size)+'</small></span></label>').join(''):'')+
  '<div class="sqb"><button class="btn ghost" data-up="dev" type="button">Datei vom Gerät wählen …</button></div>',own.length?'Ausgewählte hochladen':null);
 $('#cfb').querySelector('[data-up=dev]').onclick=()=>{srvUpTarget={spid:$('#upT').value,pid:p&&p.id};if(openList.done)openList.done(false);$('#fsu').click()};
 const tgt=()=>$('#upT').value,ids=()=>[...$('#cfb').querySelectorAll('[data-uf]:checked')].map(x=>x.dataset.uf);let sel=[],spid='';
 $('#cfok').addEventListener('click',()=>{sel=ids();spid=tgt()},{once:true,capture:true});
 const ok=await pr;if(!ok)return;if(!sel.length){status('Keine Datei ausgewählt.',null,true);return}
 const items=[];for(const id of sel){const f=own.find(x=>x.id===id),d=await fGet(id);if(f&&d)items.push({name:f.name,blob:new Blob([d])})}
 if(await srvUpload(spid,items)&&p)showProj(p.id)}
$('#psrv').onclick=async e=>{const b=e.target.closest('[data-ps]');if(!b||!curProj)return;const r=await pList(),p=r.p.find(x=>x.id===curProj);if(!p)return;const k=b.dataset.ps;
 if(k==='up'){srvUpDlg(p);return}if(!p.srv)return;
 const sp=await srvFor(p);if(!sp)return;
 if(k==='sync'){await srvSync(sp);showProj(p.id);return}
 if(k==='files'){const html=()=>'<p>Hier lassen sich veraltete Fassungen vom Server entfernen (Passwort nötig). In der Serverfassung auf diesem Gerät verschwinden sie beim nächsten Aktualisieren – deine eigene Kopie bleibt unberührt.</p>'+(sp.files.length?sp.files.slice().sort((a,b)=>b.added-a.added).map(f=>'<div class="r"><span><b>'+esc(f.name)+'</b><br><small>'+mb(f.size)+' · '+new Date(f.added).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'})+'</small></span><button class="btn ghost" data-sdel="'+esc(f.name)+'" type="button">Vom Server löschen</button></div>').join(''):'<div class="empty">Keine Dateien.</div>');
  openList('Dateien auf dem Server',html());const cb=$('#cfb');cb.onclick=async ev=>{const x=ev.target.closest('[data-sdel]');if(!x)return;if(x.dataset.sure!=='1'){x.dataset.sure='1';x.textContent='Wirklich löschen?';return}
   const pw=await srvPw();if(!pw)return;try{await sJson('/api/datei/'+encodeURIComponent(sp.id)+'/'+encodeURIComponent(x.dataset.sdel),{method:'DELETE',headers:{'X-Passwort':encodeURIComponent(pw)}},15000);sp.files=sp.files.filter(f=>f.name!==x.dataset.sdel);toast('„'+x.dataset.sdel+'“ vom Server gelöscht.');cb.innerHTML=html()}catch(er){if(er.code===401)SPW='';status('Löschen fehlgeschlagen: '+er.message,null,true)}}}};
$('#fsu').onchange=async e=>{const files=[...e.target.files].filter(f=>/\.(mvr|pdf)$/i.test(f.name));e.target.value='';const t=srvUpTarget;srvUpTarget=null;if(!t)return;if(!files.length){status('Hochladen geht nur mit .mvr- und .pdf-Dateien.',null,true);return}
 if(await srvUpload(t.spid,files.map(f=>({name:f.name,blob:f})))){if(t.pid)showProj(t.pid);else srvRender()}};
/* Offline-Speicher (Service Worker) mit Zustandsanzeige – hilft bei der Fehlersuche auf iPhones */
let SWI={err:'',n:-1,st:''};
function swText(){const sw=navigator.serviceWorker;if(!window.isSecureContext)return'<i class="sup">Offline-Speicher nicht möglich: Seite ist nicht über https mit gültigem Zertifikat geöffnet ('+esc(location.protocol+'//'+location.host)+')</i>';
 if(!sw)return'<i class="sup">Offline-Speicher: dieser Browser bietet keinen Service Worker an (Privates Surfen oder Blockierungsmodus aktiv?)</i>';
 if(SWI.err)return'<i class="sup">Offline-Speicher-Fehler: '+esc(SWI.err)+'</i>';
 if(sw.controller&&SWI.n>5)return'<i class="sok">✓ Betrachter ist offline auf diesem Gerät gespeichert ('+SWI.n+' Dateien)</i>';
 return'<i class="sup">Offline-Speicher wird eingerichtet … ('+(SWI.st||'startet')+(SWI.n>=0?', '+SWI.n+' Dateien':'')+') – App einmal ganz schließen und neu öffnen</i>'}
async function swCheck(){try{const k=await caches.keys();let n=0;for(const x of k)if(/^mvr-/.test(x))n+=(await (await caches.open(x)).keys()).length;SWI.n=n}catch(e){SWI.n=-1}
 try{const r=await navigator.serviceWorker.getRegistration();SWI.st=r?(r.active?'aktiv':r.installing?'installiert …':r.waiting?'wartet':'registriert'):'nicht registriert'}catch(e){}const el=$('#swst');if(el)el.innerHTML=swText()}
/* Fortschritt des Offline-Speichers: Der Service Worker meldet beim Installieren jede gespeicherte Datei; unten erscheint
 „Für offline speichern … n/m“ mit Balken, am Ende „✓ Offline bereit“ (bzw. „Update gespeichert“). */
if('serviceWorker' in navigator&&window.isSecureContext&&(SRV_EMB||window.MVRWEB)){const el=document.createElement('div');el.id='offl';el.setAttribute('role','status');
 el.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 12px);z-index:60;background:var(--p);border:1px solid var(--l);border-radius:10px;padding:7px 12px;font-size:13px;color:var(--t);box-shadow:0 4px 16px #0006;display:none;align-items:center;gap:10px;white-space:nowrap';
 el.innerHTML='<span id="offt"></span><span style="width:90px;height:6px;border-radius:3px;background:var(--l);overflow:hidden;display:inline-block"><i id="offb" style="display:block;height:100%;width:0;background:var(--a);transition:width .2s"></i></span>';document.body.appendChild(el);
 navigator.serviceWorker.addEventListener('message',e=>{const d=e.data||{};if(d.t!=='mvr-off')return;clearTimeout(el._t);el.style.display='flex';const t=$('#offt'),b=$('#offb');
  if(d.done){const all=d.ok===d.total;t.textContent=all?(d.upd?'✓ Update '+(d.ver?d.ver+' ':'')+'geladen':'✓ Offline bereit – läuft jetzt ohne Internet'):''+(d.upd?'⚠ Update unvollständig geladen ('+d.ok+'/'+d.total+') – die bisherige Fassung bleibt':'⚠ Offline-Speicher unvollständig ('+d.ok+'/'+d.total+') – später mit Internet erneut öffnen');b.style.width='100%';el._t=setTimeout(()=>el.style.display='none',all?5000:12000)}
  else{t.textContent=(d.upd?'Update '+(d.ver?d.ver+' ':'')+'wird geladen … ':'Für offline speichern … ')+d.n+'/'+d.total;b.style.width=Math.round(d.n/d.total*100)+'%'}})}
/* Offline-Speicher (Service Worker): in der Server-Fassung (MVRSRV) und in der Web-Fassung für GitHub Pages (MVRWEB, von web-bauen.ps1 gesetzt) */
/* Updates nur nach Rückfrage: Eine neue Fassung lädt der Service Worker im Hintergrund und lässt sie warten. Die Seite fragt
 „Aktualisieren“ / „Später“. Bei „Später“ läuft die bisherige Fassung unverändert weiter, und die Frage kommt bis 5 Uhr morgens
 nicht wieder (localStorage mvr-updspaet). Selbst aktualisieren geht trotzdem jederzeit: Knopf im Menü (#mupd) und auf der
 Startseite (#supd), sichtbar solange ein Update wartet. Gefragt wird nur, wenn schon eine Fassung läuft (nicht bei der
 Erstinstallation), nicht während eines Vorgangs und höchstens 1× je Sitzung. */
let swAsked=0,swReload=0,swWait=null,swWaitVer='';
function swVer(w){return new Promise(res=>{try{const ch=new MessageChannel();ch.port1.onmessage=e=>res((e.data||{}).ver||'');w.postMessage({t:'ver'},[ch.port2])}catch(e){res('')}setTimeout(()=>res(''),2000)})}
function swUpdBtns(){const tx='⬆ Update'+(swWaitVer&&swWaitVer!==VER?' '+swWaitVer:'')+' installieren';for(const s of['#mupd','#supd']){const b=$(s);if(b){b.hidden=!swWait;b.textContent=tx}}}
async function swAsk(w,hand){if(!w||!navigator.serviceWorker.controller||w.state!=='installed')return;
 if(swWait!==w){swWait=w;swWaitVer=await swVer(w);swUpdBtns()}
 if(!hand&&(swAsked||+(localStorage.getItem('mvr-updspaet')||0)>Date.now()))return;
 if(busy||!$('#cfd').hidden){if(!hand)setTimeout(()=>swAsk(w),4000);return}
 swAsked=1;const v=swWaitVer,un=unsaved(),p=openList('Update verfügbar','<p>'+(v&&v!==VER?'Version <b>'+esc(v)+'</b>':'Eine neue Fassung')+' des Betrachters ist geladen. Jetzt aktualisieren?</p><p class="sup">Bei „Später“ bleibt die aktuelle Fassung '+esc(VER)+' unverändert. Die Frage kommt erst morgen wieder; selbst aktualisieren geht jederzeit über „Update installieren“ (Menü oder Startseite).</p>'+(un?'<p><b>Achtung:</b> '+un+' geänderte Lampe'+(un>1?'n sind':' ist')+' noch nicht als MVR gespeichert. Beim Aktualisieren gehen diese Änderungen verloren – vorher speichern oder „Später“ wählen.</p>':''),'Aktualisieren');
 $('#cfno').textContent='Später';
 if(await p){swReload=1;status('Update wird eingeschaltet …');w.postMessage({t:'skip'})}
 else{const d=new Date();d.setHours(5,0,0,0);if(d<=new Date())d.setDate(d.getDate()+1);try{localStorage.setItem('mvr-updspaet',String(+d))}catch(e){}status('Update verschoben – Fassung '+VER+' bleibt.')}}
for(const s of['#mupd','#supd']){const b=$(s);if(b)b.onclick=()=>swAsk(swWait,1)}
beimStart(()=>{if((SRV_EMB||window.MVRWEB)&&'serviceWorker' in navigator&&window.isSecureContext){const SWC=navigator.serviceWorker;
 const watch=w=>{if(w)w.addEventListener('statechange',()=>{if(w.state==='redundant'){if(!SWC.controller)SWI.err='Installation abgebrochen';if(swWait===w){swWait=null;swUpdBtns()}}if(w.state==='installed')swAsk(w);swCheck()})};
 SWC.register('sw.js').then(r=>{swCheck();watch(r.installing);if(r.waiting){watch(r.waiting);swAsk(r.waiting)}r.addEventListener('updatefound',()=>watch(r.installing));
  let last=Date.now();const chk=()=>{if(Date.now()-last>6e5&&navigator.onLine!==false){last=Date.now();r.update().catch(()=>{})}};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)chk()});addEventListener('online',()=>{last=0;chk()})}).catch(e=>{SWI.err=(e&&e.message)||String(e);swCheck()});
 SWC.addEventListener('controllerchange',()=>{if(swReload){swReload=0;location.reload()}else swCheck()});setTimeout(swCheck,3000);setTimeout(swCheck,10000)}});
try{if(window.isSecureContext&&navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}
$('#fm').onchange=async e=>{const files=[...e.target.files];e.target.value='';if(!curProj||!files.length)return;let n=0;for(const f of files){try{status('Lege „'+f.name+'“ ins Projekt … ('+(n+1)+' von '+files.length+')',10+80*n/files.length);/* Vectorworks: nur die umgewandelte, kleine MVR ins Projekt legen */const q=/\.vwx$/i.test(f.name)?await vwxDatei(f,await f.arrayBuffer(),(t,p)=>wp(t,p,f.name)):f;if(!q)continue;await fAdd(curProj,q.name,await q.arrayBuffer());if(q!==f){wpEnd();vwxBericht();VWXB=null}n++}catch(x){wpEnd();status('„'+f.name+'“ konnte nicht gespeichert werden: '+(x.message||x),null,true);break}}
 if(n===files.length)status(n+' Datei'+(n>1?'en':'')+' hinzugefügt.');showProj(curProj)};
$('#flist').onclick=async e=>{const x=e.target.closest('[data-x]');if(x){if(x.textContent==='✕'){x.textContent='Entfernen?';setTimeout(()=>{if(x.isConnected)x.textContent='✕'},3500);return}await fDel(x.dataset.x);if(curFile&&curFile.id===x.dataset.x)curFile=null;return showProj(curProj)}
 const row=e.target.closest('[data-f]');if(!row||busy)return;const r=await pList(),m=r.f.find(f=>f.id===row.dataset.f);if(!m)return;if(m.kind==='pdf'){const pb=await fGet(m.id);if(!pb){status('Datei fehlt im Speicher.',null,true);return}const sv=async()=>{await saveBlob(new Blob([pb],{type:'application/pdf'}),m.name);status('„'+m.name+'“ gespeichert'+(window.AndroidBridge?' (Ordner Downloads/MVR-Betrachter).':'.'))};busy=true;try{const d=await pdfView(pb,m.name);status(m.name+(d.more>0?' · nur die ersten 60 Seiten werden angezeigt':''));showPreview(d,m.name,sv,false)}catch(e){status('Anzeige nicht möglich ('+(e.message||e)+') – die Datei wird stattdessen gespeichert.',null,true);await sv()}busy=false;return}status('Lade „'+m.name+'“ aus dem Projekt …',2);const buf=await fGet(m.id);if(!buf){status('Datei fehlt im Speicher.',null,true);return}openFile(new File([buf],m.name),{id:m.id,pid:m.pid,srv:!!m.srvName,name:m.name})};
beimStart(()=>{showHome(true);layout()});
/* Android-App-Update über GitHub Pages (ab 3.16): Neben der Web-Fassung liegen MVR-Betrachter.apk und app-version.json ({ver,datum,groesse}).
 Die App (AndroidBridge) fragt beim Start app-version.json ab; ist die Version neuer als VER, kommt „App-Update verfügbar“ mit „Herunterladen /
 Später“. Herunterladen öffnet die APK im Browser (MainActivity leitet fremde Adressen an den Browser weiter), Android installiert sie über die
 alte (gleiche Signatur, Projekte bleiben). „Später“ = keine Frage bis 5 Uhr morgens (mvr-apkspaet), Knopf im Menü (#mapk) und auf der
 Startseite (#sapk) bleibt. Die Web-Fassung auf einem Android-Handy zeigt dort stattdessen „Android-App herunterladen“.
 „Nach Updates suchen“ (#msuch, Menü „App & Info“): App → app-version.json; Browser → Service Worker sucht eine neue Fassung.
 „Nicht mehr fragen“: localStorage mvr-apknie = installierte VER → kein Pop-up mehr (manuelle Suche geht). Ist eine andere Version installiert
 (Update), gilt das nicht mehr und die Pop-ups kommen wieder.
 Vorherige Version (app-version.json „vorher“, Datei MVR-Betrachter-vorher.apk): Android installiert keine ältere Version über eine neuere →
 geführt: Alles sichern → App deinstallieren → ältere Version installieren → Alles einlesen (#mold, Menü). */
const APK_URL='https://themelon28.github.io/MVR-Betrachter/';
const verNum=v=>{const m=String(v||'').match(/^(\d+)\.(\d+)/);return m?+m[1]*1000+ +m[2]:0};
let apkNew=null,apkAsked=0,apkOld=null;
const apkNie=()=>{let v=null;try{v=localStorage.getItem('mvr-apknie')}catch(e){}if(!v)return false;if(v!==VER){try{localStorage.removeItem('mvr-apknie')}catch(e){}return false}return true};
const apkWeb=()=>!!window.MVRWEB&&!window.AndroidBridge&&/Android/i.test(navigator.userAgent);
function apkBtns(){for(const s of['#mapk','#sapk']){const b=$(s);if(!b)continue;
 if(window.AndroidBridge){b.hidden=!apkNew||(s==='#sapk'&&apkNie());b.textContent='⬆ App-Update '+(apkNew?apkNew.ver+' ':'')+'herunterladen'}
 else{b.hidden=!apkWeb();b.textContent='Android-App herunterladen'+(apkNew?' ('+apkNew.ver+')':'')}}
 const o=$('#mold');if(o){o.hidden=!(window.AndroidBridge&&apkOld);o.textContent='↩ Vorherige Version '+(apkOld?apkOld.ver+' ':'')+'…'}}
function apkGet(){const v=apkNew?apkNew.ver:VER;
 if(window.AndroidBridge){status('Download startet im Browser … danach die Datei antippen und „Aktualisieren“ wählen.');location.href=APK_URL+'MVR-Betrachter.apk?v='+encodeURIComponent(v);return}
 const a=document.createElement('a');a.href='MVR-Betrachter.apk?v='+encodeURIComponent(v);a.download='MVR-Betrachter-'+v+'.apk';document.body.appendChild(a);a.click();a.remove();
 toast('Download gestartet. Danach die Datei antippen – Android fragt beim ersten Mal, ob der Browser Apps installieren darf.')}
async function apkFetch(){const r=await fetch((window.AndroidBridge?APK_URL:'')+'app-version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error('Server antwortet '+r.status);const j=await r.json();if(!j||!j.ver)throw new Error('keine Versionsangabe');return j}
async function apkCheck(hand){if(!window.AndroidBridge&&!apkWeb()){apkBtns();return null}
 let j=null;try{j=await apkFetch()}catch(e){if(hand)throw e;apkBtns();return null}
 if(apkWeb()){apkNew=j;apkBtns();return j}
 apkNew=verNum(j.ver)>verNum(VER)?j:null;apkOld=j.vorher&&j.vorher.ver&&j.vorher.apk&&verNum(j.vorher.ver)<verNum(VER)?j.vorher:null;apkBtns();if(apkNew)apkAsk(hand);return j}
async function apkAsk(hand){if(!apkNew)return;if(!hand&&(apkAsked||apkNie()||+(localStorage.getItem('mvr-apkspaet')||0)>Date.now()))return;
 if(busy||!$('#cfd').hidden){if(!hand)setTimeout(()=>apkAsk(),5000);return}
 apkAsked=1;const mb=apkNew.groesse?' ('+(apkNew.groesse/1048576).toFixed(1).replace('.',',')+' MB)':'';
 const p=openList('App-Update verfügbar','<p>Version <b>'+esc(apkNew.ver)+'</b> der App ist da'+mb+'. Installiert ist '+esc(VER)+'.</p><p class="sup">„Herunterladen“ lädt die neue App im Browser. Danach die Datei antippen und „Aktualisieren“ / „Installieren“ wählen – deine Projekte und Einstellungen bleiben erhalten. Beim ersten Mal fragt Android, ob der Browser Apps installieren darf.</p><p class="sup">Bei „Später“ kommt die Frage erst morgen wieder; der Knopf „App-Update herunterladen“ (Menü und Startseite) bleibt.</p><div class="bt"><button class="btn ghost" id="apknie" type="button">Nicht mehr fragen</button></div><p class="sup">„Nicht mehr fragen“: kein Hinweis mehr, bis du selbst über Menü → „Nach Updates suchen“ ein Update installierst – danach kommen neue Versionen wieder als Hinweis.</p>','Herunterladen');
 $('#cfno').textContent='Später';$('#apknie').onclick=()=>{try{localStorage.setItem('mvr-apknie',VER)}catch(e){}apkBtns();if(openList.done)openList.done(null)};
 const ok=await p;if(ok)apkGet();else if(ok===null)toast('Kein Update-Hinweis mehr. Selbst suchen: Menü → „Nach Updates suchen“.');else{const d=new Date();d.setHours(5,0,0,0);if(d<=new Date())d.setDate(d.getDate()+1);try{localStorage.setItem('mvr-apkspaet',String(+d))}catch(e){}}}
async function updSuch(){const b=$('#msuch');if(b.disabled)return;b.disabled=true;const t0=b.textContent;b.textContent='🔄 Suche Updates …';
 try{if(window.AndroidBridge){const j=await apkCheck(true);if(!apkNew)toast('Die App ist aktuell (Version '+VER+(j&&j.ver!==VER?', online '+j.ver:'')+').');return}
  const SWC=navigator.serviceWorker;const r=SWC&&window.isSecureContext?await SWC.getRegistration():null;
  if(!r){toast(location.protocol==='file:'?'Lokale Fassung '+VER+' – sie wird mit web-bauen.ps1 erneuert, nicht über das Netz.':'In dieser Fassung ('+VER+') gibt es keine Update-Suche – Seite neu laden holt den neuesten Stand.');return}
  if(navigator.onLine===false){toast('Keine Internetverbindung – Update-Suche nicht möglich.');return}
  await r.update();for(let i=0;i<60&&r.installing;i++)await new Promise(z=>setTimeout(z,250));
  if(r.waiting){swAsked=0;await swAsk(r.waiting,1)}else toast('Der Betrachter ist aktuell (Version '+VER+').')}
 catch(e){toast('Update-Suche fehlgeschlagen: '+(e&&e.message||e))}
 finally{b.disabled=false;b.textContent=t0}}
$('#msuch').onclick=updSuch;
async function apkBack(){if(!apkOld)return;const o=apkOld;
 const p=openList('Zur Version '+esc(o.ver)+' zurück','<p>Falls die neue Version '+esc(VER)+' Fehler hat, kannst du zur vorherigen Version <b>'+esc(o.ver)+'</b> zurück. Android installiert eine ältere Version aber nicht über eine neuere – die App muss vorher deinstalliert werden. Damit dabei nichts verloren geht:</p>'
  +'<ol><li><b>Alles sichern</b> (Knopf unten) – die Sicherungsdatei landet im Ordner Downloads.</li><li>„Version '+esc(o.ver)+' herunterladen“.</li><li>Die App <b>deinstallieren</b> (App-Symbol lange drücken → Deinstallieren).</li><li>Die heruntergeladene Datei antippen und installieren.</li><li>In der App auf der Startseite <b>„Alles einlesen“</b> und die Sicherung wählen.</li></ol>'
  +'<div class="bt"><button class="btn" id="apkbak" type="button">Alles sichern</button></div><p class="sup">Die ältere Version meldet sich wieder mit „Update verfügbar“. Dort „Nicht mehr fragen“ wählen – später über Menü → „Nach Updates suchen“ wieder aktualisieren.</p>','Version '+esc(o.ver)+' herunterladen');
 $('#apkbak').onclick=()=>{allExport()};
 if(await p){status('Download der Version '+o.ver+' startet im Browser …');location.href=APK_URL+o.apk+'?v='+encodeURIComponent(o.ver)}}
$('#mold').onclick=apkBack;for(const s of['#mapk','#sapk']){const b=$(s);if(b)b.onclick=()=>window.AndroidBridge?apkAsk(1):apkGet()}
beimStart(()=>{apkBtns();if(window.AndroidBridge||apkWeb())setTimeout(()=>apkCheck().catch(()=>{}),2500)});
