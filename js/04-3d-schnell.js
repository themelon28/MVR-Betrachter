// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// Modelle vereinfachen, Detailstufen, gebündeltes Zeichnen
'use strict';
/* ===== Modelle vereinfachen (nur für die Darstellung) =====
 Detailreiche Modelle (ab SMP_MIN Dreiecken je Stück oder ab SMP_SUM Dreiecken über alle gleichen Stücke, z. B. Lampen mit Schrauben,
 Lüftungsgittern, runden Linsen) und zusammengefasste Kleinteile werden für die Anzeige mit meshoptimizer vereinfacht: die Form bleibt
 (Abweichung höchstens 2 % der Modellgröße und höchstens SMP_DEV = 2 cm in echt, nachgemessen an allen Punkten – die Szene rechnet in Metern), Feinheiten fallen weg. Normalen werden
 mit Knickwinkel neu berechnet (Kanten bleiben scharf, Rundungen glatt). Die Originale bleiben unverändert – Antippen, Messen, Pläne,
 Export, Diagnose arbeiten weiter damit. Läuft schrittweise im Hintergrund (Zeitbudget je Schritt); danach wird die Darstellung
 einmal neu gebündelt. Detailstufe nach Bildschirmgröße (pxLod, bei jedem Bild): wäre die Abweichung eines Stücks auf dem Bildschirm
 größer als 1 Pixel (nah herangezoomt), wird dort das Original gezeichnet – aus der Nähe sieht man also immer volle Detailtreue,
 vereinfacht wird nur, was klein/weit weg ist. Abschaltbar im Menü „App“ (localStorage mvr-simp='0'). Ohne Bibliothek (offline, Datei fehlt) bleibt alles wie vorher. */
let SMC=new WeakMap(),SMCA=[];   // grobe Stufen für weit entfernte Stücke (siehe smcGet)
let SMPON=localStorage.getItem('mvr-simp')!=='0',SMP=new WeakMap(),SMPQ=[],SMPA=[],SMPT=0,SMPL=null;const SMP_MIN=3000,SMP_SUM=50000,SMP_DEV=0.02;   // Obergrenze der Abweichung in Metern (aus der Nähe zeigt pxLod ohnehin das Original)
function smpOk(o,g=o.geometry){const m=o.material;return!!(o.isMesh&&!o.isSkinnedMesh&&!o.isInstancedMesh&&!Array.isArray(m)&&g&&g.attributes.position&&!g.morphAttributes.position&&!(g.groups&&g.groups.length>1)&&!(m&&(m.map||m.vertexColors))&&g.drawRange.start===0&&g.drawRange.count===Infinity)}
function smpGet(o,n=1,g=o.geometry,s){if(!SMPON||!smpOk(o,g))return g;const e=SMP.get(g);if(e)return e===1?g:e;
 const tri=(g.index?g.index.count:g.attributes.position.count)/3;if(tri<400||(tri<SMP_MIN&&tri*n<SMP_SUM)){SMP.set(g,1);return g}
 if(!SMPQ.some(q=>q.g===g)){SMPQ.push({g,s:s||o.matrixWorld.getMaxScaleOnAxis()||1,w:tri});SMPW+=tri;smpRun()}return g}
function smpRun(){if(SMPT)return;SMPT=setTimeout(async()=>{leiOpt(true);
 try{if(!window.MeshoptSimplifier){SMPL=SMPL||lib(['libs/meshopt_simplifier.js','https://cdn.jsdelivr.net/npm/meshoptimizer@0.22.0/meshopt_simplifier.js','https://unpkg.com/meshoptimizer@0.22.0/meshopt_simplifier.js']);await SMPL}
  await MeshoptSimplifier.ready;MeshoptSimplifier.useExperimentalFeatures=true /* für „Prune“: winzige lose Teile in groben Stufen weglassen */}catch(e){console.warn('Vereinfachen nicht möglich:',e);SMPON=false;SMPQ=[];SMPT=0;smpProg();return}
 await smkLade(SMPQ.slice(0,64));   // schon früher gerechnete Modelle vom Gerät holen (04b)
 const t0=performance.now();while(SMPQ.length&&(SMPQ[0].k0||!SMKON)&&performance.now()-t0<100){const q=SMPQ.shift(),g=q.g;SMPWD+=q.w||0;if(q.c){smcMake(q);continue}let G=null;try{G=smkMake(g,q.s)}catch(e){console.warn('Vereinfachen:',e)}SMP.set(g,G||1);if(G)SMPA.push(G)}
 SMPT=0;if(SMPQ.length)smpRun();else{leiOpt(false);pxDirty()}smpProg()},OPTL===1?0:40)}
/* Grobe Stufen für gebündelte Stücke, die auf dem Bildschirm klein sind: 3 % und 10 % der Modellgröße (nachgemessen wie oben), dazu ein
 einfacher Quader für alles unter 3 Pixel. Gezeichnet werden sie nur, wenn die Abweichung unter 1 Pixel bleibt (pxLod). */
const SMC_LIM=[.03,.1],triOf=g=>(g.index?g.index.count:g.attributes.position?g.attributes.position.count:0)/3;
function smcGet(o,n,g,G){if(!SMPON||!smpOk(o,g)||SMP.get(g)===undefined)return null;const e=SMC.get(g);if(e)return e;const t=triOf(G);if(t<40||t*n<4000)return null;
 if(!SMPQ.some(q=>q.c===g)){SMPQ.push({g:G,c:g,s:o.matrixWorld.getMaxScaleOnAxis()||1,w:t*.7});SMPW+=t*.7;smpRun()}return null}
function smcMake(q){const L=[];let last=triOf(q.g);for(const lim of SMC_LIM){let G=null;try{G=smkMake(q.g,q.s,lim)}catch(e){console.warn('Grobe Stufe:',e)}if(G&&triOf(G)<last*.7){last=triOf(G);G.userData.dev+=q.g.userData.dev||0;G.userData.src=q.c;L.push(G);SMCA.push(G)}}
 const g=q.c;if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox,s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3()),B=new THREE.BoxGeometry(s.x,s.y,s.z);B.translate(c.x,c.y,c.z);SMCA.push(B);SMC.set(g,{L,B})}
