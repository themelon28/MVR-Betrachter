// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// 3D-Darstellung mit three.js: Szene, Kamera, Licht (Abschnitt 3)
'use strict';
/* ===== 3. 3D-DARSTELLUNG (three.js) ===== */
let R,Sc,Cam,Ctl,world,helper,grid,dirty=true,light=false;
let stkOn=false,STKG=null,STL=[],TV=null; /* Stückelung im 3D / 3D je Traverse (siehe unten) */
const cssv=n=>getComputedStyle(document.body).getPropertyValue(n).trim();
/* Helles / dunkles Design: Auswahl wird auf dem Gerät gemerkt */
let measOn=false,MS={pts:[],g:null,drag:null,skip:0};
let pivM=null,navWas=false,NOTES={};try{NOTES=JSON.parse(localStorage.getItem('mvr-notes')||'{}')||{}}catch(e){}
/* Notizen je Lampe: bleiben auf diesem Gerät und hängen an der Kennung (UUID) der Lampe, gelten also auch in anderen Fassungen derselben MVR */
/* Der frühere Abhak-Status (offen/hängt/adressiert/geprüft) ist entfernt; alte gespeicherte Stände werden gelöscht */
try{['mvr-check','mvr-clog','mvr-qsadv'].forEach(k=>localStorage.removeItem(k))}catch(e){}

const nkey=f=>(f.uuid||'').toLowerCase(),note=f=>NOTES[nkey(f)]||'';

/* Plugbox je Lampe (Import „Patch by FX“, 14b-plugbox.js): {b: Plugbox, s: Steckplatz}, angezeigt als „b.s“. Schlüssel = UUID, ohne UUID Dateiname + FID */
let PLUGS={};try{PLUGS=JSON.parse(localStorage.getItem('mvr-plug')||'{}')||{}}catch(e){}
const plugKey=f=>nkey(f)||(fileName||'')+'|'+(f.fid||f.name),plugTxt=p=>p?[p.b,p.s].filter(Boolean).join('.'):'',plug=f=>plugTxt(PLUGS[plugKey(f)]),plugBox=f=>(PLUGS[plugKey(f)]||{}).b||'',plugAny=()=>fx.some(f=>plug(f));
/* Plugboxen und DMX-Cats aus Vectorworks (14e-anschluesse.js) */let ANS=[];
function plugSave(){if(typeof ansFrisch==='function')ansFrisch();try{localStorage.setItem('mvr-plug',JSON.stringify(PLUGS));return true}catch(e){return false}}
/* neue Angabe „plug“ in gespeicherte Feldlisten von vor 3.17 einsetzen: eingeschaltet, hinter after. Wer sie später ausschaltet, behält das. */
function plugMig(q,after){if(q&&Array.isArray(q.ord)&&Array.isArray(q.on)&&!q.ord.includes('plug')){const k=q.ord.indexOf(after);q.ord.splice(k<0?q.ord.length:k+1,0,'plug');q.on.push('plug')}return q}
function setNote(f,t){const k=nkey(f);if(!k)return;t=(t||'').trim();if(t)NOTES[k]=t;else delete NOTES[k];try{localStorage.setItem('mvr-notes',JSON.stringify(NOTES))}catch(e){}}
function slFill(e){const a=+e.min||0,b=+e.max||100;e.style.setProperty('--fill',((+e.value-a)/(b-a)*100).toFixed(1)+'%')}
document.addEventListener('input',e=>{if(e.target.classList&&e.target.classList.contains('sl'))slFill(e.target)});
/* gleitende Markierung; war der Umschalter unsichtbar (z. B. Patch-Sortierung auf einem anderen Reiter), springt sie ohne Animation an ihren Platz statt aus der Ecke heranzuwachsen */
function seg(c){const a=c.querySelector('.on'),g=c.querySelector('.sg');if(!a||!g)return;if(!a.offsetWidth){g._hid=true;return}
 const jump=g._hid!==false;g._hid=false;if(jump)g.style.transition='none';g.style.width=a.offsetWidth+'px';g.style.transform='translateX('+a.offsetLeft+'px)';if(jump){void g.offsetWidth;g.style.transition=''}}
