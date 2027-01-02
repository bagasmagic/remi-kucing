import {rainAt} from './weather.js'
import {clips} from './foley.js'
const labels={master:'Volume utama',music:'Musik latar (BGM)',sfx:'Efek suara (SFX)',ambience:'Suara lingkungan'}
const defaults={master:80,music:38,sfx:80,ambience:32}
const key='remiAudio1'
let saved={}
try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
const levels={},off={}
for(const channel in labels){
 const value=saved.levels?.[channel]
 levels[channel]=Number.isInteger(value)&&value>=0&&value<=100?value:defaults[channel]
 off[channel]=saved.off?.[channel]??(channel==='master'&&localStorage.getItem('mute')==='yes')
}
let auto=saved.auto!==false,playing=false,ctx,panel,drawIcons,decoder
const buses={},buffers=new Map(),last={}
const gain=k=>off[k]?0:levels[k]/100
export const silent=()=>!gain('master')||!['music','sfx','ambience'].some(gain)

function update(){
 const duck=auto&&playing
 if(ctx)for(const k in buses){
  const level=gain(k)*(k==='music'&&duck?0:1)
  buses[k].gain.setTargetAtTime(level,ctx.currentTime,k==='music' ? .16 : .025)
 }
 if(panel){
  const hint=panel.querySelector('small')
  hint.textContent=duck?'Musik sedang dibisukan.':'Atur volume video di YouTube.'
  for(const k in labels){
   const row=panel.querySelector('#mix-'+k)
   row.querySelector('output').textContent=levels[k]+'%'
   const button=row.querySelector('button')
   button.textContent=off[k]?'Mati':'Aktif'
   button.setAttribute('aria-pressed',String(!off[k]))
   button.setAttribute('aria-label',(off[k]?'Aktifkan ':'Matikan ')+labels[k])
  }
 }
 drawIcons?.()
}
function load(name){
 if(!buffers.has(name)){
  buffers.set(name,fetch('/rc-'+name+'.mp3').then(r=>{
   if(!r.ok)throw Error(r.status)
   return r.arrayBuffer()
  }).then(data=>ctx.decodeAudioData(data)).catch(()=>{buffers.delete(name);return null}))
 }
 return buffers.get(name)
}
function start(buffer,bus,loop=false,rate=1,volume=1,pan=0,delay=0,clip){
 const src=ctx.createBufferSource(),level=ctx.createGain()
 src.buffer=buffer;src.loop=loop;src.playbackRate.value=rate
 level.gain.value=volume
 src.connect(level)
 if(pan&&ctx.createStereoPanner){
  const pos=ctx.createStereoPanner()
  pos.pan.value=pan;level.connect(pos).connect(buses[bus])
 }else level.connect(buses[bus])
 if(clip)src.start(ctx.currentTime+delay,...clip)
 else src.start(ctx.currentTime+delay)
 return {src,level}
}
// Decode long tracks at their native rate. Keep only live sources and fade tails.
const positions=new Map()
const score={bus:'music'},outside={bus:'ambience'},inside={bus:'ambience'}
const phaseIds={pagi:1,siang:2,sore:3,malam:4,dini_hari:5}
// Warung, Pos Ronda, Rumahku, Minimarket, Butik, Griya Perabot, Rumah Teman, Kafe, Kos.
const rooms=[8,9,6,7,7,7,6,8,6]
let scene={time:1,room:0}

