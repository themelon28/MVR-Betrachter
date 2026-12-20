// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// Hilfsfunktionen, ZIP/XML lesen, MVR- und GDTF-Dateien (Abschnitt 1)
'use strict';
/* Programmstart: Was beim Laden etwas anstößt (3D-Schleife, Startseite, Service Worker, Zeitgeber), wird mit beimStart() vorgemerkt
   und erst am Ende von 15-traversen-start.js ausgeführt, wenn ALLE Dateien geladen sind. Zwischen zwei Dateien darf der Browser
   schon Bilder zeichnen und Zeitgeber ausführen – Rückrufe, die Funktionen späterer Dateien brauchen, würden dort sonst scheitern. */
const STARTQ=[];function beimStart(f){STARTQ.push(f)}
const $=s=>document.querySelector(s),sleep=()=>new Promise(r=>setTimeout(r)),
esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),
nums=s=>(String(s||'').match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g)||[]).map(Number),
PX='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/* ===== 1. DATEIVERARBEITUNG: ZIP, XML, MVR, GDTF ===== */
/* Manche Programme speichern Dateinamen mit Umlauten als UTF-8, ohne das im ZIP zu kennzeichnen; fflate liest sie dann als Latin-1 („BÃ¼hne“ statt „Bühne“). Solche Namen zurückwandeln. */
const zipName=k=>{if(!/[\x80-\xff]/.test(k)||/[^\x00-\xff]/.test(k))return k;try{return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(k,c=>c.charCodeAt(0)))}catch(e){return k}};
function zipFix(z){for(const k of Object.keys(z)){const n=zipName(k);if(n!==k&&!(n in z)){z[n]=z[k];delete z[k]}}return z}
function unzip(b,w){try{return zipFix(fflate.unzipSync(b instanceof Uint8Array?b:new Uint8Array(b)))}catch(e){throw new Error(w+' ist kein lesbares ZIP-Archiv ('+(e.message||e)+').')}}
/* Entpacken im Hintergrund: große Einträge werden in Web Workern von fflate entpackt, die Oberfläche bleibt bedienbar.
 Absichtlich der Streaming-Leser mit AsyncUnzipInflate: der gibt nur den jeweiligen Eintrag an den Worker. (fflate.unzip würde
 Teilansichten schicken – der Browser kopiert dabei jedes Mal das GANZE Archiv mit; bei großen MVRs auf dem Handy zu viel Speicher.)
 Das Ergebnis wird mit dem Inhaltsverzeichnis (Namen + Größen) verglichen. Bei Abweichung, Fehler, fehlenden Workern oder
 Zeitüberschreitung wird wie bisher direkt (synchron) entpackt – das Ergebnis ist also immer dasselbe. */
let UZA=typeof Worker!=='undefined'&&typeof Blob!=='undefined';
function unzipBg(u8){return new Promise((res,rej)=>{const dir={},big={};let nb=0;
 // kleine Einträge direkt (schnell), große gut komprimierte (≥ 512 KB) im Hintergrund – nur dort lohnt der Worker
 const out=fflate.unzipSync(u8,{filter:x=>{dir[x.name]=x.originalSize;if(x.compression===8&&x.originalSize>=524288&&x.size<0.8*x.originalSize){big[x.name]=1;nb++;return false}return true}});
 if(!nb)return res(out);
 const names=Object.keys(dir);let left=nb,seen=0,done=false;
 const fin=e=>{if(done)return;done=true;clearTimeout(to);if(!e)for(const k of names)if(!out[k]||out[k].length!==dir[k]){e=new Error('Abweichung bei '+k);break}e?rej(e):res(out)},
  to=setTimeout(()=>fin(new Error('Zeitüberschreitung')),60000);
 try{const uz=new fflate.Unzip();uz.register(fflate.AsyncUnzipInflate);
  uz.onfile=x=>{if(!big[x.name])return;   // nicht gestartete Einträge überspringt fflate
   seen++;if(x.name in out&&out[x.name]!==undefined&&!big[x.name])return fin(new Error('doppelter Eintrag '+x.name));const P=[];let n=0;
   x.ondata=(e,d,last)=>{if(e)return fin(e);if(d&&d.length){P.push(d);n+=d.length}if(!last)return;let r=P[0]||new Uint8Array(0);   // eigener Speicherbereich wie bei unzipSync
    if(P.length>1||r.byteOffset||r.byteLength!==r.buffer.byteLength){r=new Uint8Array(n);let o=0;for(const p of P){r.set(p,o);o+=p.length}}out[x.name]=r;if(--left===0)fin()};x.start()};
  for(let o=0,C=262144;o<u8.length;o+=C)uz.push(u8.subarray(o,Math.min(o+C,u8.length)),o+C>=u8.length);   // in Stücken: sonst Stapelüberlauf bei vielen Einträgen
  if(seen!==nb)fin(new Error('Inhaltsverzeichnis passt nicht ('+seen+'/'+nb+')'))}catch(e){fin(e)}})}
