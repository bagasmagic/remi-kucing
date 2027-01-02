import {credit} from './wallet.js'
import {isShopOpen,residentMission,residents,windowFor} from './stories.js'
import {good} from './stickers.js'
import {portrait} from './actor.js'
import {motif,bagCap,bagUsed,bagSpaceFor} from './market.js'
import {rank,suit,label} from './game.js'

const bases=[
 {name:'Kopi',col:'#6b3e2e',cap:'#e8c89e'},
 {name:'Teh',col:'#c97c36',cap:'#ffe5a3'},
 {name:'Susu',col:'#fff9eb',cap:'#ddeaf0'},
 {name:'Matcha',col:'#f59f2e',cap:'#ffd47a'}
]
const tops=[
 {name:'Es',icon:'ice'},
 {name:'Gula',icon:'sparkles'},
 {name:'Boba',icon:'boba'},
 {name:'Madu',icon:'honey'}
]
const tile=(i,w)=>'<i aria-hidden="true" style="display:inline-block;width:'+w+'px;height:'+w+'px;background:url(goods.webp) '+i%4*100/3+'% '+Math.floor(i/4)*100/3+'% / 400% 400%"></i>'
const cupSvg=(bi,ti)=>bi==null?'<span class="emptyCup">?</span>':tile(bi,53)+(ti==null?'':tile(ti+4,22))
const cardFace=c=>'<i class="mgCardFace" style="background-position:'+(rank(c)-1)*100/12+'% '+suit(c)*100/3+'%"></i>'
function shuffle(arr){
 const a=arr.slice()
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
const woodPalettes=[
 {fill:'#c98f55',hi:'#e4b882',lo:'#8f5c30',grain:'#9c6638',nail:'#f2cf7e'}, // Jati
 {fill:'#dfb175',hi:'#f3d39f',lo:'#a67944',grain:'#b58650',nail:'#5e3c29'}, // Pinus
 {fill:'#ad5d41',hi:'#cf8467',lo:'#713624',grain:'#80402c',nail:'#f0ca75'}, // Mahoni
 {fill:'#c99e6d',hi:'#e4c599',lo:'#8c673f',grain:'#9c7448',nail:'#543626'}, // Cendana
 {fill:'#b67e50',hi:'#d6a374',lo:'#7b4e2d',grain:'#895936',nail:'#f5d88e'}  // Kenari
]
const plinthWood={fill:'#7a5036',hi:'#9c6e4e',lo:'#4e3120',grain:'#5d3b26',nail:'#d9b26a'}
const fabrics=[
 {name:'Merah Polka',bg:'#df4c55',pat:0},
 {name:'Biru Garis',bg:'#31659f',pat:1},
 {name:'Mint Bintang',bg:'#4f997f',pat:2},
 {name:'Kuning Kotak',bg:'#e3aa30',pat:3}
]
const swatchSvg=f=>tile(8+f.pat,46)
const unit={0:'pesanan',3:'pasang',4:'kain',5:'balok',7:'gelas',harvest:'poin'}
const seconds={0:25,3:35,4:28,5:30,7:25,harvest:15}
const score=m=>m.served??m.matched??m.got??m.score??(m.stack.length-1)
function timerHead(m){
 const duration=seconds[m.i]
 m.until??=performance.now()+duration*1000
 const left=Math.max(0,(m.until-performance.now())/1000)
 return '<div class="mgHead"><span class="mgBadge" id="mgCount">'+score(m)+' '+unit[m.i]+'</span><span class="mgBadge" id="mgTime">'+Math.ceil(left)+' detik</span></div><div class="mgBar"><i id="mgProg" style="width:'+left/duration*100+'%"></i></div>'
}

export function createMinigames({effect=()=>{},user,show,btn,msg,dlg,store,tasks}){
 let cur=null,timers=[],intervals=[],raf=0,keyDown=null,keyUp=null
 let lastConveyorStart=-1,lastMemoryLayout=''
 function clear(){
  timers.forEach(clearTimeout);timers=[]
  intervals.forEach(clearInterval);intervals=[]
  if(raf){cancelAnimationFrame(raf);raf=0}
  if(keyDown){window.removeEventListener('keydown',keyDown);keyDown=null}
  if(keyUp){window.removeEventListener('keyup',keyUp);keyUp=null}
  cur=null
 }
 if(dlg?.addEventListener)dlg.addEventListener('close',()=>{if(!dlg.open)clear()})
 function endRound(me){
  const i=me.i,total=score(me)
  clear();dlg.close()
  if(i==='harvest'){
   const got=total>=8?3:total>=4?2:1
   const added=Math.min(got,bagSpaceFor(user,'catnip'))
   user.trees[me.tree]=Date.now()+120000;user.fruit+=added;store({kind:'catnip',amount:added})
   msg('Skor '+total+', +'+added+' catnip'+(added<got?' (tas penuh)':''))
   return
  }
  if(!total)return msg('Waktu habis — Skor 0')
  const base=tasks[i][2],target=i===0||i===7?3:6
  const pay=Math.ceil(base*Math.min(total,target)/target)+Math.min(10,Math.max(0,total-target)*2)
  user.cool[i]=Date.now()+90000
  credit(user,'work',pay,i+'-'+user.cool[i],[i,total]);store({kind:'coin',amount:pay})
  const resident=i===4?1:i===3?2:null
  const q=resident==null?null:user.quests?.[resident]
  const n=residents[resident],w=n&&windowFor(n)
  const bonus=q&&!q.kind&&!q.done&&w.open&&q.start===w.start&&q.before<user.cool[i]
  msg('+'+pay+' koin upah. '+(bonus?'Temui '+n.name+' untuk mengambil bonus '+n.reward+' koin.':total+' '+unit[i]))
 }
 function running(me){
  if(cur!==me||!dlg.open)return false
  if(performance.now()<me.until)return true
  endRound(me)
  return false
 }
 function watch(me){
  intervals.push(setInterval(()=>{
   if(cur!==me)return
   if(!dlg.open)return clear()
   if(!running(me))return
   const left=Math.max(0,(me.until-performance.now())/1000)
   const bar=dlg.querySelector('#mgProg'),clock=dlg.querySelector('#mgTime'),count=dlg.querySelector('#mgCount')
   if(bar){
    bar.style.width=left/seconds[me.i]*100+'%'
    if(left<=5)bar.style.background='#d44538'
   }
   if(clock)clock.textContent=Math.ceil(left)+' detik'
   if(count)count.textContent=score(me)+' '+unit[me.i]
  },80))
 }
 // Warung. Each tap packs one item, including repeats of the same snack.
 function startSnacks(){
  const [title,names]=tasks[0]
  const picture=i=>'<i class="snackPicture" aria-hidden="true" style="background-position:'+i%2*100+'% '+Math.floor(i/2)*100+'%"></i>'
  const me=cur={i:0,served:0,items:[],av:-1}
  const choices=names.map((name,i)=>btn('mgSnack'+i,picture(i)+name,'snackPick')).join('')
  show(title,timerHead(me)+'<div class="snackGame"><div class="snackOrder"></div><div class="snackHint" role="status"></div><div class="snackMenu">'+choices+'</div></div>')
  const order=dlg.querySelector('.snackOrder'),hint=dlg.querySelector('.snackHint')
  function next(){
   const size=me.served<2?2:3
   const previous=me.items.map(item=>item.id).sort().join()
   do{
    me.items=Array.from({length:size},()=>({id:Math.floor(Math.random()*4),packed:false}))
   }while(me.items.map(item=>item.id).sort().join()===previous)
   me.av=(me.av+1+Math.floor(Math.random()*4))%5
   order.innerHTML=portrait(me.av)+'<div class="snackTicket">'+me.items.map(({id})=>'<span data-snack="'+id+'">'+picture(id)+'<small>'+names[id]+'</small></span>').join('')+'</div>'
   hint.textContent=me.served?'Pesanan baru':'Pilih jajanan sesuai pesanan.'
  }
  me.pack=id=>{
   const slot=me.items.findIndex(item=>item.id===id&&!item.packed)
   if(slot<0){
    effect('select',{volume:.4})
    hint.textContent='Pilih yang belum dicentang.'
    return
   }
   me.items[slot].packed=true
   order.querySelectorAll('[data-snack]')[slot].classList.add('packed')
   const left=me.items.filter(item=>!item.packed).length
   if(left){
    effect('select')
    hint.textContent='Tinggal '+left+' jajanan lagi.'
   }else{
    effect('serve')
    me.served++
    dlg.querySelector('#mgCount').textContent=me.served+' pesanan'
    next()
   }
  }
  next()
 }

 // Kafe
 function startBarista(){
  const [title]=tasks[7]
  const nextOrder=(prev)=>{
   let base,top,av
   do{
    base=Math.floor(Math.random()*4)
    top=Math.floor(Math.random()*4)
   }while(prev&&base===prev.base&&top===prev.top)
   do{
    av=Math.floor(Math.random()*5)
   }while(prev&&av===prev.av)
   return {base,top,av,pat:100}
  }
  effect('cup')
  cur={i:7,served:0,combo:0,pickBase:null,order:nextOrder(null)}
  const me=cur
  function paint(){
   if(cur!==me)return
   const {order,pickBase}=me
   const head=timerHead(me)
   const stage='<div class="mgCupStage"><div>'+portrait(order.av)+'<div class="mgBar" style="margin:4px 0 0;height:6px"><i id="mgPat" style="width:'+order.pat+'%;background:#59a87a"></i></div></div><div class="mgOrder"><b>'+bases[order.base].name+' + '+tops[order.top].name+'</b><div>'+cupSvg(order.base,order.top)+'</div></div><div style="text-align:center"><small>Racikan</small><div>'+cupSvg(pickBase,null)+'</div></div></div>'
   const bRow='<small>1. Pilih minuman:</small><div class="mgGrid c2" style="grid-template-columns:repeat(4,1fr);gap:6px;margin-top:4px">'+bases.map((b,k)=>btn('mgBase'+k,tile(k,28)+'<small>'+b.name+'</small>','mgPick'+(pickBase===k?' lit':''))).join('')+'</div>'
   const tRow='<small style="display:block;margin-top:8px">2. Tambah topping:</small><div class="mgGrid c2" style="grid-template-columns:repeat(4,1fr);gap:6px;margin-top:4px">'+tops.map((t,k)=>btn('mgTop'+k,tile(k+4,28)+'<small>'+t.name+'</small>','mgPick',pickBase==null)).join('')+'</div>'
   show(title,head+stage+bRow+tRow)
  }
  paint()
  intervals.push(setInterval(()=>{
   if(cur!==me)return
   if(!dlg.open)return clear()
   if(!running(me))return
   const decay=10+Math.min(8,me.combo*1.5)
   me.order.pat-=decay*0.1
   if(me.order.pat<=0){me.combo=0;me.order=nextOrder(me.order);me.pickBase=null;paint();return}
   const patEl=dlg.querySelector('#mgPat')
   if(patEl){patEl.style.width=Math.max(0,me.order.pat)+'%';patEl.style.background=me.order.pat<35?'#df4c55':'#59a87a'}
  },100))
  me.paint=paint
  me.nextOrder=nextOrder
 }

 // 2. MINIMARKET — MEMORY FLIP 4×3 (35s)
 function memoryDeck(){
  const ranks=shuffle([0,1,2,3,4,5,6,7,8,9,10,11,12]).slice(0,6)
  const suits=shuffle([0,1,2,3,0,1,2,3]).slice(0,6)
  const chosen=ranks.map((r,k)=>r+suits[k]*13)
  let deck=shuffle([...chosen,...chosen])
  if(deck.join(',')===lastMemoryLayout)deck=shuffle(deck)
  lastMemoryLayout=deck.join(',')
  return deck.map((card,k)=>({card,open:false,done:false,id:k}))
 }
 function startMemory(){
  const [title]=tasks[3]
  cur={i:3,cards:memoryDeck(),flipped:[],matched:0,lock:false}
  const me=cur
  function paint(){
   if(cur!==me)return
   const head=timerHead(me)
   const grid='<div class="mgFlipGrid">'+me.cards.map((c,idx)=>{
    if(c.done)return '<button class="mgFaceCard ok" aria-label="'+label(c.card)+'" disabled>'+cardFace(c.card)+'</button>'
    if(c.open)return '<button class="mgFaceCard lit" aria-label="'+label(c.card)+'" disabled>'+cardFace(c.card)+'</button>'
    return btn('mflip'+idx,'','mgBackCard" aria-label="Kartu tertutup" style="background:'+motif(user.skin)+'')
   }).join('')+'</div>'
   show(title,head+grid)
  }
  paint()
  me.paint=paint
 }

 // 3. BUTIK PITA — CONVEYOR KAIN (CANVAS)
 function startConveyor(){
  const q=user.quests?.[1],w=windowFor(residents[1])
  const title=w.open&&!q?.kind&&q?.start===w.start&&!q.done&&!(user.cool[4]>q.before)?'Misi Boba - Pilah kain':'Kerja - Pilah kain'
  const order=shuffle([0,1,2,3])
  if(order[0]===lastConveyorStart)order.push(order.shift())
  lastConveyorStart=order[0]
  const targets=order
  cur={i:4,targets,waveIdx:0,waveGot:0,got:0,speed:78,rolls:[],floats:[],spawn:0}
  const me=cur
  const trayHTML=()=>{
   const f=fabrics[me.targets[me.waveIdx]]
   return swatchSvg(f)+'<div style="line-height:1.25"><b style="display:block;font-size:14px">Pilih '+f.name+'!</b><small style="color:#7a563f">Terkumpul '+me.waveGot+' dari 2</small></div>'
  }
  const head=timerHead(me)+'<div id="mgTray" class="mgTray" style="min-height:48px;padding:4px 10px">'+trayHTML()+'</div>'
  show(title,head+'<canvas id="mgCanvas" width="360" height="220"></canvas>')
  const canvas=dlg.querySelector('#mgCanvas'),ctx=canvas.getContext('2d')
  const lanes=[68,154]
  canvas.dataset.padGame='belt'
  canvas.insertAdjacentHTML('afterend','<small class="padOnly">Pilih kain dengan tombol arah. Tekan <b></b> untuk mengambilnya.</small>')
  let selected
  const visibleRolls=()=>me.rolls.filter(r=>r.x>=8&&r.x<=352)
  canvas.padInput=i=>{
   const rolls=visibleRolls()
   if(!rolls.length)return
   if(!rolls.includes(selected))selected=rolls[0]
   if(i===0)return pick(selected.x,selected.y)
   const other=rolls.filter(r=>i===12?r.y<selected.y:i===13?r.y>selected.y:i===14?r.x<selected.x:r.x>selected.x)
   const distance=r=>Math.abs(r.x-selected.x)+Math.abs(r.y-selected.y)
   selected=other.sort((a,b)=>distance(a)-distance(b))[0]||selected
  }
  canvas.onpointerdown=e=>{
   if(!running(me)||performance.now()<me.retryAt)return
   const b=canvas.getBoundingClientRect(),u=(e.clientX-b.left)*360/b.width,v=(e.clientY-b.top)*220/b.height
   pick(u,v)
  }
  function pick(u,v){
   if(!running(me)||performance.now()<me.retryAt)return
   const idx=me.rolls.findIndex(r=>Math.hypot(u-r.x,v-r.y)<30)
   if(idx<0)return
   effect('fabric')
   const roll=me.rolls.splice(idx,1)[0]
   const curTarget=me.targets[me.waveIdx]
   if(roll.type===curTarget){
    me.got++;me.waveGot++;me.speed=Math.min(200,me.speed+8)
    me.floats.push({x:roll.x,y:roll.y,text:'+1!',col:'#2e7d4f',life:1})
    if(me.waveGot>=2){
     me.waveIdx=(me.waveIdx+1)%me.targets.length;me.waveGot=0
     me.floats.push({x:180,y:112,text:'Ganti kain!',col:'#6a3d1f',life:1.3})
    }
    const trEl=dlg.querySelector('#mgTray');if(trEl)trEl.innerHTML=trayHTML()
   }else{
    me.retryAt=performance.now()+500;me.floats.push({x:roll.x,y:roll.y,text:'Salah!',col:'#c6343e',life:1})
   }
  }
  let last=performance.now()
  function tick(now){
   if(!running(me))return
   const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now
   me.spawn-=dt
   if(me.spawn<=0){
    me.spawn=Math.max(0.55,1.02-me.got*0.05)
    const lane=Math.floor(Math.random()*2)
    const blocked=me.rolls.some(r=>r.lane===lane&&r.x<34)
    if(!blocked){
     const curTarget=me.targets[me.waveIdx]
     const type=Math.random()<0.46?curTarget:Math.floor(Math.random()*4)
     me.rolls.push({x:-28,y:lanes[lane],type,lane})
    }
   }
   ctx.clearRect(0,0,360,220)
   ctx.fillStyle='#f8e8c8';ctx.fillRect(0,0,360,220)
   for(const ly of lanes){
    ctx.fillStyle='#6e4b3c';ctx.fillRect(0,ly-28,360,56)
    ctx.fillStyle='#8d6754';ctx.fillRect(0,ly-24,360,48)
    const off=(now/1000*me.speed)%36
    ctx.strokeStyle='#b48e75';ctx.lineWidth=3
    for(let x=-36+off;x<396;x+=36){ctx.beginPath();ctx.moveTo(x,ly-24);ctx.lineTo(x,ly+24);ctx.stroke()}
   }
   for(let k=me.rolls.length-1;k>=0;k--){
    const r=me.rolls[k];r.x+=me.speed*dt
    if(r.x>395){me.rolls.splice(k,1);continue}
    if(good(ctx,8+r.type,r.x-26,r.y-25,52,50))continue
    const f=fabrics[r.type]
    ctx.save();ctx.translate(r.x,r.y)
    ctx.fillStyle=f.bg;ctx.strokeStyle='#4a302a';ctx.lineWidth=2.5
    ctx.beginPath();ctx.roundRect(-22,-18,44,36,8);ctx.fill();ctx.stroke()
    ctx.fillStyle='#fff8e0'
    if(f.pat===0){[[-9,-5],[8,-6],[0,7]].forEach(([a,b])=>{ctx.beginPath();ctx.arc(a,b,3.2,0,Math.PI*2);ctx.fill()})}
    else if(f.pat===1){ctx.fillRect(-20,-6,40,4);ctx.fillRect(-20,4,40,4)}
    else if(f.pat===2){ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.fill()}
    else{ctx.strokeStyle='#fff3c4';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-7,-16);ctx.lineTo(-7,16);ctx.moveTo(7,-16);ctx.lineTo(7,16);ctx.moveTo(-20,0);ctx.lineTo(20,0);ctx.stroke()}
    ctx.restore()
   }
   if(document.documentElement.dataset.padHint){
    const rolls=visibleRolls()
    if(!rolls.includes(selected))selected=rolls[0]
    if(selected){
     ctx.beginPath();ctx.arc(selected.x,selected.y,31,0,Math.PI*2)
     ctx.strokeStyle='#402214';ctx.lineWidth=7;ctx.stroke()
     ctx.strokeStyle='#ffe438';ctx.lineWidth=4;ctx.stroke()
    }
   }
   for(let k=me.floats.length-1;k>=0;k--){
    const fl=me.floats[k];fl.y-=38*dt;fl.life-=dt*1.4
    if(fl.life<=0){me.floats.splice(k,1);continue}
    ctx.globalAlpha=fl.life;ctx.font='900 16px Nunito, sans-serif';ctx.fillStyle=fl.col;ctx.textAlign='center';ctx.fillText(fl.text,fl.x,fl.y);ctx.globalAlpha=1
   }
   raf=requestAnimationFrame(tick)
  }
  raf=requestAnimationFrame(tick)
 }

 // 4. GRIYA PERABOT — MENARA BALOK KAYU (CANVAS STACKER)
 function startStacker(){
  const [title]=tasks[5]
  const blockH=26,floorY=228,swingY=46
  const pals=shuffle(woodPalettes)
  const palFor=k=>k===0?plinthWood:pals[(k-1)%pals.length]
  cur={
   i:5,cam:0,
   stack:[{x:180,y:floorY-blockH/2,w:104,h:blockH,pal:plinthWood}],
   swing:{x:180,w:92,h:blockH,dir:1,speed:118,pal:palFor(1)},
   falling:null,offcuts:[],particles:[],floats:[]
  }
  const me=cur
  const head=timerHead(me)
  show(title,head+'<canvas id="mgCanvas" width="360" height="240"></canvas>'+btn('mgDrop','Jatuhkan Balok!','primary wide'))
  const canvas=dlg.querySelector('#mgCanvas'),ctx=canvas.getContext('2d')
  me.drop=()=>{
   if(!running(me)||me.falling)return
   const s=me.swing
   me.falling={x:s.x,y:swingY-me.cam,w:s.w,h:s.h,pal:s.pal,vy:0}
  }
  canvas.onpointerdown=()=>me.drop()
  let last=performance.now()
  function spawnDust(cx,seamY,w,count=10){
   for(let i=0;i<count;i++){
    me.particles.push({
     x:cx+(Math.random()-0.5)*w*0.85,
     y:seamY,
     vx:(Math.random()-0.5)*64,
     vy:-18-Math.random()*36,
     r:2+Math.random()*2.5,
     life:0.65+Math.random()*0.25
    })
   }
  }
  function drawWoodBlock(x,y,w,h,pal,isBase=false){
   const lx=x-w/2,ty=y-h/2
   ctx.save()
   // Inset border stroke by 1px so stacked blocks sit 100% flush edge-to-edge
   ctx.fillStyle=pal.fill
   ctx.fillRect(lx,ty,w,h)
   // Top highlight bevel & bottom shadow bevel
   ctx.fillStyle=pal.hi
   ctx.fillRect(lx+1,ty+1,w-2,3)
   ctx.fillStyle=pal.lo
   ctx.fillRect(lx+1,ty+h-4,w-2,3)
   // Wood grain lines
   ctx.strokeStyle=pal.grain
   ctx.lineWidth=1
   ctx.beginPath()
   const g1=ty+h*0.38,g2=ty+h*0.66
   ctx.moveTo(lx+5,g1);ctx.lineTo(lx+w*0.42,g1)
   ctx.moveTo(lx+w*0.54,g1);ctx.lineTo(lx+w-6,g1)
   ctx.moveTo(lx+8,g2);ctx.lineTo(lx+w*0.32,g2)
   ctx.moveTo(lx+w*0.44,g2);ctx.lineTo(lx+w-5,g2)
   ctx.stroke()
   // Center plank joint
   ctx.strokeStyle=pal.lo+'aa'
   ctx.lineWidth=1.2
   ctx.beginPath()
   ctx.moveTo(lx+w*0.5,ty+4);ctx.lineTo(lx+w*0.5,ty+h-4)
   ctx.stroke()
   // Outer crisp timber frame (inset 1px -> exact bounds [lx, ty, w, h])
   ctx.strokeStyle='#4a302a'
   ctx.lineWidth=2
   ctx.strokeRect(lx+1,ty+1,w-2,h-2)
   // Corner nails / base bolts
   const r=isBase?2.2:1.5
   ctx.fillStyle=pal.nail
   const pts=[[lx+6,ty+6],[lx+w-6,ty+6],[lx+6,ty+h-6],[lx+w-6,ty+h-6]]
   for(const [nx,ny] of pts){
    ctx.beginPath();ctx.arc(nx,ny,r,0,Math.PI*2);ctx.fill()
    ctx.strokeStyle='#4a302a99';ctx.lineWidth=0.7;ctx.stroke()
   }
   ctx.restore()
  }
  function drawBackdrop(){
   const grad=ctx.createLinearGradient(0,0,0,240)
   grad.addColorStop(0,'#f6e5c3')
   grad.addColorStop(1,'#e2be8a')
   ctx.fillStyle=grad
   ctx.fillRect(0,0,360,240)
   // Subtle vertical timber wall planks
   ctx.strokeStyle='#b88a5528'
   ctx.lineWidth=1.5
   for(let x=30;x<360;x+=40){
    ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,240);ctx.stroke()
   }
   // Soft diagonal workshop sunbeam
   ctx.save()
   ctx.fillStyle='#fff9e238'
   ctx.beginPath()
   ctx.moveTo(40,0);ctx.lineTo(155,0);ctx.lineTo(295,240);ctx.lineTo(175,240)
   ctx.closePath();ctx.fill()
   ctx.restore()
  }
  function drawPulley(sx){
   const topEdge=swingY-blockH/2
   // Wooden overhead rail
   ctx.fillStyle='#6c452d'
   ctx.fillRect(0,0,360,8)
   ctx.fillStyle='#9b6b49'
   ctx.fillRect(0,1,360,3)
   ctx.strokeStyle='#4a302a'
   ctx.lineWidth=1.5
   ctx.beginPath();ctx.moveTo(0,8);ctx.lineTo(360,8);ctx.stroke()
   // Sliding trolley
   ctx.fillStyle='#59626b'
   ctx.strokeStyle='#352824'
   ctx.lineWidth=1.6
   ctx.fillRect(sx-12,2,24,9)
   ctx.strokeRect(sx-12,2,24,9)
   // Taut rope
   ctx.strokeStyle='#4a302a'
   ctx.lineWidth=2.5
   ctx.beginPath();ctx.moveTo(sx,11);ctx.lineTo(sx,topEdge-6);ctx.stroke()
   // Pulley hub
   ctx.fillStyle='#78828c'
   ctx.beginPath();ctx.roundRect(sx-7,topEdge-11,14,7,2);ctx.fill();ctx.stroke()
   // Gripping jaws clamped directly onto the top edge of the swinging block
   ctx.fillStyle='#4a3f3a'
   ctx.beginPath()
   ctx.moveTo(sx-5,topEdge-4);ctx.lineTo(sx-15,topEdge+1);ctx.lineTo(sx-12,topEdge+4);ctx.lineTo(sx-4,topEdge)
   ctx.closePath();ctx.fill()
   ctx.beginPath()
   ctx.moveTo(sx+5,topEdge-4);ctx.lineTo(sx+15,topEdge+1);ctx.lineTo(sx+12,topEdge+4);ctx.lineTo(sx+4,topEdge)
   ctx.closePath();ctx.fill()
  }
  function tick(now){
   if(!running(me))return
   const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now
   const top=me.stack.at(-1)
   const targetCam=Math.max(0,(me.stack.length-1)*blockH-92)
   me.cam+=(targetCam-me.cam)*Math.min(1,dt*6)
   if(!me.falling){
    me.swing.x+=me.swing.dir*me.swing.speed*dt
    const pad=Math.max(46,me.swing.w/2+10)
    if(me.swing.x>360-pad){me.swing.x=360-pad;me.swing.dir=-1}
    if(me.swing.x<pad){me.swing.x=pad;me.swing.dir=1}
   }else{
    me.falling.vy+=720*dt;me.falling.y+=me.falling.vy*dt
    const landY=top.y-blockH
    if(me.falling.y>=landY){
     const f=me.falling;me.falling=null
     const dx=f.x-top.x
     const fL=f.x-f.w/2,fR=f.x+f.w/2,tL=top.x-top.w/2,tR=top.x+top.w/2
     const overlap=Math.min(fR,tR)-Math.max(fL,tL)
     if(overlap>0)effect('crate',{pan:(f.x-180)/500})
     const seamY=landY+blockH/2
     if(Math.abs(dx)<=6){
      const nw=Math.min(f.w,top.w)
      me.stack.push({x:top.x,y:landY,w:nw,h:blockH,pal:f.pal})
      spawnDust(top.x,seamY,nw,12)
      me.floats.push({x:top.x,y:landY-10,text:'Pas!',col:'#2e7d4f',life:1})
      me.swing.w=Math.max(38,nw);me.swing.speed=Math.min(340,me.swing.speed+15)
      const count=me.stack.length-1
      me.swing.pal=palFor(count+1)
     }else if(overlap>=Math.min(f.w,top.w)*0.24){
      const oL=Math.max(fL,tL),oR=Math.min(fR,tR)
      const nw=Math.max(34,oR-oL)
      const nx=(oL+oR)/2
      // Spawn tumbling offcut for the trimmed overhang
      if(fL<tL){
       const cw=tL-fL
       me.offcuts.push({x:fL+cw/2,y:landY,w:cw,h:blockH,vx:-42,vy:-30,rot:0,vr:-2.6,pal:f.pal,life:1.4})
      }
      if(fR>tR){
       const cw=fR-tR
       me.offcuts.push({x:tR+cw/2,y:landY,w:cw,h:blockH,vx:42,vy:-30,rot:0,vr:2.6,pal:f.pal,life:1.4})
      }
      me.stack.push({x:nx,y:landY,w:nw,h:blockH,pal:f.pal})
      spawnDust(nx,seamY,nw,9)
      me.floats.push({x:nx,y:landY-10,text:'+1!',col:'#6a3d1f',life:0.9})
      me.swing.w=Math.max(38,nw);me.swing.speed=Math.min(340,me.swing.speed+16)
      const count=me.stack.length-1
      me.swing.pal=palFor(count+1)
     }else{
      me.offcuts.push({x:f.x,y:landY,w:f.w,h:blockH,vx:dx<0?-50:50,vy:-40,rot:0,vr:dx<0?-3:3,pal:f.pal,life:1.4})
      me.floats.push({x:f.x,y:landY-12,text:'Meleset!',col:'#c6343e',life:1})
     }
    }
   }
   for(let k=me.offcuts.length-1;k>=0;k--){
    const o=me.offcuts[k]
    o.vy+=560*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.rot+=o.vr*dt;o.life-=dt
    if(o.life<=0||o.y>320)me.offcuts.splice(k,1)
   }
   for(let k=me.particles.length-1;k>=0;k--){
    const p=me.particles[k]
    p.vy+=90*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt
    if(p.life<=0)me.particles.splice(k,1)
   }
   for(let k=me.floats.length-1;k>=0;k--){
    const fl=me.floats[k]
    fl.y-=32*dt;fl.life-=dt*1.3
    if(fl.life<=0)me.floats.splice(k,1)
   }
   ctx.clearRect(0,0,360,240)
   drawBackdrop()
   ctx.save();ctx.translate(0,me.cam)
   // Solid carpenter workbench flush with base block bottom (floorY = 228)
   ctx.fillStyle='#8c5c38';ctx.fillRect(0,floorY,360,240-floorY)
   ctx.fillStyle='#c48d5d';ctx.fillRect(0,floorY,360,4)
   ctx.strokeStyle='#633e26';ctx.lineWidth=1
   ctx.beginPath();ctx.moveTo(0,floorY+7);ctx.lineTo(360,floorY+7);ctx.stroke()
   ctx.strokeStyle='#4a302a';ctx.lineWidth=2
   ctx.beginPath();ctx.moveTo(0,floorY);ctx.lineTo(360,floorY);ctx.stroke()
   // Stacked blocks
   me.stack.forEach((c,k)=>drawWoodBlock(c.x,c.y,c.w,c.h,c.pal,k===0))
   // Offcuts
   for(const o of me.offcuts){
    ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.rot);ctx.globalAlpha=Math.min(1,o.life*2)
    drawWoodBlock(0,0,o.w,o.h,o.pal,false)
    ctx.restore()
   }
   // Falling block
   if(me.falling)drawWoodBlock(me.falling.x,me.falling.y,me.falling.w,me.falling.h,me.falling.pal,false)
   // Wood dust puffs at contact seam
   for(const p of me.particles){
    ctx.globalAlpha=Math.max(0,p.life)
    ctx.fillStyle='#f6e6c2'
    ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill()
   }
   ctx.globalAlpha=1
   // Floating callouts
   for(const fl of me.floats){
    ctx.globalAlpha=Math.max(0,Math.min(1,fl.life))
    ctx.font='900 15px Nunito, sans-serif';ctx.fillStyle=fl.col;ctx.textAlign='center'
    ctx.fillText(fl.text,fl.x,fl.y)
   }
   ctx.globalAlpha=1
   ctx.restore()
   // Overhead rail + pulley + swinging block clamped flush into jaws
   if(!me.falling){
    ctx.save();ctx.setLineDash([4,5]);ctx.strokeStyle='#4a302a38';ctx.lineWidth=1.5
    ctx.beginPath();ctx.moveTo(me.swing.x,swingY+blockH/2);ctx.lineTo(me.swing.x,floorY);ctx.stroke();ctx.restore()
    drawPulley(me.swing.x)
    drawWoodBlock(me.swing.x,swingY,me.swing.w,me.swing.h,me.swing.pal,false)
   }else{
    drawPulley(me.swing.x)
   }
   raf=requestAnimationFrame(tick)
  }
  raf=requestAnimationFrame(tick)
 }

 // 5. KEBUN — TANGKAP JERUK (CANVAS 15s)
 function harvest(tree){
  if(user.trees[tree]>Date.now())return msg('Catnip masih tumbuh')
  if(bagSpaceFor(user,'catnip')<=0)return msg('Tas penuh ('+bagUsed(user)+'/'+bagCap(user)+' slot)! Jual di Warung atau buka menu Tas untuk perbesar.')
  clear()
  cur={i:'harvest',tree,bx:180,score:0,items:[],spawn:0,keys:new Set()}
  const me=cur
  show('Tangkap Catnip!',timerHead(me)+'<canvas id="mgCanvas" width="360" height="240"></canvas><small style="display:block;text-align:center">Geser keranjang. Emas +2, Daun busuk −1</small>')
  watch(me)
  const canvas=dlg.querySelector('#mgCanvas'),ctx=canvas.getContext('2d')
  const moveTo=clientX=>{const b=canvas.getBoundingClientRect();me.bx=Math.max(32,Math.min(328,(clientX-b.left)*360/b.width))}
  canvas.dataset.padGame='basket'
  canvas.insertAdjacentHTML('afterend','<small class="padOnly">Gerakkan keranjang dengan analog kiri atau tombol arah.</small>')
  canvas.onpointerdown=e=>moveTo(e.clientX)
  canvas.onpointermove=e=>{if(e.buttons||e.pointerType==='touch')moveTo(e.clientX)}
  keyDown=e=>me.keys.add(e.key.toLowerCase())
  keyUp=e=>me.keys.delete(e.key.toLowerCase())
  window.addEventListener('keydown',keyDown);window.addEventListener('keyup',keyUp)
  let last=performance.now()
  function tick(now){
   if(!running(me))return
   const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now
   me.spawn-=dt
   if(me.keys.has('arrowleft')||me.keys.has('a'))me.bx=Math.max(32,me.bx-240*dt)
   if(me.keys.has('arrowright')||me.keys.has('d'))me.bx=Math.min(328,me.bx+240*dt)
   if(me.spawn<=0){
    me.spawn=0.58
    const r=Math.random(),kind=r<0.18?'gold':r<0.42?'bad':'reg'
    me.items.push({x:26+Math.random()*308,y:-16,vy:125+Math.random()*70,kind})
   }
   ctx.clearRect(0,0,360,240)
   const sky=ctx.createLinearGradient(0,0,0,240);sky.addColorStop(0,'#a7dcd7');sky.addColorStop(1,'#c7de95')
   ctx.fillStyle=sky;ctx.fillRect(0,0,360,240)
   ctx.fillStyle='#5f9452';ctx.fillRect(0,0,360,26)
   for(let k=me.items.length-1;k>=0;k--){
    const it=me.items[k];it.y+=it.vy*dt
    if(it.y>=196&&it.y<=222&&Math.abs(it.x-me.bx)<36){
     me.items.splice(k,1)
     if(it.kind!=='bad')effect('pluck',{pan:(it.x-180)/480,volume:it.kind==='gold'?1:.72})
     me.score=Math.max(0,me.score+(it.kind==='gold'?2:it.kind==='bad'?-1:1))
     continue
    }
    if(it.y>255){me.items.splice(k,1);continue}
    ctx.save();ctx.translate(it.x,it.y)
    if(it.kind==='bad'){
     ctx.filter='grayscale(1) brightness(.48)';good(ctx,13,-15,-15,30,30);ctx.restore();continue
    }else{
     good(ctx,it.kind==='gold'?14:13,-16,-16,32,32)
    }
    ctx.restore()
   }
   good(ctx,15,me.bx-36,177,72,60)
   raf=requestAnimationFrame(tick)
  }
  raf=requestAnimationFrame(tick)
 }

 function start(i){
  if(!isShopOpen(i))return msg('Toko sudah tutup')
  if(i===3){
   const q=user.quests?.[2],w=windowFor(residents[2])
   if(!residentMission(2,3,user)||q?.start!==w.start||user.cool[3]>q.before)
    return msg('Temui Cimol saat bertugas di minimarket')
  }
  const left=user.cool[i]-Date.now()
  if(left>0){msg('Pesanan baru dalam '+Math.ceil(left/1000)+' detik');return}
  clear()
  if(i===0)startSnacks()
  else if(i===7)startBarista()
  else if(i===3)startMemory()
  else if(i===4)startConveyor()
  else if(i===5)startStacker()
  if(cur)watch(cur)
 }

 function act(a){
  if(cur&&/^(mg|mflip)/.test(a)&&!running(cur))return true
  if(cur?.i===0&&/^mgSnack[0-3]$/.test(a)){cur.pack(Number(a.at(-1)));return true}
  if(a==='mgDrop'&&cur?.i===5){cur.drop();return true}
  if(a.startsWith('mgBase')&&cur?.i===7){effect('pour',{group:'drink'});cur.pickBase=+a.slice(6);cur.paint();return true}
  if(a.startsWith('mgTop')&&cur?.i===7&&cur.pickBase!=null){
   effect('stir',{group:'drink'})
   const t=+a.slice(5)
   if(cur.pickBase===cur.order.base&&t===cur.order.top){
    effect('serve',{delay:.23,volume:.76})
    cur.served++;cur.combo++;cur.order=cur.nextOrder(cur.order);cur.pickBase=null
    cur.paint()
   }else{
    cur.combo=0;cur.pickBase=null;msg('Racikan salah! Combo reset');cur.paint()
   }
   return true
  }
  if(a.startsWith('mflip')&&cur?.i===3&&!cur.lock){
   const idx=+a.slice(5),c=cur.cards[idx]
   if(!c||c.open||c.done)return true
   effect('select',{volume:.7});c.open=true;cur.flipped.push(idx);cur.paint()
   if(cur.flipped.length===2){
    const [a0,b0]=cur.flipped,c0=cur.cards[a0],c1=cur.cards[b0]
    if(c0.card===c1.card){
     c0.done=c1.done=true;cur.flipped=[];cur.matched++
     if(cur.matched%6===0){
      const me=cur
      me.lock=true
      timers.push(setTimeout(()=>{
       if(!running(me))return
       me.cards=memoryDeck();me.lock=false;me.paint()
      },350))
     }
     cur.paint()
    }else{
     cur.lock=true
     const me=cur
     timers.push(setTimeout(()=>{
      if(cur!==me)return
      c0.open=c1.open=false;me.flipped=[];me.lock=false;me.paint()
     },600))
    }
   }
   return true
  }
  return false
 }

 return {start,act,harvest,clear}
}
