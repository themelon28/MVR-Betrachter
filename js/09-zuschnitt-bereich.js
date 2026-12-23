// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// MVR zuschneiden, Bereich ausschneiden
'use strict';
/* ===== MVR zuschneiden: neue MVR nur mit den gewählten Lampen (und optional der Szene der sichtbaren Layer) ===== */
function cropBytes(ids,keepGeo,area,ex){ex=ex||{};const kT=keepGeo===true||!!(keepGeo&&keepGeo.truss),kS=keepGeo===true||!!(keepGeo&&keepGeo.scene),isTr=el=>el.hasAttribute('data-t')?el.getAttribute('data-t')==='1':el.tagName==='Truss'||TRX.test(el.getAttribute('name')||''),trEls=[];world.traverse(o=>{const e=o.userData.el;if(!e||o.userData.fid!==undefined)return;if(o.userData.tr||o.userData.trA){trEls.push(e);e.setAttribute('data-t',o.userData.tr?'1':'0')}});writeEdits();const all=fx.filter(f=>f.el),keep=new Set(ids.map(i=>fx[i]));all.forEach(f=>{f.el.setAttribute('data-f','1');if(keep.has(f))f.el.setAttribute('data-k','1')});if(area)area.forEach(e=>e.setAttribute('data-g','1'));const XE=IMPSKIP.concat(ex.excl?[...ex.excl]:[]);XE.forEach(e=>e.setAttribute('data-x','1'));if(ex.clips)ex.clips.forEach((v,e)=>e.setAttribute('data-c',v.file));
 let doc;try{doc=mvrDoc.cloneNode(true);const U=ex.user||(udFind(mvrDoc)?udWrite:null);if(U)U(doc)}finally{all.forEach(f=>{f.el.removeAttribute('data-f');f.el.removeAttribute('data-k')});if(area)area.forEach(e=>e.removeAttribute('data-g'));XE.forEach(e=>e.removeAttribute('data-x'));if(ex.clips)ex.clips.forEach((v,e)=>e.removeAttribute('data-c'));trEls.forEach(e=>e.removeAttribute('data-t'))}
 let nf=0,ng=0,nt=0;const OBJ=/^(SceneObject|FocusPoint|Fixture|Support|Truss|VideoScreen|Projector)$/;
 /* nicht gewähltes Objekt, in dem Gewähltes steckt: nur seine Lage bleibt (als Gruppe), es selbst verschwindet */
 const gruppe=el=>{const g=doc.createElement('GroupObject');['name','uuid'].forEach(a=>{if(el.hasAttribute(a))g.setAttribute(a,el.getAttribute(a))});['Matrix','Classing','ChildList'].forEach(t=>{const k=kid(el,t);if(k)g.appendChild(k)});el.replaceWith(g)};
 const prune=(list,geo)=>{if(!list)return 0;let n=0;for(const el of[...list.children]){const t=el.tagName;
   if(t==='GroupObject'){const c=prune(kid(el,'ChildList'),geo);if(c)n+=c;else el.remove();continue}
   if(!OBJ.test(t))continue;const inner=prune(kid(el,'ChildList'),geo);
   if(el.hasAttribute('data-f')){if(el.hasAttribute('data-k')){nf++;n++}else if(inner){n+=inner;gruppe(el)}else el.remove()}
   else if(geo&&(isTr(el)?kT:kS)&&(!area||el.hasAttribute('data-g'))&&!el.hasAttribute('data-x')){isTr(el)?nt++:ng++;n++}else if(inner){n+=inner;gruppe(el)}else el.remove()}return n};
 for(const ly of[...doc.querySelectorAll('Scene > Layers > Layer')]){const nm=ly.getAttribute('name')||'(ohne Name)';if(!prune(kid(ly,'ChildList'),(kT||kS)&&(ex.alle||!FL.lay.has(nm))))ly.remove()}
 doc.querySelectorAll('[data-f]').forEach(e=>{e.removeAttribute('data-f');e.removeAttribute('data-k')});doc.querySelectorAll('[data-g]').forEach(e=>e.removeAttribute('data-g'));doc.querySelectorAll('[data-x]').forEach(e=>e.removeAttribute('data-x'));doc.querySelectorAll('[data-t]').forEach(e=>e.removeAttribute('data-t'));
 /* beschnittene Objekte: ihre Geometrie durch das neue, zugeschnittene Modell ersetzen */
 let nc=0;doc.querySelectorAll('[data-c]').forEach(e=>{const f=e.getAttribute('data-c');e.removeAttribute('data-c');nc++;const G=doc.createElement('Geometries'),g3=doc.createElement('Geometry3D'),m=doc.createElement('Matrix');g3.setAttribute('fileName',f);m.textContent='{1.000000,0.000000,0.000000}{0.000000,1.000000,0.000000}{0.000000,0.000000,1.000000}{0.000000,0.000000,0.000000}';g3.appendChild(m);G.appendChild(g3);
  const old=kids(e,'Geometries');if(old.length){e.replaceChild(G,old[0]);old.slice(1).forEach(x=>x.remove())}else e.appendChild(G);kids(e,'GDTFSpec').concat(kids(e,'GDTFMode')).forEach(x=>x.remove())});
 /* nicht mehr benutzte Symbol-Definitionen entfernen (damit auch deren Modelldateien wegfallen) */
 const sc=doc.getElementsByTagName('Scene')[0],defs=[...doc.getElementsByTagName('Symdef')],used=new Set(),take=root=>{for(const y of root.getElementsByTagName('Symbol')){const u=(y.getAttribute('symdef')||'').toLowerCase();if(u&&!used.has(u)){used.add(u);const d=defs.find(x=>(x.getAttribute('uuid')||'').toLowerCase()===u);if(d)take(d)}}};
 if(sc){const lyr=kid(sc,'Layers');if(lyr)take(lyr);defs.forEach(d=>{if(!used.has((d.getAttribute('uuid')||'').toLowerCase()))d.remove()})}
 if(!nf)throw new Error('Keine Lampe im Ausschnitt.');const bytes=packMvr(doc,true,ex.clips);return{bytes,nf,ng,nt,nc,layers:doc.querySelectorAll('Scene > Layers > Layer').length}}
