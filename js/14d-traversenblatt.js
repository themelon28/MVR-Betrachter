// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// Traversen-Blatt (PDF, eine Seite je Traverse) und QR-Code je Traverse (Etikett + Blatt → beim Scannen öffnet sich die Traverse)
'use strict';
/* QR-Inhalt: MVT:<Lage/Länge aus g.sig>$NAME$LÄNGE$LAMPEN$BAUFOLGE (nur Zeichen des kompakten QR-Alphabets). Erkannt wird an der Lage (±10 cm),
   nach dem Drehen der MVR an Name und Länge. Ohne passende MVR zeigt der Scanner, was im Code steht. */
function trQr(g){const b='MVT:'+g.sig.replace(/_/g,'/')+'$'+qrSan(g.label).slice(0,34)+'$'+g.len.toFixed(2)+'$'+g.lamps.length,r='$'+stkRun(stkSeq(g)).replace(/,/g,'.').replace(/×\s*/g,'X').replace(/ m\b/g,'').replace(/\(Lücke ([\d.]+)\)/g,'L$1').replace(/\s*\+\s*/g,'+').toUpperCase();return b.length+r.length<=110?b+r:b}
function trQrParse(t){const m=/^MVT:([-0-9\/]+)\$([^$]*)\$([\d.]+)\$(\d+)(?:\$(.*))?$/i.exec(String(t||'').trim());return m?{sig:m[1].split('/').map(Number),name:m[2],len:+m[3],n:+m[4],run:(m[5]||'').split('+').filter(Boolean).map(x=>/^L/i.test(x)?'(Lücke '+x.slice(1).replace('.',',')+' m)':x.replace(/X/i,'× ').replace('.',',')+' m').join(' + ')}:null}
function trQrFind(p){const L=trAll(),nm=g=>qrSan(g.label).slice(0,34)===p.name,A=L.filter(g=>{const s=g.sig.split('_').map(Number);return s.every((v,i)=>Math.abs(v-p.sig[i])<=1)});if(A.length)return A.find(nm)||A[0];
 const B=L.filter(g=>nm(g)&&Math.abs(g.len-p.len)<.03);return B.length===1?B[0]:null}
/* vom Scanner (qsHit) aufgerufen; true = war ein Traversen-Code */
function trQrHit(t){if(!/^MVT:/i.test(t))return false;const p=trQrParse(t);if(!p){qsMsg('Traversen-Code nicht lesbar – bitte noch einmal.','er');return true}try{if(navigator.vibrate)navigator.vibrate(40)}catch(e){}camClose();
 const g=fx.length&&world?trQrFind(p):null;if(g){$('#start').hidden=true;if(TV)trvClose(true);trvOpen(trAll().indexOf(g));return true}
 const row=(k,v)=>v?'<div><i>'+k+':</i> <b>'+esc(v)+'</b></div>':'';openList('Traverse laut Etikett','<p>'+(fx.length?'Diese Traverse wurde in der geöffneten MVR nicht gefunden.':'Es ist keine MVR geöffnet.')+' Die Angaben stammen vom Etikett:</p><div class="kv"><div style="font-size:30px;font-weight:800;line-height:1.2">'+esc(p.name)+'</div>'+row('Länge',m2(p.len)+' m')+row('Stücke',p.run)+row('Lampen',String(p.n))+'</div>');return true}
/* QR-Code zeichnen; liefert nichts, Fehler (Text zu lang) werden vom Aufrufer abgefangen */
function qrDraw(d,m,x,y,S){const n=m.length,u=S/(n+2);d.setFillColor(0,0,0);for(let r=0;r<n;r++)for(let c=0;c<n;c++){if(!m[r][c])continue;let e=c;while(e+1<n&&m[r][e+1])e++;d.rect(x+u+c*u,y+u+r*u,(e-c+1)*u+.02,u+.02,'F');c=e}}