function smpMake(g,sc,lim){const P=g.attributes.position,nv=P.count,ix=g.index,ni=ix?ix.count:nv;if(ni%3)return null;
 // Punkte an gleicher Stelle zusammenfassen – Modelle sind oft je Dreieck/Kante aufgetrennt, sonst ließe sich nichts vereinfachen
 const map=new Map(),rem=new Uint32Array(nv),pos=[];let k=0;
 for(let i=0;i<nv;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),key=x+','+y+','+z;let j=map.get(key);if(j===undefined){j=k++;map.set(key,j);pos.push(x,y,z)}rem[i]=j}
 const I=new Uint32Array(ni);for(let i=0;i<ni;i++)I[i]=rem[ix?ix.getX(i):i];
 const V=new Float32Array(pos);let lo=[1/0,1/0,1/0],hi=[-1/0,-1/0,-1/0];for(let i=0;i<V.length;i+=3)for(let a=0;a<3;a++){if(V[i+a]<lo[a])lo[a]=V[i+a];if(V[i+a]>hi[a])hi[a]=V[i+a]}
 const ext=Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])*(sc||1),DV=lim?lim*ext:SMP_DEV,err=lim||(ext>0?Math.min(0.02,SMP_DEV/ext):0.02);   // relativ zur Modellgröße
 // Die Fehlerangabe von meshoptimizer ist nur eine Schätzung – daher echte Abweichung an Stichproben nachmessen (smpDev)
 let S=null,n=0,dev=0;for(let a=0,e2=err;a<4;a++,e2/=2.5){const r=MeshoptSimplifier.simplify(I,V,3,lim?12:Math.max(1200,Math.floor(ni/3*0.08)*3),e2,lim?['Prune']:[]);S=r[0];n=S.length;
  if(!n||n>ni*0.7)return null;dev=smpDev(V,S,k,DV/(sc||1))*(sc||1);if(dev<=DV)break;S=null}
 if(!S)return null;
 if(!n||n>ni*0.7)return null;   // lohnt nicht
 // Flächennormalen, dann je Ecke nur die Nachbarflächen mitteln, die weniger als 35° abknicken
 const nt=n/3,FN=new Float32Array(n),cnt=new Uint32Array(k+1);
 for(let t=0;t<nt;t++){const a=S[t*3]*3,b=S[t*3+1]*3,c=S[t*3+2]*3,ux=V[b]-V[a],uy=V[b+1]-V[a+1],uz=V[b+2]-V[a+2],wx=V[c]-V[a],wy=V[c+1]-V[a+1],wz=V[c+2]-V[a+2];
  FN[t*3]=uy*wz-uz*wy;FN[t*3+1]=uz*wx-ux*wz;FN[t*3+2]=ux*wy-uy*wx;for(let c2=0;c2<3;c2++)cnt[S[t*3+c2]+1]++}
 for(let i=1;i<=k;i++)cnt[i]+=cnt[i-1];const adj=new Uint32Array(n),fill=cnt.slice(0,k);for(let t=0;t<nt;t++)for(let c2=0;c2<3;c2++)adj[fill[S[t*3+c2]]++]=t;
 const Pa=[],Na=[],Ix=new Uint32Array(n),vm=new Map(),len=t=>Math.hypot(FN[t*3],FN[t*3+1],FN[t*3+2])||1,CR=Math.cos(35*Math.PI/180);
 for(let t=0;t<nt;t++){const l=len(t),fx=FN[t*3]/l,fy=FN[t*3+1]/l,fz=FN[t*3+2]/l;
  for(let c2=0;c2<3;c2++){const v=S[t*3+c2];let sx=0,sy=0,sz=0;
   for(let q=cnt[v];q<cnt[v+1];q++){const u=adj[q],lu=len(u);if((FN[u*3]*fx+FN[u*3+1]*fy+FN[u*3+2]*fz)/lu>=CR){sx+=FN[u*3];sy+=FN[u*3+1];sz+=FN[u*3+2]}}
   const s=Math.hypot(sx,sy,sz)||1,x=sx/s,y=sy/s,z=sz/s,key=v+','+Math.round(x*500)+','+Math.round(y*500)+','+Math.round(z*500);let j=vm.get(key);if(j===undefined){j=Pa.length/3;vm.set(key,j);Pa.push(V[v*3],V[v*3+1],V[v*3+2]);Na.push(x,y,z)}Ix[t*3+c2]=j}}
 const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(new Float32Array(Pa),3));G.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(Na),3));G.setIndex(new THREE.BufferAttribute(Pa.length/3>65535?Ix:new Uint16Array(Ix),1));G.computeBoundingSphere();G.userData.smp=ni/3;G.userData.dev=Math.max(dev*1.25,0.0005);G.userData.src=g;G.userData.sc=sc||1;return G}   // mit Sicherheitszuschlag
/* Größter Abstand ALLER Original-Punkte zur nächsten Fläche der vereinfachten Fassung (Geometrie-Einheiten). Flächen liegen in einem
 Raster; je Punkt werden nur Flächen in den Nachbarzellen geprüft. Liegt keine Fläche näher als R, ist die Abweichung zu groß → Infinity. */
function smpDev(V,S,k,R){const nt=S.length/3,lo=[1/0,1/0,1/0],hi=[-1/0,-1/0,-1/0];
 for(let i=0;i<k*3;i+=3)for(let a=0;a<3;a++){const v=V[i+a];if(v<lo[a])lo[a]=v;if(v>hi[a])hi[a]=v}
 const ext=Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2],1e-9),h=Math.max(R,ext/64),N=[0,1,2].map(a=>Math.floor((hi[a]-lo[a])/h)+1),cell=(a,v)=>Math.min(N[a]-1,Math.max(0,Math.floor((v-lo[a])/h)));
 const grid=new Map();for(let t=0;t<nt;t++){const A=S[t*3]*3,B=S[t*3+1]*3,C=S[t*3+2]*3,c0=[],c1=[];
  for(let a=0;a<3;a++){c0[a]=cell(a,Math.min(V[A+a],V[B+a],V[C+a]));c1[a]=cell(a,Math.max(V[A+a],V[B+a],V[C+a]))}
  for(let x=c0[0];x<=c1[0];x++)for(let y=c0[1];y<=c1[1];y++)for(let z=c0[2];z<=c1[2];z++){const key=x+N[0]*(y+N[1]*z);let L=grid.get(key);if(!L)grid.set(key,L=[]);L.push(t)}}
 const T=new THREE.Triangle(),p=new THREE.Vector3(),q=new THREE.Vector3(),seen=new Int32Array(nt).fill(-1),r=Math.ceil(R/h),R2=R*R;let mx=0;
 for(let i=0;i<k;i++){p.set(V[i*3],V[i*3+1],V[i*3+2]);const cx=cell(0,p.x),cy=cell(1,p.y),cz=cell(2,p.z);let best=1/0;
  for(let x=Math.max(0,cx-r);x<=Math.min(N[0]-1,cx+r)&&best>mx;x++)for(let y=Math.max(0,cy-r);y<=Math.min(N[1]-1,cy+r)&&best>mx;y++)for(let z=Math.max(0,cz-r);z<=Math.min(N[2]-1,cz+r)&&best>mx;z++){
   const L=grid.get(x+N[0]*(y+N[1]*z));if(!L)continue;
   for(const t of L){if(seen[t]===i)continue;seen[t]=i;const A=S[t*3]*3,B=S[t*3+1]*3,C=S[t*3+2]*3;T.a.set(V[A],V[A+1],V[A+2]);T.b.set(V[B],V[B+1],V[B+2]);T.c.set(V[C],V[C+1],V[C+2]);
    T.closestPointToPoint(p,q);const d=q.distanceToSquared(p);if(d<best){best=d;if(d<=mx)break}}}
  if(best>R2)return Infinity;if(best>mx)mx=best}
 return Math.sqrt(mx)}
function smpClear(){SMPA.forEach(G=>G.dispose());SMPA=[];SMCA.forEach(G=>G.dispose());SMCA=[];SMC=new WeakMap();SMP=new WeakMap();SMPQ=[];smpProg()}
/* Anzeige „3D wird optimiert … x %“ (ab 3.16): solange Modelle im Hintergrund vereinfacht werden, unten eine kleine Leiste, die nichts blockiert.
 Fortschritt = erledigte / angemeldete Dreiecke. Kommen neue Aufträge hinzu (grobe Stufen), läuft die Zahl nie rückwärts. Erst nach kurzer
 Ruhe ausblenden, weil auf die Vereinfachung gleich die groben Stufen folgen. Kleine Mengen (< 0,4 s Arbeit) zeigen gar nichts an. */
/* Beim Öffnen gleich im Ladefenster fertig optimieren (4.2), damit der 3D-Reiter sofort flüssig ist – auch wenn gerade die Patch-Liste offen
 ist. OPTL: 0 = aus, 1 = Ladefenster wartet, 2 = „Schon öffnen“ gedrückt (Rest läuft wie bisher im Hintergrund weiter). OPTWAIT=false nur für Tests. */