function fade(track,target,seconds){
 const now=ctx.currentTime,g=track.level.gain
 if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(now)
 else{
  const current=g.value
  g.cancelScheduledValues(now)
  g.setValueAtTime(current,now)
 }
 g.linearRampToValueAtTime(target,now+seconds)
}
function retire(track,seconds){
 if(!track)return
 const {name,source,level,started,offset}=track
 positions.set(name,(ctx.currentTime-started+offset)%source.buffer.duration)
 fade(track,0,seconds)
 source.onended=()=>{source.disconnect();level.disconnect()}
 source.stop(ctx.currentTime+seconds+.03)
}
// Smooth small endpoint differences left by MP3 encoding without moving the beat.
function smoothJoin(buffer){
 const size=Math.min(Math.round(buffer.sampleRate*.008),Math.floor(buffer.length/2))
 for(let c=0;c<buffer.numberOfChannels;c++){
  const samples=buffer.getChannelData(c),end=samples.length-1
  const delta=(samples[0]-samples[end])*.5
  for(let i=0;i<size;i++){
   const adjustment=delta*(1-i/size)**2
   samples[i]-=adjustment
   samples[end-i]+=adjustment
  }
 }
}
async function switchLoop(slot,id,volume){
 const name=(slot===score?'score':'air')+String(id).padStart(2,'0')
 const seconds=slot===score?2.6:3.4
 const changed=slot.volume!==volume
 slot.volume=volume
 if(slot.pending?.name===name)return
 slot.pending?.controller.abort()
 slot.pending=null
 if(slot.live?.name===name){
  if(changed)fade(slot.live,volume,seconds)
  return
 }
 if(!id){
  retire(slot.live,seconds);slot.live=null
  return
 }
 if(slot.failed===name&&performance.now()<slot.retry)return
 const controller=new AbortController()
 const request=slot.pending={name,controller}
 try{
  const response=await fetch('/rc-'+name+'.mp3',{signal:controller.signal})
  if(!response.ok)throw Error(response.status)
  const data=await response.arrayBuffer()
  if(slot.pending!==request)return
  const buffer=await decoder.decodeAudioData(data)
  if(slot.pending!==request)return
  smoothJoin(buffer)
  const source=ctx.createBufferSource(),level=ctx.createGain()
  source.buffer=buffer;source.loop=true
  level.gain.value=0
  source.connect(level).connect(buses[slot.bus])
  const offset=positions.get(name)??0
  const started=ctx.currentTime
  source.start(started,offset)
  const old=slot.live
  slot.live={name,source,level,started,offset}
  fade(slot.live,slot.volume,old?seconds:1.2)
  retire(old,seconds)
  slot.failed=null
 }catch(error){
  if(slot.pending===request){
   slot.failed=name;slot.retry=performance.now()+15000
   console.warn('Audio unavailable',name,error.message)
  }
 }finally{
  if(slot.pending===request)slot.pending=null
 }
}
// Stereo wash and individual impacts on a seamless, reusable noise bed.
let rainBuffer,rainTrack
function rainSound(room){
 const amount=rainAt()
 if(!amount){
  if(rainTrack){
   fade(rainTrack,0,.6)
   rainTrack.src.stop(ctx.currentTime+.65)
   rainTrack=null
  }
  return
 }
 if(!rainBuffer){
  const rate=24000,size=rate*11
  rainBuffer=ctx.createBuffer(2,size,rate)
  for(let c=0;c<2;c++){
   const samples=rainBuffer.getChannelData(c)
   let low=0,high=0
   for(let i=0;i<size;i++){
    const noise=Math.random()*2-1
    low+=.07*(noise-low)
    high+=.56*(noise-high)
    samples[i]=low*.75+high*.17
   }
   for(let k=0;k<1450;k++){
    const at=Math.floor(Math.random()*size),pitch=.18+Math.random()*.8
    const amp=.05+Math.random()**5*.48
    for(let i=0;i<600;i++){
     samples[(at+i)%size]+=amp*Math.sin(i*pitch*(1+i*.0007))*Math.exp(-i/100)
    }
   }
  }
  smoothJoin(rainBuffer)
 }
 rainTrack??=start(rainBuffer,'ambience',true,1,0)
 const volume=amount*(!room ? .88 : room===9||room===10 ? .61 : .34)
 if(volume!==rainTrack.volume){
  fade(rainTrack,volume,.65)
  rainTrack.volume=volume
 }
}
function applyScene(){
 if(!ctx)return
 const {time,room}=scene
 rainSound(room)
 switchLoop(score,room||time,1)
 switchLoop(outside,time,!room?1:room===9 ? .55:.22)
 switchLoop(inside,room,room===9||room===10 ? .44:.82)
}
export function environment(phase,place,game){
 const time=phaseIds[phase]||1
 const room=game==='end'?10:game?9:rooms[place]||0
 scene={time,room}
 applyScene()
}

