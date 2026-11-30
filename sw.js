/* ReUse · service worker: aplikasi bisa dibuka offline + menerima notifikasi push.
   Strategi: file aplikasi (HTML/JS/CSS) network-first supaya selalu versi terbaru saat online,
   gambar stale-while-revalidate, permintaan ke Supabase/CDN tidak pernah disimpan. */
const VER='reuse-v1';
const SHELL=['/','/css/styles.css','/js/config.js','/js/qris.js','/img/logo.svg','/img/logo-white.svg','/img/kos-bg.jpg','/img/icons/icon-192.png','/manifest.webmanifest',
  ...['core','trust','auth','browse','post','item','deal','pay','rating','chat','profile','admin','cs','boot'].map(f=>`/js/app/${f}.js`)];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VER).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VER).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin)return;
  if(r.mode==='navigate'){e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(VER).then(x=>x.put('/',c));return res}).catch(()=>caches.match('/')));return}
  if(/\.(png|jpe?g|svg|webp)$/i.test(u.pathname)){e.respondWith(caches.match(r).then(hit=>{const net=fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(VER).then(x=>x.put(r,c))}return res}).catch(()=>hit);return hit||net}));return}
  e.respondWith(fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(VER).then(x=>x.put(r,c))}return res}).catch(()=>caches.match(r)));});

self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(_){d={body:e.data&&e.data.text()}}
  e.waitUntil(self.registration.showNotification(d.title||'ReUse',{body:d.body||'',tag:d.tag,renotify:!!d.tag,icon:'/img/icons/icon-192.png',badge:'/img/icons/icon-192.png',data:{url:d.url||'/'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const url=new URL(e.notification.data?.url||'/',location.origin).href;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    const c=cs.find(c=>new URL(c.url).origin===location.origin);
    if(c){c.postMessage({type:'open',url});return c.focus()}return self.clients.openWindow(url)}))});
