import {server} from './server.js'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
let browser
try{
 browser=await chromium.launch({channel:'chrome'})
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(12000)
 await p.addInitScript(()=>{localStorage.kampungOrigin=Date.now()-480000;localStorage.profile=JSON.stringify({registered:true,name:'Kopi',coins:2500,questsDone:4,avatar:0,skin:0})})

 await p.goto('http://127.0.0.1:'+server.address().port)
 const click=a=>p.locator('[data-a="'+a+'"]').first().click()
 await click('tour');await click('go4')
 await p.waitForSelector('[data-a="shopSkip4"]')
 assert.match(await p.locator('dialog').innerText(),/09:00/)
 await click('shopSkip4')
 await click('seat0')
 await p.waitForSelector('.closet')
 await p.waitForFunction(()=>navigator.serviceWorker.controller!==null)
 assert.ok(await p.evaluate(async()=>{
  const cache=await caches.open('remi-kucing-80')
  return !!await cache.match('/home.webp')&&!!await cache.match('/stories.js')
 }))
 assert.deepEqual(errors,[])
 console.log('Jadwal aktif: Butik tutup pukul 08, tunggu lalu belanja')
}finally{await browser?.close();server.close()}
