// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// Plugboxen (Steckbretter) und DMX-Cats aus Vectorworks: 3D-Modelle, Hervorheben, Infofeld, Suche, Aufkleber
'use strict';
/* Quelle sind die Datenstempel der VWX (vwx-bauen/eintrag.js), gespeichert als <Anschluss> im UserData der MVR. ANS (03-3d.js) = eingelesene Einträge:
   {id, art:'plugbox'|'dmxcat', b:Kennung, tr:Traverse laut Stempel, in, out, u:{Ausgang:Universum}, x, y, el}. Es wird nichts ergänzt: leere Felder bleiben leer.
   Bei DMX-Cats nie Kabellänge oder Herkunft anzeigen, Stromverteiler gar nicht (Nutzer-Vorgaben). */
const ANN={plugbox:'Plugbox',dmxcat:'DMX-Cat'},ansM=t=>String(t||'').replace(/^(\d+(?:[.,]\d+)?)\s*m$/i,'$1 m'),ansNorm=s=>String(s||'').toLowerCase().replace(/\(ohne lampen\)/,'').replace(/\s+/g,' ').trim();
function ansLesen(D){ansAus();ANSC=null;ANS=(D?kids(D,'Anschluss'):[]).map((e,k)=>{const g=n=>(e.getAttribute(n)||'').trim(),u={};for(const t of e.attributes){const m=/^out(\d+)$/.exec(t.name);if(m&&t.value.trim())u[+m[1]]=t.value.trim()}
  return{id:g('id')||'a'+k,art:g('art'),b:g('name'),tr:g('traverse'),in:ansM(g('in')),out:ansM(g('out')),u,x:parseFloat(g('x')),y:parseFloat(g('y')),el:e}}).filter(a=>ANN[a.art]&&a.b&&isFinite(a.x)&&isFinite(a.y))}
const ansAttr=a=>Object.assign({id:a.id,art:a.art,name:a.b,traverse:a.tr,in:a.in,out:a.out,x:a.x.toFixed(4),y:a.y.toFixed(4)},Object.fromEntries(Object.entries(a.u).map(([k,v])=>['out'+k,v])));
/* „MVR drehen“: der Stempel steht in der Datei neben der Szene und muss mitgedreht werden */
function ansDreh(R){const v=new THREE.Vector3();ANS.forEach(a=>{v.set(a.x,a.y,0).applyMatrix4(R);a.x=v.x;a.y=v.y;a.el.setAttribute('x',a.x.toFixed(4));a.el.setAttribute('y',a.y.toFixed(4))});ANSC=null}
/* Lage und Zusammenhang: Traverse (zuerst nach dem Namen im Stempel, sonst die nächste), s = Meter ab Anfang, Lampen der Box, gelinkte Box.
   Weitergelinkt gilt nur, wenn genau eine Box mit gleichem Buchstaben die passende Zuleitungslänge hat – sonst wird nichts behauptet. */