let OPTL=0,OPTWAIT=true;
async function optWarte(sub){if(!OPTWAIT||!SMPON||!PXON||!R||!world)return;const x=$('#wpx'),t0=performance.now();OPTL=1;x.onclick=()=>{OPTL=2};let p=0;
 try{for(let r=0;r<5&&OPTL===1;r++){if(PXD)pxSync();if(!SMPQ.length&&!SMPT)break;const w0=r?SMPW-SMPQ.reduce((a,q)=>a+(q.w||0),0):0,a=r?70:0,b=r?99:70;   // 1. Runde Modelle, danach grobe Stufen
   while((SMPQ.length||SMPT)&&OPTL===1){p=Math.max(p,Math.min(b,a+(b-a)*(SMPWD-w0)/Math.max(SMPW-w0,1)));if(performance.now()-t0>300){x.hidden=false;wp('3D wird optimiert …',p,sub)}await new Promise(k=>setTimeout(k,50))}}}
 catch(e){console.warn('Optimieren beim Öffnen:',e)}finally{OPTL=0;x.hidden=true;smpProg()}}
let SMPW=0,SMPWD=0,SMPS=0,SMPH=0,SMPV=0;
function smpProg(){const b=$('#optb');if(!b)return;if(OPTL===1){clearTimeout(SMPH);b.hidden=true;return}const on=SMPQ.length>0&&SMPON;clearTimeout(SMPH);
 if(on){if(!SMPS)SMPS=performance.now();if(b.hidden&&performance.now()-SMPS<400){SMPH=setTimeout(smpProg,420);return}
  SMPV=Math.max(SMPV,Math.min(99,Math.round(100*SMPWD/Math.max(SMPW,1))));$('#optt').textContent='3D wird optimiert … '+SMPV+' %';$('#optp').style.width=Math.max(3,SMPV)+'%';b.hidden=false;return}
 SMPH=setTimeout(()=>{if(SMPQ.length&&SMPON)return;if(!b.hidden){$('#optp').style.width='100%';$('#optt').textContent='3D optimiert ✓';setTimeout(()=>{if(!SMPQ.length)b.hidden=true},700)}SMPW=SMPWD=SMPS=SMPV=0},b.hidden?0:900)}
function smpTxt(){if(typeof mRef==='function')mRef()}
let PXL=[],PXLOD=true,PXCUL=true;   // Stücke mit Stufen; PXLOD=false erzwingt die vereinfachte Fassung, PXCUL=false zeichnet auch außerhalb des Bildes (beides nur für Tests/Vergleichsbilder)
/* Beim Bewegen zu langsam (gemessene Bildzeit)? Dann stufenweise gröber: erlaubte Abweichung in Pixeln / Stücke unter so vielen Pixeln weglassen.
 Im Stillstand wird immer mit Stufe 0 (alles, genau) gezeichnet. Die gefundene Stufe gilt auch für die nächste Bewegung. */
const PXTOL=[1,1.5,2.5,4],PXDROP=[0,2,4,7];let pxQ=0,pxHold=false,pxMovT=0,pxRed=false,pxLast=0,pxDt=0,pxSum=0,pxCnt=0;
const pxMoving=()=>pxHold||performance.now()<pxMovT;
function pxMove(){pxMovT=performance.now()+220}
/* Bildzeit = längster Abstand zweier Schleifendurchläufe seit dem letzten gezeichneten Bild. Ruht der Finger oder bewegt er sich langsam,
 laufen die Durchläufe im Bildschirmtakt weiter (kurzer Abstand); nur eine überlastete Grafikeinheit macht sie lang. */
function pxLoop(){const t=performance.now();pxDt=Math.max(pxDt,t-pxLast);pxLast=t}
function pxTick(){const dt=pxDt;pxDt=0;if(!pxMoving()){pxSum=pxCnt=0;return}if(dt<4||dt>2000)return;
 pxSum+=dt;if(++pxCnt<6)return;const m=pxSum/pxCnt;pxSum=pxCnt=0;if(m>36&&pxQ<3)pxQ++;else if(m<19&&pxQ>0)pxQ--}
/* Je Stück: außerhalb des Bildes → weg; sonst die gröbste Stufe, deren Abweichung unter der erlaubten Pixelzahl bleibt (0 = Original).
 Die Listen für die Grafikeinheit werden nur neu geschrieben, wenn etwas fehlt/zu grob wäre oder sich das Einsparen lohnt (Rand als Reserve). */
const pxPl=new THREE.Frustum(),pxM1=new THREE.Matrix4(),pxP=new Float64Array(24);
function pxLod(){if(!PXL.length||!world)return;Cam.updateMatrixWorld();const c=Cam.getWorldPosition(new THREE.Vector3()).applyMatrix4(new THREE.Matrix4().copy(world.matrixWorld).invert()),
 k=R.domElement.height/(2*Math.tan(Cam.fov*Math.PI/360)),q=pxMoving()?pxQ:0,tol=PXTOL[q],drop=PXDROP[q],full=(dev,d)=>PXLOD&&dev*k/Math.max(d,1e-3)>tol;pxRed=q>0;
 pxPl.setFromProjectionMatrix(pxM1.multiplyMatrices(Cam.projectionMatrix,Cam.matrixWorldInverse).multiply(world.matrixWorld));pxPl.planes.forEach((p,i)=>{pxP[i*4]=p.normal.x;pxP[i*4+1]=p.normal.y;pxP[i*4+2]=p.normal.z;pxP[i*4+3]=p.constant});
 for(const e of PXL){if(!e.I){const g=full(e.dev,e.box.distanceToPoint(c))?e.g0:e.G;if(e.P.geometry!==g)e.P.geometry=g;continue}
  const{n,C,L,st,w}=e,nl=L.length;let must=false,waste=0,drawn=0;
  for(let i=0;i<n;i++){const j=i*5,x=C[j],y=C[j+1],z=C[j+2],r=C[j+3],dc=Math.hypot(x-c.x,y-c.y,z-c.z),d=Math.max(dc-r,1e-3);let s=1e9;
   if(PXCUL)for(let a=0;a<24;a+=4){const v=pxP[a]*x+pxP[a+1]*y+pxP[a+2]*z+pxP[a+3]+r;if(v<s)s=v}
   const px=2*r*k/Math.max(dc,1e-3);let l=0;if(s<0)l=s<-.12*dc-r*.5?9:8;else if(px<drop)l=9;   // 8 = knapp außerhalb (Reserve), 9 = weg
   else if(!PXLOD)l=e.s1;else for(let a=nl-1;a>0;a--){const t=L[a];if(t.box?d>r&&px<3:t.dev*C[j+4]*k/d<=tol){l=a;break}}
   w[i]=l;const o=st[i];if(o===255)must=true;else if(l<8&&o>l)must=true;else if(o<8){drawn+=L[o].t;if(o!==l)waste+=L[o].t-(l<8?L[l].t:0)}}
  if(!must&&waste<=e.w0+drawn*.25+300)continue;
  const N=e.N;N.fill(0);let res=0;
  for(let i=0;i<n;i++){let l=w[i];if(l===8){const j=i*5,d=Math.max(Math.hypot(C[j]-c.x,C[j+1]-c.y,C[j+2]-c.z)-C[j+3],1e-3);l=PXLOD?0:e.s1;if(PXLOD)for(let a=nl-1;a>0;a--)if(!L[a].box&&L[a].dev*C[j+4]*k/d<=tol){l=a;break}res+=L[l].t}st[i]=l;if(l<8)N[l]++}
  /* eigener Zeichenaufruf nur, wenn er sich lohnt – sonst mit der nächstfeineren benutzten Stufe zeichnen */
  if(PXLOD)for(let a=nl-1;a>0;a--){if(!N[a])continue;let b=a-1;while(b>=0&&!N[b])b--;if(b<0)break;const sv=(L[b].t-L[a].t)*N[a];if(sv<2500){for(let i=0;i<n;i++)if(st[i]===a)st[i]=b;N[b]+=N[a];N[a]=0;res+=sv}}
  e.w0=res;N.fill(0);for(let i=0;i<n;i++){const l=st[i];if(l>=8)continue;const a=L[l].m.instanceMatrix.array,o=16*N[l]++,s=i*16,A=e.A;for(let b=0;b<16;b++)a[o+b]=A[s+b]}
  for(let a=0;a<nl;a++){const m=L[a].m;m.count=N[a];m.visible=N[a]>0;if(N[a]){const t=m.instanceMatrix;t.clearUpdateRanges();t.addUpdateRange(0,N[a]*16);t.needsUpdate=true}}}}
