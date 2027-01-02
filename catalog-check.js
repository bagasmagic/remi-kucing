import {openShops} from './open-shops.js'
import {server} from './server.js'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
let browser
try{
 browser=await chromium.launch({channel:'chrome'})
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(25000)

 await openShops(p)
 await p.goto('http://127.0.0.1:'+server.address().port)
 const click=a=>p.locator('button[data-a="'+a+'"]').first().click()
 async function leaveShop(){
  await p.keyboard.down('ArrowDown')
  try{await p.waitForSelector('.roomExit:visible',{timeout:4000})}
  finally{await p.keyboard.up('ArrowDown')}
  await click('outside')
 }
 const profile=()=>p.evaluate(()=>JSON.parse(localStorage.profile))
 async function snap(name){
  await p.waitForTimeout(250)
  if(process.env.REMI_PREVIEW)await p.screenshot({path:'preview-'+name+'.png'})
  assert.ok(await p.locator('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 }
 async function checkRotation(room){
  const canvas=p.locator('.closet canvas')
  const right=p.getByRole('button',{name:'Putar ke kanan'}),left=p.getByRole('button',{name:'Putar ke kiri'})
  const snapshot=()=>canvas.evaluate(c=>c.toDataURL())
  const state=async()=>{const {outfit,coins,outfits}=await profile();return {outfit,coins,outfits}}
  const initial=await state()
  const views=new Set([await snapshot()])
  for(const direction of ['Kanan','Belakang','Kiri','Depan']){
   await right.click()
   assert.ok((await p.locator('.closet figcaption').innerText()).endsWith(direction))
   views.add(await snapshot())
  }
  assert.equal(views.size,4)
  await left.click()
  await click('tryOn3')
  assert.equal(await canvas.getAttribute('data-view'),'3')
  await right.press('ArrowLeft')
  assert.equal(await canvas.getAttribute('data-view'),'2')
  for(const [width,height] of [[320,568],[844,390],[390,844]]){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(140)
   await canvas.scrollIntoViewIfNeeded()
   assert.ok(await p.locator('dialog').evaluate(d=>d.scrollWidth<=d.clientWidth+1))
   assert.ok((await canvas.boundingBox()).width>=86)
   if(process.env.ROTATION_PREVIEW)await p.screenshot({path:'art-source/visual/butik/'+room+'-'+width+'.png'})
  }
  const {x,y,width,height}=await canvas.boundingBox()
  const client=await p.context().newCDPSession(p)
  for(const [type,ratio] of [['touchStart',.2],['touchMove',.53],['touchEnd',null]]){
   const touchPoints=ratio?[{x:x+width*ratio,y:y+height/2}]:[]
   await client.send('Input.dispatchTouchEvent',{type,touchPoints})
  }
  await client.detach()
  await p.waitForFunction(()=>document.querySelector('.closet canvas').dataset.view==='3',null,{timeout:2500})
  await right.click()
  assert.deepEqual(await state(),initial)
  console.log(room,'OK')
 }
 // Import a pre-existing local player instead of assigning a new balance after login.
 await p.evaluate(async()=>{
  const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'register',username:'Kopi',pin:'384201',profile:{registered:true,coins:2500,questsDone:4}})})
  const {profile,authToken}=await r.json()
  localStorage.profile=JSON.stringify(profile)
  localStorage.authToken=JSON.stringify(authToken)
 })
 await p.reload()
 await click('continueGame')
 await click('tour');await click('go4');await click('seat0')
 await p.waitForSelector('.closet')
 assert.ok(await p.locator('[data-a=wear5]').isDisabled())
 await click('wear4')
 assert.equal((await profile()).accessory,4)
 for(let i=0;i<9;i++){
  await click('tryOn'+i)
  assert.equal((await profile()).coins,2500)
  assert.equal(await p.locator('.tryOn[aria-pressed=true]').count(),1)
 }
 await checkRotation('butik')
 await snap('butik')
 await click('purchase-outfit-2')
 assert.equal((await profile()).outfit,2)
 assert.equal((await profile()).coins,2390)
 await click('x');await leaveShop()
 await click('tour');await click('go5');await click('seat0')
 await click('purchase-decor-1')
 assert.ok((await profile()).hiddenDecor.includes(1))
 assert.equal(await p.locator('[data-a^=unequip-decor]').count(),0)
 await click('x');await leaveShop()
 await click('tour');await click('go2');await p.waitForSelector('.privateTools').catch(async e=>{console.log(await p.locator('body').innerText(),errors);throw e})
 await click('homeItems');await click('wardrobe')
 await checkRotation('rumah')
 assert.equal(await p.locator('[data-a=purchase-outfit-3]').count(),0)
 await click('x')
 await click('homeItems');await click('decor')
 await click('purchase-decor-1')
 assert.ok(!(await profile()).hiddenDecor.includes(1))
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
 await p.waitForFunction(()=>!localStorage['pending:'+JSON.parse(localStorage.profile).playerId],null,{timeout:7000})
 const cloud=await p.evaluate(async()=> (await (await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'profile_get',authToken:JSON.parse(localStorage.authToken)})})).json()).profile)
 assert.equal(cloud.coins,(await profile()).coins)
 assert.deepEqual(cloud.houseStyle,(await profile()).houseStyle)
 assert.deepEqual(errors,[])
 console.log('Lulus: 9 pratinjau, pembelian baju dan 3 bahan rumah')
}finally{await browser?.close();server.close()}