let ANSC=null;
function ansMap(){const T=trs();if(ANSC&&ANSC.T===T&&ANSC.A===ANS&&ANSC.P===PLUGS)return ANSC.L;const H=T.G.filter(g=>!g.vert&&!trFrame(g));
 const L=ANS.map(a=>{const nah=g=>{const x=a.x-g.o0.x,y=a.y-g.o0.y,t=x*g.d.x+y*g.d.y,q=Math.abs(x*g.d.y-y*g.d.x),s=Math.max(0,Math.min(g.len,t));return{g,s,q:Math.hypot(q,t-s)}},best=(G,mx)=>G.map(nah).filter(c=>c.q<=mx).sort((c,d)=>c.q-d.q)[0];
  const N=a.tr?H.filter(g=>ansNorm(g.label)===ansNorm(a.tr)||ansNorm(g.name)===ansNorm(a.tr)):[],c=best(N,3)||best(H.filter(g=>!g.pipe),.8)||best(H,.8),r=Object.assign({},a,{g:c?c.g:null,s:c?c.s:0,L:[],zu:null,von:null});
  if(c){const g=c.g;let p=g.pcs[0],bd=1e9;g.pcs.forEach(k=>{const t=Math.abs(k.c.clone().sub(g.o0).dot(g.d)-c.s)-k.h;if(t<bd){bd=t;p=k}});r.pc=p;r.p=g.o0.clone().addScaledVector(g.d,c.s);r.p.z=p.R.clone().applyMatrix4(p.o.matrixWorld).max.z;r.w=Math.atan2(g.d.y,g.d.x)}
  else{r.p=new THREE.Vector3(a.x,a.y,0);r.w=0}return r}),BX=L.filter(a=>a.art==='plugbox');
 const v=new THREE.Vector3();fx.forEach(f=>{const b=plugBox(f).toLowerCase();if(!b)return;let C=BX.filter(a=>a.b.toLowerCase()===b);if(!C.length)return;const t=T.of.get(f.i),g=t&&t.g>=0?T.G[t.g]:null,GS=g?[g,...(g.cars||[]).map(c=>c.g)]:[],S=C.filter(a=>a.g&&GS.includes(a.g));if(S.length)C=S;
  v.setFromMatrixPosition(f.g.matrixWorld);C.sort((a,c)=>Math.hypot(a.p.x-v.x,a.p.y-v.y)-Math.hypot(c.p.x-v.x,c.p.y-v.y));C[0].L.push(f);if(!C[0].g)C[0].p.z=Math.max(C[0].p.z,v.z)});
 BX.forEach(a=>{const n=parseFloat(a.out.replace(',','.'));if(!(n>0))return;const Z=BX.filter(b=>b!==a&&!b.von&&b.b.toLowerCase()===a.b.toLowerCase()&&b.zu!==a&&parseFloat(b.in.replace(',','.'))===n);if(Z.length===1){a.zu=Z[0];Z[0].von=a}});
 /* weder Traverse noch Lampen geladen (Zuschnitt, Import-Auswahl): nicht anzeigen */const R=L.filter(a=>a.g||a.L.length).sort((a,b)=>(a.art!==b.art?(a.art==='plugbox'?-1:1):0)||nat(a.b,b.b)||nat(ansTr(a),ansTr(b))||a.s-b.s);
 /* zwei fast an derselben Stelle: nur in der Darstellung nebeneinander, das Maß bleibt */R.forEach((a,i)=>{for(let k=0;k<4&&a.g&&R.slice(0,i).some(b=>b.g===a.g&&b.p.distanceTo(a.p)<.33);k++)a.p.addScaledVector(a.g.d,.35)});
 ANSC={T,A:ANS,P:PLUGS,L:R};return R}
const ansTr=a=>a.g?a.g.label.replace(/ \(ohne Lampen\)$/i,''):a.tr,ansNm=a=>(a.art==='plugbox'?'Plugbox ':'DMX-Cat ')+a.b,ansMs=a=>a.g?m2(a.s-a.g.ref)+' m':'',ansOrt=a=>ansTr(a)?ansTr(a)+(a.g?' bei '+ansMs(a):' (Traverse nicht geladen)'):'ohne Traverse',
 ansLk=a=>a.zu?a.zu.b+' an '+ansTr(a.zu):'',ansVon=f=>ANS.length?ansMap().find(a=>a.L.includes(f))||null:null,
 /* Leitungen der Plugbox bzw. Ausgänge der DMX-Cat als kurze Angaben */ansLtg=a=>a.art==='plugbox'?[a.in?'IN '+a.in:'',a.out?'Link '+a.out+(a.zu?' zu '+ansLk(a):''):'',!a.out&&a.von?'gelinkt von '+a.von.b+' an '+ansTr(a.von):''].filter(Boolean):Object.keys(a.u).map(k=>'Out '+k+': U'+a.u[k]);

/* ===== 3D-Modelle: selbst gebaut, Maße wie übliche Geräte (Plugbox 300 × 150 × 95 mm, DMX-Cat 204 × 109 × 82 mm) =====
   Je Bauart und Zustand ein einziges Netz mit Eckpunktfarben. Sie liegen neben „world“ in der Szene: Messen, Pläne und Export sehen sie nicht. */
