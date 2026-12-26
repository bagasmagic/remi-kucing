const cache='remi-kucing-36'
self.oninstall=e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(['/','/nunito.woff2','/style.css','/app.js','/game.js','/hud.js','/motion.js','/actor.js','/world.js','/world.css','/table.js','/table.css','/touch.css','/interior.js','/furnish.js','/market.js','/activities.js','/minigames.js','/village.css','/woven.css','/art.js','/stories.js','/faces.svg','/indices.svg','/backs.png','/props.png','/terrain.png','/rug.png'])).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET')e.respondWith(fetch(e.request).catch(()=>caches.open(cache).then(c=>c.match(e.request))))}
