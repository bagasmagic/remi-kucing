const $=s=>document.querySelector(s)
const scope=()=>$('dialog[open]')||$('#coach')||$('#start:not([hidden])')||$('main')
const visible=b=>!b.matches(':disabled')&&!b.closest('[inert],[hidden]')&&b.checkVisibility({visibilityProperty:true})&&b.getClientRects().length
const controls=root=>[...root.querySelectorAll('button,details:not([aria-disabled=true])>summary,select,input,a[href],[role=button]')].filter(visible)
let cursor,owner,action,previous=[],held=new Set(),frame,active
const repeat=new Map()
let pendingDraw=false,lastCard,restore=false,seen=false

const marker=document.createElement('div')
marker.id='padArrow'
marker.hidden=true
const guide=document.createElement('dialog')
guide.id='padGuide'
guide.setAttribute('aria-labelledby','padTitle')

const profiles={
 xbox:['Xbox','View','Menu','LT','RT'],
 ps:['PlayStation','Share','Options','L2','R2']
}
function detect(id){
 return /dualsense|dualshock|playstation|ps[345]|054c/i.test(id)?'ps':'xbox'
}
let profile,device
function identify(id){
 device='padLayout:'+id
 profile=detect(id)
 try{
  const saved=localStorage.getItem(device)
  if(saved?.startsWith('ps'))profile='ps'
  else if(saved==='legacy'||saved==='xbox')profile='xbox'
  seen=localStorage.getItem('padGuide2:'+profile)==='1'
 }catch{seen=false}
 renderGuide()
}
const shapes=['M5 5L19 19M19 5L5 19','M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0','M4 4H20V20H4Z','M12 3L22 20H2Z']
function face(i){
 if(!profile.startsWith('ps'))return 'ABXY'[i]
 return '<svg class="padShape" viewBox="0 0 24 24" role="img" aria-label="'+['Silang','Lingkaran','Kotak','Segitiga'][i]+'"><path d="'+shapes[i]+'"/></svg>'
}
function cycle(step){
 const keys=Object.keys(profiles)
 profile=keys[(keys.indexOf(profile)+step+keys.length)%keys.length]
 try{localStorage.setItem(device,profile)}catch{}
 renderGuide()
}
function showPadHint(){
 const key=profile.startsWith('ps')?'cross':'a'
 const root=document.documentElement
 if(root.dataset.padHint!==key)root.dataset.padHint=key
}
function renderGuide(){
 showPadHint()
 const [name,chat,exit,help,handKey]=profiles[profile]
 const rows=[['Analog kiri','Jalan di kampung'],['D-pad','Pindah kartu atau menu'],[face(0),'Pilih atau berinteraksi'],[face(1),'Kembali'],[face(2),'Ambil dari dek'],[face(3),'Buang kartu atau Ceki!'],[chat,'Buka pesan cepat'],[exit,'Konfirmasi keluar meja'],[handKey,'Ke kartu tangan'],[help,'Buka panduan ini']]
 guide.innerHTML='<h2 id="padTitle">Panduan controller</h2>'+
 '<div class="padType"><button aria-label="Jenis sebelumnya">&lsaquo;</button><strong>'+name+'</strong><button aria-label="Jenis berikutnya">&rsaquo;</button></div>'+
 '<p>Panah kuning menandai kartu yang kamu tuju.</p><dl>'+
 rows.map(([key,label])=>'<dt>'+key+'</dt><dd>'+label+'</dd>').join('')+
 '</dl><button class="primary">'+face(0)+' &nbsp; Lanjut</button>'
 const [prev,next,done]=guide.querySelectorAll('button')
 prev.onclick=()=>cycle(-1)
 next.onclick=()=>cycle(1)
 done.onclick=()=>guide.close()
}
document.body.append(marker,guide)
guide.onclose=()=>{
 seen=true
 try{localStorage.setItem('padGuide2:'+profile,'1')}catch{}
}
function hand(root){
 const cards=controls(root).filter(b=>b.matches('.hand .card'))
 return cards.find(b=>b.dataset.a===lastCard)||cards.find(b=>b.matches('.fresh'))||cards[0]
}
function activate(b){
 if(b.dataset.a==='draw')pendingDraw=true
 if(['emoteMenu','exit'].includes(b.dataset.a))restore=true
 b.click()
}
function syncFocus(root){
 if(pendingDraw){
  const card=root.querySelector('.hand .fresh:enabled')
  if(card){pendingDraw=false;focus(card)}
  else if(!root.querySelector('.hand'))pendingDraw=false
 }
 if(restore&&root.matches('main')){
  restore=false
  focus(hand(root))
 }
 if(cursor&&(owner!==root||!cursor.isConnected||cursor.disabled))focus(current(root,controls(root)))
 if(!marker.hidden){
  const r=cursor.getBoundingClientRect()
  marker.style.transform='translate('+Math.round(r.left+r.width/2)+'px,'+Math.round(r.top)+'px)'
 }
}
function clear(){
 marker.hidden=true
 cursor?.classList.remove('padFocus')
 cursor=owner=action=null
}
function focus(b){
 clear()
 if(!b)return
 cursor=b
 owner=scope()
 action=b.dataset.a
 if(b.matches('.hand .card'))lastCard=action
 marker.hidden=!b.matches('.hand .card,.pile .card')
 b.classList.add('padFocus')
 b.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
}
function current(root,list){
 if(owner!==root)return
 if(list.includes(cursor))return cursor
 return action?list.find(b=>b.dataset.a===action):null
}
function navigate(i){
 const root=scope(),list=controls(root),b=current(root,list)
 if(!b)return focus(list.find(el=>el.matches('[data-a=draw],.primary,.spot'))||list.find(el=>!el.matches('.x'))||list[0])
 if(b.matches('summary')){
  const group=b.parentElement
  if(i===14||i===15){group.open=i===15;return}
  if(i===13&&group.open){
   const child=list.find(el=>el!==b&&group.contains(el))
   if(child)return focus(child)
  }
 }
 if(i===4||i===5)return focus(list[(list.indexOf(b)+(i===4?-1:1)+list.length)%list.length])
 if(i>=14&&b.matches('.hand .card')){
  const cards=list.filter(el=>el.matches('.hand .card'))
  return focus(cards[(cards.indexOf(b)+(i===14?-1:1)+cards.length)%cards.length])
 }
 const horizontal=i>=14,sign=i%2?1:-1
 if(horizontal&&b.matches('select')){
  const options=[...b.options].filter(o=>!o.disabled)
  const next=options[options.indexOf(b.selectedOptions[0])+sign]
  if(next){b.selectedIndex=next.index;b.dispatchEvent(new Event('change',{bubbles:true}))}
  return
 }
 const center=el=>{
  const r=el.getBoundingClientRect()
  return [r.x+r.width/2,r.y+r.height/2]
 }
 const [x,y]=center(b)
 let best=Infinity,target
 for(const el of list){
  const [u,v]=center(el)
  const along=sign*(horizontal?u-x:v-y),across=Math.abs(horizontal?v-y:u-x)
  if(along<3)continue
  const score=along+across*2+across*across/along
  if(score<best){best=score;target=el}
 }
 if(target)focus(target)
}
function press(i){
 if(guide.open){
  if(i===14||i===15)cycle(i===14?-1:1)
  if([0,1,6].includes(i))guide.close()
  return
 }
 if(i===6||(!seen&&!scope().querySelector('#mgTime,[data-pad-fish]'))){
  move(new Set())
  guide.showModal()
  return
 }
 if([8,7,9].includes(i)){
  const root=scope()
  if(!root.matches('main')||!root.querySelector('.table'))return
  if(i===7)return focus(hand(root))
  const b=root.querySelector(i===8?'[data-a=emoteMenu]':'[data-a=exit]')
  if(b&&visible(b)){
   activate(b)
   focus($('dialog[open] '+(i===8?'[data-a=sendEmote0]':'[data-a=x]')))
  }
  return
 }
 const belt=scope().querySelector('[data-pad-game=belt]')
 if(belt&&(i===0||i>=12)){belt.padInput(i);return}
 if(i>=12||i===4||i===5)return navigate(i)
 const root=scope(),list=controls(root)
 if(i===1){
  const group=current(root,list)?.closest('details[open]')
  if(group){group.open=false;focus(group.querySelector('summary'));return}
  const back=list.find(el=>el.matches('[data-a=menuBack]'))
  clear()
  if(back)back.click()
  else if(root.matches('dialog'))root.requestClose?.()
  return
 }
 if(i===2||i===3){
  const b=i===2?list.find(el=>el.dataset.a==='draw'):
   list.find(el=>el.dataset.a==='ceki')||list.find(el=>el.dataset.a==='discard')
  if(b){clear();activate(b)}
  return
 }
 if(i!==0)return
 const b=current(root,list)
 if(b){
  if(b.matches('input,select'))b.focus()
  activate(b)
  if(b.matches('[data-a^=mgBase]'))focus(root.querySelector('[data-a^=mgTop]:enabled'))
  if(b.matches('[data-a^=mflip]')){
   const cards=[...root.querySelectorAll('.mgFlipGrid button')]
   const pos=Number(b.dataset.a.slice(5))
   focus([...cards.slice(pos+1),...cards.slice(0,pos)].find(el=>!el.disabled))
  }
 }else if(root.matches('main')&&root.querySelector('#village canvas,#floor canvas')){
  key('e',true);key('e',false)
 }else navigate(5)
}
function key(k,down){
 window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key:k,cancelable:true}))
}
function move(next){
 for(const k of held)if(!next.has(k))key(k,false)
 for(const k of next)if(!held.has(k))key(k,true)
 held=next
}
function reset(){
 move(new Set());manual();previous=[];repeat.clear();active=null
}
function pads(){
 try{return [...navigator.getGamepads()].filter(p=>p?.connected&&p.mapping==='standard')}
 catch{return []}
}
function poll(now){
 frame=null
 const all=pads()
 if(!all.length||document.hidden||!document.hasFocus())return reset()
 frame=requestAnimationFrame(poll)
 const pad=all.find(p=>p.index===active)||all[0]
 if(active!==pad.index){reset();active=pad.index;identify(pad.id||'')}
 const root=scope(),[x,y,,scroll]=pad.axes
 const walking=root.matches('main')&&root.querySelector('#village canvas,#floor canvas')
 const next=new Set()
 const down=pad.buttons.map(b=>b.pressed)
 for(const [j,value] of [-y,y,-x,x].entries()){
  if(value<.42||!Number.isFinite(value))continue
  if(walking)next.add(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][j])
  else if(Math.abs(j<2?x:y)<=value)down[12+j]=true
 }
 if(!guide.open&&root.querySelector('[data-pad-game=basket]')){
  if(down[14])next.add('ArrowLeft')
  if(down[15])next.add('ArrowRight')
  down[12]=down[13]=down[14]=down[15]=false
 }
 if(next.size||down.some(Boolean)||Math.abs(scroll)>.25)showPadHint()
 if(next.size)clear()
 move(next)
 if(!guide.open){
  syncFocus(root)
  if(root.matches('dialog')&&!cursor&&document.documentElement.dataset.padHint){
   const first=root.querySelector('.snackPick:enabled,.mgPick:enabled,.mgBackCard:enabled,[data-a=mgDrop]:enabled,[data-pad-fish]:enabled')
   if(first)focus(first)
  }
 }
 if(Math.abs(scroll)>.25){
  const area=guide.open?guide:root.matches('dialog')?root:root.querySelector('.pile')||root
  area.scrollTop+=scroll*10
 }
 for(const i of [8,9,6,7,0,1,2,3,4,5,12,13,14,15]){
  if(!down[i])continue
  if(!previous[i]||(i===4||i===5||i>=12)&&now>=repeat.get(i)){
   repeat.set(i,now+(previous[i]?145:390))
   press(i)
   break
  }
 }
 previous=down
}
function start(){
 if(!frame&&navigator.getGamepads&&pads().length)frame=requestAnimationFrame(poll)
}
window.addEventListener('gamepadconnected',start)
window.addEventListener('gamepaddisconnected',reset)
window.addEventListener('blur',reset)
window.addEventListener('focus',start)
document.addEventListener('visibilitychange',()=>document.hidden?reset():start())
function manual(){delete document.documentElement.dataset.padHint;pendingDraw=restore=false;clear()}
document.addEventListener('pointerdown',manual,true)
document.addEventListener('keydown',manual,true)
start()