function askName(title,def,hint){return new Promise(res=>{$('#nmh').textContent=hint==null?'Die Endung .mvr wird automatisch ergänzt.':hint;$('#nmt').textContent=title;$('#nmi').value=def;$('#nmd').hidden=false;setTimeout(()=>{try{$('#nmi').focus();$('#nmi').select()}catch(e){}},60);
 const done=v=>{$('#nmd').hidden=true;$('#nmok').onclick=$('#nmx').onclick=$('#nmi').onkeydown=null;res(v)};
 $('#nmok').onclick=()=>{const v=$('#nmi').value.trim();if(v)done(v);else $('#nmi').focus()};$('#nmx').onclick=()=>done(null);$('#nmi').onkeydown=e=>{if(e.key==='Enter')$('#nmok').click()}})}
let cropArea=null,cropObjs=[];
/* Szenen-Objekte, die für den Ausschnitt in Frage kommen (für die Einzelauswahl unter „Erweiterte Optionen“) */
function cropList(){const L=[],add=o=>{const el=o.userData.el;L.push({o,el,tr:!!o.userData.tr,name:el.getAttribute('name')||el.tagName,on:true})};
 if(cropArea)cropArea.objs.forEach(add);else world.traverse(o=>{if(!o.userData.el||o.userData.fid!==undefined)return;let vis=false;(function rec(x){if(vis||(x!==o&&(x.userData.fid!==undefined||x.userData.el)))return;if(x.isMesh&&x.visible)vis=true;x.children.forEach(rec)})(o);if(vis)add(o)});
 return L.sort((a,b)=>b.tr-a.tr||nat(a.name,b.name))}
function cropListUI(){$('#crlist').innerHTML=cropObjs.length?cropObjs.map((c,i)=>'<label><input type="checkbox" data-o="'+i+'"'+(c.on?' checked':'')+'><span>'+esc(c.name)+'</span><i>'+(c.tr?'Traverse':'Objekt')+'</i></label>').join(''):'<div class="empty">Keine Szenen-Objekte im Ausschnitt.</div>';
 for(const[id,tr]of[['#crtr',true],['#crsc',false]]){const g=cropObjs.filter(c=>c.tr===tr),n=g.filter(c=>c.on).length,b=$(id);if(g.length){b.checked=n>0;b.indeterminate=n>0&&n<g.length}}}
