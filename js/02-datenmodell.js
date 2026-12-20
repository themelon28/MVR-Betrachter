// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// Szene + Geräteliste aus der MVR-Datei (Abschnitt 2)
'use strict';
/* ===== 2. DATENMODELL: Szene + Geräteliste aus der MVR-Datei ===== */
/* Datei entpacken und Szenenbeschreibung lesen, noch nichts aufbauen. Gelesene Modelle bleiben gemerkt (g3, gdtf), die Import-Auswahl (05b) und buildScene teilen sie sich. */
async function prepScene(buf,prog){
 const warns=[],warn=m=>{if(!warns.includes(m))warns.push(m)};
 prog('Entpacke MVR-Archiv …',10);const z=await unzipA(buf,'Die Datei'),L=lmap(z);await sleep();
 const gx=pick(z,L,'GeneralSceneDescription.xml');if(!gx)throw new Error('GeneralSceneDescription.xml fehlt – keine gültige MVR-Datei.');
 prog('Lese Szenenbeschreibung …',18);const doc=parseXml(gx,'GeneralSceneDescription.xml'),rt=doc.documentElement;
 if(rt.tagName!=='GeneralSceneDescription')throw new Error('Wurzelknoten „GeneralSceneDescription“ fehlt.');
 const vM=rt.getAttribute('verMajor'),ver=vM?vM+'.'+rt.getAttribute('verMinor'):null,prov=((rt.getAttribute('provider')||'')+' '+(rt.getAttribute('providerVersion')||'')).trim();
 const sym={},g3={},gdtf=makeGdtf(z,L);
 for(const s of doc.getElementsByTagName('Symdef'))sym[(s.getAttribute('uuid')||'').toLowerCase()]=s;
 const mvrGeo=f=>g3[f]||(g3[f]=(async()=>{if(/\.gltf$/i.test(f))throw new Error('„'+f+'“: ungepacktes glTF wird nicht unterstützt (nur GLB).');const b=pick(z,L,f);if(!b)throw new Error('Geometriedatei „'+f+'“ fehlt im MVR-Archiv.');return parse3d(b,/\.glb$/i.test(f),0)})());
 const grp=(el,p)=>{const g=new THREE.Group();g.matrixAutoUpdate=false;g.matrix.copy(mvrMat(el));p.add(g);return g};
 async function geos(list,p,dep){if(list)for(const c of list.children){
  if(c.tagName==='Geometry3D'){const g=grp(c,p),f=c.getAttribute('fileName')||'';try{g.add((await mvrGeo(/\.\w+$/.test(f)?f:f+'.3ds')).clone(true))}catch(e){warn(e.message||String(e))}}
  else if(c.tagName==='Symbol'){const sd=sym[(c.getAttribute('symdef')||'').toLowerCase()],g=grp(c,p);if(!sd)warn('Symdef zu Symbol „'+c.getAttribute('uuid')+'“ fehlt.');else if(dep<8)await geos(kid(sd,'ChildList'),g,dep+1)}}}
 return{z,L,doc,ver,prov,warns,warn,gdtf,grp,geos}}