/* ===== Schnelle 3D-Darstellung =====
 Die Originalnetze aus der MVR bleiben unverändert im Speicher – Antippen, Messen, Pläne, Traversen-Erkennung, Bereich usw. arbeiten weiter genau damit.
 Gezeichnet werden aber gebündelte Stellvertreter: gleiche Geometrie + gleiches Aussehen → ein InstancedMesh (ein Zeichenaufruf für alle),
 kleine Einzelteile je Aussehen und Layer → zusammengefasst. Jede Lage/Drehung wird 1:1 aus der Weltmatrix des Originals übernommen. */
let PXR=null,PXD=true,PXON=true,PXT=0,PXC={inst:new Map(),one:new Map(),mrg:new Map()},PXK=new WeakMap(),PXO=new WeakMap(),PXM=new Map();
const pxF=new THREE.Matrix4().makeScale(-1,1,1);
function pxDirty(){PXD=true;dirty=true}
function pxKey(m){if(!m)return'0';let k=PXK.get(m);if(k)return k;
 k=m.type+'|'+(m.color?m.color.getHex():'')+'|'+(m.emissive?m.emissive.getHex():'')+'|'+m.roughness+'|'+m.metalness+'|'+m.side+'|'+(m.vertexColors?1:0)+'|'+(m.flatShading?1:0)+'|'+(m.wireframe?1:0)+'|'+(m.map?m.map.uuid:'')+'|'+m.opacity+'|'+m.transparent;
 PXK.set(m,k);if(!PXM.has(k))PXM.set(k,m);return k}
function pxFree(p){const g0=p.userData.g0;if(g0)g0.dispose();if(p.geometry!==g0)p.geometry.dispose()}
function pxReset(){PXO=new WeakMap();PXK=new WeakMap();PXL=[];pxQ=0;if(PXR&&PXR.parent)PXR.parent.remove(PXR);PXC.inst.forEach(I=>I.dispose());PXC.mrg.forEach(L=>L.forEach(e=>e.parts.forEach(pxFree)));PXC={inst:new Map(),one:new Map(),mrg:new Map()};PXM=new Map();PXR=null;PXD=true;PXT=0}
const pxMergeable=o=>{if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||Array.isArray(o.material))return false;const g=o.geometry,m=o.material;
 return!!(g&&g.attributes.position&&g.attributes.normal&&!g.morphAttributes.position&&g.drawRange.start===0&&g.drawRange.count===Infinity&&!(m&&m.vertexColors))};
function pxMerge(list,inv){let nv=0,ni=0;for(const o of list){const g=o.geometry,n=g.attributes.position.count;nv+=n;ni+=g.index?g.index.count:n}
 const Pa=new Float32Array(nv*3),Na=new Float32Array(nv*3),Ia=nv>65535?new Uint32Array(ni):new Uint16Array(ni),M=new THREE.Matrix4(),NM=new THREE.Matrix3(),v=new THREE.Vector3();let vo=0,io=0;
 for(const o of list){const g=o.geometry,pa=g.attributes.position,na=g.attributes.normal,n=pa.count,ix=g.index;M.multiplyMatrices(inv,o.matrixWorld);NM.getNormalMatrix(M);const neg=M.determinant()<0;
  for(let i=0;i<n;i++){const j=(vo+i)*3;v.fromBufferAttribute(pa,i).applyMatrix4(M);Pa[j]=v.x;Pa[j+1]=v.y;Pa[j+2]=v.z;v.fromBufferAttribute(na,i).applyMatrix3(NM).normalize();Na[j]=v.x;Na[j+1]=v.y;Na[j+2]=v.z}
  const c=ix?ix.count:n;for(let i=0;i+2<c;i+=3){const a=ix?ix.getX(i):i,b=ix?ix.getX(i+1):i+1,d=ix?ix.getX(i+2):i+2;Ia[io++]=a+vo;if(neg){Ia[io++]=d+vo;Ia[io++]=b+vo}else{Ia[io++]=b+vo;Ia[io++]=d+vo}}vo+=n}
 const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(Pa,3));G.setAttribute('normal',new THREE.BufferAttribute(Na,3));G.setIndex(new THREE.BufferAttribute(Ia.subarray(0,io),1));G.computeBoundingSphere();return G}
