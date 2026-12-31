import {openShops} from './open-shops.js'
import {server} from './server.js'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const sizes=[[1920,951],[1024,768],[1280,720],[390,844],[844,390],[320,568],[768,1024],[1366,768]]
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
 await openShops(p)
 await p.goto(url)
 await click('authTab-register')
 await p.fill('#name','Belang')
 await p.fill('#pin','130701')
 await click('signup')
 await p.click('#coach .skip')
 await p.waitForSelector('#village canvas')
 async function checkRoom(id){
  for(const [width,height] of [...sizes,[568,320],[360,740]]){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(120)
   const errors=await p.evaluate(()=>{
    const bad=[]
    const floor=document.querySelector('#floor').getBoundingClientRect()
    const canvas=document.querySelector('#floor canvas').getBoundingClientRect()
    if(Math.abs(canvas.width/canvas.height-800/570)>.01||canvas.bottom>floor.bottom+2)bad.push(['canvas',canvas.width,canvas.height,floor.height])
    const mobile=matchMedia('(max-width:960px),(max-height:539px)').matches
    const tools=document.querySelector('#roomTools').getBoundingClientRect()
    for(const e of document.querySelectorAll('.roomTop button,#roomTitle,#roomTools button,#roomTools .capacity')){
     const r=e.getBoundingClientRect()
     if(!r.width)continue
     if(e.matches('#roomTools button')){
      if(mobile){
       const icon=e.querySelector('svg')?.getBoundingClientRect()
       if(!icon||icon.bottom>r.bottom-9||r.width<44||r.height<44||Math.abs(r.top-tools.top)>10)bad.push(['bar',e.dataset.a])
      }else if(e.closest('.roomSocial')?r.right>floor.left:r.left<floor.right)bad.push(['side',e.dataset.a])
     }
     if(r.left<0||r.right>innerWidth+1||r.bottom>innerHeight||e.scrollWidth>e.clientWidth+1||r.top<0||(r.top<floor.bottom&&r.bottom>floor.top&&r.right>floor.left&&r.left<floor.right))bad.push(e.dataset.a||e.id||e.className)
    }
    return bad
   })
   if(errors.length)issues.push([id,width,errors])
   if(process.env.ROOM_PREVIEW&&[390,1366,320,844].includes(width))await p.screenshot({path:'art-source/room-'+id+'-'+width+'.png'})
  }
 }
 for(const id of process.env.EXIT_ONLY?[1]:[1,0,3,4,5,7,8,2]){
  await click('tour');await p.click('dialog [data-a="go'+id+'"]')
  await p.waitForSelector('#floor canvas')
  if(id===8){await p.waitForSelector('.tenants');await click('x')}
  if(id===2)await p.waitForSelector('.privateTools')
  await p.waitForTimeout(450)
  if(id===1){
   const exit=p.locator('#floor .roomExit')
   await exit.waitFor()
   assert.equal(await exit.innerText(),'')
   assert.equal(await p.locator('.roomTop [data-a=outside]').count(),0)
   for(const [width,height] of [[390,844],[1366,768]]){
    await p.setViewportSize({width,height})
    await p.keyboard.down('w');await exit.waitFor({state:'hidden'});await p.keyboard.up('w')
    await p.keyboard.down('s');await exit.waitFor();await p.keyboard.up('s')
   }
  }
  await checkRoom(id)
  if(id===8){await click('directory');await click('roomOf0');await checkRoom('tenant')}
  if(id!==2){await click('outside');await p.waitForSelector('#village canvas')}
 }
 console.log(JSON.stringify(issues))
 assert.deepEqual(issues,[])
}finally{await browser?.close();server.close()}