let ansOn=true,ansLn=false,ANSG=null,ANSK='',ANSH=null,ANSEL=null,ANSL=[];const ANSB=new Map();try{ansOn=localStorage.getItem('mvr-ans')!=='0';ansLn=localStorage.getItem('mvr-ansl')==='1'}catch(e){}
function ansNetz(art,link,far){const key=art+link+far;if(ANSB.has(key))return ANSB.get(key);const P=[],K=far||(art==='plugbox'?0x2f3338:0x3a424b),SW=0x0f1012,ST=0xc3cad1,CR=0xd9d3bd,GO=0xd9b25a,add=(g,c,x,y,z,rx,ry,rz)=>{const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx||0,ry||0,rz||0));m.setPosition(x,y,z);P.push([g.index?g.toNonIndexed():g,c,m])},
  B=(a,b,c)=>new THREE.BoxGeometry(a,b,c),C=(r,h,n)=>new THREE.CylinderGeometry(r,r,h,n||20),H=Math.PI/2;
 if(art==='plugbox'){add(B(.3,.095,.15),K,0,.0475,0);for(let i=0;i<6;i++){const x=(i%3-1)*.074,z=i<3?-.035:.035;add(B(.062,.006,.062),SW,x,.098,z);add(C(.0265,.012),SW,x,.106,z);add(C(.0225,.003),0x3b3f45,x,.1135,z);add(B(.03,.01,.012),SW,x,.107,z+(i<3?-.028:.028))}
  for(const s of[-1,1]){for(const z of[-.06,.06])add(C(.005,.045,8),K,s*.128,.115,z);add(C(.005,.12,8),K,s*.128,.137,0,H);if(s>0&&!link)continue;add(B(.026,.05,.115),ST,s*.163,.048,0);add(B(.01,.044,.105),SW,s*.178,.048,0);add(B(.012,.03,.082),CR,s*.182,.048,0);
   for(let i=0;i<16;i++)add(C(.002,.004,6),GO,s*.189,.048+(i%2?.007:-.007),(Math.floor(i/2)-3.5)*.0088,0,0,H);for(const z of[-.066,.066]){add(B(.034,.012,.005),ST,s*.172,.07,z);add(B(.012,.06,.005),ST,s*.183,.05,z)}}}
 else{add(B(.204,.109,.082),K,0,.0545,0);[-.069,-.023,.023,.069].forEach(x=>{const y=.036;add(B(.026,.031,.003),SW,x,y,.0425);add(C(.0115,.008),ST,x,y,.045,H);add(C(.0098,.0085),SW,x,y,.0455,H);for(let i=0;i<5;i++){const a=Math.PI*(1+i/4);add(C(.0013,.001,6),GO,x+Math.cos(a)*.0058,y+Math.sin(a)*.0058,.0501,H)}add(B(.009,.004,.004),ST,x,y+.0135,.045)});add(C(.006,.03,12),ST,0,.122,0)}
 const n=P.reduce((q,[g])=>q+g.attributes.position.count,0),po=new Float32Array(n*3),no=new Float32Array(n*3),co=new Float32Array(n*3),v=new THREE.Vector3(),c=new THREE.Color();let o=0;
 /* gebaut mit Y nach oben, in der Szene ist Z oben */for(const[g,h,m]of P){m.premultiply(new THREE.Matrix4().makeRotationX(H));c.setHex(h);const a=g.attributes.position,b=g.attributes.normal;for(let i=0;i<a.count;i++,o+=3){v.fromBufferAttribute(a,i).applyMatrix4(m).toArray(po,o);v.fromBufferAttribute(b,i).transformDirection(m).toArray(no,o);c.toArray(co,o)}g.dispose()}
 const G=new THREE.BufferGeometry();[['position',po],['normal',no],['color',co]].forEach(([k,a])=>G.setAttribute(k,new THREE.BufferAttribute(a,3)));G.computeBoundingBox();G.computeBoundingSphere();ANSB.set(key,G);return G}
/* weißes Schild mit der Kennung vorn auf der Box */
function ansTafel(a){const W=a.art==='plugbox'?.075:.09,H=a.art==='plugbox'?.07:.036,key='t'+a.art+a.b;let q=ANSB.get(key);if(!q){const c=document.createElement('canvas');c.width=256;c.height=Math.round(256*H/W);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#111';let s=c.height*.86;const f=()=>{x.font='800 '+s+'px Arial,sans-serif'};f();while(s>12&&x.measureText(a.b).width>c.width*.9){s-=4;f()}x.textAlign='center';x.textBaseline='middle';x.fillText(a.b,c.width/2,c.height/2+s*.04);
  const g=new THREE.PlaneGeometry(W,H);g.rotateX(Math.PI/2);if(a.art==='plugbox')g.translate(0,-.0758,.0475);else g.translate(0,-.0418,.084);const t=new THREE.CanvasTexture(c);t.anisotropy=4;q={g,t};ANSB.set(key,q)}return q}