function unlock(){
 if(!window.AudioContext)return
 if(!ctx){
  ctx=new AudioContext()
  load('foley')
  decoder=window.OfflineAudioContext?new OfflineAudioContext(2,1,24000):ctx
  for(const k in labels){
   buses[k]=ctx.createGain()
   buses[k].gain.value=0
   buses[k].connect(k==='master'?ctx.destination:buses.master)
  }
  update()
 }
 if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 applyScene()
}
for(const event of ['pointerdown','keydown','click'])document.addEventListener(event,unlock,true)
// One shared, decoded recording bank. Cancel obsolete effects on rapid actions.
const voices=new Map()
export function stopEffect(group){
 const voice=voices.get(group)
 if(!voice)return
 voices.delete(group)
 if(!voice.src)return
 voice.level.gain.setTargetAtTime(0,ctx.currentTime,.009)
 voice.src.stop(ctx.currentTime+.05)
}
export async function effect(name,{volume=1,pan=0,delay=0,rate=1,group=name}={}){
 if(!ctx||!gain('master')||!gain('sfx')||document.hidden||!clips[name])return
 const previous=voices.get(group)
 if(previous?.name===name&&ctx.currentTime-previous.time<.105)return
 stopEffect(group)
 const voice={name,time:ctx.currentTime}
 voices.set(group,voice)
 const buffer=await load('foley')
 if(voices.get(group)!==voice)return
 if(!buffer||ctx.currentTime-voice.time>(group==='step' ? .075:.65)||document.hidden||!gain('sfx')||!gain('master')){
  voices.delete(group);return
 }
 const speed=rate*(.976+Math.random()*.048)
 Object.assign(voice,start(buffer,'sfx',false,speed,.82*volume,pan,delay,clips[name]))
 voice.src.onended=()=>{if(voices.get(group)===voice)voices.delete(group)}
}

