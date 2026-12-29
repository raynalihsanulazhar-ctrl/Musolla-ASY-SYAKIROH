const C='v2';
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['/','/logo.png']))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x))))));
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||q.headers.has('range')||new URL(q.url).origin!==location.origin)return;
e.respondWith(fetch(q).then(r=>{if(r.ok){const s=r.clone();caches.open(C).then(c=>c.put(q,s))}return r}).catch(()=>caches.match(q).then(m=>m||(q.mode==='navigate'?caches.match('/'):Response.error()))))});