/* ein Modell; vorn = über allem (Hervorhebung): eigene Zeichenreihenfolge nach dem Abdunkeln */
function ansModell(a,far,vorn){const G=new THREE.Group(),T=ansTafel(a),z=vorn?{transparent:true}:{},m=new THREE.Mesh(ansNetz(a.art,a.art==='plugbox'&&!!a.out,far||0),new THREE.MeshStandardMaterial(Object.assign({vertexColors:true,roughness:.6,metalness:.15},z))),s=new THREE.Mesh(T.g,new THREE.MeshBasicMaterial(Object.assign({map:T.t},z)));if(vorn)m.renderOrder=s.renderOrder=83;G.add(m,s);G.position.copy(a.p);G.rotation.z=a.w;G.userData.ans=a;return G}
const ansWeg=G=>{if(!G)return;if(Sc)Sc.remove(G);G.traverse(o=>{if(o.userData.eigen)o.geometry.dispose();if(o.material)o.material.dispose()})};
/* sichtbar = Schalter an, Traverse sichtbar (Layer-Filter), im Traversen-Fenster nur die an dieser */
const ansVis=a=>ansOn&&(TV?!!a.g&&a.g.sig===TV.g.sig:ansDa(a)),ansDa=a=>{if(!a.g)return a.L.some(f=>f.g.visible);let m=null;a.pc.o.traverse(x=>{if(!m&&x.isMesh)m=x});for(let x=m||a.pc.o;x&&x!==world;x=x.parent)if(!x.visible)return false;return true};
/* vor jedem Bild (Zeichenschleife in 03-3d.js): baut nur neu, wenn sich etwas geändert hat */
function ansBild(){if(!Sc||!world)return;if(!ANS.length||!fx.length&&!world.children.length){if(ANSG){ansWeg(ANSG);ANSG=null;ANSK=''}return}let L;try{L=ansMap().filter(ansVis)}catch(e){return}const k=[WU.v,DESB,L.map(a=>a.id+a.p.toArray().map(v=>v.toFixed(3)))].join('|');if(ANSG&&k===ANSK)return;ansWeg(ANSG);ANSK=k;ANSG=new THREE.Group();L.forEach(a=>ANSG.add(ansModell(a)));Sc.add(ANSG);ANSG.updateMatrixWorld(true)}
/* Tippen: Treffer auf dem Modell; daneben (kleine Boxen aus der Ferne) nur, wenn dort keine Lampe ist */
function ansPick(x,y,i){if(!ANSG||!ANSG.children.length||multi)return null;const r=$('#c').getBoundingClientRect(),rc=new THREE.Raycaster();rc.setFromCamera(new THREE.Vector2((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1),Cam);const h=rc.intersectObjects(ANSG.children,true)[0];
 if(h){if(i!=null){const l=rc.intersectObject(fx[i].g,true)[0];if(l&&l.distance<h.distance)return null}return h.object.parent.userData.ans}if(i!=null)return null;
 let b=null,bd=22;const v=new THREE.Vector3();ANSG.children.forEach(g=>{v.copy(g.position);v.z+=.05;v.project(Cam);if(v.z>1||v.z<-1)return;const d=Math.hypot((v.x+1)/2*r.width-(x-r.left),(1-v.y)/2*r.height-(y-r.top));if(d<bd){bd=d;b=g.userData.ans}});return b}

/* ===== Hervorheben =====
   Das fertige Bild wird mit einer halbdurchsichtigen Fläche in Hintergrundfarbe abgedunkelt, danach kommen Box und Lampen in Orange noch einmal darüber.
   So bleiben alle Materialien und die gebündelte Darstellung (04) unangetastet. */
function ansAus(){if(!ANSEL&&!ANSH)return;ANSEL=null;ansWeg(ANSH);ANSH=null;ANSL=[];const c=$('#ans3');c.innerHTML='';c.hidden=true;document.querySelectorAll('#tb tr.ar.s').forEach(r=>r.classList.remove('s'));dirty=true}
function ansHell(a){ansWeg(ANSH);const G=ANSH=new THREE.Group(),ak=FARB().ak,mild=DESB?0xf3b98c:0xffd98a,box=$('#ans3'),b=a.zu||a.von;box.innerHTML='';box.hidden=false;ANSL=[];
 const vm=new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(FARB().bg)}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform vec3 c;void main(){gl_FragColor=vec4(c,.72);}',transparent:true,depthTest:false,depthWrite:false}),V=new THREE.Mesh(new THREE.PlaneGeometry(2,2),vm);V.userData.eigen=1;V.frustumCulled=false;V.renderOrder=80;V.onAfterRender=r=>r.clearDepth();G.add(V);
 const lam=(L,c)=>{const m=new THREE.MeshStandardMaterial({color:c,roughness:.6,metalness:.05,emissive:c,emissiveIntensity:.22,transparent:true});L.forEach(f=>{if(!f.g.visible||!sysOn(f))return;f.g.traverse(o=>{if(!o.isMesh||!o.visible)return;const q=new THREE.Mesh(smpGet(o,8),m);q.matrixAutoUpdate=false;q.matrix.copy(o.matrixWorld);q.renderOrder=82;G.add(q)})})},
  eins=(x,c,cl)=>{if(TV&&!ansVis(x))return;const M=ansModell(x,c,true);G.add(M);M.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(M).expandByScalar(.03),h=new THREE.Box3Helper(bb,c);h.material.depthTest=false;h.material.transparent=true;h.renderOrder=84;h.userData.eigen=1;G.add(h);const e=document.createElement('b');e.textContent=x.b+(ansTr(x)?' · '+ansTr(x):'');e.className=cl;box.appendChild(e);ANSL.push({e,p:new THREE.Vector3(x.p.x,x.p.y,bb.max.z)})};
 if(b){lam(b.L,mild);eins(b,mild,'z')}lam(a.L,ak);eins(a,ak,'');
 if(b&&ansLn&&!TV){const p=a.p.clone(),q=b.p.clone();p.z+=.06;q.z+=.06;const m=p.clone().add(q).multiplyScalar(.5);m.z=Math.max(p.z,q.z)+.25;const l=new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p,m,q),32,.012,6),new THREE.MeshBasicMaterial({color:mild,transparent:true}));l.userData.eigen=1;l.renderOrder=81;G.add(l)}
 Sc.add(G);dirty=true}