/* --- Traversen-Blatt --- */
async function tblPdf(L,pv,nm0){if(!L.length)return;const bm=baseMsg;try{await wpStep('Lade PDF-Bibliothek …',5);await pdfLibs();const{jsPDF}=window.jspdf,d=new jsPDF({orientation:'portrait',unit:'mm',format:'a4'}),X=12,W=210,H=297,CW=W-2*X,PG=[];
  const f=(st,sz,c)=>{d.setFont('helvetica',st);d.setFontSize(sz);d.setTextColor(...(Array.isArray(c)?c:[c]))},fit=(t,mw)=>{t=pdfT(t);if(d.getTextWidth(t)<=mw)return t;while(t.length>1&&d.getTextWidth(t+'...')>mw)t=t.slice(0,-1);return t+'...'},CI=stkCI();
  for(let gi=0;gi<L.length;gi++){const g=L[gi],E=stgEnds(g),P=trTruss(trPieces(g)),Q=stkSeq(g),nm=g.label.replace(/\s*\(ohne Lampen\)/i,'');
   await wpStep('Traversen-Blatt '+(gi+1)+' von '+L.length+' …',10+80*gi/L.length);if(gi)d.addPage();const p0=d.internal.getNumberOfPages();
   try{qrDraw(d,qrMake(trQr(g)),W-X-24,8,24);f('normal',6.5,120);d.text('Mit der App scannen',W-X-12,34,{align:'center'})}catch(e){}
   f('bold',24,20);d.text(fit(nm,CW-30),X,18);f('normal',9.5,90);d.text(fit(safeName(fileName||'MVR'),CW-30),X,24);
   f('bold',11,20);d.text(fit(m2(g.len)+' m · '+P.length+' Stück'+(P.length===1?'':'e')+(g.mot.length?' · '+g.mot.length+' Motor'+(g.mot.length>1?'en':''):'')+(g.vert?' · senkrecht':''),CW-30),X,30);
   if(g.car){f('normal',9.5,60);d.text(fit('Pipe '+carTxt(g),CW-30),X,35)}
   let y=42;f('bold',12,20);if(!trFrame(g)){const RL=d.splitTextToSize(pdfT(stkRun(Q)),CW);d.text(RL,X,y);y+=RL.length*5+1}
   /* Zeichnung: Motoren oben, darunter die Stücke; genaue Lage in der Strecke (kein Ziehen auf Mindestbreite) */
   const k=CW/Math.max(g.len,.01),px=t=>X+Math.max(0,Math.min(g.len,t))*k,BH=10,frei=(A,w,x)=>{let r=0;while(A[r]!=null&&x-w/2<A[r]+.8)r++;A[r]=x+w/2;return r};
   if(g.mot.length){f('bold',7.5,[190,25,25]);const A=[],M=g.mot.map(m=>({s:m.s,lab:m.lab,c:[190,25,25]})).sort((a,b)=>a.s-b.s).map(m=>{const t=pdfT(m.lab),w=d.getTextWidth(t),x=Math.max(X+w/2,Math.min(W-X-w/2,px(m.s)));return{m,t,x,r:frei(A,w,x)}}),n=Math.min(4,A.length);y+=n*3.4+1.5;M.forEach(q=>{d.setTextColor(...q.m.c);if(q.r<4)d.text(q.t,q.x,y-2.4-q.r*3.4,{align:'center'});d.setFillColor(...q.m.c);const x=px(q.m.s);d.triangle(x-1.6,y-1.8,x+1.6,y-1.8,x,y+.6,'F')});y+=1}
   else y+=2;
   if(trFrame(g)){d.setDrawColor(90);d.setFillColor(235,235,235);d.rect(X,y,CW,BH,'FD')}else P.forEach(p=>{const a=px(p.t0),b=px(p.t1),w=b-a;d.setFillColor(...(CI.get(stkKey(p))||[255,255,255]));d.setDrawColor(40);d.setLineWidth(.25);d.rect(a,y,w,BH,'FD');const s=lm(p.len);f('bold',10,15);if(d.getTextWidth(s)+1<=w)d.text(s,(a+b)/2,y+BH/2+1.3,{align:'center'});else{f('bold',7,15);if(w>=2.8)d.text(s,(a+b)/2+.9,y+BH/2+d.getTextWidth(s)/2,{angle:90})}});
   /* Bezugspunkt: rotes X auf dem Balken */{const x=px(g.ref),yy=y+BH;d.setDrawColor(220,0,0);d.setLineWidth(.6);d.line(x-1.5,yy-1.5,x+1.5,yy+1.5);d.line(x-1.5,yy+1.5,x+1.5,yy-1.5)}
   y+=BH+3;
   f('bold',9,[20,90,205]);d.text(pdfT(E[0]),X,y+4);d.text(pdfT(E[1]),W-X,y+4,{align:'right'});y+=9;
   f('normal',8.5,70);{const z=pdfT('Abstände ab '+(refNm(g)?'Bezugspunkt: '+refNm(g):g.vert?'unten':endD(g))+', '+zaehlT(g)+' (rotes X).');d.text(fit(z,CW),X,y)}y+=3;
   const ts={fontSize:10,cellPadding:1.7,lineColor:[210,214,220],lineWidth:.1,textColor:20,overflow:'linebreak'},hs={fillColor:[24,30,39],textColor:255,fontSize:9},mg={top:16,left:X,right:X,bottom:14};
   if(g.mot.length){d.autoTable({head:[['Motor','Abstand']],body:g.mot.map(m=>[pdfT(m.lab+(m.name&&!m.lab.includes(m.name)?' ('+m.name+')':'')),m2(m.s-g.ref)+' m']),startY:y+1,margin:mg,theme:'grid',styles:ts,headStyles:hs,tableWidth:100,columnStyles:{0:{fontStyle:'bold'},1:{halign:'right',cellWidth:30}}});}
   else{f('normal',10,110);d.text('Keine Motoren an dieser Traverse.',X,y+6)}
   for(let i=p0;i<=d.internal.getNumberOfPages();i++)PG.push({nm,k:i-p0+1,n:d.internal.getNumberOfPages()-p0+1})}
  PG.forEach((p,i)=>{d.setPage(i+1);if(p.k>1){f('bold',11,20);d.text(fit(p.nm+' (weiter)',CW),X,12)}f('normal',7.5,120);d.text(pdfT('MVR-Betrachter '+VER+' · '+new Date().toLocaleDateString('de-DE')),X,H-6);d.text(fit(p.nm,90)+(p.n>1?' · Seite '+p.k+' / '+p.n:''),W-X,H-6,{align:'right'})});
  const n=L.length;await pdfOut(d,(nm0?safeName(nm0):safeName(fileName||'MVR')+(n===1?'_'+safeName(L[0].label):'_Traversen-Blaetter'))+'.pdf',pv,'Vorschau · Traversen-Blatt',()=>toast((n===1?'Traversen-Blatt':n+' Traversen-Blätter')+' gespeichert.'));if(bm)status(bm.t,null,bm.err)}
 catch(e){status('Traversen-Blatt nicht möglich: '+(e.message||e),null,true)}finally{wpEnd()}}