function openCrop(a){if(!fx.length)return;cropArea=a&&a.ids?a:null;const ar=!!cropArea,v=fx.filter(shown).length,m=[...msel].filter(i=>fx[i]).length;
 $('#crvis').textContent='Sichtbare Lampen (aktueller Filter): '+v+' von '+fx.length;$('#crsel').textContent='Ausgewählte Lampen (Mehrfachauswahl): '+m;
 document.querySelectorAll('#crd label.cm').forEach(l=>{l.hidden=ar});$('#crarea').hidden=!ar;if(ar)$('#crarea').textContent='Ausgeschnittener Bereich: '+cropArea.ids.length+' Lampen, '+cropArea.geo.size+' Szenen-Objekte';
 $('#crwhat').textContent=ar?'Aus dem Bereich zusätzlich:':'Aus den sichtbaren Layern zusätzlich:';
 const rs=document.querySelector('input[name=crm][value=sel]');rs.disabled=!m;document.querySelector('input[name=crm][value='+(m?'sel':'vis')+']').checked=true;
 $('#crtr').checked=$('#crsc').checked=true;$('#crtr').indeterminate=$('#crsc').indeterminate=false;$('#cradv').open=false;$('#crclip').checked=false;$('#crclipl').hidden=!ar;cropObjs=cropList();cropListUI();
 $('#crproj').hidden=!curFile;$('#crh').textContent=curFile?'Nach „Ins Projekt legen“ oder „Als Datei speichern“ wirst du nach dem Namen gefragt.':'Du wirst gleich nach dem Namen gefragt. Tipp: Öffnest du die MVR aus einem Projekt, kannst du Ausschnitte direkt dort ablegen.';$('#fld').hidden=true;$('#crd').hidden=false}
$('#crd').addEventListener('change',e=>{const c=e.target;if(c.id==='crtr'||c.id==='crsc'){cropObjs.forEach(o=>{if(o.tr===(c.id==='crtr'))o.on=c.checked});cropListUI()}else if(c.dataset.o!==undefined){cropObjs[+c.dataset.o].on=c.checked;cropListUI()}});
/* --- Objekte am Rechteck beschneiden: Dreiecke der Szenen-Objekte an den vier Seitenflächen des Sichtkegels kappen --- */
function clipPlanes(r){const cv=$('#c'),w=cv.clientWidth,h=cv.clientHeight;Cam.updateMatrixWorld(true);const E=Cam.position,U=(x,y)=>new THREE.Vector3(x/w*2-1,1-y/h*2,.5).unproject(Cam),C=[U(r[0],r[1]),U(r[2],r[1]),U(r[2],r[3]),U(r[0],r[3])],mid=U((r[0]+r[2])/2,(r[1]+r[3])/2).sub(E),P=[];
 for(let i=0;i<4;i++){const a=C[i].clone().sub(E),b=C[(i+1)%4].clone().sub(E),n=new THREE.Vector3().crossVectors(a,b).normalize();if(n.dot(mid)<0)n.negate();P.push([n.x,n.y,n.z,-(n.x*E.x+n.y*E.y+n.z*E.z)])}return P}
function clipObj(o,P){const out=[],v=new THREE.Vector3();
 (function rec(x){if(x!==o&&(x.userData.fid!==undefined||x.userData.el))return;
  if(x.isMesh&&x.visible&&x.geometry&&x.geometry.attributes.position){const pa=x.geometry.attributes.position,ix=x.geometry.index,n=ix?ix.count:pa.count,W=new Float32Array(pa.count*3);
   for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(x.matrixWorld);W[i*3]=v.x;W[i*3+1]=v.y;W[i*3+2]=v.z}
   for(let t=0;t+2<n;t+=3){let poly=[];for(let k=0;k<3;k++){const i=(ix?ix.getX(t+k):t+k)*3;poly.push([W[i],W[i+1],W[i+2]])}
    for(const p of P){if(!poly.length)break;const np=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=p[0]*a[0]+p[1]*a[1]+p[2]*a[2]+p[3],db=p[0]*b[0]+p[1]*b[1]+p[2]*b[2]+p[3];if(da>=0)np.push(a);if((da>=0)!==(db>=0)){const q=da/(da-db);np.push([a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q,a[2]+(b[2]-a[2])*q])}}poly=np}
    for(let i=1;i+1<poly.length;i++)out.push(poly[0],poly[i],poly[i+1])}}
  x.children.forEach(rec)})(o);return out}