function ansLbl(){if(!ANSL.length||!Cam)return;const c=$('#c'),w=c.clientWidth,h=c.clientHeight,v=new THREE.Vector3();ANSL.forEach(l=>{v.copy(l.p).project(Cam);const on=v.z>-1&&v.z<1&&Math.abs(v.x)<1.05&&Math.abs(v.y)<1.05;l.e.style.display=on?'':'none';if(on)l.e.style.transform='translate('+((v.x+1)/2*w).toFixed(1)+'px,'+((1-v.y)/2*h-5).toFixed(1)+'px) translate(-50%,-100%)'})}
/* auswählen; src: '3d' = im Bild angetippt (Kamera bleibt), sonst hinfahren */
function ansSel(a,src){if(!a||!world)return;const o=ansMap().find(x=>x.id===a.id);if(!o)return;a=o;if(multi)setMulti(false);if(IE)ieEnd(false);if(TV&&(!a.g||a.g.sig!==TV.g.sig))trvClose();
 if(!TV&&src!=='3d'){if(document.body.classList.contains('xv')){if(mx())applyMax('view');setTab('view3d')}}
 closePanel();sel=null;mark3d(null);document.querySelectorAll('#tb tr.s').forEach(r=>r.classList.remove('s'));updNav();ANSEL=a;if(!ansOn)ansSchalt(true);ansHell(a);const tr=document.querySelector('#tb tr[data-an="'+a.id+'"]');if(tr)tr.classList.add('s');ansPanel();detRefresh();qnUpd();
 if(src!=='3d')ansFahrt(a)}
