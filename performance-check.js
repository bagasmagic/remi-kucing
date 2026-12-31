import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'

// Measure raw static file bytes and cumulative canvas pixels, not wire bytes or RAM.
// Intercept local files so the check also works without a running server.
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const width of [390,1366,390]){
  const p=await browser.newPage({viewport:{width,height:800},serviceWorkers:'block'})
  const files=[],errors=[]
  let bytes=0
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',async route=>{
   const url=new URL(route.request().url())
   if(url.origin!=='http://localhost'||!/^\/[\w.-]*$/.test(url.pathname))return route.abort()
   const file=url.pathname.slice(1)||'index.html'
   if(file==='api')return route.fulfill({json:{}})
   const path='public/'+file
   bytes+=statSync(path).size
   files.push(file)
   await route.fulfill({path})
  })
  await p.addInitScript(()=>{
   const create=document.createElement.bind(document)
   window.layers=[]
   document.createElement=(name,...args)=>{
    const el=create(name,...args)
    if(name==='canvas')layers.push(el)
    return el
   }
  })
  await p.goto('http://localhost/',{waitUntil:'commit'})
  await p.waitForSelector('#start:not([hidden])')
  await p.waitForSelector('#splash',{state:'detached'})
  const menuMs=await p.evaluate(()=>Math.round(performance.now()))
  await p.waitForTimeout(1200)
  const pixels=await p.evaluate(()=>layers.reduce((n,c)=>n+c.width*c.height,0))
  console.log({width,menuMs,bytes,requests:files.length,pixels})
  for(const file of ['fish.png','shops.webp','chair.webp','shop-walls.webp','residents.webp']){
   assert.ok(!files.includes(file),file+' downloaded before entering a room')
  }
  assert.ok(bytes<4000000)
  assert.ok(pixels<30000000)
  // Exercise late arrivals, sunset highlights and the next day.
  for(const minute of [950,1070,1250,1920]){
   await p.evaluate(m=>{
    localStorage.skipTime=String(m-480)
    return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
   },minute)
  }
  assert.deepEqual(errors,[])
  await p.close()
 }
}finally{await browser.close()}