/* GLB (glTF 2.0, Meter, Y oben) aus Dreiecken in Weltkoordinaten; inv = Welt -> Objektkoordinaten */
function makeGlb(tri,inv){const n=tri.length,pos=new Float32Array(n*3),nor=new Float32Array(n*3),v=new THREE.Vector3(),mn=[1e30,1e30,1e30],mx=[-1e30,-1e30,-1e30];
 for(let i=0;i<n;i++){v.set(tri[i][0],tri[i][1],tri[i][2]).applyMatrix4(inv);const q=[v.x,v.z,-v.y];for(let k=0;k<3;k++){const f=Math.fround(q[k]);pos[i*3+k]=f;if(f<mn[k])mn[k]=f;if(f>mx[k])mx[k]=f}}
 for(let i=0;i<n;i+=3){const a=i*3,ux=pos[a+3]-pos[a],uy=pos[a+4]-pos[a+1],uz=pos[a+5]-pos[a+2],wx=pos[a+6]-pos[a],wy=pos[a+7]-pos[a+1],wz=pos[a+8]-pos[a+2];let x=uy*wz-uz*wy,y=uz*wx-ux*wz,z=ux*wy-uy*wx;const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;if(!l||!isFinite(x)){x=0;y=1;z=0}for(let k=0;k<3;k++){nor[a+k*3]=x;nor[a+k*3+1]=y;nor[a+k*3+2]=z}}
 const bl=n*24;let js=JSON.stringify({asset:{version:'2.0',generator:'MVR-Betrachter'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1},mode:4}]}],
  accessors:[{bufferView:0,componentType:5126,count:n,type:'VEC3',min:mn,max:mx},{bufferView:1,componentType:5126,count:n,type:'VEC3'}],bufferViews:[{buffer:0,byteOffset:0,byteLength:n*12,target:34962},{buffer:0,byteOffset:n*12,byteLength:n*12,target:34962}],buffers:[{byteLength:bl}]});
 while(js.length%4)js+=' ';const jb=new TextEncoder().encode(js),out=new Uint8Array(12+8+jb.length+8+bl),dv=new DataView(out.buffer);
 dv.setUint32(0,0x46546C67,true);dv.setUint32(4,2,true);dv.setUint32(8,out.length,true);dv.setUint32(12,jb.length,true);dv.setUint32(16,0x4E4F534A,true);out.set(jb,20);
 const o=20+jb.length;dv.setUint32(o,bl,true);dv.setUint32(o+4,0x004E4942,true);out.set(new Uint8Array(pos.buffer),o+8);out.set(new Uint8Array(nor.buffer),o+8+n*12);return out}
