const cache='remi-kucing-91'
self.oninstall=e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(['/','/nunito.woff2','/style.css','/app.js','/tutorial.js','/game.js','/hud.js','/motion.js','/audio.js','/actor.js','/world.js','/world.css','/table.js','/table.css','/touch.css','/interior.js','/furnish.js','/market.js','/activities.js','/minigames.js','/village.css','/woven.css','/art.js','/stories.js','/faces.svg','/indices.svg','/props.webp','/shops.webp','/home.webp','/chair.webp','/residents.webp','/outfits.webp','/goods.webp','/nature.webp','/shop-walls.webp','/buildings-a.webp','/buildings-b.webp','/stickers.js','/terrain.webp','/rug.webp','/logo.webp','/start.css','/remi-kucing.png','/manifest.webmanifest','/icon-192.png','/icon-512.png','/apple-touch-icon.png','/favicon-16.png','/favicon-32.png'])).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('remi-kucing-')&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{
 const req=e.request,url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==self.location.origin)return
 if(url.pathname.startsWith('/rc-')&&url.pathname.endsWith('.mp3')){
  e.respondWith(caches.open(cache).then(async c=>{
   const hit=await c.match(req)
   if(hit)return hit
   const response=await fetch(req)
   if(response.status===200)await c.put(req,response.clone()).catch(()=>{})
   return response
  }))
 }else if(/\.(webp|png|woff2)$/.test(url.pathname)){
  e.respondWith(caches.open(cache).then(async c=>await c.match(req)||fetch(req)))
 }else if(url.pathname==='/'||/\.(css|js|svg|webmanifest)$/.test(url.pathname)){
  e.respondWith(fetch(req,{cache:'no-cache'}).catch(()=>caches.open(cache).then(c=>c.match(req))))
 }
}