async function unzipA(b,w){const u8=b instanceof Uint8Array?b:new Uint8Array(b);
 if(UZA&&u8.length>262144)try{return zipFix(await unzipBg(u8))}catch(e){console.warn('Entpacken im Hintergrund nicht möglich ('+(e&&e.message||e)+') – entpacke direkt.')}
 return unzip(u8,w)}
const lmap=z=>{const m={};for(const k in z)m[k.toLowerCase()]=k;return m},
pick=(z,L,n)=>z[n]||z[L[n.toLowerCase()]]||null,
kids=(e,t)=>e?[...e.children].filter(c=>c.tagName===t):[],kid=(e,t)=>kids(e,t)[0]||null,
txt=(e,t)=>{const k=kid(e,t);return k?k.textContent.trim():''};
/* In XML verbotene Steuerzeichen entfernen: grandMA3 hängt z. B. Null-Bytes ans Dateiende, daran scheitert sonst der ganze XML-Parser */
function parseXml(b,w){let s=new TextDecoder().decode(b);if(s.charCodeAt(0)===0xFEFF)s=s.slice(1);s=s.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'');const d=new DOMParser().parseFromString(s,'application/xml');if(d.getElementsByTagName('parsererror').length)throw new Error(w+': XML ist fehlerhaft.');return d}
/* MVR-Matrix {u}{v}{w}{o}: rechtshändig, Z oben, mm -> hier Meter. GDTF-Matrix: 4x4, Meter. */
function mvrMat(el){const m=new THREE.Matrix4(),k=kid(el,'Matrix'),n=k?nums(k.textContent):[];if(n.length<12)return m;
 m.makeBasis(new THREE.Vector3(n[0],n[1],n[2]),new THREE.Vector3(n[3],n[4],n[5]),new THREE.Vector3(n[6],n[7],n[8]));if(!(Math.abs(m.determinant())>1e-9))m.identity();return m.setPosition(n[9]/1000,n[10]/1000,n[11]/1000)}
function gmat(s){const m=new THREE.Matrix4(),n=nums(s);if(n.length<16)return m;m.set(...n);
 if(Math.abs(n[12])+Math.abs(n[13])+Math.abs(n[14])>1e-9&&Math.abs(n[3])+Math.abs(n[7])+Math.abs(n[11])<1e-9)m.transpose();if(!(Math.abs(m.determinant())>1e-9)){const e=m.elements,x=e[12]||0,y=e[13]||0,z=e[14]||0;m.identity().setPosition(x,y,z)}return m}