async function doCrop(toProj){try{const ar=cropArea,mode=document.querySelector('input[name=crm]:checked').value,ids=(ar?ar.ids:mode==='sel'?[...msel]:fx.filter(shown).map(f=>f.i)).filter(i=>fx[i]);
  if(!ids.length){$('#crh').textContent='Keine Lampe im Ausschnitt.';return}
  const nm=await askName(toProj?'Wie soll die neue MVR im Projekt heißen?':'Wie soll die neue MVR-Datei heißen?',safeName(fileName||'MVR')+(ar?'_Bereich':'_Ausschnitt'));if(nm==null)return;
  const ex={excl:new Set(cropObjs.filter(c=>!c.on).map(c=>c.el)),clips:null},opt={truss:$('#crtr').checked||$('#crtr').indeterminate,scene:$('#crsc').checked||$('#crsc').indeterminate};
  if(ar&&ar.rect&&$('#crclip').checked){status('Beschneide Objekte …',40);await sleep();wUpd();const P=ar.planes,inv=new THREE.Matrix4();ex.clips=new Map();
   for(const c of cropObjs){if(!c.on||!(c.tr?opt.truss:opt.scene))continue;const tri=clipObj(c.o,P);if(!tri.length){ex.excl.add(c.el);continue}inv.copy(c.o.matrixWorld).invert();ex.clips.set(c.el,{file:'clip_'+uid()+'.glb',bytes:makeGlb(tri,inv)})}}
  const zp=toProj&&curFile?await projFor():null,r=cropBytes(ids,opt,ar?ar.geo:null,ex),name=await freiName(safeName(nm)+'.mvr',zp),info=r.nf+' Lampen, '+r.nt+' Traversen, '+r.ng+' Szenen-Objekte'+(r.nc?' ('+r.nc+' beschnitten)':'')+', '+r.layers+' Layer, '+(r.bytes.length/1048576).toFixed(1)+' MB';if(name!==fileName)merkMit(name);
  if(zp){await fAdd(zp,name,r.bytes.buffer);toast('Ausschnitt „'+name+'“ liegt im Projekt ('+info+').')}else{await saveBlob(new Blob([r.bytes],{type:'application/octet-stream'}),name);toast('Ausschnitt „'+name+'“ gespeichert ('+info+').')}
  $('#crd').hidden=true;if(ar)areaEnd()}catch(e){$('#crh').textContent='Zuschneiden fehlgeschlagen: '+(e.message||e)}}
$('#mcrop').onclick=$('#flcrop').onclick=openCrop;$('#crx').onclick=()=>{$('#crd').hidden=true};$('#crproj').onclick=()=>doCrop(true);$('#crfile').onclick=()=>doCrop(false);
/* ===== Bereich ausschneiden: Rechteck im 3D-Bild aufziehen, anpassen, Vorschau ansehen, dann bestätigen ===== */
let AR=null,arT=0,arCtl=false,arMode='crop';
function areaPick(x0,y0,x1,y1){const cv=$('#c'),w=cv.clientWidth,h=cv.clientHeight,v=new THREE.Vector3(),bb=new THREE.Box3(),tb=new THREE.Box3();wUpd();Cam.updateMatrixWorld(true);
 const scr=p=>{v.copy(p).project(Cam);return v.z>-1&&v.z<1?[(v.x+1)/2*w,(1-v.y)/2*h]:null},ids=[],geo=new Set(),objs=[];
 fx.forEach(f=>{if(!shown(f))return;bb.setFromObject(f.g);const q=scr(bb.isEmpty()?new THREE.Vector3().setFromMatrixPosition(f.g.matrixWorld):bb.getCenter(new THREE.Vector3()));if(q&&q[0]>=x0&&q[0]<=x1&&q[1]>=y0&&q[1]<=y1)ids.push(f.i)});
 /* Szenen-Objekte (Traversen …): zählen, sobald ihr Umriss das Rechteck berührt */
 world.traverse(o=>{if(!o.userData.el||o.userData.fid!==undefined)return;bb.makeEmpty();(function rec(x){if(x!==o&&(x.userData.fid!==undefined||x.userData.el))return;if(x.isMesh&&x.visible&&x.geometry){if(!x.geometry.boundingBox)x.geometry.computeBoundingBox();if(!x.geometry.boundingBox.isEmpty())bb.union(tb.copy(x.geometry.boundingBox).applyMatrix4(x.matrixWorld))}x.children.forEach(rec)})(o);if(bb.isEmpty())return;
  let a=1e9,b=1e9,c=-1e9,d=-1e9,n=0;for(let i=0;i<8;i++){const q=scr(new THREE.Vector3(i&1?bb.max.x:bb.min.x,i&2?bb.max.y:bb.min.y,i&4?bb.max.z:bb.min.z));if(!q)continue;n++;a=Math.min(a,q[0]);b=Math.min(b,q[1]);c=Math.max(c,q[0]);d=Math.max(d,q[1])}
  if(n&&a<=x1&&c>=x0&&b<=y1&&d>=y0){geo.add(o.userData.el);objs.push(o)}});
 return{ids,geo,objs}}