function pxSync(){PXD=false;PXL=[];if(!world)return;if(!PXR){PXR=new THREE.Group();PXR.matrixAutoUpdate=false;PXR.name='pxr'}if(PXR.parent!==Sc)Sc.add(PXR);
 wUpd();const inv=new THREE.Matrix4().copy(world.matrixWorld).invert(),B=new Map(),M=new THREE.Matrix4(),used=new Set(),tc=g=>(g.index?g.index.count:g.attributes.position?g.attributes.position.count:0)/3;let tri=0;
 (function rec(o,ly){if(!o.visible)return;if(o.userData.layer!=null)ly=o.userData.layer;
  if((o.isMesh||o.isLine||o.isPoints)&&o.geometry){let e=PXO.get(o);const ma=o.material;
   if(!e||e.ma!==ma||e.g!==o.geometry){const mk=Array.isArray(ma)?ma.map(pxKey).join(','):pxKey(ma),neg=o.matrixWorld.determinant()<0;e={ma,g:o.geometry,mk,neg,k:(o.isMesh?'m':o.isLineSegments?'s':o.isLine?'l':'p')+o.geometry.uuid+'#'+mk+(neg?'-':'+')};PXO.set(o,e)}
   let b=B.get(e.k);if(!b)B.set(e.k,b={g:o.geometry,mk:e.mk,neg:e.neg,l:[],ly});b.l.push(o)}
  const c=o.children;for(let i=0;i<c.length;i++)rec(c[i],ly)})(world,'');
 const mats=b=>{const a=b.mk.split(',').map(k=>PXM.get(k));return a.length>1?a:a[0]},MG=new Map();
 B.forEach((b,k)=>{const o0=b.l[0],n=b.l.length,nv=o0.geometry.attributes.position?o0.geometry.attributes.position.count:0,mg=pxMergeable(o0)&&n*nv<=24000&&(n<=8||nv<=60),G=mg?o0.geometry:smpGet(o0,n);tri+=tc(G)*n;
  if(mg){for(const o of b.l){const mk=b.mk+'|'+b.ly;let g=MG.get(mk);if(!g)MG.set(mk,g={mk:b.mk,l:[]});g.l.push(o)}return}
  if(n>1&&o0.isMesh&&!o0.isSkinnedMesh){const mt=mats(b),lv=(sf,g)=>{let I=PXC.inst.get(k+sf);if(!I||I.userData.cap<n){if(I){PXR.remove(I);I.dispose()}I=new THREE.InstancedMesh(g,mt,n);I.instanceMatrix.setUsage(THREE.DynamicDrawUsage);I.userData.cap=n;I.frustumCulled=false;if(b.neg){I.matrixAutoUpdate=false;I.matrix.copy(pxF)}PXC.inst.set(k+sf,I);PXR.add(I)}
    I.material=mt;if(I.geometry!==g)I.geometry=g;I.count=0;I.visible=false;used.add(I);return I};
   const gs=b.g;if(!gs.boundingSphere)gs.computeBoundingSphere();const bs=gs.boundingSphere,A=new Float32Array(n*16),C=new Float32Array(n*5),v=new THREE.Vector3();let rm=0;
   for(let i=0;i<n;i++){M.multiplyMatrices(inv,b.l[i].matrixWorld);v.copy(bs.center).applyMatrix4(M);const sc=M.getMaxScaleOnAxis(),r=bs.radius*sc;C.set([v.x,v.y,v.z,r,sc],i*5);if(r>rm)rm=r;if(b.neg)M.premultiply(pxF);M.toArray(A,i*16)}
   const du=g=>(g.userData.dev||0)/(g.userData.sc||1),L=[{m:lv('',gs),t:tc(gs),dev:0}];let s1=0;if(G!==gs){L.push({m:lv('|1',G),t:tc(G),dev:du(G)});s1=1}
   const co=smcGet(o0,n,gs,G);if(co){co.L.forEach((g,i)=>L.push({m:lv('|g'+i,g),t:tc(g),dev:du(g)}));if(L[L.length-1].t>24)L.push({m:lv('|q',co.B),t:12,box:true})}
   PXL.push({I:L[s1].m,F:L[0].m,n,A,C,L,s1,r:rm,dev:s1?G.userData.dev||0:0,st:new Uint8Array(n).fill(255),w:new Uint8Array(n),N:new Uint32Array(L.length),w0:0});
   return}
  for(const o of b.l){let P=PXC.one.get(o.id);if(!P){P=new o.constructor(G,o.material);P.matrixAutoUpdate=false;PXC.one.set(o.id,P);PXR.add(P)}if(P.geometry!==G)P.geometry=G;P.material=o.material;P.matrix.multiplyMatrices(inv,o.matrixWorld);P.matrixWorldNeedsUpdate=true;P.visible=true;used.add(P);
   if(G!==o.geometry){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();PXL.push({P,G,g0:o.geometry,box:o.geometry.boundingBox.clone().applyMatrix4(P.matrix),dev:G.userData.dev||0})}}});
 MG.forEach((g,mk)=>{const parts=[];let cur=[],cv=0;for(const o of g.l){const n=o.geometry.attributes.position.count;if(cv+n>250000&&cur.length){parts.push(cur);cur=[];cv=0}cur.push(o);cv+=n}if(cur.length)parts.push(cur);
  const sig=g.l.map(o=>o.id).join(','),L=PXC.mrg.get(mk)||[];let e=L.find(x=>x.sig===sig);
  if(!e){e={sig,parts:parts.map(p=>{const m=new THREE.Mesh(pxMerge(p,inv),PXM.get(g.mk));m.userData.g0=m.geometry;m.matrixAutoUpdate=false;PXR.add(m);return m})};L.unshift(e);while(L.length>3){const x=L.pop();x.parts.forEach(p=>{PXR.remove(p);pxFree(p)})}PXC.mrg.set(mk,L)}
  else{L.splice(L.indexOf(e),1);L.unshift(e)}
  e.parts.forEach(p=>{p.material=PXM.get(g.mk);const g0=p.userData.g0,G=smpGet(p,1,g0,1);if(p.geometry!==G)p.geometry=G;p.visible=true;used.add(p);
   if(G!==g0){if(!g0.boundingBox)g0.computeBoundingBox();PXL.push({P:p,G,g0,box:g0.boundingBox,dev:G.userData.dev||0})}})});
 PXR.children.forEach(c=>{if(!used.has(c))c.visible=false});PXT=tri}
function pxDraw(){const W=world;let det=null;
 if(PXON&&W&&W.parent===Sc){try{if(PXD)pxSync();pxTick();pxLod();det=W}catch(e){console.error('Schnelle Darstellung aus:',e);PXON=false;if(PXR)PXR.visible=false}}
 if(det){Sc.remove(W);PXR.matrix.copy(W.matrixWorld);PXR.matrixWorldNeedsUpdate=true;PXR.visible=true}
 try{R.render(Sc,Cam)}finally{if(det)Sc.add(det)}}
/* Beim Drehen/Zoomen großer Szenen auf hochauflösenden Displays kurz mit einfacher Pixeldichte zeichnen – beim Loslassen wieder scharf */
let pxLoT=0,pxIsLo=false;const pxDpr=()=>Math.min(devicePixelRatio||1,2);
function pxLow(){clearTimeout(pxLoT);pxHold=true;pxSum=pxCnt=0;if(!pxIsLo&&PXT>1500000&&pxDpr()>1.2){pxIsLo=true;R.setPixelRatio(1);resize()}}
function pxHigh(){clearTimeout(pxLoT);pxHold=false;pxMove();if(pxIsLo)pxLoT=setTimeout(()=>{pxIsLo=false;R.setPixelRatio(pxDpr());resize()},180)}
/* Heranzoomen ohne Ende: kurz vor dem Drehpunkt springt dieser auf das, was dahinter in Blickrichtung liegt (die Kamera bleibt dabei stehen) –
 so geht es immer weiter, auch durch Teile hindurch. Die Schnittebene vorn wandert mit, damit nahe Teile nicht abgeschnitten werden. */
let ZM={t:.35,near:.1,last:0,ray:0};
function zmChange(){if(AR||!world)return;let d=Cam.position.distanceTo(Ctl.target);
 if(pxHold&&d<ZM.t&&d<ZM.last-1e-6){const dir=Cam.getWorldDirection(new THREE.Vector3()),now=performance.now();let h=0;
  if(now-ZM.ray>200){ZM.ray=now;const rc=new THREE.Raycaster(Cam.position.clone(),dir);for(const x of rc.intersectObject(world,true)){let v=true;for(let o=x.object;o;o=o.parent)if(!o.visible){v=false;break}if(v){h=x.distance;break}}}
  d=Math.max(ZM.t*1.5,h);Ctl.target.copy(Cam.position).addScaledVector(dir,d)}
 ZM.last=d;const n=Math.min(ZM.near,Math.max(d/50,.01));if(Math.abs(Cam.near-n)>n*.1){Cam.near=n;Cam.updateProjectionMatrix()}}
