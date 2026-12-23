// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// Für den Alltag vor Ort (4.1): Menü durchsuchen, Bildschirm anlassen, weitermachen, wo man war
'use strict';
/* ===== Menü durchsuchen: zeigt passende Punkte aus allen Gruppen; MSYN = weitere Wörter, unter denen man sie suchen würde ===== */
const MSYN={mundo:'zurück undo',mfilt:'filter layer typ ausblenden',mmeas:'abstand maß entfernung',mviews:'ansicht kamera stern',mvwx:'laden import vwx',mplug:'plugbox strom xlsx csv liste',mcmp:'unterschied version änderungen',mstim:'laden import qr empfangen',mimp:'layer weglassen',
 mvwh:'tablet vwx konvertieren',msave:'export sichern',mhandy:'tablet kleiner',mcrop:'bereich rechteck ausschneiden kleiner',mshare:'teilen weitergeben',mpqr:'teilen',mstex:'teilen export',mexp:'liste tabelle excel drucken',mplan:'hängeplan draufsicht bereich rechteck drucken',mtbl:'truss qr drucken',mstl:'truss materialliste drucken',mstk:'sticker label aufkleber plugbox drucken',mlbn:'sticker label name',
 medit:'patch adresse ändern fid',mmulti:'mehrere auswählen',mnotes:'notiz foto',mtref:'nullpunkt anfang motor bühne truss',mrot:'ausrichtung rotieren',mfid:'nummer beschriftung',mrefx:'nullpunkt kreuz',mans:'strom xc',mbig:'schrift groß',mhl:'markieren',mnav:'steppen durchklicken',mnavt:'steppen durchklicken typ patch',mtrt:'truss',mwach:'display standby dunkel akku',mtheme:'hell dunkel farbe',mdesign:'orange gelb aussehen',msimp:'leistung ruckeln schnell',msqf:'qr scannen',
 mhelp:'anleitung',mkeys:'tastatur shortcut',mstat:'anzahl summe übersicht',mdiag:'fehler modell',msuch:'version aktualisieren',mold:'zurückrollen alte',mabout:'version lizenz'};
function menuSuche(){const q=$('#msq').value.trim().toLowerCase(),W=q.split(/\s+/).filter(Boolean);menu.classList.toggle('such',!!q);let n=0;menu.querySelectorAll('.mi').forEach(b=>{const g=b.closest('.mgc'),t=(b.textContent+' '+(MSYN[b.id]||'')+' '+(g?g.previousElementSibling.textContent:'')).toLowerCase(),ok=!q||W.every(w=>t.includes(w));b.classList.toggle('nt',!ok);if(ok&&!b.hidden)n++});$('#msn').hidden=!q||n>0}
$('#msq').oninput=menuSuche;
$('#msq').onkeydown=e=>{if(e.key==='Enter'){const b=[...menu.querySelectorAll('.mi:not(.nt)')].find(x=>!x.hidden&&!x.disabled);if($('#msq').value.trim()&&b)b.click()}else if(e.key==='Escape'){e.stopPropagation();if($('#msq').value){$('#msq').value='';menuSuche()}else pop(menu,false)}};
new MutationObserver(()=>{if(!menu.hidden&&!menuSuche.an){menuSuche.an=true;$('#msq').value='';menuSuche();if(matchMedia('(pointer:fine)').matches&&!matchMedia('(pointer:coarse)').matches)$('#msq').focus({preventScroll:true})}else if(menu.hidden)menuSuche.an=false}).observe(menu,{attributes:true,attributeFilter:['hidden']});
$('#mstl').onclick=()=>stkOpen();
/* Bereich im 3D ziehen: steht jetzt im jeweiligen Fenster statt als eigener Menüpunkt */
$('#crbe').onclick=()=>{$('#crd').hidden=true;$('#marea').onclick()};$('#plbe').onclick=()=>{$('#pld').hidden=true;$('#mplana').onclick()};

/* ===== Bildschirm anlassen, solange eine MVR offen ist. Nach 15 Minuten ohne Berührung darf er wieder ausgehen (Akku). =====
   App: AndroidBridge.wach (Fenster-Schalter), Browser: Wake Lock (nur https; der Browser gibt ihn beim Wegwechseln selbst frei) */
let WACHON=true,WACH={an:false,l:null,t:0,frage:false};try{WACHON=localStorage.getItem('mvr-wach')!=='0'}catch(e){}
const WACHMIN=15;
async function wachSet(on){if(on===WACH.an&&(!on||WACH.l||window.AndroidBridge))return;WACH.an=on;const A=window.AndroidBridge;
 if(A){try{if(typeof A.wach==='function')A.wach(on)}catch(e){}return}
 if(!on){const l=WACH.l;WACH.l=null;if(l)try{await l.release()}catch(e){}return}
 if(!navigator.wakeLock||WACH.frage)return;WACH.frage=true;try{const l=await navigator.wakeLock.request('screen');l.addEventListener('release',()=>{if(WACH.l===l)WACH.l=null});if(WACH.an)WACH.l=l;else l.release()}catch(e){}WACH.frage=false}