function areaStart(mode){if(!fx.length||!R)return;arMode=mode==='plan'?'plan':'crop';if(mx()&&mx()!=='view')applyMax('view');setTab('view3d');closePanel();AR={r:null,prev:false,pick:null,cam:null,w:null,fol:false};document.body.classList.add('area');areaLens(true);$('#bx').className='';$('#bx').hidden=false;areaUpd();
 if(!arCtl){arCtl=true;Ctl.addEventListener('change',()=>{if(!AR)return;const d=Cam.position.distanceTo(Ctl.target);if(Math.abs(Cam.near-d*.5)>d*.05){Cam.near=Math.max(d*.5,.05);Cam.far=Math.max(Cam.far,d*3);Cam.updateProjectionMatrix()}if(AR.r&&!AR.prev){areaFollow();areaSched()}})}}
function areaLens(on){const off=Cam.position.clone().sub(Ctl.target),d=off.length()||1,f0=Cam.fov,f1=on?3:45,k=Math.tan(f0*Math.PI/360)/Math.tan(f1*Math.PI/360);cancelAnimationFrame(fly);
 Cam.fov=f1;if(on){Ctl.maxDistance=Math.max(Ctl.maxDistance,1)*40;Cam.far*=30}else{Ctl.maxDistance/=40;Cam.far/=30}Cam.position.copy(Ctl.target).addScaledVector(off,k);Cam.near=on?Math.max(d*k*.5,.05):Math.max(d*k/400,.01);Cam.updateProjectionMatrix();Cam.lookAt(Ctl.target);Ctl.update();dirty=true}
function areaEnd(){if(!AR)return;if(AR.prev)areaPrev(false);AR=null;document.body.classList.remove('area');areaLens(false);$('#bx').hidden=true;markSel()}
function areaW(x,y){const cv=$('#c'),n=Cam.getWorldDirection(new THREE.Vector3()),v=new THREE.Vector3(x/cv.clientWidth*2-1,1-y/cv.clientHeight*2,.5).unproject(Cam).sub(Cam.position),t=Ctl.target.clone().sub(Cam.position).dot(n)/(v.dot(n)||1e-9);return v.multiplyScalar(t).add(Cam.position)}
function areaAnchor(){const r=AR.r;Cam.updateMatrixWorld(true);AR.w=r?{a:areaW(r[0],r[1]),b:areaW(r[2],r[3]),n:Cam.getWorldDirection(new THREE.Vector3())}:null}
/* Kamera wurde verschoben/gezoomt: Rechteck bleibt auf demselben Ausschnitt der Szene. Nach dem Drehen gilt wieder die Bildschirmlage. */
function areaFollow(){if(!AR||!AR.r||!AR.w)return;Cam.updateMatrixWorld(true);const n=Cam.getWorldDirection(new THREE.Vector3());if(n.dot(AR.w.n)<.9999995){areaAnchor();return}
 const cv=$('#c'),w=cv.clientWidth,h=cv.clientHeight,p=AR.w.a.clone().project(Cam),q=AR.w.b.clone().project(Cam),x0=(p.x+1)/2*w,y0=(1-p.y)/2*h,x1=(q.x+1)/2*w,y1=(1-q.y)/2*h;
 if(![x0,y0,x1,y1].every(isFinite))return;AR.r=[Math.min(x0,x1),Math.min(y0,y1),Math.max(x0,x1),Math.max(y0,y1)];AR.fol=true}
/* Ansicht im Rechteck-Modus bewegen: dx/dy in Pixeln verschieben, um Faktor k um den Punkt (cx,cy) zoomen */
function areaMove(dx,dy,k,cx,cy){const cv=$('#c'),H=cv.clientHeight,W=cv.clientWidth,off=Cam.position.clone().sub(Ctl.target),D=off.length()||1,e=Cam.matrixWorld.elements,rt=new THREE.Vector3(e[0],e[1],e[2]).normalize(),up=new THREE.Vector3(e[4],e[5],e[6]).normalize();
 let s=2*D*Math.tan(Cam.fov*Math.PI/360)/H;const sh=new THREE.Vector3().addScaledVector(rt,-dx*s).addScaledVector(up,dy*s);
 if(k&&k!==1){const D1=Math.max(Ctl.minDistance||.01,Math.min(Ctl.maxDistance||1e9,D*k));k=D1/D;sh.addScaledVector(rt,(cx-W/2)*s*(1-k)).addScaledVector(up,-(cy-H/2)*s*(1-k));off.multiplyScalar(k)}
 cancelAnimationFrame(fly);Ctl.target.add(sh);Cam.position.copy(Ctl.target).add(off);Cam.lookAt(Ctl.target);Cam.updateMatrixWorld(true);Ctl.update();const d=off.length();Cam.near=Math.max(d*.5,.05);Cam.far=Math.max(Cam.far,d*3);Cam.updateProjectionMatrix();areaFollow();areaSched();dirty=true}
