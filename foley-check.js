import {server} from './server.js'
import {chromium} from 'playwright-core'
import {openShops} from './open-shops.js'
import {clips} from './public/foley.js'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const p=await b.newPage({viewport:{width:1040,height:740},serviceWorkers:'block'})
 await openShops(p)
 p.setDefaultTimeout(12000)
 const errors=[]
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 await p.addInitScript(({clips,record})=>{
  localStorage.profile=JSON.stringify({registered:true,playerId:'PLR-SFX123',houseCode:'SFX123',name:'Audio',avatar:0,rounds:5,coins:500,decor:[1,2,4],fruit:3})
  window.sounds=[]
  window.recorded=[]
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){
   const cue=Object.keys(clips).find(k=>clips[k][0]===args[1]&&args.length===3)
   if(cue)sounds.push(cue)
   return start.apply(this,args)
  }
  if(record){
   const connect=AudioNode.prototype.connect
   AudioNode.prototype.connect=function(to,...rest){
    if(to===this.context.destination&&this instanceof GainNode){
     const recorder=this.context.createScriptProcessor(4096,2,1)
     window.sampleRate=this.context.sampleRate
     recorder.onaudioprocess=e=>{
      const a=e.inputBuffer.getChannelData(0)
      const bytes=new Uint8Array(new Int16Array(a.map(n=>Math.max(-1,Math.min(1,n))*32767)).buffer)
      recorded.push(btoa(String.fromCharCode(...bytes)))
     }
     connect.call(this,recorder);recorder.connect(to)
    }
    return connect.call(this,to,...rest)
   }
  }
 },{clips,record:!!process.env.RECORD_FOLEY})
 await p.goto('http://127.0.0.1:'+server.address().port)
 const click=a=>p.locator('[data-a="'+a+'"]:visible').last().click()
 const count=()=>p.evaluate(()=>sounds.filter(x=>/\d$/.test(x)).length)
 await click('continueGame')
 await p.waitForTimeout(1400)
 await p.keyboard.down('d');await p.waitForTimeout(1050);await p.keyboard.up('d')
 await p.waitForTimeout(150)
 const n=await count()
 assert.ok(n>=3)
 await p.waitForTimeout(350);assert.equal(await count(),n)
 await click('bag');await click('x')
 await click('tour');await click('go2')
 await p.waitForSelector('#floor canvas')
 await p.keyboard.down('s');await p.waitForTimeout(500)
 const blocked=await count()
 await p.waitForTimeout(500);assert.equal(await count(),blocked)
 await p.keyboard.up('s')
 await click('homeItems');await click('wardrobe');await click('tryOn0');await click('x')
 await click('homeItems');await click('tv');await click('power')
 await click('outside');await click('leave')
 await click('tour');await click('go4')
 await p.waitForSelector('#floor canvas')
 await click('seat0');await click('purchase-outfit-1');await p.waitForTimeout(800);await click('x')
 const log=await p.evaluate(()=>sounds)
 console.log(log.join(' '))
 for(const k of ['bag','map','open','closet','wear','tv','shut','bell','pay'])assert.ok(log.includes(k),k)
 const steps=log.filter(k=>/\d$/.test(k))
 assert.ok(steps.every((k,i)=>k!==steps[i-1]))
 assert.equal(new Set(steps.slice(0,4).map(k=>k.at(-1))).size,4)
 if(process.env.RECORD_FOLEY){
  const [rate,data]=await p.evaluate(()=>[sampleRate,recorded])
  console.log('Recording',rate)
  writeFileSync('audio-preview/Foley/test.pcm',Buffer.concat(data.map(s=>Buffer.from(s,'base64'))))
 }
 await click('sound');await p.click('#mix-sfx button');await p.click('#audioPanel .x')
 await p.keyboard.down('a');await p.waitForTimeout(550);await p.keyboard.up('a')
 assert.deepEqual(await p.evaluate(()=>sounds),log)
 assert.deepEqual(errors,[])
 console.log('Foley OK')
}finally{await b.close();server.close()}

