import {chromium,webkit,devices} from 'playwright-core'
import assert from 'node:assert/strict'
const name=process.argv[2]||'desktop'
const engine=name==='iphone'?webkit:chromium
const browser=await engine.launch(engine===webkit?{headless:true}:{channel:'chrome',headless:true,args:['--mute-audio']})
const p=await browser.newPage(name==='iphone'?devices['iPhone 13']:name==='android'?devices['Pixel 5']:{viewport:{width:1366,height:800}})
const click=s=>p.locator(s).last()[name==='desktop'?'click':'tap']()
const act=a=>click('[data-a="'+a+'"]:visible')
let guest
const api=async body=>{
 const r=await p.request.post('https://remi.bagasdharma.my.id/api',{data:body})
 assert.ok(r.ok(),String(r.status()))
 return r.json()
}
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log('error',e.message.slice(0,120))})
p.on('console',m=>{if(m.text().includes('Audio unavailable'))console.log(m.text())})
p.on('response',r=>{if(r.url().startsWith('https://remi.')&&r.status()>=400)console.log(r.status(),r.url())})
p.setDefaultTimeout(14500)
await p.addInitScript(()=>{
 if(self!==top)return
 if(!localStorage.profile)localStorage.profile=JSON.stringify({name:'AudioQA',registered:true,avatar:0,houseSize:2,rounds:3,decor:[1]})
 if(!window.AudioContext)return
 window.gains=[];window.starts=[];window.meters=[]
 const create=AudioContext.prototype.createGain
 AudioContext.prototype.createGain=function(){
  const g=create.call(this)
  if(gains.length<4){
   gains.push(g)
   const a=this.createAnalyser();a.fftSize=2048;g.connect(a);meters.push(a)
  }
  return g
 }
 window.peak=()=>meters.map(a=>{
  const x=new Float32Array(a.fftSize);a.getFloatTimeDomainData(x)
  return +Math.max(...x.map(Math.abs)).toFixed(5)
 })
 const start=AudioBufferSourceNode.prototype.start
 AudioBufferSourceNode.prototype.start=function(...args){starts.push([Math.round(this.buffer.duration),args.length]);return start.apply(this,args)}
})
try{
 const r=await p.goto('https://remi.bagasdharma.my.id/',{waitUntil:'domcontentloaded'})
 console.log(name,r.status(),p.viewportSize())
 if(!await p.evaluate(()=>!!window.AudioContext)){
  await click('#start .speaker')
  await click('#mix-sfx button')
  assert.equal(await p.textContent('#mix-sfx button'),'Mati')
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
  console.log('Controls only, Web Audio unavailable in this engine')
  await browser.close()
  process.exit(0)
 }
 await act('continueGame')
 await p.waitForFunction(()=>peak()[1]>.001&&peak()[3]>.0001)
 console.log('BGM and ambience',await p.evaluate(()=>[peak(),starts.slice(0,6),gains[0].context.state]))
 await act('bag')
 await p.waitForFunction(()=>peak()[2]>.001)
 await act('x')
 if(await p.locator('.dock .options').isVisible())await act('options')
 await act('sound')
 await click('#mix-sfx button')
 await p.waitForFunction(()=>gains[2].gain.value<.001)
 await click('#mix-sfx button')
 await click('#audioPanel .x')
 console.log('SFX ok',await p.evaluate(()=>[!!navigator.serviceWorker?.controller,document.body.scrollWidth]))
 await act('tour');await act('go2')
 await p.waitForSelector('#floor canvas')
 await p.waitForFunction(()=>starts.some(([d])=>d===200))
 console.log('home, foley',await p.evaluate(()=>starts.filter(x=>x[1]===3).length))
 if(await p.locator('[data-a=homeItems]').count())await act('homeItems')
 await act('tv')
 await p.fill('#videoLink','https://youtu.be/M7lc1UVf-VE')
 await act('watchVideo')
 await p.waitForSelector('#tvPlayer iframe')
 const muted=()=>p.waitForFunction(()=>gains[1].gain.value<.0001&&peak()[3]>0,null,{timeout:12000})
 try{await muted()}catch{
  const frame=p.frames().find(f=>f.url().includes('youtube-nocookie'))
  console.log('TV status',await p.evaluate(()=>!!window.YT?.Player),await frame?.evaluate(()=>[document.body.innerText.slice(0,140),document.querySelector('video')?.paused]))
  await click('#tvPlayer iframe')
  await muted()
 }
 console.log('YouTube playing',await p.evaluate(()=>[peak(),gains.map(g=>g.gain.value)]))
 assert.ok(await p.evaluate(()=>gains[2].gain.value>.75&&peak()[1]<.001))
 if(process.argv.includes('--table')){
  const code=await p.evaluate(()=>JSON.parse(localStorage.room).code)
  const {token}=await api({op:'join',code,name:'AudioTest',avatar:1})
  guest={code,token}
  await api({op:'sit',...guest})
  await act('seat0')
  await p.waitForSelector('[data-a=begin]:enabled')
  await act('begin')
  await p.waitForSelector('.table')
  await p.waitForFunction(()=>starts.some(([d])=>d===249)&&starts.some(([d])=>d===3))
  await p.waitForTimeout(2700)
  assert.ok(await p.evaluate(()=>document.querySelector('#tvPlayer.audioOnly')&&gains[1].gain.value<.001&&peak()[3]>.00001))
  await act('draw')
  await p.waitForFunction(()=>peak()[2]>.0001)
  console.log('Table: music muted, ambience and draw audible',await p.evaluate(()=>peak()))
  await act('exit');await act('backHouse')
  await p.waitForSelector('[data-a=homeItems]')
  await api({op:'backHouse',...guest})
  await api({op:'leave',...guest});guest=null
 }
 if(await p.locator('[data-a=homeItems]').count())await act('homeItems')
 await act('tv');await act('power')
 await p.waitForFunction(()=>gains[1].gain.value>.37&&peak()[1]>.001)
 console.log('TV off, BGM back',await p.evaluate(()=>peak()))
 assert.deepEqual(errors,[])
} catch(e){
 console.log('diagnostic',await p.evaluate(()=>[document.querySelector('h2')?.textContent,window.starts?.slice(-6),window.gains?.map(g=>g.gain.value),window.peak?.()]).catch(()=>[]))
 throw e
} finally{
 if(guest)await api({op:'leave',...guest}).catch(()=>{})
 if(await p.locator('.table').count()){
  await act('exit').catch(()=>{})
  await act('leave').catch(()=>{})
 }
 if(await p.locator('#inside').count()){
  if(await p.locator('dialog[open] .x').count())await click('dialog[open] .x').catch(()=>{})
  await act('outside').catch(()=>{})
  if(await p.locator('[data-a=leave]:visible').count())await act('leave')
  await p.waitForSelector('#village',{timeout:4000}).catch(()=>{})
 }
 await browser.close()
}