function areaSched(){cancelAnimationFrame(arT);arT=requestAnimationFrame(areaUpd)}
function areaUpd(){if(!AR||AR.prev)return;const r=AR.r,b=$('#bxr');if(!r){b.hidden=true;AR.pick=null}else{b.hidden=false;b.style.left=r[0]+'px';b.style.top=r[1]+'px';b.style.width=(r[2]-r[0])+'px';b.style.height=(r[3]-r[1])+'px';if(AR.fol)AR.fol=false;else areaAnchor();AR.pick=areaPick(r[0],r[1],r[2],r[3])}
 areaUI();markSel(AR.pick?AR.pick.ids:[])}
function areaUI(){const p=AR.pick,n=p?p.ids.length:0,g=p?p.geo.size:0,pl=arMode==='plan',mv='Ecken oder Kanten ziehen zum Anpassen, in der Mitte verschieben. Daneben ziehen verschiebt die Ansicht, zwei Finger oder Mausrad zoomen.';
 $('#bxi').textContent=AR.prev?'Vorschau: '+n+' Lampen und '+g+' Szenen-Objekte kommen in die neue MVR. Du kannst die Ansicht drehen.':!AR.r?(pl?'Zieh ein Rechteck über die Lampen, die in den Plan sollen.':'Zieh ein Rechteck über den Bereich, der in die neue MVR soll.'):n?(pl?n+' Lampe'+(n===1?'':'n')+' im Rechteck für den Plan. ':n+' Lampen und '+g+' Szenen-Objekte im Rechteck. ')+mv:'Keine Lampe im Rechteck – verschieben oder größer ziehen.';
 $('#bxp').disabled=$('#bxok').disabled=$('#bxpl').disabled=$('#bxpv').disabled=!n;$('#bxp').hidden=$('#bxok').hidden=pl;$('#bxpv').hidden=!pl;$('#bxpl').textContent=pl?'Plan erstellen …':'Plan …';$('#bxpl').classList.toggle('ghost',!pl);$('#bxp').textContent=AR.prev?'Zurück zum Rechteck':'Vorschau';$('#bxm').hidden=AR.prev;$('#bxm').textContent=$('#bx').classList.contains('pass')?'Rechteck bearbeiten':'Ansicht bewegen'}
function areaPrev(on){if(!AR||!AR.pick)return;const bx=$('#bx');pxDirty();
 if(on){AR.prev=true;AR.cam=[Cam.position.clone(),Ctl.target.clone(),lastAll,curPre];const ids=new Set(AR.pick.ids);fx.forEach(f=>{f.g.visible=ids.has(f.i)});for(const n in SM)SM[n].forEach(m=>{m.visible=false});
  AR.pick.objs.forEach(o=>(function rec(x){if(x!==o&&(x.userData.fid!==undefined||x.userData.el))return;if(x.isMesh)x.visible=true;x.children.forEach(rec)})(o));
  bx.classList.add('pass','prev');markSel([]);fit(false,null)}
 else{AR.prev=false;fx.forEach(f=>{f.g.visible=shownB(f)});for(const n in SM){const v=!FL.lay.has(n);SM[n].forEach(m=>{m.visible=v})}bx.classList.remove('pass','prev');
  cancelAnimationFrame(fly);Cam.position.copy(AR.cam[0]);Ctl.target.copy(AR.cam[1]);lastAll=AR.cam[2];curPre=AR.cam[3];Cam.lookAt(Ctl.target);Ctl.update();areaUpd()}
 areaUI();dirty=true}