/* P = Ergebnis von prepScene, sel = Import-Auswahl (05b), leer = alles */
async function buildScene(P,prog,sel){
 const{z,L,doc,ver,prov,warns,warn,gdtf,grp,geos}=P,rule=sel&&!impAll(sel)?impRule(sel,await impScan(P,prog)):null,skip=[],wr=new THREE.Group(),fx=[];let curLayer='',yT=performance.now();
 const total=doc.querySelectorAll('Fixture,Truss,Support,VideoScreen,Projector,SceneObject,FocusPoint').length||1;let n=0;
 async function fixture(el,g,t){
  const spec=txt(el,'GDTFSpec'),mode=txt(el,'GDTFMode'),pat=t==='Fixture'||!!kid(el,'Addresses'),ad=kids(kid(el,'Addresses'),'Address'),
  a=addr(((ad.find(x=>(x.getAttribute('break')||'0')==='0')||ad[0])||{}).textContent),
  r={name:el.getAttribute('name')||'(ohne Name)',type:spec.split('@')[1]||spec,mfr:spec.includes('@')?spec.split('@')[0]:'',fid:txt(el,'FixtureID')||txt(el,'FixtureIDNumeric'),u:a&&a.u,a:a&&a.a,abs:a?(a.u-1)*512+a.a:null,mode,ch:null,notes:[],real:false,g,el,layer:curLayer,uuid:el.getAttribute('uuid')||'',spec,uid:txt(el,'UnitNumber'),cid:txt(el,'CustomId'),adr:ad.map(x=>(x.getAttribute('break')||'0')+': '+x.textContent.trim()).join(' · ')};
  let inst=null;
  if(!spec)r.notes.push('Kein GDTFSpec im MVR-Eintrag – kein GDTF-Modell vorhanden.');
  else try{const gd=await gdtf(spec),md=gd.modes[mode],T=await gd.tpl(mode);r.type=gd.type;r.mfr=gd.mfr||r.mfr;r.ch=md?md.ch:null;r.modes=gd.modes;r.notes.push(...T.fails);inst=T.g.clone(true);g.add(inst)}catch(e){r.notes.push(e.message||String(e))}
  if(inst)inst.traverse(x=>{if(x.userData.real)r.real=true;if(x.userData.prim)r.prim=true});
  if(!pat){r.notes.forEach(warn);return}
  let any=false;if(inst)inst.traverse(x=>{if(x.isMesh)any=true});
  if(!any)r.notes.push('Kein 3D-Modell darstellbar – es wird bewusst kein Ersatzkörper gezeichnet.');
  r.col=tcol(r.type||r.spec||'?');tint(g,r.col);g.userData.fid=r.i=fx.length;fx.push(r)}
 async function walk(list,p){if(!list)return;
  for(const el of list.children){const t=el.tagName;if(!/^(GroupObject|SceneObject|FocusPoint|Fixture|Support|Truss|VideoScreen|Projector)$/.test(t))continue;
   if(kid(el,'ChildPosition')){warn('„'+(el.getAttribute('name')||t)+'“: ChildPosition (Anbau an Geometrie) wird nicht unterstützt – Objekt übersprungen.');continue}
   const g=grp(el,p),inc=rule&&t!=='GroupObject'?rule(el):1;if(!inc){skip.push(el);n++;await walk(kid(el,'ChildList'),g);continue}if(t!=='GroupObject')g.userData.el=el;if(t==='Truss'||(t!=='Fixture'&&t!=='GroupObject'&&/truss|travers|pipe|rohr/i.test(el.getAttribute('name')||'')))g.userData.truss=1;
   if(t!=='GroupObject'&&++n&&performance.now()-yT>60){prog('Baue Szene … '+n+' von '+total+' Objekten',20+75*Math.min(n/total,1));await sleep();yT=performance.now()}
   const ge=kid(el,'Geometries');if(ge)await geos(ge,g,0);
   if(t==='Fixture'||txt(el,'GDTFSpec'))await fixture(el,g,t);
   await walk(kid(el,'ChildList'),g)}}
 const lays=[];for(const ly of doc.querySelectorAll('Scene > Layers > Layer')){curLayer=ly.getAttribute('name')||'(ohne Name)';lays.push(curLayer);const lg=grp(ly,wr);lg.userData.layer=curLayer;await walk(kid(ly,'ChildList'),lg)}
 const res=[];for(const el of skip){if(el.tagName!=='Fixture'&&!kid(el,'Addresses'))continue;const ad=kids(kid(el,'Addresses'),'Address'),a=addr(((ad.find(x=>(x.getAttribute('break')||'0')==='0')||ad[0])||{}).textContent);if(!a||!a.u||!a.a)continue;let ch=null;try{const md=(await gdtf(txt(el,'GDTFSpec'))).modes[txt(el,'GDTFMode')];ch=md?md.ch:null}catch(e){}res.push({uuid:el.getAttribute('uuid')||'',name:el.getAttribute('name')||'(ohne Name)',fid:txt(el,'FixtureID')||txt(el,'FixtureIDNumeric'),u:a.u,a:a.a,ch})}
 fx.forEach(f=>f.notes.forEach(warn));
 return{res,skip,total:n,world:wr,fx,warns,ver,prov,doc,z,L,layers:lays}}