function pop(el,on){clearTimeout(el._t);if(on){el.classList.remove('out');el.hidden=false}else if(!el.hidden){el.classList.add('out');el._t=setTimeout(()=>{el.hidden=true;el.classList.remove('out')},160)}}
const isOpen=el=>!el.hidden&&!el.classList.contains('out');
/* PC = Maus und kein App-Gerät; dort sind manche Voreinstellungen anders (Legende offen, Reiter „Traversen“ an). Gemerkte Einstellungen gehen immer vor. */
const PC=!window.AndroidBridge&&matchMedia('(pointer:fine) and (hover:hover)').matches;
let lblOn=false,LB=[],hlOn=true,lgOpen=PC,pMore=false,clashN=0,onlyClash=false,undoS=[];try{lblOn=localStorage.getItem('mvr-fid')==='1';hlOn=localStorage.getItem('mvr-hl')!=='0';const g=localStorage.getItem('mvr-lg');if(g)lgOpen=g!=='0'}catch(e){}
/* Zwei Designs (ab 3.29): DESB = neues „Industrial / Safety Orange“ (css/design-b.css, Klasse db am body), sonst das bisherige Gelb/Blaugrau.
   Farben, die nicht aus der CSS kommen (3D), stehen in FARB(). „Helles Design“ ist davon unabhängig. */
let DESB=document.body.classList.contains('db');
const FARB=()=>DESB?(light?{bg:0xe4e6e7,g1:0x868d92,g2:0xc3c8cb,ak:0xF07828,kopf:'#F6F7F7'}:{bg:0x17191b,g1:0x525a61,g2:0x292d31,ak:0xF07828,kopf:'#25292C'}):(light?{bg:0xe4e8ee,g1:0x8793a3,g2:0xc3cad4,ak:0xffb000,kopf:'#eef1f5'}:{bg:0x0a0d12,g1:0x3a4558,g2:0x232b38,ak:0xffb000,kopf:'#0f1319'});
const STKF=()=>DESB?['#9aa2a8','#d3d8db']:['#ffb547','#7fd3ff'];   // Stückelung im 3D und in den Balken (Ausdrucke unverändert)
/* Orange ist im neuen Design die Farbe der Auswahl: automatische Lampentyp-Farben weichen dort auf Gelb aus. Gedruckt wird immer die ursprüngliche Farbe (phue in 05). */
const dhue=h=>DESB&&h>=8&&h<=46?Math.round(50+(h-8)/38*10):h;
function leiste(){try{const A=window.AndroidBridge;if(A&&typeof A.leiste==='function')A.leiste(DESB?'#17191B':'#0F1319')}catch(e){}}
function setDesign(b,save){b=!!b;if(save)try{localStorage.setItem('mvr-design',b?'b':'a')}catch(e){}if(b===DESB){mRef();return}
 const alt=new Map([...TC].map(([k,h])=>[tcol(k),h]));DESB=b;document.body.classList.toggle('db',b);
 /* Lampentyp-Farben an Ort und Stelle umfärben – Modelle, Auswahl und Kamera bleiben */
 const neu=new Map([...alt].map(([c,h])=>[c,'hsl('+dhue(h)+',75%,58%)']));for(const[k,m]of[...TM]){const p=k.indexOf('hsl('),c=p<0?'':k.slice(p),n=neu.get(c);if(!n||n===c)continue;if(m.color)m.color.set(n);TM.delete(k);TM.set(k.slice(0,p)+n,m)}
 fx.forEach(f=>{f.col=tcol(f.type||f.spec||'?')});if(TZ)TZ.T.color.set(FARB().ak);
 setTheme(light);leiste();pxDirty();if(stkOn)try{stkBuild()}catch(e){}if(fx.length){renderTable();mkLabels();if(helper&&sel!=null&&fx[sel])mark3d(fx[sel].g);if(ANSEL)ansHell(ANSEL);detRefresh();if(!$('#det3').hidden&&sel!=null)panel(sel);updNav()}
 if(MS.pts.length)measDraw();sortBar();layout();segAll();dirty=true}
/* Umschalter neu ausmessen, sobald die Schrift geladen ist */
function segAll(){['#tabs','#rseg','#sbs','#ptabs'].forEach(q=>{const c=$(q);if(c)seg(c)})}
try{document.fonts.addEventListener('loadingdone',()=>segAll())}catch(e){}
function setTheme(l,save){light=!!l;document.body.classList.toggle('light',light);if(typeof mRef==='function')mRef();
 const mt=document.querySelector('meta[name=theme-color]');if(mt)mt.content=FARB().kopf;
 if(Sc){Sc.background.set(FARB().bg);if(grid&&grid.userData.gp){const g=new THREE.GridHelper(grid.userData.gp[0],grid.userData.gp[1],FARB().g1,FARB().g2);g.rotation.copy(grid.rotation);g.position.copy(grid.position);g.userData.gp=grid.userData.gp;Sc.remove(grid);grid=g;Sc.add(g)}dirty=true}
 if(typeof refreshDmx==='function'&&fx&&fx.length)try{refreshDmx()}catch(e){}
 if(save)try{localStorage.setItem('mvr-theme',light?'light':'dark')}catch(e){}}