(()=>{const bx=$('#bx'),cl=(v,a,b)=>Math.max(a,Math.min(b,v));let d=null;const pts=new Map(),pin=()=>{const a=[...pts.values()],r=bx.getBoundingClientRect();return{l:Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])||1,x:(a[0][0]+a[1][0])/2-r.left,y:(a[0][1]+a[1][1])/2-r.top}};
 const P=e=>{const r=bx.getBoundingClientRect();return[cl(e.clientX-r.left,0,r.width),cl(e.clientY-r.top,0,r.height),r.width,r.height]};
 bx.addEventListener('pointerdown',e=>{if(!AR||AR.prev||e.target.closest('#bxh'))return;const p=P(e),h=e.target.dataset?e.target.dataset.h:null,r=AR.r;pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size===2){if(d&&d.m==='new')AR.r=null;else if(d&&d.r)AR.r=d.r;d={m:'pin',q:pin()};areaSched()}else if(pts.size>2)return;
  else if(h&&r)d={m:'h',h,r:r.slice(),p};else if(r&&p[0]>=r[0]&&p[0]<=r[2]&&p[1]>=r[1]&&p[1]<=r[3])d={m:'mv',r:r.slice(),p};else if(r)d={m:'pan',c:[e.clientX,e.clientY]};else d={m:'new',p}
  try{bx.setPointerCapture(e.pointerId)}catch(x){}e.preventDefault()});
 bx.addEventListener('pointermove',e=>{if(!d||!AR)return;if(pts.has(e.pointerId))pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(d.m==='pan'){areaMove(e.clientX-d.c[0],e.clientY-d.c[1]);d.c=[e.clientX,e.clientY];return}
  if(d.m==='pin'){if(pts.size<2)return;const q=pin();areaMove(q.x-d.q.x,q.y-d.q.y,d.q.l/q.l,q.x,q.y);d.q=q;return}
  const p=P(e),dx=p[0]-d.p[0],dy=p[1]-d.p[1],W=p[2],H=p[3];let r;
  if(d.m==='new'){r=[Math.min(d.p[0],p[0]),Math.min(d.p[1],p[1]),Math.max(d.p[0],p[0]),Math.max(d.p[1],p[1])];if(r[2]-r[0]<6&&r[3]-r[1]<6)return}
  else if(d.m==='mv'){const w=d.r[2]-d.r[0],h=d.r[3]-d.r[1],x=cl(d.r[0]+dx,40-w,W-40),y=cl(d.r[1]+dy,40-h,H-40);r=[x,y,x+w,y+h]}
  else{r=d.r.slice();const M=28;if(d.h.includes('w'))r[0]=Math.min(d.r[0]+dx,r[2]-M);if(d.h.includes('e'))r[2]=Math.max(d.r[2]+dx,r[0]+M);if(d.h.includes('n'))r[1]=Math.min(d.r[1]+dy,r[3]-M);if(d.h.includes('s'))r[3]=Math.max(d.r[3]+dy,r[1]+M)}
  AR.r=r;areaSched()});
 const up=e=>{pts.delete(e.pointerId);if(!d)return;const m=d.m;if(m==='pin'&&pts.size)return;d=null;if(AR&&m==='new'&&AR.r&&(AR.r[2]-AR.r[0]<20||AR.r[3]-AR.r[1]<20))AR.r=null;if(AR)areaSched()};
 bx.addEventListener('pointerup',up);bx.addEventListener('pointercancel',up);
 bx.addEventListener('wheel',e=>{if(!AR||AR.prev||e.target.closest('#bxh'))return;e.preventDefault();const r=bx.getBoundingClientRect();areaMove(0,0,Math.pow(1.0015,e.deltaMode?e.deltaY*30:e.deltaY),e.clientX-r.left,e.clientY-r.top)},{passive:false});
 $('#bxx').onclick=areaEnd;$('#marea').onclick=()=>areaStart('crop');$('#bxp').onclick=()=>{if(AR)areaPrev(!AR.prev)};$('#bxm').onclick=()=>{bx.classList.toggle('pass');areaUI()};
 $('#bxok').onclick=()=>{if(!AR||!AR.pick||!AR.pick.ids.length)return;if(AR.prev)areaPrev(false);wUpd();openCrop(Object.assign({rect:AR.r.slice(),planes:clipPlanes(AR.r)},AR.pick))}})();