let pendFit=false,lastAll=false,curPre;
const wide=()=>matchMedia('(min-width:700px) and (min-height:500px)').matches;
function fit(all,pre){cancelAnimationFrame(fly);FLYZ=null;pxMovT=0;lastAll=!!all;curPre=pre;$('#pivr').hidden=true;wUpd();
 const P=[],BX=[],t=new THREE.Vector3(),seen=new Set(),
 add=B=>{BX.push(B.min.x,B.min.y,B.min.z,B.max.x,B.max.y,B.max.z)},
 meshes=(root,fn)=>{(function rec(o){if(!o.visible)return;if(o.isMesh&&o.geometry){const b=mBox(o);if(b)fn(o,b)}const c=o.children;for(let i=0;i<c.length;i++)rec(c[i])})(root)};
 if(all||!fx.length)meshes(world,(o,B)=>add(B));
 else{ // nur die Geräte; dazu Szenenteile (z. B. Traversen), die innerhalb des Geräte-Bereichs liegen – Böden/Hallen werden ignoriert
  fx.forEach(f=>sysOn(f)&&meshes(f.g,(o,B)=>{seen.add(o);add(B)}));
  const fb=new THREE.Box3();for(let i=0;i<BX.length;i+=6){fb.expandByPoint(t.set(BX[i],BX[i+1],BX[i+2]));fb.expandByPoint(t.set(BX[i+3],BX[i+4],BX[i+5]))}const E=fb.clone().expandByVector(fb.getSize(new THREE.Vector3()).multiplyScalar(.25)).expandByScalar(.5);
  meshes(world,(o,B)=>{if(!seen.has(o)&&E.containsBox(B))add(B)})}
 if(!BX.length){const w=worldBox();if(w.isEmpty())return;add(w)}
 /* Eckpunkte aller Quader; bei sehr vielen nur die äußeren behalten (Rahmen bleibt gleich, Rechnung viel schneller) */
 const nb=BX.length/6,cx=(i,k)=>BX[i*6+(k&1?3:0)],cy=(i,k)=>BX[i*6+1+(k&2?3:0)],cz=(i,k)=>BX[i*6+2+(k&4?3:0)];
 if(nb*8<=6000){for(let i=0;i<nb;i++)for(let k=0;k<8;k++)P.push(new THREE.Vector3(cx(i,k),cy(i,k),cz(i,k)))}
 else{const mn=[1/0,1/0,1/0],mx=[-1/0,-1/0,-1/0];for(let i=0;i<BX.length;i+=6)for(let a=0;a<3;a++){if(BX[i+a]<mn[a])mn[a]=BX[i+a];if(BX[i+3+a]>mx[a])mx[a]=BX[i+3+a]}
  const N=96,sc=[0,1,2].map(a=>N/((mx[a]-mn[a])||1)),q=(v,a)=>Math.min(N-1,Math.max(0,Math.floor((v-mn[a])*sc[a]))),V=new Float64Array(6*N*N),I=new Int32Array(6*N*N).fill(-1);
  const put=(s,c,v,id)=>{const j=s*N*N+c;if(I[j]<0||(s&1?v>V[j]:v<V[j])){V[j]=v;I[j]=id}};
  for(let i=0;i<nb;i++)for(let k=0;k<8;k++){const px=cx(i,k),py=cy(i,k),pz=cz(i,k),x=q(px,0),y=q(py,1),z=q(pz,2),id=i*8+k;put(0,y*N+z,px,id);put(1,y*N+z,px,id);put(2,x*N+z,py,id);put(3,x*N+z,py,id);put(4,x*N+y,pz,id);put(5,x*N+y,pz,id)}
  const ks=new Set();I.forEach(id=>{if(id>=0)ks.add(id)});ks.forEach(id=>{const i=id>>3,k=id&7;P.push(new THREE.Vector3(cx(i,k),cy(i,k),cz(i,k)))})}
 const bb=new THREE.Box3().setFromPoints(P),s=bb.getSize(new THREE.Vector3()),r=Math.max(s.length()/2,.5),c=bb.getCenter(new THREE.Vector3()),
 wb=worldBox(),rw=wb.isEmpty()?r:Math.max(wb.getSize(new THREE.Vector3()).length()/2,r);
 if(grid)Sc.remove(grid);
 const m=Math.max(s.x,s.y)*1.3,stp=m>200?10:m>40?5:m>12?2:1,sz=Math.max(10,Math.ceil(m/stp)*stp);
 grid=new THREE.GridHelper(sz,sz/stp,FARB().g1,FARB().g2);grid.userData.gp=[sz,sz/stp];grid.rotation.x=Math.PI/2;grid.position.set(c.x,c.y,Math.min(0,bb.min.z));Sc.add(grid);
 pendFit=!$('#view').clientWidth;resize();
 /* senkrecht nur die Höhe unterhalb der Knopfleiste nutzen (sonst verschwindet z. B. die Turmspitze hinter „Start/Vorne/…“) */
 voUpd();const vh=$('#view').clientHeight,tv=Math.tan(THREE.MathUtils.degToRad(Cam.fov/2))*(vh?Math.max(.5,1-voTop()/vh):1),th=Math.tan(THREE.MathUtils.degToRad(Cam.fov/2))*Cam.aspect,Z=new THREE.Vector3(0,0,1),
 frame=(az,el)=>{const fwd=new THREE.Vector3(-Math.cos(el)*Math.sin(az),Math.cos(el)*Math.cos(az),-Math.sin(el)),right=new THREE.Vector3().crossVectors(fwd,Z).normalize(),up=new THREE.Vector3().crossVectors(right,fwd);
  return{fwd,right,up,dist:cc=>P.reduce((q,p)=>{t.copy(p).sub(cc);return Math.max(q,Math.abs(t.dot(right))/th-t.dot(fwd),Math.abs(t.dot(up))/tv-t.dot(fwd))},0)*(TV?1.35:1.06)}};
 if(!pre&&TV)pre=trvBlick();   // einzelne Traverse: von der Seite und mit Luft rundherum
 let best=null;if(pre)best={f:frame(pre[0],pre[1])};else for(let k=0;k<8;k++){const f=frame(k*Math.PI/4,.66),d=f.dist(c);if(!best||d<best.d)best={f,d}}
 const{fwd,right,up,dist}=best.f;
 Cam.near=AR?r:r/200;Cam.far=Math.max(r*60,rw*30)*(AR?30:1);Cam.updateProjectionMatrix();Ctl.minDistance=.01;ZM={t:Math.min(.35,r/15),near:r/200,last:0,ray:0};Ctl.maxDistance=rw*15*(AR?40:1);
 for(let k=0;k<4;k++){const d=dist(c);Cam.position.copy(c).addScaledVector(fwd,-d);Cam.lookAt(c);Cam.updateMatrixWorld(true);
  let x0=9,x1=-9,y0=9,y1=-9;P.forEach(p=>{t.copy(p).project(Cam);x0=Math.min(x0,t.x);x1=Math.max(x1,t.x);y0=Math.min(y0,t.y);y1=Math.max(y1,t.y)});
  c.addScaledVector(right,(x0+x1)/2*d*th).addScaledVector(up,(y0+y1)/2*d*tv)}
 Cam.position.copy(c).addScaledVector(fwd,-dist(c));Ctl.target.copy(c);Cam.lookAt(c);Ctl.update();dirty=true}
