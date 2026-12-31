import {openShops} from './open-shops.js'
import {server} from './server.js'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const issues=[]
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
let browser
try{
 browser=await chromium.launch({channel:'chrome'})
 const url='http://127.0.0.1:'+server.address().port
 const p=await browser.newPage({hasTouch:true,serviceWorkers:'block',viewport:{width:390,height:844}})
 await p.route('**/cafe.js',async route=>{
  const response=await route.fetch()
  await route.fulfill({response,body:(await response.text()).replace('pickCafeGuests(random=Math.random)','pickCafeGuests(random=()=>window.rolls?.shift()??1)').replace('return {staff,update,draw,sip}','window.staff=staff;window.sip=sip;return {staff,update,draw,sip}')})
 })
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
 await p.setViewportSize({width:1120,height:710})
 await p.evaluate(()=>{localStorage.skipTime=740-Math.floor((Date.now()-Number(localStorage.kampungOrigin))/1000)})
 await click('tour');await p.click('dialog [data-a=go7]')
 await p.waitForSelector('#floor canvas')
 // Step the same service logic independently of frame rate and guest schedules.
 await p.evaluate(async()=>{
  const {createService,pickCafeGuests}=await import('/cafe.js')
  for(let mask=0;mask<16;mask++){
   let i=0
   const guests=pickCafeGuests(()=>mask&(1<<i++)?0:1)
   if(guests.length!==4||guests.some((g,j)=>!!g!==!!(mask&(1<<j))))throw Error('Wrong guest selection')
  }
  const {staff,update}=createService(()=>{})
  const run=(guests,seconds)=>{
   for(let i=0;i<seconds*60;i++)update(1/60,guests)
  }
  run([],3)
  if(staff.phase!=='idle'||staff.served.size)throw Error('Empty room')
  run(['player'],2)
  if(staff.phase!=='pour')throw Error('Expected coffee preparation')
  run([],7)
  if(staff.served.size||staff.phase!=='idle')throw Error('Cancelled order')
  run([null,'player',null,null,'pair','pair'],30)
  if(staff.served.size!==3||staff.served.has(0))throw Error('Wrong seats served')
  run([null,'player'],1)
  if(staff.served.size!==1||!staff.served.has(1))throw Error('Departed guests')
 })
 const snap=async name=>{
  if(process.env.CAFE_PREVIEW)await p.screenshot({path:'art-source/kafe-'+name+'.png'})
 }
 await p.waitForTimeout(600);await snap('kosong')
 if(process.env.CAFE_VIDEO)await p.evaluate(()=>{
  const stream=document.querySelector('#floor canvas').captureStream(30)
  const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:4000000})
  const chunks=[]
  recorder.ondataavailable=e=>chunks.push(e.data)
  window.finishCafeVideo=()=>new Promise(resolve=>{
   recorder.onstop=()=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result.split(',')[1])
    reader.readAsDataURL(new Blob(chunks))
    stream.getTracks().forEach(track=>track.stop())
   }
   recorder.stop()
  })
  recorder.start()
 })
 await click('seat1')
 const wait=async condition=>p.waitForFunction(condition,null,{timeout:16000})
 await wait(()=>window.staff?.phase==='pour'&&staff.progress>.35)
 await snap('racik')
 await wait(()=>staff.carrying&&staff.x>502&&staff.x<546)
 await snap('antar')
 await wait(()=>staff.phase==='serve'&&staff.progress>.42)
 await snap('taruh')
 await wait(()=>staff.served.size===1&&staff.carrying)
 await snap('balik')
 await wait(()=>sip(0)?.tilt>.6)
 await snap('minum')
 await wait(()=>staff.phase==='dock')
 await wait(()=>staff.phase==='idle')
 await snap('kopi')
 if(process.env.CAFE_VIDEO){
  await wait(()=>staff.phase==='idle')
  await p.waitForTimeout(500)
  writeFileSync('art-source/kafe.webm',Buffer.from(await p.evaluate(()=>finishCafeVideo()),'base64'))
 }
 await click('seat1')
 await wait(()=>!staff.served.size)
 await p.locator('.roomExit').dispatchEvent('click')
 await p.evaluate(()=>{window.rolls=[0,0,1,1]})
 await click('tour');await p.click('dialog [data-a=go7]')
 await p.waitForSelector('#floor canvas')
 await wait(()=>staff.served.size===2)
 await wait(()=>staff.phase==='idle')
 await snap('tamu')
 await p.setViewportSize({width:390,height:844})
 await click('seat1')
 await wait(()=>staff.phase==='pour'&&staff.progress>.35)
 await snap('racik-hp')
 await wait(()=>staff.served.size===3)
 await wait(()=>sip(0)?.tilt>.6)
 await snap('kopi-hp')
 await click('seat1')
 await wait(()=>staff.served.size===2)
 assert.deepEqual(issues,[])
 console.log('Coffee service passed')
}finally{await browser?.close();server.close()}