try{light=localStorage.getItem('mvr-theme')==='light'}catch(e){}document.body.classList.toggle('light',light);
function init3d(groups,onPick,onMiss,onLong,onDouble,onAny){
 const cv=$('#c');R=new THREE.WebGLRenderer({canvas:cv,antialias:true});R.outputColorSpace=THREE.LinearSRGBColorSpace;  /* wie r128: ohne sRGB-Umrechnung */R.setPixelRatio(Math.min(devicePixelRatio||1,2));
 Sc=new THREE.Scene();Sc.background=new THREE.Color(FARB().bg);
 Cam=new THREE.PerspectiveCamera(45,1,.1,500);Cam.up.set(0,0,1);Cam.position.set(8,-10,6);
 Sc.add(new THREE.HemisphereLight(0xffffff,0x445566,Math.PI));const dl=new THREE.DirectionalLight(0xffffff,.9*Math.PI);  /* × π: seit r155 physikalische Lichteinheiten, so hell wie mit r128 */dl.position.set(4,-6,10);Sc.add(dl);
 Ctl=new THREE.OrbitControls(Cam,cv);Ctl.addEventListener('change',()=>dirty=true);
 world=new THREE.Group();Sc.add(world);
 const rc=new THREE.Raycaster();let pd=null,lt=0,tap=null;
 const hitAny=(x,y)=>{const r=cv.getBoundingClientRect();rc.setFromCamera(new THREE.Vector2((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1),Cam);for(const h of rc.intersectObject(world,true)){let v=true;for(let o=h.object;o;o=o.parent)if(!o.visible){v=false;break}if(v)return h}return null};
 const pickAt=(x,y)=>{const r=cv.getBoundingClientRect();rc.setFromCamera(new THREE.Vector2((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1),Cam);const h=rc.intersectObjects(groups(),true)[0];if(!h)return null;let o=h.object;while(o&&o.userData.fid===undefined)o=o.parent;return o?o.userData.fid:null};
 /* langes Halten auf einer Lampe startet die Mehrfachauswahl */
 cv.addEventListener('pointerdown',e=>{clearTimeout(lt);pd=e.isPrimary?{x:e.clientX,y:e.clientY,t:e.timeStamp}:null;if(pd&&onLong){const p=pd;lt=setTimeout(()=>{if(pd!==p)return;const i=pickAt(p.x,p.y);if(i!=null){pd=null;onLong(i)}},550)}});
 cv.addEventListener('pointermove',e=>{if(pd&&Math.hypot(e.clientX-pd.x,e.clientY-pd.y)>8)clearTimeout(lt)});cv.addEventListener('pointercancel',()=>{clearTimeout(lt);pd=null});cv.addEventListener('contextmenu',e=>e.preventDefault());
 cv.addEventListener('pointerup',e=>{clearTimeout(lt);const p=pd;pd=null;if(!p||Math.hypot(e.clientX-p.x,e.clientY-p.y)>8||e.timeStamp-p.t>600)return;/* Eingabezeit statt Uhr: hängt das Bild gerade, zählt ein kurzer Tipp trotzdem */
  if(onAny&&onAny(()=>{const h=hitAny(e.clientX,e.clientY);if(h)return h.point.clone();const q=new THREE.Vector3();return rc.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,0,1),-(grid?grid.position.z:0)),q)?q:null},()=>hitAny(e.clientX,e.clientY)))return;
  const now=Date.now();if(onDouble&&tap&&now-tap.t<380&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<30){tap=null;onDouble(hitAny(e.clientX,e.clientY));return}tap={x:e.clientX,y:e.clientY,t:now};
  const i=pickAt(e.clientX,e.clientY),an=ansPick(e.clientX,e.clientY,i);if(an){ansSel(an,'3d');return}if(i==null){if(onMiss)onMiss();return}onPick(i)});
 new ResizeObserver(resize).observe($('#view'));resize();new ResizeObserver(()=>{$('#view').style.setProperty('--camh',$('#cams').offsetHeight+'px')}).observe($('#cams'));
 Ctl.addEventListener('change',()=>zmChange());Ctl.addEventListener('start',()=>{cancelAnimationFrame(fly);FLYZ=null;pxMovT=0;pxLow()});Ctl.addEventListener('end',pxHigh);
 (function loop(){requestAnimationFrame(loop);if(VO.c!==VO.t)voApply();if(pxRed&&!pxMoving())dirty=true;pxLoop();leiBild(dirty);if(dirty){dirty=false;ansBild();if(stkOn&&(!STKG||STKG.userData.v!==WU.v||STKG.userData.T!==TRS))try{stkBuild()}catch(e){}pxDraw();updLabels();stkLbl();refLbl();ansLbl()}})()}   // nächstes Bild zuerst anmelden: ein Fehler hält die Schleife nicht an