let fly=0,FLYZ=null;   // FLYZ = Ziel der laufenden Fahrt
function flyTo(c,dist,ms,nd){cancelAnimationFrame(fly);const t0=performance.now(),a=Ctl.target.clone(),off=Cam.position.clone().sub(a),d0=off.length()||1,dir0=off.divideScalar(d0),d1=dist||d0,T=ms||700,q=nd?new THREE.Quaternion().setFromUnitVectors(dir0,nd):null,qi=new THREE.Quaternion(),dir=dir0.clone(),Z=FLYZ={d:d1,dir:(nd||dir0).clone()};setTimeout(()=>{if(FLYZ===Z)FLYZ=null},T+400);
 /* weich: zügig los, sanft abbremsen (für alle Kamerafahrten gleich) */
 const step=now=>{let k=Math.min(1,Math.max(0,(now-t0)/T));k=1-Math.pow(1-k,3.2);Ctl.target.lerpVectors(a,c,k);if(q)dir.copy(dir0).applyQuaternion(qi.set(0,0,0,1).slerp(q,k));Cam.position.copy(Ctl.target).addScaledVector(dir,d0+(d1-d0)*k);Cam.lookAt(Ctl.target);Ctl.update();dirty=true;if(k<1)pxMove();else{pxMovT=0;if(FLYZ===Z)FLYZ=null}if(k<1)fly=requestAnimationFrame(step)};
 fly=requestAnimationFrame(step)}
/* Drehpunkt: Doppeltippen auf Lampe, Traverse oder Objekt – die Ansicht dreht danach um diesen Punkt */
function setPivot(c){flyTo(c,0,380);if(pivM)Sc.remove(pivM);pivM=new THREE.Mesh(new THREE.SphereGeometry(Math.max(Cam.position.distanceTo(c)*.012,.02),16,12),new THREE.MeshBasicMaterial({color:FARB().ak,depthTest:false,transparent:true,opacity:.9}));pivM.renderOrder=99;pivM.position.copy(c);Sc.add(pivM);clearTimeout(setPivot.t);setPivot.t=setTimeout(()=>{if(pivM){Sc.remove(pivM);pivM=null;dirty=true}},1600);dirty=true;$('#pivr').hidden=false;toast('Drehpunkt gesetzt – ⟲ oben setzt ihn zurück.')}
$('#pivr').onclick=()=>{if(!world)return;wUpd();const b=new THREE.Box3();(lastAll?[world]:fx.filter(shown).map(f=>f.g)).forEach(g=>b.expandByObject(g));if(b.isEmpty())b.setFromObject(world);cancelAnimationFrame(fly);if(pivM){Sc.remove(pivM);pivM=null}
 /* Kamera bleibt exakt stehen: der Drehpunkt wandert nur auf der Blickachse zu der Stelle, die der Mitte des Rigs am nächsten liegt */
 if(!b.isEmpty()){const d=Ctl.target.clone().sub(Cam.position).normalize(),t=Math.max(b.getCenter(new THREE.Vector3()).sub(Cam.position).dot(d),(Ctl.minDistance||0)+.5,.5);Ctl.target.copy(Cam.position).addScaledVector(d,t);Ctl.update()}$('#pivr').hidden=true;dirty=true;toast('Drehpunkt zurückgesetzt – die Kamera bleibt, wo sie ist.')};
/* Kamerafahrt zu einer Lampe (Tabelle, Pfeile; neu ab 4.1):
   - Abstand so, dass die Nachbarn mit im Bild sind; beim Weiterschalten bleiben Abstand und Blickrichtung gleich – auch die, die man selbst eingestellt hat.
   - Gedreht wird nur, wenn die Lampe verdeckt ist oder man längs an der Traverse entlang schaut; dann die nächstliegende freie Richtung, bevorzugt quer zur Traverse.
   - Während einer laufenden Fahrt zählt deren Ziel, nicht die Stelle, an der die Kamera gerade vorbeikommt (schnelles Tippen). */
function sichtQuer(g){let a=0;try{const f=fx.find(f=>f.g===g),r=f&&trOf(f);if(r&&!r.g.vert){a=Math.atan2(r.g.d.y,r.g.d.x);if(Math.cos(a)<-1e-3)a+=Math.PI;return{a,ax:new THREE.Vector3(Math.cos(a),Math.sin(a),0)}}}catch(e){}return{a,ax:null}}
/* Schneller Verdeckungstest: je Modell einmal ein Suchbaum über seine Dreiecke (gilt für alle Lampen/Traversen mit demselben Modell). Nur für die Kamerafahrt – Messen und Antippen nutzen weiter den genauen Raycaster. */
const VBM=new WeakMap();
function vbMake(g){let V=VBM.get(g);if(V)return V;const P=g.attributes.position,X=g.index,n=Math.floor((X?X.count:P.count)/3),T=new Float32Array(n*9),C=new Float32Array(n*3),I=new Uint32Array(n);
 for(let k=0;k<n;k++){I[k]=k;for(let q=0;q<3;q++){const v=X?X.getX(k*3+q):k*3+q;T[k*9+q*3]=P.getX(v);T[k*9+q*3+1]=P.getY(v);T[k*9+q*3+2]=P.getZ(v)}for(let a=0;a<3;a++)C[k*3+a]=(T[k*9+a]+T[k*9+3+a]+T[k*9+6+a])/3}
 const B=[],K=[];   // Knoten: Quader (6 Zahlen), dazu [Anfang, Anzahl] bei Blättern bzw. [rechtes Kind, 0]
 const bau=(s,e)=>{const m=K.length/2;K.push(0,0);const b=[1/0,1/0,1/0,-1/0,-1/0,-1/0],c=[1/0,1/0,1/0,-1/0,-1/0,-1/0];
  for(let k=s;k<e;k++){const t=I[k]*9;for(let q=0;q<9;q++){const a=q%3,v=T[t+q];if(v<b[a])b[a]=v;if(v>b[a+3])b[a+3]=v}for(let a=0;a<3;a++){const v=C[I[k]*3+a];if(v<c[a])c[a]=v;if(v>c[a+3])c[a+3]=v}}
  B.push(...b);let a=0;for(let q=1;q<3;q++)if(c[q+3]-c[q]>c[a+3]-c[a])a=q;const h=(c[a]+c[a+3])/2;let r=s;if(e-s>6&&c[a+3]>c[a]){for(let k=s;k<e;k++)if(C[I[k]*3+a]<h){const x=I[k];I[k]=I[r];I[r++]=x}}
  if(r===s||r===e){K[m*2]=s;K[m*2+1]=e-s;return}bau(s,r);K[m*2]=K.length/2;bau(r,e)};
 if(n)bau(0,n);VBM.set(g,V={T,I,B:new Float32Array(B),K});return V}
/* nach dem Laden in kleinen Häppchen vorbereiten, damit der erste Klick auf eine Lampe nicht stockt; pausiert, solange bewegt oder gerechnet wird */
function vbVor(){clearTimeout(vbVor.t);const W=world,S=new Set();W.traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry.attributes.position&&!VBM.has(o.geometry))S.add(o.geometry)});const L=[...S],go=()=>{if(world!==W)return;if(!pxHold&&!busy&&!FLYZ){const t0=performance.now();while(L.length&&performance.now()-t0<6)vbMake(L.pop())}if(L.length)vbVor.t=setTimeout(go,25)};vbVor.t=setTimeout(go,400)}
/* trifft die Strecke o + s·d (0 < s < 1) irgendein Dreieck? */
function vbHit(V,o,d){const{T,I,B,K}=V;if(!K.length)return false;const S=[0],ox=o.x,oy=o.y,oz=o.z,dx=d.x,dy=d.y,dz=d.z,ix=1/(dx||1e-12),iy=1/(dy||1e-12),iz=1/(dz||1e-12);
 while(S.length){const m=S.pop(),b=m*6;let a=(B[b]-ox)*ix,z=(B[b+3]-ox)*ix,lo=Math.min(a,z),hi=Math.max(a,z);a=(B[b+1]-oy)*iy;z=(B[b+4]-oy)*iy;lo=Math.max(lo,Math.min(a,z));hi=Math.min(hi,Math.max(a,z));a=(B[b+2]-oz)*iz;z=(B[b+5]-oz)*iz;lo=Math.max(lo,Math.min(a,z),0);hi=Math.min(hi,Math.max(a,z),1);if(lo>hi+1e-7)continue;
  if(!K[m*2+1]){S.push(m+1,K[m*2]);continue}
  for(let k=K[m*2],e=k+K[m*2+1];k<e;k++){const t=I[k]*9,x=T[t],y=T[t+1],w=T[t+2],ax=T[t+3]-x,ay=T[t+4]-y,az=T[t+5]-w,cx=T[t+6]-x,cy=T[t+7]-y,cz=T[t+8]-w,px=dy*cz-dz*cy,py=dz*cx-dx*cz,pz=dx*cy-dy*cx,q=ax*px+ay*py+az*pz;if(Math.abs(q)<1e-14)continue;
   const f=1/q,sx=ox-x,sy=oy-y,sz=oz-w,u=f*(sx*px+sy*py+sz*pz);if(u<0||u>1)continue;const gx=sy*az-sz*ay,gy=sz*ax-sx*az,gz=sx*ay-sy*ax,v=f*(dx*gx+dy*gy+dz*gz);if(v<0||u+v>1)continue;const s=f*(cx*gx+cy*gy+cz*gz);if(s>0&&s<1)return true}}
 return false}
