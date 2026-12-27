import {openShops} from './open-shops.js'
import {server} from './server.js'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
let browser
try{
 browser=await chromium.launch({channel:'chrome'})
 const p=await browser.newPage({viewport:{width:390,height:844}})
 p.setDefaultTimeout(4000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
 await openShops(p)
 await p.goto('http://127.0.0.1:'+server.address().port)
 const click=a=>p.locator('[data-a="'+a+'"]').first().click()
 await click('avatar7')
 await p.fill('#name','Tutu')
 await p.fill('#pin','123456')
 await click('signup')
 await p.waitForSelector('#village canvas')
 await click('bag')
 await p.waitForSelector('.bagGrid')
 await click('x')
 await click('wallet')
 assert.match(await p.locator('.pocket .artBack').first().evaluate(el=>getComputedStyle(el,'::before').backgroundImage),/svg/)
 await click('wardrobe')
 await click('wear3')
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.profile).accessory),3)
 await click('wear2')
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.profile).accessory),2)
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.profile).avatar),7)
 await click('x')
 await p.route('https://www.youtube-nocookie.com/**',route=>route.abort())
 await p.evaluate(async()=>{
  const {activities}=await import('/activities.js')
  const dlg=document.querySelector('dialog')
  const user={decor:[1],skin:0,skins:[0],coins:10,fruit:0,cool:{},trees:{}}
  const show=(title,body)=>{dlg.innerHTML=body;if(!dlg.open)dlg.showModal()}
  const act=activities(user,{dlg,show,btn:(id,label)=>'<button>'+label+'</button>',msg:()=>{},save:()=>{},refresh:()=>{}})
  act.act('tv',2);act.act('power',2)
  if(!user.tvOn)throw Error('TV')
  act.act('tv',2)
  dlg.querySelector('#videoLink').value='https://example.org/watch?v=ABCDEFGHIJK'
  act.act('watchVideo',2)
  if(user.tvVideo||dlg.querySelector('iframe'))throw Error('Invalid host')
  dlg.querySelector('#videoLink').value='http://youtu.be/ABCDEFGHIJK'
  act.act('watchVideo',2)
  if(user.tvVideo||dlg.querySelector('iframe'))throw Error('Insecure protocol')
  for(const url of [
   'https://youtu.be/ABCDEFGHIJK',
   'https://www.youtube.com/watch?v=ABCDEFGHIJK',
   'https://youtube.com/shorts/ABCDEFGHIJK',
   'https://www.youtube.com/embed/ABCDEFGHIJK',
   'https://youtube.com/live/ABCDEFGHIJK'
  ]){
   user.tvVideo=null
   act.act('tv',2)
   dlg.querySelector('#videoLink').value=url
   act.act('watchVideo',2)
   if(!user.tvOn||user.tvVideo!=='ABCDEFGHIJK')throw Error('YouTube link '+url)
   if(dlg.querySelector('iframe'))throw Error('Popup iframe should not be created')
   if(dlg.open)throw Error('Dialog should close after setting TV video')
  }
  act.act('tv',2);act.act('power',2)
  if(user.tvOn||user.tvVideo)throw Error('Power off should clear TV video')
  dlg.close()
  for(const id of [0,3,4,5,7]){act.act('task',id);if(!dlg.querySelector('.mgHead'))throw Error('minigame '+id);dlg.close()}
  act.harvest(0);dlg.close()
 })
 await click('tour')
 await click('go8')
 await p.waitForSelector('[data-a=roomOf1]',{timeout:15000})
 await click('roomOf1')
 assert.equal(await p.locator('#roomTitle').innerText(),'Kamar Oyen')
 await click('directory')
 await click('roomOf0')
 await click('resident0')
 await p.waitForSelector('[data-a=meet0]')
 await click('x')
 await click('outside')
 await p.setViewportSize({width:840,height:650})
 for(const id of [7,0,2,3,4,5,1,8]){
  await p.evaluate(async id=>{
   const {room}=await import('/interior.js')
   window.dispose?.()
   window.lastAction=null
   document.body.innerHTML='<div id="floor" style="height:600px;width:840px;position:relative"></div>'
   window.roomUser={avatar:6,accessory:1,decor:[1,2,3,4,5],...(id===2?{tvOn:true,tvVideo:'ABCDEFGHIJK'}:{})}
   window.dispose=room(document.querySelector('#floor'),id,window.roomUser,a=>window.lastAction=a,()=>null,()=>false,id===8?1:null)
  },id)
  await p.waitForTimeout(350)
  if(id===2){
   const tv=await p.evaluate(()=>{
    const floor=document.querySelector('#floor').getBoundingClientRect()
    const box=document.querySelector('#tvPlayer.tvScreen')
    const frame=box?.querySelector('iframe')
    const r=box?.getBoundingClientRect()
    return frame?{src:frame.src,ref:frame.referrerPolicy,fs:frame.allowFullscreen,inside:r.width>0&&r.height>0&&r.left>=floor.left&&r.right<=floor.right&&r.top>=floor.top&&r.bottom<=floor.bottom}:null
   })
   assert.ok(tv,'Layar TV iframe harus terpasang di #tvPlayer')
   assert.match(tv.src,/\/embed\/ABCDEFGHIJK\?autoplay=1/)
   assert.equal(tv.ref,'strict-origin-when-cross-origin')
   assert.equal(tv.fs,true)
   assert.equal(tv.inside,true)
  }
  if(id===7||id===2){
   const b=await p.locator('#floor canvas').boundingBox()
   const tap=(x,y)=>p.mouse.click(b.x+x*b.width/800,b.y+y*b.height/570)
   if(id===7){
    await tap(677,300)
    await p.waitForFunction(()=>window.dispose.pos().x===677&&window.dispose.pos().y===278)
    await tap(533,300)
    await p.waitForFunction(()=>window.dispose.pos().x===533&&window.dispose.pos().y===278)
   }else{
    await tap(131,170)
    await p.waitForTimeout(270)
    await tap(118,295)
    await p.waitForTimeout(150)
    await tap(545,350)
    await p.waitForFunction(()=>window.dispose.pos().x===553&&window.dispose.pos().sleep===true)
    await p.keyboard.press('e')
    await p.waitForTimeout(100)
    assert.equal(await p.evaluate(()=>window.dispose.pos().sleep),undefined)
    assert.notEqual(await p.evaluate(()=>window.lastAction),'decor')
   }
  }
  if(id===8){
   const b=await p.locator("#floor canvas").boundingBox()
   await p.mouse.click(b.x+b.width*265/800,b.y+b.height*190/570)
   assert.equal(await p.evaluate(()=>window.lastAction),"resident1")
  }
  await p.waitForTimeout(220)
  if(id===2){
   await p.evaluate(()=>{window.roomUser.tvVideo=null})
   await p.waitForSelector('#tvPlayer',{state:'detached'})
   const contact=await p.evaluate(async()=>{
    const {furnish,brushes,project}=await import('/furnish.js')
    const canvas=document.createElement('canvas')
    canvas.width=800;canvas.height=570
    const ctx=canvas.getContext('2d')
    furnish(1,brushes(ctx))
    return [-39,39].every(dx=>{
     const pixels=ctx.getImageData(Math.round(project(551,231)+dx),176,1,26).data
     return pixels.every((n,i)=>i%4!==3||n>200)
    })
   })
   assert.ok(contact,'Kedua kaki TV harus menyentuh meja')
  }
  if([7,2,8,1,3,4,5].includes(id))await p.screenshot({path:'preview-'+id+'.png'})
  if(id===7){await p.keyboard.press('e');assert.notEqual(await p.evaluate(()=>window.dispose.pos().y),278)}
 }
 assert.deepEqual(errors,[])
}finally{await browser?.close();server.close()}
