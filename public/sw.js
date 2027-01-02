const cache='remi-kucing-211',mediaCache='remi-kucing-media-v1'
self.oninstall=e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(['/','/nunito.woff2','/style.css','/app.js','/gamepad.js','/wallet.js','/rivals.js','/challenges.js','/fullscreen.js','/tutorial.js','/game.js','/tournament.js','/tournament-rewards.js','/festival.js','/tournament-ui.js','/tournament.css','/hud.js','/rewards.js','/motion.js','/audio.js','/foley.js','/actor.js','/world.js','/lighting.js','/geography.js','/views.js','/river.js','/weather.js','/world.css','/table.js','/table.css','/touch.css','/interior.js','/cafe.js','/furnish.js','/rak-piala.webp','/market.js','/jawara.svg','/arus-emas.svg','/mahkota-jawara.svg','/malam-kentongan.svg','/activities.js','/minigames.js','/fishing.js','/village.css','/woven.css','/art.js','/materials.js','/stories.js','/faces.svg','/indices.svg','/stickers.js','/start.css','/remi-oyen.webp','/manifest.webmanifest','/icon-192.png','/icon-512.png','/apple-touch-icon.png','/favicon-16.png','/favicon-32.png'])).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('remi-kucing-')&&k!==cache&&k!==mediaCache).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{
 const req=e.request,url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==self.location.origin)return
 if((url.pathname.startsWith('/rc-')&&url.pathname.endsWith('.mp3'))||/\.(webp|png)$/.test(url.pathname)){
  // Deliver the network stream immediately, keeping the worker alive for the copy.
  const response=caches.match(req).then(hit=>{
   if(hit)return hit
   return fetch(req).then(res=>{
    if(res.status===200){
     const copy=res.clone()
     e.waitUntil(caches.open(mediaCache).then(c=>c.put(req,copy)).catch(()=>{}))
    }
    return res
   })
  })
  e.respondWith(response)
 }else if(url.pathname.endsWith('.woff2')){
  e.respondWith(caches.open(cache).then(async c=>await c.match(req)||fetch(req)))
 }else if(url.pathname==='/'||/\.(css|js|svg|webmanifest)$/.test(url.pathname)){
  e.respondWith(fetch(req,{cache:'no-cache'}).catch(()=>caches.open(cache).then(c=>c.match(req))))
 }
}
