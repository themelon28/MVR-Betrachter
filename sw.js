/* Offline-Speicher des MVR-Betrachters: Seite und Bibliotheken liegen nach dem ersten Öffnen auf dem Gerät.
   Projektdaten speichert der Betrachter selbst (IndexedDB); die Server-Schnittstelle wird nie zwischengespeichert.
   Beim Installieren meldet der Service Worker den Fortschritt an die Seite (Nachricht {t:'mvr-off', n, total, upd, ver, done}).
   Updates: Eine neue Fassung wird nur geladen und wartet. Eingeschaltet wird sie erst, wenn die Seite {t:'skip'} schickt
   (Nutzer hat „Aktualisieren“ gewählt). Bis dahin läuft die alte Fassung unverändert aus ihrem eigenen Cache. */
const VER='4.1',V='mvr-4de67ec42bb7',SHELL=['./','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png','js/01-grundlagen-dateien.js','js/02-datenmodell.js','js/03-3d.js','js/04-3d-schnell.js','js/04b-merken-leistung.js','js/05b-import-auswahl.js','js/05c-vwx-import.js','js/05d-systeme.js','js/05e-handy-direkt.js','js/05-oberflaeche.js','js/06b-kanaele.js','js/06-menue-messen-ansichten.js','js/07-sicherung-vergleich.js','js/08-ansicht-dmx-filter.js','js/09-zuschnitt-bereich.js','js/10-projekte.js','js/11-server-offline.js','js/12-pdf-patch.js','js/13b-traversen-zuordnen.js','js/13c-bezugspunkte.js','js/13d-buehne.js','js/13-plan.js','js/14b-plugbox.js','js/14c-bedienung.js','js/14d-traversenblatt.js','js/14e-anschluesse.js','js/14-etiketten.js','js/14f-alltag.js','js/15-traversen-start.js','css/betrachter.css','css/design-b.css','css/schriften/barlow-400.woff2','css/schriften/barlow-500.woff2','css/schriften/barlow-600.woff2','css/schriften/barlow-700.woff2','css/schriften/barlowc-600.woff2','css/schriften/barlowc-700.woff2','css/schriften/OFL.txt','libs/draco/draco_decoder.wasm','libs/draco/draco_wasm_wrapper.js','libs/fflate.js','libs/jspdf.plugin.autotable.min.js','libs/jspdf.umd.min.js','libs/meshopt_decoder.js','libs/meshopt_simplifier.js','libs/pdfjs.js','libs/pdfjs.worker.js','libs/three-bundle.js','libs/vwx-bundle.js','libs/vwx-lizenzen.txt'];
self.addEventListener('install',e=>{e.waitUntil((async()=>{
 const c=await caches.open(V),upd=(await caches.keys()).some(k=>k!==V&&/^mvr-/.test(k)),
  C=await self.clients.matchAll({includeUncontrolled:true,type:'window'}),
  tell=m=>C.forEach(x=>{try{x.postMessage(Object.assign({t:'mvr-off',total:SHELL.length,upd,ver:VER},m))}catch(_){}});
 let n=0,ok=0;tell({n:0});
 await Promise.all(SHELL.map(u=>fetch(new Request(u,{cache:'reload'})).then(r=>{if(r.ok){ok++;return c.put(u,r)}}).catch(()=>{}).then(()=>tell({n:++n}))));
 tell({n,ok,done:1});
 if(upd){if(ok<SHELL.length)throw new Error('Update unvollständig geladen')}  // altes bleibt, nächster Start versucht es erneut
 else await self.skipWaiting()})())});                                         // Erstinstallation: sofort einschalten
self.addEventListener('message',e=>{const d=e.data||{};
 if(d.t==='skip')self.skipWaiting();
 else if(d.t==='ver'){const m={t:'mvr-ver',ver:VER};if(e.ports&&e.ports[0])e.ports[0].postMessage(m);else if(e.source)e.source.postMessage(m)}});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(K=>Promise.all(K.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin||/^\/(api|zertifikat|einrichtung|qr\.js)/.test(u.pathname))return;
 if(/\.apk$|app-version\.json$/.test(u.pathname))return;   // Android-App und ihre Versionsangabe: immer frisch vom Netz, nie im Offline-Speicher
 const key=(r.mode==='navigate'||u.pathname==='/'||u.pathname==='/index.html')?'./':r;
 /* Aus dem Cache, ohne Erneuerung im Hintergrund: die eingeschaltete Fassung bleibt, bis der Nutzer das Update bestätigt. */
 e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(key,{ignoreSearch:true});if(hit)return hit;
  const n=await fetch(r).then(res=>{if(res&&res.ok&&res.type==='basic')c.put(key,res.clone());return res}).catch(()=>null);
  return n||new Response('Offline – diese Seite ist auf dem Gerät nicht gespeichert.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})}))});
