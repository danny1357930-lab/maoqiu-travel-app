/* 離線和自動更新。每次建置版本號都不同，瀏覽器就會抓新版；整套檔案下載齊了才換，不會新舊混用。 */
const V='v8af3507bb748',FILES=["./","app.js","cover.js","data.js","eats.js","flights.js","geo.js","gmap.js","guide.js","hotels.js","icon-180.png","icon-192.png","icon-512.png","icon.svg","lib/three.min.js","manifest.webmanifest","models.js","near-data.js","near.js","notes.js","overview.js","pets.js","places.js","planner.js","report.js","sandbox.js","shops.js","streets.js","talk.js","ui.js"],FONT='fonts-1',MAP='map-1';
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==FONT&&x!==MAP).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;
  if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return e.respondWith(caches.open(FONT).then(async c=>{const h=await c.match(q);if(h)return h;const r=await fetch(q);if(r.ok||r.type==='opaque')c.put(q,r.clone());return r;}));
  // 街道圖磚：看過的留著，離線也看得到；最多 300 塊，先丟最舊的
  if(u.hostname==='tiles.openfreemap.org')return e.respondWith(caches.open(MAP).then(async c=>{const h=await c.match(q);if(h&&u.pathname.endsWith('.pbf'))return h;try{const r=await fetch(q);if(r.ok){await c.put(q,r.clone());const k=await c.keys();for(const x of k.slice(0,Math.max(0,k.length-300)))await c.delete(x);}return r;}catch(x){if(h)return h;throw x;}}));
  if(u.origin!==location.origin)return;
  e.respondWith(caches.open(V).then(async c=>await c.match(q.mode==='navigate'?'./':q,{ignoreSearch:true})||fetch(q)));
});
