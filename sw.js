const C='dashivo-cost-202612091347', CDN='dashivo-cost-cdn-v1';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png'])));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!==CDN&&x!=='share-inbox').map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
 // poze partajate din Galerie (Android) → inbox → pagina de scanare
 if(e.request.method==='POST'&&u.origin===location.origin&&u.pathname.endsWith('/share')){e.respondWith((async()=>{const f=await e.request.formData(),c=await caches.open('share-inbox');let i=0;for(const file of f.getAll('receipt')){await c.put('/inbox/'+Date.now()+'-'+(i++),new Response(file,{headers:{'content-type':file.type||'image/jpeg'}}))}return Response.redirect('./#/scan?shared=1',303)})());return}
 if(e.request.method!=='GET')return;
 // OCR (Tesseract + modelul ron) de pe jsDelivr: cache-first ca să meargă și offline
 if(u.hostname==='cdn.jsdelivr.net'){e.respondWith(caches.open(CDN).then(c=>c.match(e.request).then(m=>m||fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}))));return}
 if(u.origin!==location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))))});