/* DMXAddress (GDTF-Typ): absolut (Ganzzahl) oder "Universum.Adresse" */
function addr(s){s=(s||'').trim();if(s.includes('.')){const[u,a]=s.split('.').map(Number);return u>0&&a>0?{u,a}:null}const n=Number(s);return n>0?{u:Math.floor((n-1)/512)+1,a:(n-1)%512+1}:null}
/* Kanalzahl eines Modus. Geräte mit mehreren Pixeln/Zellen beschreiben die Kanäle nur einmal und wiederholen sie über GeometryReference mit eigenem DMX-Versatz – der wird hier mitgerechnet. */
function chCount(m){let x=0,R=null;const refs=()=>{if(R)return R;R={};try{const G=m.ownerDocument.getElementsByTagName('Geometries')[0],top=m.getAttribute('Geometry');let root=G;if(G&&top)for(const e of G.getElementsByTagName('*'))if(e.getAttribute('Name')===top&&e.tagName!=='GeometryReference'){root=e;break}
   if(root)for(const r of root.getElementsByTagName('GeometryReference')){const g=r.getAttribute('Geometry');for(const b of r.getElementsByTagName('Break')){if((b.getAttribute('DMXBreak')||'1')!=='1')continue;const o=parseInt(b.getAttribute('DMXOffset'),10);if(o>0)(R[g]=R[g]||[]).push(o)}}}catch(e){}return R};
 for(const c of m.getElementsByTagName('DMXChannel')){const b=c.getAttribute('DMXBreak');if(b&&b!=='1')continue;let mo=0;for(const o of(c.getAttribute('Offset')||'').split(','))mo=Math.max(mo,parseInt(o,10)||0);if(!mo)continue;
  const L=refs()[c.getAttribute('Geometry')];if(L&&L.length)for(const o of L)x=Math.max(x,o+mo-1);else x=Math.max(x,mo)}
 return x||null}
const ph=d=>{const[l,w,h]=d.map(x=>x||.15),m=new THREE.Mesh(new THREE.BoxGeometry(l,w,h),new THREE.MeshBasicMaterial({color:0xff7a00,wireframe:true})),g=new THREE.Group();m.userData.ph=1;g.add(m);return g};
const prim=m=>{const t=m.getAttribute('PrimitiveType')||'Undefined',[l,w,h]=['Length','Width','Height'].map(a=>+m.getAttribute(a)||0);if(/^(Undefined|Pigtail)/.test(t)||!(l||w||h))return null;
 const g=new THREE.Group(),mat=new THREE.MeshStandardMaterial({color:0x8d96a1,roughness:.55,metalness:.15,side:THREE.DoubleSide}),
 add=(ge,x,y,z)=>{const me=new THREE.Mesh(ge,mat);me.position.set(x||0,y||0,z||0);me.userData.real=1;me.userData.prim=1;g.add(me)},cyl=(r,hh)=>{const c=new THREE.CylinderGeometry(r,r,hh,28);c.rotateX(Math.PI/2);return c};
 if(/^Sphere/.test(t))add(new THREE.SphereGeometry(.5,24,16));
 else if(/^(Cylinder|Conventional)/.test(t))add(cyl(.5,1));
 else if(/^Head/.test(t)){add(cyl(.5,.8),0,0,.1);add(cyl(.42,.2),0,0,-.4)}
 else if(/^Yoke/.test(t)){add(new THREE.BoxGeometry(1,.5,.16),0,0,.42);add(new THREE.BoxGeometry(.14,.5,1),-.43,0,0);add(new THREE.BoxGeometry(.14,.5,1),.43,0,0)}
 else add(new THREE.BoxGeometry(1,1,1)); /* Cube, Base, Scanner */
 g.scale.set(l||w||h,w||l||h,h||l||w);const o=new THREE.Group();o.add(g);return o}; /* GDTF-Grundformen (PrimitiveType) mit den Maßen aus der GDTF – wie von der GDTF vorgesehen, wenn keine Modelldatei angegeben ist */
