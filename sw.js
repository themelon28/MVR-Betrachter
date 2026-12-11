/* Offline-Speicher des MVR-Betrachters: Seite und Bibliotheken liegen nach dem ersten Öffnen auf dem Gerät.
   Projektdaten speichert der Betrachter selbst (IndexedDB); die Server-Schnittstelle wird nie zwischengespeichert. */
const V='mvr-b6100f9f0629',SHELL=['./','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png','libs/draco/draco_decoder.wasm','libs/draco/draco_wasm_wrapper.js','libs/DRACOLoader.js','libs/fflate.js','libs/GLTFLoader.js','libs/jspdf.plugin.autotable.min.js','libs/jspdf.umd.min.js','libs/meshopt_decoder.js','libs/OrbitControls.js','libs/pdfjs.js','libs/pdfjs.worker.js','libs/TDSLoader.js','libs/three.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(SHELL.map(u=>fetch(new Request(u,{cache:'reload'})).then(r=>{if(r.ok)return c.put(u,r)}).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(K=>Promise.all(K.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin||/^\/(api|zertifikat|einrichtung|qr\.js)/.test(u.pathname))return;
 const key=(r.mode==='navigate'||u.pathname==='/'||u.pathname==='/index.html')?'./':r;
 e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(key,{ignoreSearch:true});
  const net=fetch(r).then(res=>{if(res&&res.ok&&res.type==='basic')c.put(key,res.clone());return res}).catch(()=>null);
  if(hit){e.waitUntil(net);return hit}const n=await net;return n||new Response('Offline – diese Seite ist auf dem Gerät nicht gespeichert.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})}))});