/* Kamerafahrt: Box und ihre Lampen in die freie Fläche – neben oder über dem Infofeld, neben oder unter der Legende */
function ansFahrt(a){const pts=[a.p.clone()],B=new THREE.Box3();a.L.forEach(f=>{B.setFromObject(f.g);if(!B.isEmpty())for(let i=0;i<8;i++)pts.push(new THREE.Vector3(i&1?B.max.x:B.min.x,i&2?B.max.y:B.min.y,i&4?B.max.z:B.min.z))});
 voUpd();const v=$('#view'),W=v.clientWidth,H=v.clientHeight;if(!W||!H)return;const R=e=>{e=$(e);if(!e||e.hidden||!e.offsetWidth)return null;return{l:e.offsetLeft,r:e.offsetLeft+e.offsetWidth,t:e.offsetTop,b:e.offsetTop+e.offsetHeight}},d=R('#det3'),lg=R('#lg');
 let F=null;for(const x of[0,1])for(const y of[0,1]){const q={l:0,r:W,t:voTop(),b:H};if(d){if(x)q.l=Math.max(q.l,d.r);else q.b=Math.min(q.b,d.t)}if(lg){if(y)q.l=Math.max(q.l,lg.r);else q.t=Math.max(q.t,lg.b)}q.l+=30;q.r-=30;q.t+=44;q.b-=14;q.g=Math.min((q.r-q.l)/1.3,q.b-q.t);if(!F||q.g>F.g)F=q}
 if(F.g<40)F={l:20,r:W-20,t:voTop()+20,b:Math.max(voTop()+80,H-20)};
 const C=new THREE.PerspectiveCamera(Cam.fov,W/H,.01,1e5),dir=Cam.position.clone().sub(Ctl.target).normalize(),T=new THREE.Box3().setFromPoints(pts).getCenter(new THREE.Vector3()),th=Math.tan(THREE.MathUtils.degToRad(Cam.fov/2)),r=new THREE.Vector3(),u=new THREE.Vector3(),q=new THREE.Vector3();let D=Math.max(3,new THREE.Box3().setFromPoints(pts).getSize(r).length()/th);C.up.copy(Cam.up);
 for(let n=0;n<12;n++){C.position.copy(T).addScaledVector(dir,D);C.lookAt(T);C.updateMatrixWorld(true);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,nah=false;for(const p of pts){q.copy(p).applyMatrix4(C.matrixWorldInverse);if(q.z>-.3){nah=true;break}const k=H/2/th/-q.z,x=W/2+q.x*k,y=H/2-q.y*k-VO.t;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  if(nah){D*=1.6;continue}const m=2*th*D/H;r.setFromMatrixColumn(C.matrixWorld,0);u.setFromMatrixColumn(C.matrixWorld,1);T.addScaledVector(r,((x0+x1)-(F.l+F.r))/2*m).addScaledVector(u,-((y0+y1)-(F.t+F.b))/2*m);D=Math.max(2.5,D*Math.min(2,Math.max(.6,Math.max((x1-x0)/(F.r-F.l),(y1-y0)/(F.b-F.t)))))}
 flyTo(T,D,700)}
/* nach Änderungen (Filter, System, FID, Bezugspunkt, Plugbox-Liste): Daten neu rechnen, offene Box auffrischen – ohne Kamerafahrt */
function ansFrisch(){ANSC=null}
function ansNeu(){if(!ANSEL)return;const a=ansMap().find(x=>x.id===ANSEL.id);if(!a||!ansDa(a)){closePanel();return}ANSEL=a;ansHell(a);if(!$('#det3').hidden)ansPanel();ansDet()}
function ansSchalt(b){ansOn=b;try{localStorage.setItem('mvr-ans',b?'1':'0')}catch(e){}if(!b){if(ANSEL)closePanel();ansAus()}mRef();dirty=true}
/* Steckplätze: eigene Lampen kräftig, die der gelinkten Box (gleicher Anschluss) blass dahinter */
function ansPlatz(a){const b=a.zu||a.von,M=new Map(),nim=(L,z)=>L.forEach(f=>{if(!sysOn(f))return;const k=(PLUGS[plugKey(f)]||{}).s||'–';if(!M.has(k))M.set(k,[]);M.get(k).push([f,z])});nim(a.L,0);if(b)nim(b.L,1);const n=Math.max(6,...[...M.keys()].map(k=>/^\d+$/.test(k)&&+k<=48?+k:0));for(let i=1;i<=n;i++)if(!M.has(String(i)))M.set(String(i),[]);
 return[...M].sort((x,y)=>nat(x[0],y[0])).map(([k,L])=>'<div><i>'+esc(k)+'</i><span>'+(L.map(([f,z])=>'<button type="button" class="'+(z?'z':'')+'" data-af="'+f.i+'">'+esc(fidT(f)||'–')+'</button>').join('')||'<em>frei</em>')+'</span></div>').join('')}
function ansOuts(a){const n=Math.max(4,...Object.keys(a.u).map(Number)),L=[];for(let i=1;i<=n;i++)L.push('<div><i>'+i+'</i><span>'+(a.u[i]?'<b>U '+esc(a.u[i])+'</b>':'<em>–</em>')+'</span></div>');return L.join('')}
function ansPanel(){const a=ANSEL,d=$('#det3');if(!a)return;const b=a.zu||a.von,box=a.art==='plugbox',leer=!box&&!Object.keys(a.u).length;
 d.hidden=false;d.innerHTML='<div class="ph"><span class="pt">'+esc(ansNm(a))+'</span><button class="xb" id="cl" type="button" aria-label="Schließen" title="Schließen">✕</button></div><div class="pm"><b>'+esc(ansOrt(a))+'</b></div>'+(box&&ansLtg(a).length?'<div class="pm">'+ansLtg(a).map(esc).join(' · ')+'</div>':'')
 +'<div class="apl'+(box?'':' x')+'">'+(box?ansPlatz(a):ansOuts(a))+'</div>'+(leer?'<div class="pm"><i>Universen sind im Plan nicht ausgefüllt.</i></div>':'')+(box&&b&&b.L.length?'<div class="pm"><i>Blass: Lampen an '+esc(b.b+' · '+ansTr(b))+', gleicher Anschluss.</i> '+(TV?'':'<button class="lk" id="anl" type="button">'+(ansLn?'Linie ausblenden':'Verbindung zeigen')+'</button>')+'</div>':'')
 +'<div class="bt">'+(b?'<button class="btn" id="anz" type="button">Box an '+esc(ansTr(b)||'–')+'</button>':'')+(a.g&&!TV?'<button class="btn" id="ant" type="button">Zur Traverse</button>':'')+'<button class="btn" id="ane" type="button">Aufkleber</button></div>';
 d.scrollTop=0;$('#cl').onclick=closePanel;const on=(q,f)=>{const e=$(q);if(e)e.onclick=f};on('#anz',()=>ansSel(b));on('#ant',()=>{const i=trAll().indexOf(a.g);closePanel();trvOpen(i)});on('#ane',()=>{openStickers();$('#stl').value='ans';stkInfo()});on('#anl',()=>{ansLn=!ansLn;try{localStorage.setItem('mvr-ansl',ansLn?'1':'0')}catch(e){}ansHell(a);ansPanel()});
 d.querySelectorAll('[data-af]').forEach(x=>x.onclick=()=>{const i=+x.dataset.af;if(!TV)select(i,'nav');else if(fx[i].g.visible)select(i,'nav');else{trvClose();select(i,'nav')}panel(i)});upPnav();voUpd()}
const ansDet=()=>{const a=ANSEL;$('#det').innerHTML='<b style="font-size:22px">'+esc(ansNm(a))+'</b> · '+esc(ansOrt(a))+(a.art==='plugbox'?'<br>'+ansLtg(a).concat(a.L.length+' Lampe'+(a.L.length===1?'':'n')).map(esc).join(' · '):ansLtg(a).length?'<br>'+ansLtg(a).map(esc).join(' · '):'')};
/* Knopf „Plugbox: A.5“ im Lampen-Fenster → Box */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ab]');if(!b)return;const a=ansMap().find(x=>x.id===b.dataset.ab);if(a)ansSel(a,b.dataset.src)});
const ansKn=f=>{const a=ansVon(f);return a?'<button class="lk" type="button" data-ab="'+esc(a.id)+'" title="Plugbox zeigen">'+esc(plug(f))+' ›</button>':'<b>'+esc(plug(f))+'</b>'};