let DIAG={};
let MGR,DRACO=null;
/* Eigene, von three.js unabhängige Leser für 3DS und GLB: liefern nur Dreiecksnetze (Positionen + Indizes), keine Texturen/Materialien. */
function read3ds(ab){const dv=new DataView(ab),parts=[],walk=(s,e,cb)=>{while(s+6<=e){const id=dv.getUint16(s,true),len=dv.getUint32(s+2,true);if(len<6)break;cb(id,s+6,Math.min(s+len,e));s+=len}};
 walk(0,ab.byteLength,(i0,s0,e0)=>{if(i0!==0x4D4D)return;walk(s0,e0,(i1,s1,e1)=>{if(i1!==0x3D3D)return;walk(s1,e1,(i2,s2,e2)=>{if(i2!==0x4000)return;let p=s2;while(p<e2&&dv.getUint8(p)!==0)p++;p++;
  walk(p,e2,(i3,s3,e3)=>{if(i3!==0x4100)return;let V=null,F=null;
   walk(s3,e3,(i4,s4,e4)=>{if(i4===0x4110){const n=Math.min(dv.getUint16(s4,true),Math.floor((e4-s4-2)/12));V=new Float32Array(n*3);for(let k=0;k<n*3;k++)V[k]=dv.getFloat32(s4+2+k*4,true)}
    else if(i4===0x4120){const n=Math.min(dv.getUint16(s4,true),Math.floor((e4-s4-2)/8));F=new Uint16Array(n*3);for(let k=0;k<n;k++)for(let q=0;q<3;q++)F[k*3+q]=dv.getUint16(s4+2+k*8+q*2,true)}});
   if(V&&V.length&&F&&F.length)parts.push({pos:V,idx:F})})})})});
 return parts}
function readGlb(ab){const dv=new DataView(ab);if(ab.byteLength<20||dv.getUint32(0,true)!==0x46546C67)throw new Error('keine GLB-Datei');let p=12,J=null,bin=null;
 while(p+8<=ab.byteLength){const l=dv.getUint32(p,true),t=dv.getUint32(p+4,true);if(t===0x4E4F534A)J=JSON.parse(new TextDecoder().decode(new Uint8Array(ab,p+8,l)));else if(t===0x004E4942&&!bin)bin=p+8;p+=8+l}
 if(!J||bin==null)throw new Error('GLB ohne Daten');if((J.extensionsRequired||[]).length)throw new Error('GLB benötigt '+J.extensionsRequired.join(', '));
 const G={5120:['getInt8',1,127],5121:['getUint8',1,255],5122:['getInt16',2,32767],5123:['getUint16',2,65535],5125:['getUint32',4,1],5126:['getFloat32',4,1]},NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4},
 acc=(i,T)=>{const a=J.accessors[i];if(!a||a.sparse||a.bufferView==null)throw new Error('GLB-Accessor nicht unterstützt');const bv=J.bufferViews[a.bufferView],g=G[a.componentType],n=NC[a.type];if(!bv||bv.buffer||!g||!n)throw new Error('GLB-Puffer nicht unterstützt');
  const st=bv.byteStride||g[1]*n,o=bin+(bv.byteOffset||0)+(a.byteOffset||0),out=new T(a.count*n),q=a.normalized&&T===Float32Array?1/g[2]:1;for(let k=0;k<a.count;k++)for(let c=0;c<n;c++)out[k*n+c]=dv[g[0]](o+k*st+c*g[1],true)*q;return out},
 mul=(a,b)=>{const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
 loc=nd=>{if(nd.matrix)return nd.matrix;const[tx,ty,tz]=nd.translation||[0,0,0],[x,y,z,w]=nd.rotation||[0,0,0,1],[sx,sy,sz]=nd.scale||[1,1,1];
  return[(1-2*(y*y+z*z))*sx,2*(x*y+z*w)*sx,2*(x*z-y*w)*sx,0,2*(x*y-z*w)*sy,(1-2*(x*x+z*z))*sy,2*(y*z+x*w)*sy,0,2*(x*z+y*w)*sz,2*(y*z-x*w)*sz,(1-2*(x*x+y*y))*sz,0,tx,ty,tz,1]},
 parts=[],nodes=J.nodes||[],visit=(i,M,dep)=>{const nd=nodes[i];if(!nd||dep>64)return;const W=mul(M,loc(nd));
  if(nd.mesh!=null&&J.meshes[nd.mesh])for(const pr of J.meshes[nd.mesh].primitives||[]){if(pr.extensions&&pr.extensions.KHR_draco_mesh_compression)throw new Error('GLB mit Draco-Kompression');if((pr.mode==null?4:pr.mode)!==4||!pr.attributes||pr.attributes.POSITION==null)continue;
   const s=acc(pr.attributes.POSITION,Float32Array),pos=new Float32Array(s.length);for(let k=0;k<s.length;k+=3){const x=s[k],y=s[k+1],z=s[k+2];pos[k]=W[0]*x+W[4]*y+W[8]*z+W[12];pos[k+1]=W[1]*x+W[5]*y+W[9]*z+W[13];pos[k+2]=W[2]*x+W[6]*y+W[10]*z+W[14]}
   parts.push({pos,idx:pr.indices!=null?acc(pr.indices,s.length/3>65535?Uint32Array:Uint16Array):null})}
  (nd.children||[]).forEach(c=>visit(c,W,dep+1))},kids=new Set();nodes.forEach(n=>(n.children||[]).forEach(c=>kids.add(c)));
 const sc=J.scenes&&J.scenes[J.scene||0],I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];(sc&&sc.nodes?sc.nodes:nodes.map((_,i)=>i).filter(i=>!kids.has(i))).forEach(i=>visit(i,I,0));
 return parts}