function resize(){const v=$('#view'),w=v.clientWidth,h=v.clientHeight;if(!w||!h)return;R.setSize(w,h,false);Cam.aspect=w/h;Cam.updateProjectionMatrix();voApply(true);pxDraw();dirty=true;try{placeMbar()}catch(e){}voUpd()}
/* Bildmitte über dem Lampen-Pop-up: verdeckt das Pop-up unten die ganze Breite, wird das Bild um die halbe verdeckte Höhe nach oben verschoben
   (Kamera-Ausschnitt, die Kamera selbst bleibt stehen). So steht die gewählte Lampe in der Mitte der freien Fläche. Antippen/Messen rechnen mit
   derselben Projektion und bleiben exakt. Gleitet weich nach. */
let VO={c:0,t:0};
/* oben verdeckt die Knopfleiste (Start/Vorne/…) einen Streifen – auch der wird abgezogen (Mitte rückt um die halbe Höhe nach unten) */
function voTop(){const c=$('#cams');return c&&c.offsetHeight?c.offsetTop+c.offsetHeight+4:0}
function voUpd(){const v=$('#view'),d=$('#det3');let bot=0;if(v&&d&&!d.hidden&&v.clientHeight){const h=v.clientHeight,b=d.offsetTop;if((d.offsetWidth>v.clientWidth*.6||navOn&&!ANSEL&&d.offsetLeft+d.offsetWidth>v.clientWidth/2-50)&&b<h)bot=Math.max(0,Math.min(h*.7,h-b))}
 const t=Math.round((bot-voTop())/2);if(t!==VO.t){VO.t=t;dirty=true;if(!bot||matchMedia('(prefers-reduced-motion:reduce)').matches){VO.c=t;voApply(true)}}}
function voApply(now){if(!Cam)return;const v=$('#view'),w=v.clientWidth,h=v.clientHeight;if(!w||!h)return;if(!now){const d=VO.t-VO.c;VO.c=Math.abs(d)<.6?VO.t:VO.c+d*.18}
 if(VO.c)Cam.setViewOffset(w,h,0,VO.c,w,h);else if(Cam.view)Cam.clearViewOffset();dirty=true}
function clear3d(){pxReset();smpClear();if(world){Sc.remove(world);world.traverse(o=>{if(o.geometry)o.geometry.dispose()});TM.forEach(m=>m.dispose());world=new THREE.Group();Sc.add(world)}if(helper){Sc.remove(helper);helper=null}if(grid){Sc.remove(grid);grid=null}
 world.traverse(o=>{if(o.geometry)o.geometry.dispose();for(const m of[].concat(o.material||[])){if(m.map)m.map.dispose();m.dispose()}});Sc.remove(world);world=new THREE.Group();Sc.add(world);dirty=true}
function setWorld(w){pxReset();Sc.remove(world);world=w;Sc.add(w);
 /* Lagen sind nach dem Laden fest: lokale Matrizen einmal berechnen und einfrieren (spart bei großen Szenen das ständige Neuberechnen) */
 w.updateMatrixWorld(true);w.traverse(o=>{if(o!==w)o.matrixAutoUpdate=false});WU.w=null;setCam('start');vbVor()}
/* Weltmatrizen nur neu rechnen, wenn sich die Lage der ganzen Szene geändert hat (z. B. Drehen um 90°) */
let WU={w:null,m:new THREE.Matrix4(),v:0},FB=new WeakMap();
function wUpd(){if(!world)return;world.updateMatrix();if(WU.w!==world||!WU.m.equals(world.matrix)){world.updateMatrixWorld(true);WU.w=world;WU.m.copy(world.matrix);WU.v++}}
/* Weltquader je Netz zwischenspeichern (gültig, bis sich die Weltmatrizen ändern) */
function mBox(o){let e=FB.get(o);if(!e||e.v!==WU.v){const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();e={v:WU.v,b:g.boundingBox.isEmpty()?null:g.boundingBox.clone().applyMatrix4(o.matrixWorld)};FB.set(o,e)}return e.b}
function worldBox(){if(!world)return new THREE.Box3();wUpd();if(WU.wb&&WU.wbv===WU.v&&WU.wbw===world)return WU.wb.clone();const b=new THREE.Box3();world.traverse(o=>{if(o.geometry&&(o.isMesh||o.isLine||o.isPoints)){const x=mBox(o);if(x)b.union(x)}});WU.wb=b;WU.wbv=WU.v;WU.wbw=world;return b.clone()}