/* Auswahl: alle Traversen mit Lampen vorgewählt; unplausible Strecken ohne Lampen (Kettenzüge …) stehen nicht zur Wahl */
async function tblOpen(){const L=fx.length&&world?trAll().filter(g=>g.lamps.length||!trFrame(g)&&!trOdd(g)):[];if(!L.length){toast('In dieser MVR wurden keine Traversen erkannt.');return}
 const p=openList('Traversen-Blätter (PDF)','<p>Je Traverse eine Seite: Stücke in Reihenfolge, Motoren mit Abstand und der QR-Code zum Scannen.</p><div class="igh"><b>Welche Traversen?</b><button class="lk" type="button" data-tb="1">alle</button><button class="lk" type="button" data-tb="0">keine</button></div>'+L.map((g,i)=>'<label class="tbw"><input type="checkbox" data-ti="'+i+'"'+(g.lamps.length?' checked':'')+'><span>'+esc(g.label)+'</span><i>'+m2(g.len)+' m · '+g.lamps.length+' Lampe'+(g.lamps.length===1?'':'n')+'</i></label>').join(''),'Vorschau'),I=[...$('#cfb').querySelectorAll('[data-ti]')],up=()=>{$('#cfok').disabled=!I.some(x=>x.checked)};
 I.forEach(x=>x.onchange=up);$('#cfb').querySelectorAll('[data-tb]').forEach(b=>b.onclick=()=>{I.forEach(x=>x.checked=b.dataset.tb==='1');up()});up();const ja=await p;$('#cfok').disabled=false;if(ja)await tblPdf(L.filter((g,i)=>I[i].checked),true)}
$('#mtbl').onclick=tblOpen;$('#trdpdf').onclick=()=>{if(TV)tblPdf([TV.g],true)};
