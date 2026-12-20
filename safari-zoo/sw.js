// Lets the game start without the internet once it has been opened before.
// Fresh files always come from the network first; the saved copies are only used when offline.
const CACHE='safari-zoo-v1';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||q.url.includes('/rest/v1/')||q.url.includes('/api/'))return;
  e.respondWith(fetch(q).then(r=>{if(r&&(r.ok||r.type==='opaque')){const c=r.clone();caches.open(CACHE).then(ca=>ca.put(q,c)).catch(()=>{})}return r}).catch(()=>caches.match(q,{ignoreSearch:q.mode==='navigate'})))});