// The bob reaches its lowest point at each multiple of pi, when a paw lands.
const remaining=[]
let previousStep=-1
export function createGait(){
 let progress=.65
 return (distance,surface)=>{
  const before=Math.floor(progress)
  progress+=distance/51
  if(Math.floor(progress)!==before){
   // Exhaust each set before shuffling again, including across surface changes.
   if(!remaining.length)remaining.push(0,1,2,3)
   let index=Math.floor(Math.random()*remaining.length)
   if(remaining[index]===previousStep)index=(index+1)%remaining.length
   const [variant]=remaining.splice(index,1)
   previousStep=variant
   const left=before%2===0
   effect(surface+variant,{group:'step',pan:left?-.075:.075,
    volume:(left ? .77:.7)*(.91+Math.random()*.16),rate:.97+Math.random()*.09})
  }
  return progress*Math.PI
 }
}
export async function sound(type,pan=0){
 if(!ctx||!gain('master')||!gain('sfx'))return
 let name=type
 if(['take','drop','move'].includes(type)){
  last[type]=((last[type]??0)+1+Math.floor(Math.random()*3))%4
  name+=last[type]+1
 }
 if(type==='kentongan'){
  // Three hollow wooden bamboo knocks for Festival Malam Kentongan.
  const base=ctx.currentTime+.02
  for(let k=0;k<3;k++){
   const t0=base+k*.24
   const osc=ctx.createOscillator(),env=ctx.createGain(),flt=ctx.createBiquadFilter()
   osc.type='triangle'
   osc.frequency.setValueAtTime(k===2?520:460,t0)
   osc.frequency.exponentialRampToValueAtTime(k===2?340:300,t0+.11)
   flt.type='bandpass';flt.frequency.value=620;flt.Q.value=2.4
   env.gain.setValueAtTime(.0001,t0)
   env.gain.linearRampToValueAtTime(.52,t0+.008)
   env.gain.exponentialRampToValueAtTime(.0001,t0+.14)
   osc.connect(flt).connect(env).connect(buses.sfx)
   osc.start(t0);osc.stop(t0+.16)
  }
  return
 }
 if(type==='deal'){
  for(const cue of ['ceki','turn','scoop1','scoop2','scoop3'])load(cue)
  for(const variant of ['take','drop','move'])for(let i=1;i<=4;i++)load(variant+i)
  const [shuffle,slide]=await Promise.all([load('shuffle'),load('take1')])
  if(shuffle)start(shuffle,'sfx',false,1.23,.56)
  if(slide)for(let i=0;i<6;i++)start(slide,'sfx',false,1+i*.028,.36,(i%3-1)*.4,.25+i*.135)
  return
 }
 const buffer=await load(name)
 if(buffer)start(buffer,'sfx',false,['take','drop','move'].includes(type) ? .96+Math.random()*.08 : 1,type==='turn' ? .46 : .78,pan,type==='turn' ? .32 : 0)
}
export function audioSettings(refresh){
 drawIcons=refresh
 if(!panel){
  panel=document.createElement('dialog')
  panel.id='audioPanel'
  panel.setAttribute('aria-labelledby','audioTitle')
  panel.innerHTML='<button class="x" aria-label="Tutup">×</button><h2 id="audioTitle">Pengaturan suara</h2>'+
   Object.keys(labels).map(k=>'<div id="mix-'+k+'"><label for="vol-'+k+'">'+labels[k]+'</label><button></button><input id="vol-'+k+'" type="range" min="0" max="100" value="'+levels[k]+'"><output></output></div>').join('')+
   '<label><input type="checkbox" aria-describedby="videoVolumeHint"> Bisukan BGM saat YouTube aktif</label><small id="videoVolumeHint" aria-live="polite"></small>'
  document.body.append(panel)
  panel.querySelector('.x').onclick=()=>panel.close()
  function save(){
   update()
   try{localStorage.setItem(key,JSON.stringify({levels,off,auto}))}catch{}
  }
  for(const k in labels){
   const row=panel.querySelector('#mix-'+k),slider=row.querySelector('input')
   row.querySelector('button').onclick=()=>{
    off[k]=!off[k]
    if(!off[k]&&!levels[k])slider.value=levels[k]=defaults[k]
    save()
    if(k==='sfx')sound('take')
   }
   slider.oninput=()=>{levels[k]=slider.valueAsNumber;off[k]=!levels[k];save()}
   if(k==='sfx')slider.onchange=()=>sound('take')
  }
  const check=panel.querySelector('[type=checkbox]')
  check.checked=auto
  check.onchange=()=>{auto=check.checked;save()}
 }
 update();panel.showModal()
}

// Bind once per iframe, including when the same TV stays alive at the card table.
let api,detach
function youtube(){
 if(window.YT?.Player)return Promise.resolve(window.YT)
 if(!api)api=new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  window.onYouTubeIframeAPIReady=()=>resolve(window.YT)
  script.src='https://www.youtube.com/iframe_api'
  script.onerror=()=>{api=null;reject(Error('YouTube API'))}
  document.head.append(script)
 })
 return api
}
export function monitorTV(frame){
 detach?.()
 let active=true,player
 function state(value){
  if(!active||value===3)return
  playing=value===1
  update()
 }
 const observer=new MutationObserver(()=>{if(!frame.isConnected)cleanup()})
 function cleanup(){
  if(!active)return
  detach=null
  observer.disconnect()
  state(0);active=false
  player?.destroy?.()
 }
 detach=cleanup
 observer.observe(document.body,{childList:true})
 youtube().then(YT=>{
  if(!active||!frame.isConnected)return
  player=new YT.Player(frame,{events:{
   onReady:e=>state(e.target.getPlayerState()),
   onStateChange:e=>state(e.data),
   onError:()=>state(0),onAutoplayBlocked:()=>state(0)
  }})
 }).catch(()=>state(0))
}
