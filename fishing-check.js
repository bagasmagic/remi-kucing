import {server} from './server.js'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(12000)
 await page.addInitScript(()=>{
  if(!localStorage.profile){
   localStorage.profile=JSON.stringify({registered:true,name:'Mimi',fruit:3,coins:500,decor:[5],avatar:0,questsDone:5})
   localStorage.kampungOrigin=Date.now()-600000
  }
 })
 const click=a=>page.locator('[data-a="'+a+'"]').first().click()
 const profile=()=>page.evaluate(()=>JSON.parse(localStorage.profile))
 await page.goto('http://127.0.0.1:'+server.address().port)
 await page.getByText('Ke kampung',{exact:true}).click()
 await click('tour')
 assert.equal(await page.locator('dialog .mmPin').count(),9)
 assert.equal(await page.locator('dialog :is([data-a=go16],[data-a=go17],[data-a=go18])').count(),0)
 await click('x')
 // Tap the river next to Pos Ronda at 1:1 world scale.
 await page.setViewportSize({width:1100,height:820})
 await page.waitForTimeout(300)
 await page.locator('#village canvas').first().click({position:{x:308,y:381}})
 await page.waitForSelector('dialog[data-kind=fishing]')
 await page.setViewportSize({width:390,height:844})
 const button=page.locator('dialog[data-kind=fishing] .primary')
 await button.click()
 await page.getByText('Melempar…',{exact:true}).waitFor()
 await button.click()
 await page.getByText('Ikan lepas!').waitFor()
 await click('fishAgain')
 await button.click()
 await page.getByText('Sentak!',{exact:true}).click()
 await page.screenshot({path:'art-source/fishing-mobile.png'})
 await page.evaluate(()=>new Promise((resolve,reject)=>{
  const c=document.querySelector('dialog canvas'),g=c.getContext('2d')
  function check(){
   if(!c.isConnected)return resolve()
   const row=g.getImageData(0,271,640,1).data
   let white=-1,green=-1,left=-1
   for(let i=0;i<640;i++){
    if(row[i*4]===132){green=i;if(left<0)left=i}
    if(row[i*4]===255&&row[i*4+1]===255)white=i
   }
   if(left>=0&&white>left+16&&white<green-16)document.querySelector('dialog .primary').click()
   requestAnimationFrame(check)
  }
  check()
 }))
 const caught=await profile()
 assert.equal(caught.fish.length,1)
 const id=caught.fish[0]
 await click('x');await click('tour');await click('go2')
 await click('homeItems');await click('fishList')
 await page.getByText(/Masih kosong/).waitFor()
 await click('fishPut'+id)
 assert.deepEqual((await profile()).tank,[id])
 await click('fishFeed')
 await page.waitForTimeout(500)
 await click('homeItems');await click('fishList');await click('fishTake'+id)
 await click('x');await click('outside');await click('leave')
 await click('tour');await click('go0');await click('seat0');await page.locator('[data-a=sellFish]').waitFor()
 assert.equal(await page.locator('dialog .bagSlot.filled').count(),2)
 await click('sellFish')
 const sold=await profile()
 assert.equal(sold.coins,500+[9,14,20,28,40][id])
 assert.equal(sold.fruit,3)
 assert.deepEqual(sold.fish,[])
 assert.deepEqual(sold.tank,[])
 assert.deepEqual(errors,[])
 console.log('Fishing, aquarium, feeding and sale OK')
}finally{await browser.close();server.close()}
