import {server} from './server.js'
import {chromium} from 'playwright-core'
import {openShops} from './open-shops.js'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'})
 page.setDefaultTimeout(9000)
 await openShops(page)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 await page.addInitScript(()=>{
  window.bus=[];window.starts=[]
  const gain=AudioContext.prototype.createGain,start=AudioBufferSourceNode.prototype.start
  AudioContext.prototype.createGain=function(){const node=gain.call(this);bus.push(node);return node}
  AudioBufferSourceNode.prototype.start=function(...args){starts.push(this.buffer.duration);return start.apply(this,args)}
 })
 await page.goto('http://127.0.0.1:'+server.address().port)
 const click=a=>page.click('[data-a="'+a+'"]:visible')
 const close=()=>page.click('#audioPanel .x')
 await page.click('#start .speaker')
 await page.waitForFunction(()=>starts.some(n=>n>120)&&starts.some(n=>n>=52&&n<75))
 await page.click('#mix-sfx button')
 await page.fill('#vol-music','53')
 await close()
 await page.reload()
 await page.click('#start .speaker')
 assert.equal(await page.inputValue('#vol-music'),'53')
 assert.equal(await page.textContent('#mix-sfx button'),'Mati')
 await page.click('#mix-sfx button')
 await page.evaluate(async()=>{
  const {monitorTV}=await import('/audio.js')
  window.YT={Player:class{constructor(frame,{events}){window.tv=n=>events.onStateChange({data:n})}}}
  const box=document.createElement('div')
  box.id='tvPlayer'
  document.body.append(box)
  monitorTV(box.appendChild(document.createElement('iframe')))
 })
 const level=n=>page.waitForFunction(n=>Math.abs(bus[1].gain.value-n)<.005,n)
 await level(.53)
 await page.evaluate(()=>tv(1))
 await level(0)
 assert.ok(await page.evaluate(()=>bus[2].gain.value>.7&&bus[3].gain.value>0))
 await page.evaluate(()=>tv(2))
 await level(.53)
 await page.click('#mix-music button')
 await page.evaluate(()=>{tv(1);tv(2)})
 await level(0)
 await page.click('#mix-music button')
 await page.evaluate(()=>tv(1))
 await page.click('#audioPanel [type=checkbox]')
 await level(.53)
 await page.click('#audioPanel [type=checkbox]')
 await level(0)
 await page.evaluate(()=>document.querySelector('#tvPlayer').remove())
 await level(.53)
 await close()
 // Exercise real offline snapshots, including in-place pile mutations.
 const cues=await page.evaluate(async()=>{
  const {deal,meld,step,view}=await import('./game.js')
  const {capture,transition}=await import('./motion.js')
  const fresh=()=>{
   const s=deal([{name:'A'},{name:'B'}],2)
   s.turn=0;s.phase='draw';s.j=9
   return s
  }
  const play=async(s,a,c)=>{
   const prev=view(s,0),index=starts.length
   step(s,0,a,c)
   transition(capture(),prev,view(s,0))
   for(let i=0;i<100&&starts.length===index;i++)await new Promise(r=>setTimeout(r,20))
   return starts.slice(index).map(n=>Math.round(n*100)/100)
  }
  const s=fresh()
  s.phase='discard';s.j=4;s.pile=[3]
  Object.assign(s.players[0],{hand:[4,5,25,32],groups:[meld([14,15,16],9,false)]})
  const result=[await play(s,'discard',32),await play(s,'ceki')]
  for(const count of [1,3,6]){
   const g=fresh()
   g.pile=[32,1,2,3,5,6].slice(0,count)
   g.players[0].hand=[30,31,21,49,10]
   result.push(await play(g,'take',{card:32,picks:[30,31]}))
  }
  return result
 })
 assert.deepEqual(cues,[[.22],[1.3],[.45],[.58],[.77]])
 await click('authTab-register')
 await page.fill('#name','RemiAudio')
 await page.fill('#pin','123456')
 await click('signup')
 await page.waitForSelector('#start',{state:'hidden'})
 await page.click('#coach .skip')
 await click('lobby');await click('seat0');await click('offline');await click('start-offline')
 await click('lessonSkip')
 await page.waitForSelector('.table .speaker')
 await page.waitForFunction(()=>starts.some(n=>n>2.9&&n<3.2))
 for(const width of [320,390,1024]){
  await page.setViewportSize({width,height:700})
  await page.click('.table .speaker')
  const data=await page.evaluate(()=>[document.querySelector('.navRight').getBoundingClientRect().right,document.querySelector('#audioPanel').scrollWidth-document.querySelector('#audioPanel').clientWidth])
  console.log(width,data)
  assert.ok(data[0]<=width&&data[1]<=1)
  await close()
 }
 assert.deepEqual(errors,[])
 console.log('Audio OK')
}finally{await browser.close();server.close()}
