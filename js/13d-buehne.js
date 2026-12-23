// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// Bühne finden: danach richten sich links/rechts, vorne/hinten und US/DS
'use strict';
/* Bühne = größte zusammenhängende Fläche aus Podesten (Nutzer-Vorgabe), kleinere Podestflächen (Kamera, FOH) zählen nicht. Hinten ist die Seite, die dem
   Publikum abgewandt ist; zum Publikum hin ragt das Rigg am weitesten über die Bühne hinaus. Ist das nicht eindeutig oder gibt es keine Podeste,
   gilt wie bis 3.25: hinten = oben in der Draufsicht. Es ändern sich nur die Bezeichnungen, nie Anfang und Zählrichtung der Traversen (gemerkte Bezugspunkte!). */
const PODX=/podest|praktikabel|b(ü|ue)tec|stage[ _-]?deck|staging|\briser|(^|[^a-zäöüß])(b(ü|ue)hne|stage)($|[^a-zäöüß])/i,PODN=/truss|travers|treppe|stair|stufe|step|dach|roof|vorhang|curtain|gel(ä|ae)nder|rail|leiter|ladder/i,
 isPod=el=>{const n=el.getAttribute('name')||'';return el.tagName==='SceneObject'&&PODX.test(n)&&!PODN.test(n)};
const PODB=new WeakMap();   // nicht geladene Podeste: Maße aus impScan (05b)
let STGU=null;              // Bühne aus einer mit „Für das Handy speichern“ erzeugten Datei {c:[x,y],U:[x,y]} in Dateikoordinaten
const DIRW={o:[0,1],r:[1,0],u:[0,-1],l:[-1,0]},DIRN={o:'oben',r:'rechts',u:'unten',l:'links'};
const rot2=(v,deg)=>{const a=-deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[v[0]*c-v[1]*s,v[0]*s+v[1]*c]};
const dot2=(a,b)=>a[0]*b[0]+a[1]*b[1],dirKey=U=>Object.keys(DIRW).reduce((a,b)=>dot2(DIRW[b],U)>dot2(DIRW[a],U)+1e-6?b:a);
/* von Hand gewählte Seite je Datei: {w:'o|r|u|l', r: Drehung der MVR bei der Wahl} */
function stgAll(){try{return JSON.parse(localStorage.getItem('mvr-buehne')||'{}')||{}}catch(e){return{}}}
function stgSet(w){const A=stgAll(),k=fileName||'';if(w)A[k]={w,r:rotRel()};else delete A[k];try{localStorage.setItem('mvr-buehne',JSON.stringify(A))}catch(e){}}
/* Grundflächen aller Podeste als Vierecke [[x,y]×4], auch der beim Import weggelassenen */
function stgPods(){const Q=[],add=(B,M)=>{const e=M.elements;let up=0;for(let k=1;k<3;k++)if(Math.abs(e[k*4+2])/Math.hypot(e[k*4],e[k*4+1],e[k*4+2])>Math.abs(e[up*4+2])/Math.hypot(e[up*4],e[up*4+1],e[up*4+2]))up=k;
  const[a,b]=[0,1,2].filter(k=>k!==up),lo=B.min.toArray(),hi=B.max.toArray(),P=[[0,0],[1,0],[1,1],[0,1]].map(([i,j])=>{const v=[0,0,0];v[a]=i?hi[a]:lo[a];v[b]=j?hi[b]:lo[b];v[up]=lo[up];const p=new THREE.Vector3(...v).applyMatrix4(M);return[p.x,p.y]}),
   w=Math.hypot(P[1][0]-P[0][0],P[1][1]-P[0][1]),h=Math.hypot(P[3][0]-P[0][0],P[3][1]-P[0][1]);if(w>.2&&h>.2&&w<80&&h<80)Q.push({P,a:w*h,y:Math.atan2(P[1][1]-P[0][1],P[1][0]-P[0][0])})};
 world.traverse(o=>{const el=o.userData.el;if(!el||o.userData.fid!==undefined||!isPod(el))return;const B=localBox(o,true);if(B)add(B,o.matrixWorld)});
 for(const el of IMPSKIP){if(!isPod(el))continue;const M=new THREE.Matrix4();for(let e=el;e&&e.tagName!=='Layers';e=e.parentElement)if(e.tagName!=='ChildList')M.premultiply(mvrMat(e));add(PODB.get(el)||new THREE.Box3(new THREE.Vector3(-1,-.5,0),new THREE.Vector3(1,.5,.2)),M)}
 return Q}
/* zusammenhängende Flächen über ein 25-cm-Raster (Lücken bis etwa 25 cm zählen als verbunden, übereinander Liegendes nur einmal) */
function stgAreas(Q){const C=.25,Z=new Map();Q.forEach((q,n)=>{const X=q.P.map(p=>p[0]),Y=q.P.map(p=>p[1]),s=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]),dir=Math.sign(s(q.P[0],q.P[1],...q.P[2]))||1;
  for(let i=Math.floor(Math.min(...X)/C);i*C<=Math.max(...X);i++)for(let j=Math.floor(Math.min(...Y)/C);j*C<=Math.max(...Y);j++){const x=(i+.5)*C,y=(j+.5)*C;if(q.P.every((p,k)=>dir*s(p,q.P[(k+1)%4],x,y)>=-1e-6)){const k=i+','+j,z=Z.get(k);if(z)z.q.push(n);else Z.set(k,{i,j,q:[n]})}}});
 const R=[];for(const z of Z.values()){if(z.f)continue;z.f=1;const st=[z],q=new Set();let n=0,sx=0,sy=0;while(st.length){const c=st.pop();n++;sx+=c.i+.5;sy+=c.j+.5;c.q.forEach(k=>q.add(k));for(let a=-2;a<3;a++)for(let b=-2;b<3;b++){const o=Z.get((c.i+a)+','+(c.j+b));if(o&&!o.f){o.f=1;st.push(o)}}}R.push({a:n*C*C,c:[sx/n*C,sy/n*C],q:[...q].map(k=>Q[k])})}
 return R.sort((a,b)=>b.a-a.a)}
