import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({serviceWorkers:'block',viewport:{width:390,height:844}})
 p.setDefaultTimeout(9000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const legacy={registered:true,playerId:'PLR-123456',houseCode:'123456',name:'Belang',rounds:4,coins:75,avatar:0,decor:[1],outfits:[2]}
 let failed
 const firstFailure=new Promise(resolve=>failed=resolve)
 let remote={...legacy,rounds:3,coins:25},writes=0,polls=0
 await p.route('**/*',async r=>{
  const u=new URL(r.request().url())
  if(u.origin!=='https://test.local'||!/^\/[\w.-]*$/.test(u.pathname))return r.abort()
  if(u.pathname!=='/api')return r.fulfill({path:'public'+(u.pathname==='/'?'/index.html':u.pathname)})
  const b=r.request().postDataJSON()
  if(b.op==='profile_get')return r.fulfill({json:{profile:remote}})
  if(b.op==='profile_save'){
   if(!writes++){await r.abort();failed();return}
   remote={...b.profile,_rev:(remote._rev||0)+1,_write:b.writeId}
   return r.fulfill({json:{ok:true,rev:remote._rev}})
  }
  if(b.op==='poll'){
   if(!polls++)return r.abort()
   return r.fulfill({json:{token:'abc',code:'ABCDEF',size:2,decks:1,now:Date.now(),v:1,me:0,host:0,members:[{name:'Belang',avatar:0}]}})
  }
  return r.fulfill({json:{}})
 })
 await p.addInitScript(v=>{
  if(!localStorage.profile){localStorage.profile=JSON.stringify(v);localStorage.authToken=JSON.stringify('cookie')}
 },legacy)
 await p.goto('https://test.local/')
 await p.waitForFunction(()=>localStorage['pending:PLR-123456'])
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.profile).coins),75)
 assert.equal(await p.locator('[data-a=keepDevice],[data-a=keepServer]').count(),0)
 await Promise.race([firstFailure,p.waitForTimeout(4000)])
 assert.ok(writes>0)
 await p.reload()
 await p.waitForFunction(()=>!localStorage['pending:PLR-123456']&&JSON.parse(localStorage.profile)._rev===1)
 assert.deepEqual([remote.rounds,remote.coins,...remote.decor,...remote.outfits],[4,75,1,2])
 await p.click('[data-a=continueGame]')
 await p.waitForSelector('#village canvas')
 await p.waitForTimeout(600)
 await p.screenshot({path:join(tmpdir(),'remi-sync.png')})
 // A second device has already saved the first reward. An older pending review must resolve silently.
 await p.evaluate(()=>{
  const profile=JSON.parse(localStorage.profile)
  profile._credits=[['round',32,'same'],['round',12,'new']]
  profile.rounds=6
  localStorage['pending:'+profile.playerId]=JSON.stringify({profile,review:true,id:'prior'})
 })
 remote={...remote,_rev:2,_receipts:['round:same'],coins:107,rounds:5}
 await p.reload()
 await p.waitForFunction(()=>!localStorage['pending:PLR-123456']&&JSON.parse(localStorage.profile)._rev===3)
 assert.equal(remote.coins,119)
 assert.equal(remote.rounds,6)
 assert.equal(await p.locator('[data-a=keepDevice],[data-a=keepServer]').count(),0)
 await p.evaluate(()=>localStorage.room=JSON.stringify({code:'ABCDEF',token:'abc'}))
 await p.reload()
 await p.waitForSelector('dialog [data-a=copy]')
 assert.ok(polls>=2)
 await p.screenshot({path:join(tmpdir(),'remi-r4.png')})
 assert.deepEqual(errors,[])
 console.log('Migration, pending save after reload and room reconnect OK')
}finally{await browser.close()}
