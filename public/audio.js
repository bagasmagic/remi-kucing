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
let auto=saved.auto!==false,playing=false,ctx,panel,drawIcons,night=true
const buses={},buffers=new Map(),last={}
const gain=k=>off[k]?0:levels[k]/100
export const silent=()=>!gain('master')||!['music','sfx','ambience'].some(gain)

function update(){
 const duck=auto&&playing
 if(ctx)for(const k in buses){
  const level=gain(k)*(k==='music'&&duck?0:k==='ambience'&&!night ? .12 : 1)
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
function start(buffer,bus,loop=false,rate=1,volume=1,pan=0,delay=0){
 const src=ctx.createBufferSource(),level=ctx.createGain()
 src.buffer=buffer;src.loop=loop;src.playbackRate.value=rate
 level.gain.value=volume
 src.connect(level)
 if(pan&&ctx.createStereoPanner){
  const pos=ctx.createStereoPanner()
  pos.pan.value=pan;level.connect(pos).connect(buses[bus])
 }else level.connect(buses[bus])
 src.start(ctx.currentTime+delay)
}
const beds=new Set()
function unlock(){
 if(!window.AudioContext)return
 if(!ctx){
  ctx=new AudioContext()
  for(const k in labels){
   buses[k]=ctx.createGain()
   buses[k].gain.value=0
   buses[k].connect(k==='master'?ctx.destination:buses.master)
  }
  update()
 }
 if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 for(const [name,bus] of [['music','music'],['night','ambience']]){
  if(beds.has(name))continue
  beds.add(name)
  load(name).then(buffer=>buffer?start(buffer,bus,true):beds.delete(name))
 }
}
for(const event of ['pointerdown','keydown','click'])document.addEventListener(event,unlock,true)
export function environment(minute){
 const next=minute>=1080||minute<330
 if(next!==night){night=next;update()}
}
export async function sound(type,pan=0){
 if(!ctx||!gain('master')||!gain('sfx'))return
 let name=type
 if(['take','drop','move'].includes(type)){
  last[type]=((last[type]??0)+1+Math.floor(Math.random()*3))%4
  name+=last[type]+1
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