/* ===== Suche: „box“, „box a“, „a.5“, „xc“ – Treffer stehen über den Lampen ===== */
const ANBX=/^(?:plug)?box(?:en)?$|^steckbrett(?:er)?$/,ANBV=/^(?:(?:plug)?box|steckbrett|plug(?:box)?:)\s*(\S.*)$/;
/* Suchtext so umschreiben, dass auch die Lampen der Box gefunden werden */
function ansQ(q){const m=/^(?:(?:plug)?box|steckbrett)\s+(\S+)$/.exec(q);if(m)return'plug:'+m[1];return/^[a-zäöü]+\d*\.\d+$/.test(q)&&fx.some(f=>plug(f).toLowerCase()===q)?'plug:'+q:q}
function ansTreffer(q){q=q.trim().toLowerCase();if(!q||!ANS.length)return[];let L;try{L=ansMap()}catch(e){return[]}const B=L.filter(a=>a.art==='plugbox'),X=L.filter(a=>a.art==='dmxcat');if(ANBX.test(q))return B;if(/^(xc|(dmx)?[- ]?cat(box|s)?|dmx[- ]?cat[- ]?box(en)?)$/.test(q))return X;
 const m=ANBV.exec(q),v=m?m[1].trim():q,k=v.replace(/\.\d+$/,''),R=B.filter(a=>a.b.toLowerCase()===v||a.b.toLowerCase()===k&&k!==v||m&&ansNorm(ansTr(a))===v);return R.concat(X.filter(a=>a.b.toLowerCase()===q||a.b.toLowerCase().replace(/\s/g,'')===q))}
function ansZeilen(q,n){return ansTreffer(q).map(a=>'<tr class="ar'+(ANSEL&&ANSEL.id===a.id?' s':'')+'" data-an="'+esc(a.id)+'"><td class="fid">'+esc(a.b)+'</td><td colspan="'+n+'"><b>'+ANN[a.art]+'</b> an '+esc(ansOrt(a))+(a.art==='plugbox'?' · '+a.L.length+' Lampe'+(a.L.length===1?'':'n'):'')+(ansLtg(a).length?'<br><small>'+ansLtg(a).map(esc).join(' · ')+'</small>':'')+'</td></tr>').join('')}

