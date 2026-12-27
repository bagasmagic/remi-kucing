import {openShops} from './open-shops.js'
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
 await p.addInitScript(()=>{localStorage.profile=JSON.stringify({registered:true,name:'Kopi',coins:2500,questsDone:4,avatar:0,skin:0})})
 await openShops(p)
 await p.goto('http://127.0.0.1:'+server.address().port)
 const click=a=>p.locator('[data-a="'+a+'"]').first().click()
 const profile=()=>p.evaluate(()=>JSON.parse(localStorage.profile))
 async function snap(name){
  await p.waitForTimeout(250)
  if(process.env.REMI_PREVIEW)await p.screenshot({path:'preview-'+name+'.png'})
  assert.ok(await p.locator('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 }
 await click('tour');await click('go4');await click('seat0')
 await p.waitForSelector('.closet')
 for(let i=0;i<8;i++){
  await click('tryOn'+i)
  assert.equal((await profile()).coins,2500)
  assert.equal(await p.locator('.tryOn[aria-pressed=true]').count(),1)
 }
 await snap('butik')
 await click('purchase-outfit-2')
 assert.equal((await profile()).outfit,2)
 assert.equal((await profile()).coins,2390)
 await click('x');await click('outside')
 await click('tour');await click('go2');await p.waitForSelector('.privateTools')
 await click('wallet');await click('decor')
 for(const [type,id] of [['wall',2],['floor',4],['rug',3]]){
  await click('tab-'+type)
  assert.equal(await p.locator('.material').count(),5)
  await snap(type)
  await click('purchase-'+type+'-'+id)
  assert.equal((await profile()).houseStyle[type],id)
  await p.waitForTimeout(400)
 }
 await click('x')
 await p.setViewportSize({width:960,height:760})
 await p.waitForTimeout(450)
 if(process.env.REMI_PREVIEW)await p.screenshot({path:'preview-bahan.png'})
 assert.deepEqual(errors,[])
 console.log('Lulus: 8 pratinjau, pembelian baju dan 3 bahan rumah')
}finally{await browser?.close();server.close()}
