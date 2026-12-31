
import {server} from './server.js'
import {chromium} from 'playwright-core'

import assert from 'node:assert/strict'
const issues=[]
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
let browser
try{
 browser=await chromium.launch({channel:'chrome'})
 const url='http://127.0.0.1:'+server.address().port
 const p=await browser.newPage({hasTouch:true,viewport:{width:390,height:844}})
 p.setDefaultTimeout(7000)
 p.on('pageerror',e=>{console.log(e.stack);issues.push(e.message)})
 const click=a=>p.locator('[data-a="'+a+'"]').first().click()

 await p.goto(url)
 await click('authTab-register')
 await p.fill('#name','Belang')
 await p.fill('#pin','130701')
 await click('signup')
 await p.click('#coach .skip')
 await p.waitForSelector('#village canvas')


 const at=async t=>p.evaluate(t=>{localStorage.skipTime=t-Math.floor((Date.now()-Number(localStorage.kampungOrigin))/1000)},t)
 const canvas=p.locator('#floor canvas')
 const visit=async i=>{await click('tour');await click('go'+i);await canvas.waitFor();await p.waitForTimeout(550)}
 const tap=async (x,y)=>{
  const b=await canvas.boundingBox()
  await p.touchscreen.tap(b.x+b.width*x/800,b.y+b.height*y/570)
 }
 const snap=async name=>p.screenshot({path:'art-source/'+name+'.png'})
 const timer=async()=>{
  await p.waitForSelector('dialog[open] #mgProg')
  const width=()=>p.locator('#mgProg').evaluate(e=>parseFloat(e.style.width))
  const before=await width()
  await p.waitForTimeout(400)
  assert.ok(await width()<before)
 }
 await at(600)
 await visit(3)
 assert.equal(await p.locator('#roomTools .roomPlay button').count(),1)
 await click('seat0');await p.waitForSelector('dialog[open] .merch');await click('x')
 await p.setViewportSize({width:1100,height:760})
 await p.waitForTimeout(400)
 await tap(606,265);await p.waitForTimeout(1500)
 assert.equal(await p.locator('dialog[open]').count(),0)
 await snap('minimarket-off')
 await at(960)
 await p.waitForTimeout(400)
 await snap('minimarket-duty')
 await tap(463,220);await click('accept2')
 await timer()
 await snap('cimol-timer')
 await click('x');await click('outside')
 await at(600)
 for(const [i,left,title] of [[5,true,'Menara balok'],[4,true,'Pilah kain'],[0,false,'Pesanan jajanan'],[7,true,'Barista Kafe']]){
  await visit(i)
  await snap('shop-'+i)
  await tap(left?245:606,left?265:287)
  await timer()
  if(i===0){
   assert.equal(await p.locator('.snackPick').count(),4)
   assert.equal(await p.locator('.mgCupStage').count(),0)
   await p.setViewportSize({width:390,height:844})
   await snap('jajanan-mobile')
   const items=await p.locator('[data-snack]').evaluateAll(nodes=>nodes.map(n=>n.dataset.snack))
   for(const id of items)await click('mgSnack'+id)
   assert.equal(await p.locator('#mgCount').innerText(),'1 pesanan')
   await p.setViewportSize({width:844,height:390})
   await snap('jajanan-landscape')
   await p.setViewportSize({width:1100,height:760})
  }
  if(i===7)assert.equal(await p.locator('.mgCupStage').count(),1)
  assert.ok((await p.locator('dialog').innerText()).includes(title))
  await click('x')
  if(i!==7){
   await tap(left?606:245,290)
   await p.waitForSelector('dialog[open]')
   assert.equal(await p.locator('dialog[open] #mgTime').count(),0)
   if(i===0){assert.match(await p.locator('dialog').innerText(),/Mochi/);await snap('catnip-sale')}
   await click('x')
  }
  await click('outside')
 }
 assert.deepEqual(issues,[])
 console.log('Shop actions and timers OK')
}finally{await browser?.close();server.close()}
