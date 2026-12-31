import {server} from './server.js'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {clips} from './public/foley.js'
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:390,height:844}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(5500)
 await p.addInitScript(()=>{
  localStorage.profile=JSON.stringify({registered:true,name:'Mimi',fruit:3,coins:25,avatar:0,rounds:3})
  window.played=[]
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){
   if(args.length===3)played.push([args[1],this.playbackRate.value,this.buffer])
   return start.apply(this,args)
  }
 })
 await p.goto('http://127.0.0.1:'+server.address().port)
 await p.click('[data-a=continueGame]')
 await p.waitForSelector('#village canvas')
 for(const [kind,amount,cue,expected] of [['coin',25,'sell','50'],['catnip',3,'store','2/6'],['fish',1,'reward','3/6']]){
  await p.evaluate(async({kind,amount})=>{
   const {collectReward}=await import('./rewards.js')
   if(kind==='fish')document.querySelector('dialog').showModal()
   collectReward({coins:50,fruit:kind==='coin'?3:6,fish:kind==='fish'?[2]:[]},{kind,amount,id:2})
  },{kind,amount})
  await p.waitForSelector('.rewardItem')
  const selector=kind==='coin'?'[data-a=wallet]':kind==='fish'?'.rewardReceiver':'[data-a=bag]'
  if(kind==='coin')await p.waitForFunction(()=>{const n=+document.querySelector('[data-a=wallet]').innerText;return n>25&&n<50})
  await p.waitForFunction(expected=>document.querySelector(expected[0]).innerText.trim()===expected[1],[selector,expected])
  await p.waitForFunction(t=>played.some(a=>a[0]===t),clips[cue][0])
  console.log(kind,expected,await p.locator('.rewardAmount').innerText())
  await p.waitForSelector('.rewardFlight',{state:'detached'})
 }
 assert.deepEqual(errors,[])
 if(process.env.REWARD_AUDIO){
  const samples=await p.evaluate(async cues=>{
   const c=new OfflineAudioContext(1,24000*4,24000)
   cues.forEach(([time,length,volume],i)=>{
    const [,rate,buffer]=played.find(v=>v[0]===time)
    const src=c.createBufferSource(),g=c.createGain()
    src.buffer=buffer;src.playbackRate.value=rate;g.gain.value=.82*volume
    src.connect(g).connect(c.destination);src.start(.08+i*1.3,time,length)
   })
   return Array.from((await c.startRendering()).getChannelData(0))
  },[[...clips.sell,.92],[...clips.store,.78],[...clips.reward,.78]])
  const wav=Buffer.alloc(44+samples.length*2)
  wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8)
  wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22)
  wav.writeUInt32LE(24000,24);wav.writeUInt32LE(48000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34)
  wav.write('data',36);wav.writeUInt32LE(wav.length-44,40)
  samples.forEach((x,i)=>wav.writeInt16LE(Math.round(x*32767),44+i*2))
  writeFileSync('audio-preview/reward-test.wav',wav)
 }
}finally{await browser.close();server.close()}