function mkMeshes(parts){const g=new THREE.Group();for(const p of parts){const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.BufferAttribute(p.pos,3));if(p.idx)ge.setIndex(new THREE.BufferAttribute(p.idx,1));ge.computeVertexNormals();g.add(new THREE.Mesh(ge,new THREE.MeshStandardMaterial({color:0x9aa3ad,roughness:.6,metalness:.1})))}return g}
async function parse3d(b,glb,D,gd){ /* GLB: Meter, Y oben -> Z oben. 3DS: MVR = mm; GDTF: Einheit (m oder mm) wird aus Modellgröße/Maßen erkannt */
 const ab=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);let o=null,er=null;
 const good=x=>{if(!x)return false;let n=0;x.traverse(y=>{if(y.isMesh)n++});if(!n)return false;x.updateMatrixWorld(true);const bx=new THREE.Box3().setFromObject(x);if(bx.isEmpty())return false;const q=bx.getSize(new THREE.Vector3()),m=Math.max(q.x,q.y,q.z);return isFinite(m)&&m>0},
 own=()=>{const pts=glb?readGlb(ab):read3ds(ab);if(!pts.length)throw new Error('Datei enthält keine Dreiecksnetze.');return mkMeshes(pts)},
 std=async()=>{if(!glb){MGR=MGR||new THREE.LoadingManager().setURLModifier(()=>PX);return new THREE.TDSLoader(MGR).parse(ab.slice(0),'')}
  const X='https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/',Y=X.replace('cdn.jsdelivr.net/npm','unpkg.com'),gl=async()=>{const ld=new THREE.GLTFLoader();if(DRACO)ld.setDRACOLoader(DRACO);if(window.MeshoptDecoder)ld.setMeshoptDecoder(window.MeshoptDecoder);return(await new Promise((ok,no)=>ld.parse(ab.slice(0),'',ok,no))).scene};
  try{return await gl()}catch(e){const m=String(e&&e.message||e); /* komprimierte GLB (Draco/Meshopt): Decoder erst bei Bedarf nachladen */
   /* zuerst die mitgelieferten Decoder (offline), nur wenn die fehlen aus dem Internet */
   if(/draco/i.test(m)&&!DRACO){DRACO=new THREE.DRACOLoader();DRACO.setDecoderPath('libs/draco/');DRACO.setDecoderConfig({type:'wasm'});return gl()}
   if(/meshopt/i.test(m)&&!window.MeshoptDecoder){await lib(['libs/meshopt_decoder.js',X+'libs/meshopt_decoder.js',Y+'libs/meshopt_decoder.js']);return gl()}throw e}};
 /* Reihenfolge: zuerst der eigene Leser (nur Geometrie, keine Texturen – unabhängig von den three.js-Loadern), dann der three.js-Loader als Rückfall */
 for(const f of[own,std]){try{const x=await f();if(good(x)){o=x;break}er=er||new Error('Modell ohne darstellbare Geometrie.')}catch(e){er=er||e}}
 if(!o)throw er||new Error('Modell nicht lesbar.');
 if(glb)o.rotation.x=Math.PI/2;
 else{const e=new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());o.scale.setScalar(gd&&!(D>.005)&&Math.max(e.x,e.y,e.z)<=3?1:.001)}
 let n=0;o.traverse(x=>{if(x.isMesh){n++;x.userData.real=1;x.visible=true;x.frustumCulled=false;if(!x.material)x.material=new THREE.MeshStandardMaterial({color:0x9aa3ad,roughness:.6,metalness:.1});for(const m of[].concat(x.material)){if(!m)continue;m.side=THREE.DoubleSide;m.transparent=false;m.opacity=1;m.depthWrite=true;m.visible=true;m.map=null}}});
 if(!n)throw new Error('Datei enthält keine Dreiecksnetze.');
 const w=new THREE.Group();w.add(o);
 if(D>.005){w.updateMatrixWorld(true);const s=new THREE.Box3().setFromObject(w).getSize(new THREE.Vector3()),d=Math.max(s.x,s.y,s.z);if(d>0)w.scale.setScalar(D/d)}
 if(gd){w.updateMatrixWorld(true);const s=new THREE.Box3().setFromObject(w).getSize(new THREE.Vector3()),M=Math.max(s.x,s.y,s.z);if(M>0&&M<.004)w.scale.multiplyScalar(1000);else if(M>25)w.scale.multiplyScalar(.001)} /* offensichtlich falsche Einheit (mm/m) korrigieren */ /* GDTF: auf Model-Maße (Meter) skalieren */
 return w}