/* {U: Richtung nach hinten, c: Mitte, A: Flächen (größte zuerst), found, sure, by:'auto|hand|datei'} · pts = Lampen und Enden der waagerechten Traversen */
function stgFind(pts){const A=stgAreas(stgPods()),S=A[0]&&A[0].a>=1.5?A[0]:null,r={U:[0,1],c:null,A,found:!!S,sure:false,by:'auto'};let ax=[1,0];
 if(S){r.c=S.c;/* Ausrichtung der Podeste (90°-gleich); bei runden Bühnen heben sie sich auf → Achsen der Zeichnung */let x=0,y=0,w=0;S.q.forEach(q=>{x+=q.a*Math.cos(4*q.y);y+=q.a*Math.sin(4*q.y);w+=q.a});if(Math.hypot(x,y)>.6*w){const t=Math.atan2(y,x)/4;ax=[Math.cos(t),Math.sin(t)]}
 }else if(STGU){r.c=rot2(STGU.c,ROT);r.found=true}
 const V=[ax,[-ax[1],ax[0]],[-ax[0],-ax[1]],[ax[1],-ax[0]]],near=d=>V.reduce((a,b)=>dot2(b,d)>dot2(a,d)+1e-6?b:a);r.U=near([0,1]);
 if(S&&pts.length>3){/* Mitte des Riggs (ohne Ausreißer) gegen Mitte der Bühne */const mid=k=>{const L=pts.map(p=>dot2(p,V[k])).sort((a,b)=>a-b),q=f=>L[Math.round((L.length-1)*f)];return(q(.05)+q(.95))/2-dot2(S.c,V[k])},a=mid(0),b=mid(1),m=Math.max(Math.abs(a),Math.abs(b)),n=Math.min(Math.abs(a),Math.abs(b));
  /* Publikum liegt, wo das Rigg übersteht: hinten = Gegenrichtung */if(m>=2&&m>=1.5*n){r.U=Math.abs(a)>Math.abs(b)?(a>0?V[2]:V[0]):(b>0?V[3]:V[1]);r.sure=true}}
 if(STGU){r.U=rot2(STGU.U,ROT);r.sure=true;r.by='datei'}
 const h=stgAll()[fileName||''];if(h&&DIRW[h.w]){r.U=near(rot2(DIRW[h.w],rotRel()-(h.r||0)));r.sure=true;r.by='hand'}
 r.R=[r.U[1],-r.U[0]];return r}
/* Liegt die Traverse quer zur Bühne (links–rechts)? Genau 45°: nur, wenn sie von links gezählt wird (wie bis 3.25) */
const stgLat=(g,T)=>{const d=[g.d.x,g.d.y],r=dot2(d,T.R),q=Math.abs(r)-Math.abs(dot2(d,T.U));return Math.abs(q)<1e-3?r>0:q>0};
/* Bezeichnung der Enden [Anfang, Ende] aus Sicht des Publikums; schraeg = bei schrägen Traversen beides nennen */
function stgEnds(g,schraeg){if(g.vert)return['unten','oben'];const T=trs().st,d=[g.d.x,g.d.y],u=dot2(d,T.U),r=dot2(d,T.R),q=r>=0?['links','rechts']:['rechts','links'],l=u<=0?['hinten','vorne']:['vorne','hinten'];
 if(schraeg&&Math.abs(u)>.26&&Math.abs(r)>.26)return[l[0]+' '+q[0],l[1]+' '+q[1]];return stgLat(g,T)?q:l}
const ENDA={links:'linke',rechts:'rechte',hinten:'hintere',vorne:'vordere',unten:'untere',oben:'obere'},endN=g=>ENDA[stgEnds(g)[0]]+'s Ende',endD=g=>ENDA[stgEnds(g)[0]]+'m Ende',zaehlT=g=>{const e=stgEnds(g);return g.vert?'von unten nach oben':'von '+e[0]+' nach '+e[1]};
/* Auswahl im Fenster „Bezugspunkte der Traversen“ */
function stgRow(){const T=trs().st,k=DIRN[dirKey(T.U)],h=T.by==='hand';return'<div class="bue" id="stgr"><b>Bühne</b> <small>'+(h?'von Hand gewählt':T.by==='datei'?'aus der Datei':!T.found?'keine Podeste in der Datei gefunden':T.sure?'an den Podesten erkannt'+(T.A[0]?' ('+T.A[0].a.toFixed(0)+' m²)':''):'Podeste gefunden, Richtung nicht eindeutig')+'</small><select class="rfs" id="stgs" aria-label="Seite der Bühne in der Draufsicht"><option value="">Automatisch'+(h?'':': hinten = '+k)+'</option>'+Object.keys(DIRW).map(w=>'<option value="'+w+'"'+(h&&w===dirKey(T.U)?' selected':'')+'>Hinten = '+DIRN[w]+'</option>').join('')+'</select><p class="tm">Seite in der Draufsicht. Gilt für links/rechts, hinten/vorne und US/DS auf Etiketten und Plänen. Die Abstände ändern sich nicht.</p></div>'}
