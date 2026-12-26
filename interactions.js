import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 for(const mobile of [false,true]){
 const page=await browser.newPage({hasTouch:mobile,isMobile:mobile,viewport:mobile?{width:390,height:844}:{width:1280,height:800}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.setDefaultTimeout(4500)
 await page.goto('http://localhost:4173')
 await page.waitForSelector('#village canvas')
 const click=a=>page.click('[data-a="'+a+'"]')
 await page.waitForTimeout(650)
 await page.screenshot({path:mobile?'village-phone.png':'home.png'})
 if(!mobile){
  await page.keyboard.down('w');await page.waitForTimeout(650);await page.keyboard.up('w')
  await page.keyboard.down('d');await page.waitForTimeout(850);await page.keyboard.up('d')
  await page.screenshot({path:'walk.png'})
 }
 await click('lobby');await click('seat0')
 if(!mobile)await page.screenshot({path:'lobby.png'})
 await click('offline');await page.selectOption('#size','5');await click('start-offline')
 await page.waitForTimeout(960)
 const order=()=>page.locator('.hand [data-card]').evaluateAll(els=>els.map(el=>el.dataset.card))
 const first=await order()
 assert.equal(first.length,7)
 const center=async i=>{let r=await page.locator('.hand [data-card]').nth(i).boundingBox();return {x:r.x+r.width*.4,y:r.y+r.height/2}}
 const a=await center(0),b=await center(6)
 if(mobile){
  const client=await page.context().newCDPSession(page)
  const touch=(type,x)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:a.y}]:[]})
  await touch('touchStart',a.x)
  for(let k=1;k<=12;k++)await touch('touchMove',a.x+(b.x-a.x)*k/12)
  await touch('touchEnd')
 }else{
  await page.mouse.move(a.x,a.y);await page.mouse.down()
  await page.mouse.move(b.x,b.y,{steps:20});await page.screenshot({path:'drag.png'})
  await page.mouse.up()
 }
 await page.waitForTimeout(320)
 assert.deepEqual(await order(),[...first.slice(1),first[0]])
 await click('draw')
 await page.waitForTimeout(520)
 assert.equal((await order())[6],first[0])
 await page.screenshot({path:mobile?'table.png':'meja.png'})
 if(mobile){
  await page.locator('.hand .card').last().tap()
  await click('discard')
 }else{
  const last=await center(7),target=await page.locator('.trash').boundingBox()
  await page.mouse.move(last.x,last.y);await page.mouse.down()
  await page.mouse.move(target.x+target.width/2,target.y+target.height/2,{steps:16})
  await page.locator('.trash.target').waitFor()
  await page.mouse.up()
 }
 await page.waitForTimeout(910)
 assert.deepEqual(await order(),[...first.slice(1),first[0]])
 assert.deepEqual(errors,[])
 console.log(mobile?'touch':'mouse','drag, draw, discard, bot OK')
 await page.close()
 }
}finally{await browser.close()}


