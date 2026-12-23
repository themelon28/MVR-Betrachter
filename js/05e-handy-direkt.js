// MVR-Betrachter – Teil von index.html. Alle js/NN-*.js sind klassische Skripte mit gemeinsamem globalem Bereich und werden
// in der Reihenfolge der Nummern geladen. Code, der schon beim Laden läuft, darf nur Funktionen/Variablen aus DIESER oder FRÜHEREN Dateien
// verwenden (Funktionen späterer Dateien gibt es dann noch nicht). Innerhalb von Funktionen/Ereignissen ist alles erreichbar.
// Vectorworks/MVR am PC in einem Schritt in Handy-Dateien umwandeln (Vorlage statt Import-Fenster, Speichern ohne Nachfragen)
'use strict';
/* Auswahl wie im Import-Fenster: „Nur das Nötige“, „Alles“ oder eine eigene Vorlage; zuletzt gewählte in mvr-vwxv */
const VHN={n:'Nur das Nötige (Lampen, Traversen, Motoren)',s:{c:{video:1,scene:1,focus:1},l:{},t:{}}},VHA={n:'Alles',s:{c:{},l:{},t:{}}};
let VHL=null;   // offenes Fenster: Funktion für hineingezogene Dateien
const vhWahl=()=>[VHN,VHA].concat(impTpl());
async function vhLauf(F,S){const gut=[],bad=[];for(let i=0;i<F.length;i++){const f=F[i];if(!/\.(vwx|mvr)$/i.test(f.name)){bad.push([f.name,'keine VWX- oder MVR-Datei']);continue}
  status('Datei '+(i+1)+' von '+F.length+' …');const alt=mvrDoc;await openFile(f,null,{imp:S,still:1});if(mvrDoc===alt||!fx.length){bad.push([f.name,mvrDoc===alt?($('#msg').textContent||'nicht geöffnet'):'keine Lampen gefunden']);continue}
  const n=await handySave(safeName(f.name.replace(/\.(vwx|mvr)$/i,'')).replace(/_Handy$/i,'')+'_Handy');n?gut.push([f.name,n]):bad.push([f.name,'Speichern fehlgeschlagen'])}
 openList(bad.length&&!gut.length?'Nicht umgewandelt':'Fertig fürs Handy',(gut.length?'<p>Gespeichert'+(window.AndroidBridge?'':' (Ordner „Downloads“)')+':</p>'+gut.map(([,n])=>'<div class="r"><span>'+esc(n.name)+'</span><b>'+n.mb+' MB</b></div>').join(''):'')+(bad.length?'<h4>Nicht möglich</h4>'+bad.map(([n,w])=>'<div class="r"><span>'+esc(n)+'</span><b>'+esc(w)+'</b></div>').join(''):'')+(gut.length?'<p style="margin-top:12px">'+(gut.length>1?'Die zuletzt umgewandelte Datei ist jetzt geöffnet.':'Die Datei ist auch hier geöffnet – zum Nachsehen.')+'</p>':''))}
async function vhOpen(){let v='';try{v=localStorage.getItem('mvr-vwxv')||''}catch(e){}const V=vhWahl();
 const p=openList('Direkt fürs Handy umwandeln','<p>Vectorworks- oder MVR-Dateien hier hineinziehen. Sie werden nacheinander gelesen und als kleine „…_Handy.mvr“ gespeichert – mit Patch, Plugbox und Bezugspunkten.</p><label class="f w">Was kommt mit?<select id="vhs">'+V.map((x,i)=>'<option value="'+i+'"'+(x.n===v?' selected':'')+'>'+esc(x.n)+'</option>').join('')+'</select></label><p>Eigene Vorlagen legst du im Import-Fenster an.</p><button type="button" class="vhz" id="vhz"><b>Dateien hierher ziehen</b><span>oder klicken zum Auswählen</span></button><input id="vhf" type="file" multiple accept=".vwx,.mvr" hidden>');
 xsel($('#vhs'));const los=F=>{F=[...F];if(!F.length)return;const x=V[+$('#vhs').value]||VHN;try{localStorage.setItem('mvr-vwxv',x.n)}catch(e){}VHL=null;if(openList.done)openList.done(false);setTimeout(()=>vhLauf(F,x.s))};VHL=los;
 $('#vhz').onclick=()=>$('#vhf').click();$('#vhf').onchange=e=>los(e.target.files);await p;if(VHL===los)VHL=null}
$('#mvwh').hidden=$('#svwh').hidden=istHandy();$('#mvwh').onclick=$('#svwh').onclick=vhOpen;