/* ===== Traversen-Reiter und -Fenster ===== */
const ansAn=g=>ANS.length?ansMap().filter(a=>a.g===g).sort((a,b)=>a.s-b.s):[];
function ansKurz(g){const L=ansAn(g);return L.length?'<div class="tm">'+L.map(a=>esc((a.art==='plugbox'?'Plugbox '+a.b:a.b)+' bei '+ansMs(a))).join(' · ')+'</div>':''}
function ansListe(g){const L=ansAn(g);return L.length?'<h4>Plugboxen und DMX-Cats</h4><table><tbody>'+L.map(a=>'<tr data-ab="'+esc(a.id)+'"><td><b>'+esc(a.b)+'</b></td><td>'+ansMs(a)+'</td><td>'+(ansLtg(a).map(esc).join(' · ')||ANN[a.art])+'</td></tr>').join('')+'</tbody></table>':''}

/* ===== Aufkleber (Zeilen: stkLn in 14, hier nur das Bild): links groß die Kennung, rechts Traverse, Maß, Leitungen ===== */
function ansLn2(a){const b=a.art==='plugbox',O=Object.keys(a.u).map(Number).sort((x,y)=>x-y).map(k=>'Out '+k+': U'+a.u[k]),R=[['a0','Kennung',a.b],['a1','Art und Traverse',ANN[a.art]+(ansTr(a)?' an '+ansTr(a):'')],['a2','Maß ab Bezugspunkt',ansMs(a)]];
 if(b)R.push(['a3','Zuleitung',a.in?'IN '+a.in:''],['a4','Link',a.out?'Link '+a.out+(a.zu?' zu '+ansLk(a):''):'']);else R.push(['a3','Ausgänge',O.slice(0,2).join(' · ')],['a4','Weitere Ausgänge',O.slice(2,4).join(' · ')],...(O.length>4?[['a5','Weitere Ausgänge',O.slice(4).join(' · ')]]:[]));return R}
function ansKleber(d,x,y,w,h,it,o,C){const T=stkTxt(it,o,[]).filter(l=>l.s),kn=T.find(l=>l.k==='a0'),R=T.filter(l=>l.k!=='a0'),pad=Math.max(1.2,Math.min(3,h*.08)),PT=.3528,K=[0,0,0],passt=(t,W,H,mx)=>{let s=Math.min(mx,H/(PT*1.15));while(s>4.5&&C.tw(t,s,1)>W)s-=.5;return s};d.setTextColor(...K);
 if(o.frame){d.setDrawColor(190,190,190);d.setLineWidth(.1);d.rect(x,y,w,h)}let X=x+pad;
 if(kn){const S=R.length?Math.min(h-2*pad,(w-2*pad)*.36):Math.min(h,w)-2*pad,q=S*.05,t=pdfT(kn.s),yy=y+(h-S)/2,s=passt(t,S*.84,S*.92,200);d.setDrawColor(...K);d.setLineWidth(Math.max(.4,q*.6));d.roundedRect(X,yy,S,S,S*.08,S*.08,'S');d.setFont('helvetica','bold');d.setFontSize(s);d.text(t,X+S/2,yy+S/2+s*PT*.36,{align:'center'});X+=S+pad*1.2}
 if(!R.length)return;const W=x+w-pad-X,g=l=>l.k==='a2'?1.9:l.k==='a1'?.9:1,sum=R.reduce((n,l)=>n+g(l),0),LH=(h-2*pad)/Math.max(sum,3.6);let yy=y+pad+((h-2*pad)-LH*sum)/2;const S=o.logo?Math.max(3.5,Math.min(h*.16,w*.1,6)):0;if(S)pdfLogo(d,x+w-pad*.7,y+h-pad*.7-S,S,true);
 R.forEach(l=>{const H=LH*g(l);let t=pdfT(l.s);const B=l.k==='a1'?0:1,Wl=W-(S&&yy+H>y+h-pad*.7-S?S+pad*.4:0),s=passt(t,Wl,H,l.k==='a2'?48:18);if(C.tw(t,s,B)>Wl)t=C.fit(t,s,B,Wl);d.setFont('helvetica',B?'bold':'normal');d.setFontSize(s);d.setTextColor(...K);d.text(t,X,yy+H/2+s*PT*.36);yy+=H})}
$('#mans').onclick=()=>{if(!ANS.length){toast('In dieser Datei sind keine Plugboxen oder DMX-Cats eingetragen. Sie kommen aus den Datenstempeln einer Vectorworks-Datei.');return}ansSchalt(!ansOn)};
