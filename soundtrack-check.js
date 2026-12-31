import {server} from './server.js'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const p=await browser.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const origin='http://127.0.0.1:'+server.address().port
 await p.route(origin+'/fixture',r=>r.fulfill({contentType:'text/html',body:'<button>Play</button>'}))
 await p.goto(origin+'/fixture')
 await p.evaluate(async()=>{
  window.loops=[];window.gains=[]
  const start=AudioBufferSourceNode.prototype.start,connect=AudioNode.prototype.connect
  const gain=AudioContext.prototype.createGain
  AudioContext.prototype.createGain=function(){const node=gain.call(this);gains.push(node);return node}
  AudioNode.prototype.connect=function(target,...args){
   if(this instanceof AudioBufferSourceNode)this.level=target.gain
   return connect.call(this,target,...args)
  }
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.loop){
    const samples=this.buffer.getChannelData(0)
    if(Math.abs(samples[0]-samples[samples.length-1])>.00001)throw Error('Loop seam')
    const entry={duration:this.buffer.duration,offset:args[1],level:this.level,done:false}
    loops.push(entry)
    this.addEventListener('ended',()=>entry.done=true)
   }
   return start.apply(this,args)
  }
  const {environment,monitorTV}=await import('/audio.js')
  window.scene=environment
  const {timePhase}=await import('/stories.js')
  window.hour=m=>scene(timePhase(m),-1)
  window.YT={Player:class{constructor(frame,{events}){window.tv=n=>events.onStateChange({data:n})}}}
  monitorTV(document.body.appendChild(document.createElement('iframe')))
  hour(300)
 })
 await p.click('button')
 const loaded=duration=>p.waitForFunction(d=>loops.some(t=>!t.done&&Math.abs(t.duration-d)<.09),duration)
 await loaded(203.29);await loaded(53)
 await p.waitForFunction(()=>loops.every(t=>t.level.value>.98))
 await p.evaluate(()=>{tv(1);scene('pagi',2)})
 await loaded(200);await loaded(63)
 await p.waitForFunction(()=>gains[1].gain.value<.002)
 const levels=await p.evaluate(()=>loops.filter(t=>t.duration>100).map(t=>t.level.value))
 assert.ok(levels.length===2&&levels.every(v=>v>0&&v<1))
 await p.evaluate(()=>{scene('malam',0);scene('siang',3);scene('malam',2,'draw')})
 await loaded(249.35);await loaded(59);await loaded(69)
 await p.waitForFunction(()=>loops.filter(t=>!t.done).length===3)
 assert.ok(await p.evaluate(()=>gains[1].gain.value<.002&&gains[3].gain.value>.3))
 await p.evaluate(()=>{tv(2);scene('malam',2,'end')})
 await loaded(83.72)
 await p.waitForFunction(()=>gains[1].gain.value>.37)
 for(const [minute,d] of [[660,197.26],[900,221.54],[1080,257.91],[1380,216],[300,203.29]]){
  await p.evaluate(m=>hour(m),minute)
  await loaded(d)
 }
 await p.waitForFunction(()=>loops.filter(t=>!t.done).length===2)
 assert.ok(await p.evaluate(()=>loops.some(t=>!t.done&&t.duration>200&&t.offset>0)))
 assert.deepEqual(errors,[])
 console.log('Clock, crossfade, rapid changes, TV priority, results and resume OK')
}finally{await browser.close();server.close()}