function wachPruef(){wachSet(WACHON&&!!(fx.length||IMPN)&&!document.hidden&&Date.now()-WACH.t<WACHMIN*60000)}
['pointerdown','keydown','wheel'].forEach(n=>addEventListener(n,()=>{const j=Date.now(),alt=j-WACH.t>5000;WACH.t=j;if(alt)wachPruef()},{capture:true,passive:true}));
$('#mwach').onclick=()=>{WACHON=!WACHON;try{localStorage.setItem('mvr-wach',WACHON?'1':'0')}catch(e){}WACH.t=Date.now();wachPruef()};

/* ===== Weitermachen: gemerkt werden Datei (Eintrag aus „Zuletzt geöffnet“), Reiter, Kamera, Lampe, Traverse und System. Ein Tipp auf der Startseite stellt alles wieder her. ===== */
const wmGet=()=>{try{return JSON.parse(localStorage.getItem('mvr-weiter')||'null')}catch(e){return null}};
let WMS='',WMB=false;
function wmSave(){if(busy||WMB||!fx.length||!world||!Cam||!OPN)return;const r=rGet().find(x=>x.name===fileName&&(OPN.stored?x.id===OPN.stored.id:x.k==='d'));if(!r)return;const b=document.body.dataset,f=sel!=null&&fx[sel],c=TV?TV.cam:null,p=(c?c[0]:Cam.position).toArray(),t=(c?c[1]:Ctl.target).toArray(),
  o={id:r.id,n:fileName,tab:b.tab||'',rp:b.rp||'',max:b.max||'',cam:ROT===ROTB?p.concat(t).map(v=>+v.toFixed(3)):null,u:f?nkey(f):'',fid:f?fidT(f)||'':'',tv:TV?TV.g.sig:'',tn:TV?TV.g.label:'',sys:SYSA||''},s=JSON.stringify(o);if(s===WMS)return;WMS=s;o.z=Date.now();try{localStorage.setItem('mvr-weiter',JSON.stringify(o))}catch(e){}}
function wmShow(){const o=wmGet(),b=$('#sweit'),ok=o&&!fx.length&&rGet().some(x=>x.id===o.id);b.hidden=!ok;if(!ok)return;const m=Math.round((Date.now()-(o.z||0))/60000),v=m<2?'gerade eben':m<60?'vor '+m+' Minuten':m<1440?'vor '+Math.round(m/60)+(Math.round(m/60)===1?' Stunde':' Stunden'):'am '+dstr(o.z);
 b.innerHTML='<b>Weitermachen: '+esc(o.n)+'</b><span>'+(o.tn?esc(o.tn)+' · ':'')+(o.fid?'Lampe '+esc(o.fid)+' · ':'')+v+'</span>'}
async function wmGo(){const o=wmGet(),L=rGet(),k=o?L.findIndex(x=>x.id===o.id):-1;if(k<0||busy)return;WMB=true;try{const x=L[k];let buf=null;status('Lade „'+x.name+'“ …',2);try{buf=await fGet(x.id)}catch(e){}
  if(!buf){rSet(L.filter(y=>y!==x));showRecent();status('„'+x.name+'“ ist nicht mehr gespeichert und wurde aus der Liste entfernt.',null,true);return}
  await openFile(new File([buf],x.name,{lastModified:x.lm||Date.now()}),x.k==='p'?{id:x.id,pid:x.pid,srv:!!x.srv,name:x.name}:null,{again:1});if(fileName!==x.name||!fx.length)return;
  if(o.sys&&o.sys!==SYSA&&fx.some(f=>f.sys===o.sys))setSys(o.sys);
  const tab=o.tab==='truss'&&!trTabOn?'patch':o.tab;if(wide()&&o.rp)setTab(o.rp==='truss'&&!trTabOn?'patch':o.rp);if(tab)setTab(tab);if(wide()&&o.max)applyMax(o.max);await sleep();
  const i=o.u?fx.findIndex(f=>nkey(f)===o.u):-1,cam=()=>{if(!o.cam||o.cam.length!==6)return;cancelAnimationFrame(fly);FLYZ=null;Cam.position.fromArray(o.cam);Ctl.target.fromArray(o.cam,3);Cam.lookAt(Ctl.target);Ctl.update();zmChange();dirty=true};
  if(i>=0)select(i,'3d');cam();if(o.tv){const g=trAll().findIndex(g=>g.sig===o.tv);if(g>=0)trvOpen(g)}}finally{WMB=false}}
$('#sweit').onclick=wmGo;new MutationObserver(wmShow).observe($('#start'),{attributes:true,attributeFilter:['hidden']});new MutationObserver(wmShow).observe($('#rlist'),{childList:true});
beimStart(()=>{WACH.t=Date.now();setInterval(()=>{wmSave();wachPruef()},4000);document.addEventListener('visibilitychange',()=>{if(document.hidden)wmSave();else WACH.t=Date.now();wachPruef()});addEventListener('pagehide',wmSave)});