/* Anteil der Lampe (0…1), der aus Richtung v und Abstand d zu sehen ist: Mitte doppelt, sechs Punkte rundherum */
function sichtFrei(c,d,g,r){const M=[],own=new Set(),sph=new THREE.Sphere(c,d),bb=new THREE.Box3();g.traverse(o=>own.add(o));wUpd();
 world.traverse(o=>{if(!o.isMesh||own.has(o)||!o.geometry||!o.geometry.attributes.position)return;for(let p=o;p;p=p.parent)if(!p.visible)return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(o.geometry.boundingBox.isEmpty())return;bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);if(bb.intersectsSphere(sph))M.push({g:o.geometry,i:o.matrixWorld.clone().invert(),b:bb.clone()})});
 const o0=new THREE.Vector3(),e0=new THREE.Vector3(),u=new THREE.Vector3(),w=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),ray=new THREE.Ray(),h=new THREE.Vector3();
 return(v,dd=d)=>{if(!M.length)return 1;u.set(0,0,1).cross(v);if(u.lengthSq()<1e-6)u.set(1,0,0);u.normalize();w.crossVectors(v,u);let n=0;
  for(let k=-1;k<6;k++){o0.copy(c);if(k>=0)o0.addScaledVector(u,Math.cos(k*Math.PI/3)*r*.6).addScaledVector(w,Math.sin(k*Math.PI/3)*r*.6);e0.copy(c).addScaledVector(v,dd);h.subVectors(e0,o0).normalize();o0.addScaledVector(h,r);ray.set(o0,h);const l=o0.distanceTo(e0);let zu=false;
   for(const m of M){if(!m.b.containsPoint(o0)){const q=ray.intersectBox(m.b,a);if(!q||q.distanceTo(o0)>l)continue}a.copy(o0).applyMatrix4(m.i);b.copy(e0).applyMatrix4(m.i).sub(a);if(vbHit(vbMake(m.g),a,b)){zu=true;break}}
   if(!zu)n+=k<0?2:1}return n/8}}
let LFZ=null;   // kurz näher herangefahren, weil es sonst keine freie Sicht gab: danach gilt wieder der alte Abstand
function lampFahrt(g,c,r,neu){const dz=Math.max(r*9/Math.min(1,(Cam.aspect||1)*1.15),4.2,(Ctl.minDistance||0)*1.5),Z=FLYZ,cur=Z?Z.dir.clone():Cam.position.clone().sub(Ctl.target).normalize();let d0=Z?Z.d:Cam.position.distanceTo(Ctl.target);
 if(LFZ&&Math.abs(d0-LFZ.ist)<.02)d0=LFZ.soll;LFZ=null;const fern=neu||d0>dz*2.2||d0<dz*.3;let d=fern?dz:d0,dir=cur;
 try{const Q=sichtQuer(g),frei=sichtFrei(c,d,g,r),laengs=v=>Q.ax?Math.max(0,Math.abs(v.dot(Q.ax))-.75)*4:0,f0=frei(cur);
  if(f0<.7||laengs(cur)>0||(fern&&Math.abs(cur.z)>.93)){const K=[],t0=performance.now();
   for(const e of[.3,.05,.6,-.25,-.55,.95,1.35,-1])for(const da of[.25,-.25,0,.6,-.6,.95,-.95,1.35,-1.35])for(const h of[0,Math.PI]){const a=Q.a+da+h,v=new THREE.Vector3(Math.sin(a)*Math.cos(e),-Math.cos(a)*Math.cos(e),Math.sin(e));K.push({v,k:cur.angleTo(v)*(fern?.25:.6)+(h?.35:0)+Math.abs(e-.3)*.3+laengs(v)})}
   K.sort((a,b)=>a.k-b.k);let best={v:cur,w:laengs(cur)+(1-f0)*5,f:f0};
   for(const s of[1,.65,.42]){if(s<1&&best.f>=.6)break;for(const x of K){const k=x.k+(1-s)*1.5;if(k>=best.w||performance.now()-t0>45)break;const f=frei(x.v,d*s),w=k+(1-f)*5;if(w<best.w)best={v:x.v,w,f,s}}}
   dir=best.v;if(best.s<1){LFZ={soll:d,ist:d*best.s};d=LFZ.ist}}}catch(e){console.warn('Kamerafahrt:',e)}
 flyTo(c,d,fern?750:480,dir)}
/* Markierung der gewählten Lampe: Rahmen + halbdurchsichtiger Kasten, der beim Ankommen kurz aufleuchtet.
   zoom: true = heranfahren (Patch), 'nav' = Pfeile: beim ersten Schritt heranfahren, danach in gleichem Abstand und gleicher Richtung weiter (lampFahrt) */
function mark3d(g,focus,zoom){if(helper){Sc.remove(helper);helper.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});helper=null}cancelAnimationFrame(mark3d.a);
 if(g){g.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(g);if(b.isEmpty()){const p=new THREE.Vector3().setFromMatrixPosition(g.matrixWorld);b.set(p.clone().addScalar(-.15),p.clone().addScalar(.15))}
  const c=b.getCenter(new THREE.Vector3()),r=Math.max(b.getSize(new THREE.Vector3()).length()/2,.2);b.expandByScalar(.08);
  helper=new THREE.Group();const fr=new THREE.Box3Helper(b,FARB().ak);fr.material.depthTest=false;fr.material.transparent=true;fr.renderOrder=98;
  const s=b.getSize(new THREE.Vector3()),bx=new THREE.Mesh(new THREE.BoxGeometry(s.x,s.y,s.z),new THREE.MeshBasicMaterial({color:FARB().ak,transparent:true,opacity:.16,depthWrite:false}));bx.position.copy(c);bx.renderOrder=97;helper.add(bx,fr);Sc.add(helper);
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches){const t0=performance.now(),an=now=>{const k=Math.min(1,(now-t0)/700);bx.material.opacity=.16+.34*(1-k)*(1-k);bx.scale.setScalar(1+.12*(1-k)*(1-k));dirty=true;if(k<1)mark3d.a=requestAnimationFrame(an)};mark3d.a=requestAnimationFrame(an)}
  if(focus){if(zoom)lampFahrt(g,c,r,zoom===true);else flyTo(c,0,420)}}
 dirty=true}