const makeGdtf=(mz,ml)=>{const c={};return s=>c[s]||(c[s]=readGdtf(s,mz,ml))};
async function readGdtf(spec,mz,ml){
 const gb=x=>x.toLowerCase().replace(/^.*[\\/]/,'').replace(/\.gdtf$/,''),gk=Object.keys(ml).find(k=>/\.gdtf$/.test(k)&&gb(k)===gb(spec))||Object.keys(ml).find(k=>/\.gdtf$/.test(k)&&gb(k).replace(/^.*@/,'')===gb(spec).replace(/^.*@/,'')),b=pick(mz,ml,spec)||pick(mz,ml,spec+'.gdtf')||(gk?mz[ml[gk]]:null),W='GDTF „'+spec+'“';if(!b)throw new Error(W+' ist nicht im MVR-Archiv enthalten.');
 const z=await unzipA(b,W),L=lmap(z),d=pick(z,L,'description.xml');if(!d)throw new Error(W+': description.xml fehlt.');
 const ft=parseXml(d,W).getElementsByTagName('FixtureType')[0];if(!ft)throw new Error(W+': Knoten FixtureType fehlt.');
 const modes={},models={},top={},tc={},src={};
 for(const m of ft.getElementsByTagName('DMXMode'))modes[m.getAttribute('Name')]={geo:m.getAttribute('Geometry'),ch:chCount(m),m};
 for(const m of ft.getElementsByTagName('Model'))models[m.getAttribute('Name')]=m;
 const gc=kid(ft,'Geometries');if(gc)for(const c of gc.children){const n=c.getAttribute('Name');if(n)top[n]=c}
 async function tpl(mn){
  const fails=[],md=modes[mn],rn=md&&top[md.geo]?md.geo:Object.keys(top)[0];
  if(!md)fails.push('DMX-Modus „'+mn+'“ nicht im GDTF – erste Geometrie verwendet.');
  const base=k=>k.replace(/^.*[\\/]/,'').replace(/\.(3ds|glb)$/,'');
  async function load(f,D){let nm=f;try{nm=decodeURIComponent(f)}catch(e){}const lf=nm.toLowerCase().replace(/^.*[\\/]/,'').replace(/\.(3ds|glb)$/,''),w=k=>(k.endsWith('.glb')?0:2)+(/_(low|high)\//.test(k)?1:0),
   ks=Object.keys(L).filter(k=>/\.(3ds|glb)$/.test(k)&&base(k)===lf).sort((a,b)=>w(a)-w(b));
   if(!ks.length)throw new Error('keine .glb/.3ds-Datei „'+f+'“ im GDTF gefunden.');let er;
   for(const k of ks){try{return{o:await parse3d(z[L[k]],k.endsWith('.glb'),D,true),k}}catch(e){er=e}}throw er}
  /* je GDTF genau einmal laden (alle Modi, alle Geräte); Fehler werden gemerkt, aber kein Platzhalter zwischengespeichert */
  const get=n=>src[n]||(src[n]=(async()=>{const m=models[n];if(!m)return{err:'Model „'+n+'“ ist im GDTF nicht definiert.',dm:[0,0,0]};
   const f=m.getAttribute('File'),dm=['Length','Width','Height'].map(a=>+m.getAttribute(a)||0);
   const pt=m.getAttribute('PrimitiveType')||'Undefined',dg=t=>{(DIAG[spec]=DIAG[spec]||[]).push('Model „'+n+'“ · Datei „'+(f||'')+'“ · Typ '+pt+' · Maße '+dm.join('/')+' → '+t)},
   sz=o=>{o.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o);if(b.isEmpty())return'leer';const q=b.getSize(new THREE.Vector3());let c=0;o.traverse(x=>{if(x.isMesh)c++});return c+' Netze, '+[q.x,q.y,q.z].map(v=>v.toFixed(3)).join('×')+' m'};
   if(!f){const pm=prim(m);if(pm){dg('GDTF-Grundform, '+sz(pm));return{o:pm,dm}}dg('nichts darstellbar');return{err:'Model „'+n+'“ ('+pt+') hat keine Modelldatei in der GDTF.',dm}}
   try{const R=await load(f,Math.max(...dm));dg('geladen aus '+R.k+', '+sz(R.o));return{o:R.o,dm}}
   catch(e){const msg=e.message||String(e),pm=prim(m);if(pm){dg('FEHLER: '+msg+' → GDTF-Grundform gezeichnet');return{o:pm,dm,warn:'Model „'+n+'“: Datei nicht ladbar ('+msg+') – stattdessen GDTF-Grundform „'+pt+'“.'}}dg('FEHLER: '+msg);return{err:'Model „'+n+'“ nicht geladen: '+msg,dm}}})());
  async function model(n,allow){const r=await get(n);if(r.o){if(r.warn&&!fails.includes(r.warn))fails.push(r.warn);return r.o.clone(true)}if(!fails.includes(r.err))fails.push(r.err);return null}
  async function build(el,dep,beams){
   const g=new THREE.Group();g.matrixAutoUpdate=false;g.matrix.copy(gmat(el.getAttribute('Position')));let s=el;
   if(el.tagName==='GeometryReference'){s=top[el.getAttribute('Geometry')];if(!s||dep>16){fails.push('GeometryReference „'+el.getAttribute('Geometry')+'“ nicht auflösbar.');return g}}
   const mn=s.getAttribute('Model');if(mn&&(beams||s.tagName!=='Beam')){const o=await model(mn,/^(Geometry|Axis|Structure|Support)$/.test(s.tagName));if(o)g.add(o)}
   for(const c of s.children)if(c.hasAttribute('Name'))g.add(await build(c,dep+1,beams));return g}
  if(!top[rn])throw new Error(W+': Wurzelgeometrie „'+rn+'“ fehlt.');
  /* Modelle an Beam-Geometrien werden normalerweise nicht gezeichnet. Hätte das Gerät sonst gar nichts Sichtbares
     (z. B. grandMA3-„Generic“-Typen: LED-Kachel als Beam mit Quader-Modell), die Beam-Modelle doch zeichnen. */
  let G=await build(top[rn],0,false),any=false;G.traverse(x=>{if(x.isMesh)any=true});
  if(!any){const n=fails.length;const G2=await build(top[rn],0,true);let a2=false;G2.traverse(x=>{if(x.isMesh)a2=true});if(a2){G=G2;fails.splice(n)}}
  return{g:G,fails}}
 return{type:ft.getAttribute('Name')||spec,mfr:ft.getAttribute('Manufacturer')||'',modes,tpl:m=>tc[m]||(tc[m]=tpl(m))}}

