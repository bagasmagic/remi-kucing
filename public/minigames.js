import {portrait} from './actor.js'
import {motif} from './market.js'

const bases=[
 {name:'Kopi',col:'#6b3e2e',cap:'#e8c89e'},
 {name:'Teh',col:'#c97c36',cap:'#ffe5a3'},
 {name:'Susu',col:'#fff9eb',cap:'#ddeaf0'},
 {name:'Jeruk',col:'#f59f2e',cap:'#ffd47a'}
]
const tops=[
 {name:'Es',icon:'🧊'},
 {name:'Gula',icon:'✨'},
 {name:'Boba',icon:'🧋'},
 {name:'Madu',icon:'🍯'}
]
const cupSvg=(bi,ti)=>{
 const b=bi!=null?bases[bi]:null
 const liquid=b?'<path d="M12 22h32l-4 30a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4z" fill="'+b.col+'" stroke="#4a302a" stroke-width="2.2"/>':'<path d="M12 22h32l-4 30a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4z" fill="#fffdf6" stroke="#b99874" stroke-width="2" stroke-dasharray="4 3"/>'
 const topArt=ti===0?'<rect x="18" y="29" width="8" height="8" rx="1.5" fill="#dff5ff" stroke="#7fb6cc"/><rect x="29" y="34" width="8" height="8" rx="1.5" fill="#dff5ff" stroke="#7fb6cc"/>':
  ti===1?'<circle cx="22" cy="30" r="2.2" fill="#fff8d6"/><circle cx="33" cy="27" r="2" fill="#fff8d6"/><circle cx="28" cy="37" r="2.4" fill="#fff8d6"/>':
  ti===2?'<circle cx="21" cy="48" r="3.4" fill="#2d1a14"/><circle cx="28" cy="50" r="3.4" fill="#2d1a14"/><circle cx="35" cy="48" r="3.4" fill="#2d1a14"/>':
  ti===3?'<path d="M15 24q6 7 12 1t13 1" stroke="#f5b31a" stroke-width="4" fill="none" stroke-linecap="round"/>':''
 const lid=b?'<rect x="9" y="17" width="38" height="6" rx="3" fill="'+b.cap+'" stroke="#4a302a" stroke-width="2"/>':''
 return '<svg width="56" height="62" viewBox="0 0 56 62" aria-hidden="true">'+liquid+topArt+lid+'</svg>'
}
const memDeck=[
 ['A♠',0],['K♥',1],['Q♦',1],['J♣',0],['10♥',1],['7♠',0]
]
const fabrics=[
 {name:'Merah Polka',bg:'#df4c55',pat:0},
 {name:'Biru Garis',bg:'#31659f',pat:1},
 {name:'Mint Bintang',bg:'#4f997f',pat:2},
 {name:'Kuning Kotak',bg:'#e3aa30',pat:3}
]
const swatchSvg=f=>{
 const p=f.pat===0?'<circle cx="11" cy="11" r="3" fill="#fff6e0"/><circle cx="29" cy="14" r="2.5" fill="#fff6e0"/><circle cx="19" cy="26" r="3" fill="#fff6e0"/>':
  f.pat===1?'<path d="M0 10h40M0 20h40M0 30h40" stroke="#e4f2ff" stroke-width="3.5"/>':
  f.pat===2?'<circle cx="20" cy="18" r="6" fill="#e8fff3"/>':
  '<path d="M10 0v36M20 0v36M30 0v36M0 12h40M0 24h40" stroke="#fff3c4" stroke-width="2"/>'
 return '<svg width="36" height="32" viewBox="0 0 40 36" style="vertical-align:middle"><rect x="2" y="2" width="36" height="32" rx="7" fill="'+f.bg+'" stroke="#4a302a" stroke-width="2"/>'+p+'</svg>'
}
const heartStr=(n,max)=>'♥'.repeat(Math.max(0,n))+'♡'.repeat(Math.max(0,max-n))

export function createMinigames({user,show,btn,msg,dlg,store,tasks}){
 let cur=null,timers=[],intervals=[],raf=0,keyDown=null,keyUp=null
 function clear(){
  timers.forEach(clearTimeout);timers=[]
  intervals.forEach(clearInterval);intervals=[]
  if(raf){cancelAnimationFrame(raf);raf=0}
  if(keyDown){window.removeEventListener('keydown',keyDown);keyDown=null}
  if(keyUp){window.removeEventListener('keyup',keyUp);keyUp=null}
  cur=null
 }
 if(dlg?.addEventListener)dlg.addEventListener('close',clear)
 function finish(i,bonus,note){
  const pay=tasks[i][2]+bonus
  clear();dlg.close();user.cool[i]=Date.now()+90000
  user.coins+=pay;store()
  msg(note||('+'+pay+' koin'+(bonus?' (bonus +'+bonus+')':'')))
 }
 function fail(note){
  clear();dlg.close();msg(note||'Yah, gagal! Coba lagi yuk')
 }

 // 1. WARUNG / KAFE — BARISTA RUSH (25s real-time)
 function startBarista(taskIdx=0){
  const [title,,pay]=tasks[taskIdx]
  const nextOrder=()=>({base:Math.floor(Math.random()*4),top:Math.floor(Math.random()*4),av:Math.floor(Math.random()*5),pat:100})
  cur={i:taskIdx,time:25,served:0,combo:0,pickBase:null,order:nextOrder()}
  const me=cur
  function paint(){
   if(cur!==me)return
   const {order,pickBase,served,combo,time}=me
   const head='<div class="mgHead"><span class="mgBadge">☕ '+served+' gelas'+(combo>1?' · ×'+combo:'')+'</span><span class="mgBadge" id="mgTime">'+Math.ceil(time)+'d</span></div><div class="mgBar"><i id="mgProg" style="width:'+(time/25*100)+'%"></i></div>'
   const stage='<div class="mgCupStage"><div>'+portrait(order.av)+'<div class="mgBar" style="margin:4px 0 0;height:6px"><i id="mgPat" style="width:'+order.pat+'%;background:#59a87a"></i></div></div><div class="mgOrder"><b>'+bases[order.base].name+' + '+tops[order.top].name+'</b><div>'+cupSvg(order.base,order.top)+'</div></div><div style="text-align:center"><small>Racikan</small><div>'+cupSvg(pickBase,null)+'</div></div></div>'
   const bRow='<small>1. Pilih minuman:</small><div class="mgGrid c2" style="grid-template-columns:repeat(4,1fr);gap:6px;margin-top:4px">'+bases.map((b,k)=>btn('mgBase'+k,'<i style="display:inline-block;width:16px;height:16px;border-radius:50%;background:'+b.col+';border:1.5px solid #4a302a"></i><small>'+b.name+'</small>','mgPick'+(pickBase===k?' lit':''))).join('')+'</div>'
   const tRow='<small style="display:block;margin-top:8px">2. Tambah topping:</small><div class="mgGrid c2" style="grid-template-columns:repeat(4,1fr);gap:6px;margin-top:4px">'+tops.map((t,k)=>btn('mgTop'+k,'<span style="font-size:18px">'+t.icon+'</span><small>'+t.name+'</small>','mgPick',pickBase==null)).join('')+'</div>'
   show(title+' · +'+pay,head+stage+bRow+tRow)
  }
  paint()
  intervals.push(setInterval(()=>{
   if(cur!==me||!dlg.open)return clear()
   me.time-=0.1
   const decay=10+Math.min(8,me.combo*1.5)
   me.order.pat-=decay*0.1
   if(me.order.pat<=0){me.combo=0;me.order=nextOrder();me.pickBase=null;paint();return}
   if(me.time<=0){
    if(me.served>=3){
     const bonus=Math.min(10,(me.served-3)*2)
     finish(me.i,bonus,'Mantap! '+me.served+' gelas disajikan · +'+(pay+bonus)+' koin')
    }else fail('Baru '+me.served+'/3 gelas. Yuk coba lagi!')
    return
   }
   const tEl=dlg.querySelector('#mgTime'),pEl=dlg.querySelector('#mgProg'),patEl=dlg.querySelector('#mgPat')
   if(tEl)tEl.textContent=Math.ceil(me.time)+'d'
   if(pEl)pEl.style.width=Math.max(0,me.time/25*100)+'%'
   if(patEl){patEl.style.width=Math.max(0,me.order.pat)+'%';patEl.style.background=me.order.pat<35?'#df4c55':'#59a87a'}
  },100))
  me.paint=paint
  me.nextOrder=nextOrder
 }

 // 2. MINIMARKET — MEMORY FLIP 4×3 (35s)
 function startMemory(){
  const [title,,pay]=tasks[3]
  const cards=[...memDeck,...memDeck].map(([label,red],k)=>({label,red,open:false,done:false,id:k})).sort(()=>Math.random()-.5)
  cur={i:3,cards,flipped:[],matched:0,time:35,lock:false}
  const me=cur
  function paint(){
   if(cur!==me)return
   const head='<div class="mgHead"><span class="mgBadge">🃏 '+me.matched+'/6 pasang</span><span class="mgBadge" id="mgTime">'+Math.ceil(me.time)+'d</span></div><div class="mgBar"><i id="mgProg" style="width:'+(me.time/35*100)+'%"></i></div>'
   const grid='<div class="mgFlipGrid">'+me.cards.map((c,idx)=>{
    if(c.done)return '<button class="mgCard ok'+(c.red?' red':'')+'" disabled>'+c.label+'</button>'
    if(c.open)return '<button class="mgCard lit'+(c.red?' red':'')+'" disabled>'+c.label+'</button>'
    return btn('mflip'+idx,'','mgBackCard" style="background:'+motif(user.skin)+'')
   }).join('')+'</div>'
   show(title+' · +'+pay,head+grid)
  }
  paint()
  intervals.push(setInterval(()=>{
   if(cur!==me||!dlg.open)return clear()
   me.time-=0.1
   if(me.time<=0){fail('Waktu habis! Terbuka '+me.matched+'/6 pasang');return}
   const tEl=dlg.querySelector('#mgTime'),pEl=dlg.querySelector('#mgProg')
   if(tEl)tEl.textContent=Math.ceil(me.time)+'d'
   if(pEl)pEl.style.width=Math.max(0,me.time/35*100)+'%'
  },100))
  me.paint=paint
 }

 // 3. BUTIK PITA — CONVEYOR KAIN (CANVAS)
 function startConveyor(){
  const [title,,pay]=tasks[4]
  const target=Math.floor(Math.random()*4)
  cur={i:4,target,got:0,need:6,hearts:3,time:25,speed:78,rolls:[],floats:[],spawn:0}
  const me=cur
  const head='<div class="mgHead"><span id="mgHearts" class="mgHearts">'+heartStr(3,3)+'</span><span class="mgBadge" id="mgCount">0/6</span><span class="mgBadge" id="mgTime">25d</span></div><div class="mgTray" style="min-height:44px;padding:4px 10px">'+swatchSvg(fabrics[target])+'<b style="font-size:14px">Tap '+fabrics[target].name+'!</b></div>'
  show(title+' · +'+pay,head+'<canvas id="mgCanvas" width="360" height="220"></canvas>')
  const canvas=dlg.querySelector('#mgCanvas'),ctx=canvas.getContext('2d')
  const lanes=[68,154]
  canvas.onpointerdown=e=>{
   if(cur!==me)return
   const b=canvas.getBoundingClientRect(),u=(e.clientX-b.left)*360/b.width,v=(e.clientY-b.top)*220/b.height
   const idx=me.rolls.findIndex(r=>Math.hypot(u-r.x,v-r.y)<30)
   if(idx<0)return
   const roll=me.rolls.splice(idx,1)[0]
   if(roll.type===me.target){
    me.got++;me.speed+=9
    me.floats.push({x:roll.x,y:roll.y,text:'+1!',col:'#2e7d4f',life:1})
    const cEl=dlg.querySelector('#mgCount');if(cEl)cEl.textContent=me.got+'/6'
    if(me.got>=me.need)finish(4,me.hearts===3?4:0)
   }else{
    me.hearts--;me.floats.push({x:roll.x,y:roll.y,text:'Salah!',col:'#c6343e',life:1})
    const hEl=dlg.querySelector('#mgHearts');if(hEl)hEl.textContent=heartStr(me.hearts,3)
    if(me.hearts<=0)fail('Kesempatan habis! Terkumpul '+me.got+'/6')
   }
  }
  let last=performance.now()
  function tick(now){
   if(cur!==me||!dlg.open)return
   const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now
   me.time-=dt;me.spawn-=dt
   if(me.time<=0){fail('Waktu habis! Terkumpul '+me.got+'/6');return}
   if(me.spawn<=0){
    me.spawn=Math.max(0.55,1.05-me.got*0.06)
    const lane=Math.floor(Math.random()*2)
    const type=Math.random()<0.42?me.target:Math.floor(Math.random()*4)
    me.rolls.push({x:-28,y:lanes[lane],type,lane})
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
   for(let k=me.floats.length-1;k>=0;k--){
    const fl=me.floats[k];fl.y-=38*dt;fl.life-=dt*1.4
    if(fl.life<=0){me.floats.splice(k,1);continue}
    ctx.globalAlpha=fl.life;ctx.font='900 16px Nunito, sans-serif';ctx.fillStyle=fl.col;ctx.textAlign='center';ctx.fillText(fl.text,fl.x,fl.y);ctx.globalAlpha=1
   }
   const tEl=dlg.querySelector('#mgTime');if(tEl)tEl.textContent=Math.ceil(me.time)+'d'
   raf=requestAnimationFrame(tick)
  }
  raf=requestAnimationFrame(tick)
 }

 // 4. GRIYA KAYU — MENARA PETI (CANVAS STACKER)
 function startStacker(){
  const [title,,pay]=tasks[5]
  cur={i:5,hearts:3,stack:[{x:180,y:216,w:96,h:24}],swing:{x:180,w:84,h:24,dir:1,speed:120},falling:null,cam:0,need:6}
  const me=cur
  const head='<div class="mgHead"><span id="mgHearts" class="mgHearts">'+heartStr(3,3)+'</span><span class="mgBadge" id="mgCount">0/6 peti</span></div>'
  show(title+' · +'+pay,head+'<canvas id="mgCanvas" width="360" height="240"></canvas>'+btn('mgDrop','Jatuhkan Peti!','primary wide'))
  const canvas=dlg.querySelector('#mgCanvas'),ctx=canvas.getContext('2d')
  me.drop=()=>{
   if(cur!==me||me.falling)return
   const s=me.swing
   me.falling={x:s.x,y:46-me.cam,w:s.w,h:s.h,vy:0}
  }
  canvas.onpointerdown=()=>me.drop()
  let last=performance.now()
  function drawCrate(x,y,w,h,hue='#d99a5b'){
   ctx.fillStyle=hue;ctx.strokeStyle='#4a302a';ctx.lineWidth=2.5
   ctx.beginPath();ctx.roundRect(x-w/2,y-h/2,w,h,4);ctx.fill();ctx.stroke()
   ctx.strokeStyle='#8f582c';ctx.lineWidth=1.5
   ctx.beginPath();ctx.moveTo(x-w/2+4,y);ctx.lineTo(x+w/2-4,y);ctx.moveTo(x-w/4,y-h/2+3);ctx.lineTo(x-w/4,y+h/2-3);ctx.moveTo(x+w/4,y-h/2+3);ctx.lineTo(x+w/4,y+h/2-3);ctx.stroke()
  }
  function tick(now){
   if(cur!==me||!dlg.open)return
   const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now
   const top=me.stack.at(-1)
   const targetCam=Math.max(0,me.stack.length*24-96)
   me.cam+=(targetCam-me.cam)*Math.min(1,dt*6)
   if(!me.falling){
    me.swing.x+=me.swing.dir*me.swing.speed*dt
    if(me.swing.x>310){me.swing.x=310;me.swing.dir=-1}
    if(me.swing.x<50){me.swing.x=50;me.swing.dir=1}
   }else{
    me.falling.vy+=680*dt;me.falling.y+=me.falling.vy*dt
    const landY=top.y-top.h
    if(me.falling.y>=landY){
     const f=me.falling;me.falling=null
     const overlap=Math.min(f.x+f.w/2,top.x+top.w/2)-Math.max(f.x-f.w/2,top.x-top.w/2)
     if(overlap>=Math.min(f.w,top.w)*0.25){
      const nw=Math.max(36,Math.min(f.w,overlap+10))
      const nx=(Math.max(f.x-f.w/2,top.x-top.w/2)+Math.min(f.x+f.w/2,top.x+top.w/2))/2
      me.stack.push({x:nx,y:landY,w:nw,h:24})
      me.swing.w=Math.max(36,nw-2);me.swing.speed+=18
      const count=me.stack.length-1
      const cEl=dlg.querySelector('#mgCount');if(cEl)cEl.textContent=count+'/6 peti'
      if(count>=me.need){finish(5,me.hearts===3?4:0,'Menara peti mantap! +'+(pay+(me.hearts===3?4:0))+' koin');return}
     }else{
      me.hearts--
      const hEl=dlg.querySelector('#mgHearts');if(hEl)hEl.textContent=heartStr(me.hearts,3)
      if(me.hearts<=0){fail('Peti jatuh semua! Berhasil '+(me.stack.length-1)+'/6');return}
     }
    }
   }
   ctx.clearRect(0,0,360,240)
   const grad=ctx.createLinearGradient(0,0,0,240);grad.addColorStop(0,'#fff0cc');grad.addColorStop(1,'#e2be89')
   ctx.fillStyle=grad;ctx.fillRect(0,0,360,240)
   ctx.save();ctx.translate(0,me.cam)
   ctx.fillStyle='#8c5c38';ctx.fillRect(0,228,360,24)
   ctx.fillStyle='#b88253';ctx.fillRect(0,228,360,4)
   me.stack.forEach((c,k)=>drawCrate(c.x,c.y,c.w,c.h,k===0?'#7c5640':'#d99a5b'))
   if(me.falling)drawCrate(me.falling.x,me.falling.y,me.falling.w,me.falling.h,'#e6ae65')
   ctx.restore()
   if(!me.falling){
    ctx.save();ctx.setLineDash([5,5]);ctx.strokeStyle='#4a302a44';ctx.lineWidth=1.5
    ctx.beginPath();ctx.moveTo(me.swing.x,58);ctx.lineTo(me.swing.x,228);ctx.stroke();ctx.restore()
    ctx.strokeStyle='#4a302a';ctx.lineWidth=3
    ctx.beginPath();ctx.moveTo(me.swing.x,0);ctx.lineTo(me.swing.x,34);ctx.stroke()
    drawCrate(me.swing.x,46,me.swing.w,me.swing.h,'#f0be74')
   }
   raf=requestAnimationFrame(tick)
  }
  raf=requestAnimationFrame(tick)
 }

 // 5. KEBUN — TANGKAP JERUK (CANVAS 15s)
 function harvest(tree){
  if(user.trees[tree]>Date.now())return msg('Buah belum matang')
  clear()
  cur={i:'harvest',tree,bx:180,score:0,time:15,items:[],spawn:0,keys:new Set()}
  const me=cur
  show('Tangkap Jeruk!','<div class="mgHead"><span class="mgBadge" id="mgScore">🍊 0 poin</span><span class="mgBadge" id="mgTime">15d</span></div><canvas id="mgCanvas" width="360" height="240"></canvas><small style="display:block;text-align:center">Geser keranjang · Emas +2, Daun busuk −1</small>')
  const canvas=dlg.querySelector('#mgCanvas'),ctx=canvas.getContext('2d')
  const moveTo=clientX=>{const b=canvas.getBoundingClientRect();me.bx=Math.max(32,Math.min(328,(clientX-b.left)*360/b.width))}
  canvas.onpointerdown=e=>moveTo(e.clientX)
  canvas.onpointermove=e=>{if(e.buttons||e.pointerType==='touch')moveTo(e.clientX)}
  keyDown=e=>me.keys.add(e.key.toLowerCase())
  keyUp=e=>me.keys.delete(e.key.toLowerCase())
  window.addEventListener('keydown',keyDown);window.addEventListener('keyup',keyUp)
  let last=performance.now()
  function tick(now){
   if(cur!==me||!dlg.open)return
   const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now
   me.time-=dt;me.spawn-=dt
   if(me.keys.has('arrowleft')||me.keys.has('a'))me.bx=Math.max(32,me.bx-240*dt)
   if(me.keys.has('arrowright')||me.keys.has('d'))me.bx=Math.min(328,me.bx+240*dt)
   if(me.time<=0){
    const sc=me.score,got=sc>=8?3:sc>=4?2:1
    clear();dlg.close();user.trees[tree]=Date.now()+120000;user.fruit+=got;store()
    msg('Panen selesai! Skor '+sc+' · +'+got+' jeruk'+(got===3?' emas!':''))
    return
   }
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
     me.score=Math.max(0,me.score+(it.kind==='gold'?2:it.kind==='bad'?-1:1))
     const sEl=dlg.querySelector('#mgScore');if(sEl)sEl.textContent='🍊 '+me.score+' poin'
     continue
    }
    if(it.y>255){me.items.splice(k,1);continue}
    ctx.save();ctx.translate(it.x,it.y)
    if(it.kind==='bad'){
     ctx.fillStyle='#6e5338';ctx.strokeStyle='#3d2b1d';ctx.lineWidth=2
     ctx.beginPath();ctx.ellipse(0,0,12,7,.5,0,Math.PI*2);ctx.fill();ctx.stroke()
    }else{
     ctx.fillStyle=it.kind==='gold'?'#ffd94a':'#f79628';ctx.strokeStyle='#4a302a';ctx.lineWidth=2
     ctx.beginPath();ctx.arc(0,0,13,0,Math.PI*2);ctx.fill();ctx.stroke()
     ctx.fillStyle='#5da657';ctx.beginPath();ctx.ellipse(4,-13,6,3,-.4,0,Math.PI*2);ctx.fill()
    }
    ctx.restore()
   }
   // Basket
   ctx.fillStyle='#c47e43';ctx.strokeStyle='#4a302a';ctx.lineWidth=2.5
   ctx.beginPath();ctx.moveTo(me.bx-32,198);ctx.lineTo(me.bx+32,198);ctx.lineTo(me.bx+24,226);ctx.lineTo(me.bx-24,226);ctx.closePath();ctx.fill();ctx.stroke()
   ctx.fillStyle='#ffda8f';ctx.fillRect(me.bx-35,193,70,7)
   const tEl=dlg.querySelector('#mgTime');if(tEl)tEl.textContent=Math.ceil(me.time)+'d'
   raf=requestAnimationFrame(tick)
  }
  raf=requestAnimationFrame(tick)
 }

 function start(i){
  const left=user.cool[i]-Date.now()
  if(left>0){msg('Pesanan baru dalam '+Math.ceil(left/1000)+' detik');return}
  clear()
  if(i===0||i===7)startBarista(i)
  else if(i===3)startMemory()
  else if(i===4)startConveyor()
  else if(i===5)startStacker()
 }

 function act(a){
  if(a==='mgDrop'&&cur?.i===5){cur.drop();return true}
  if(a.startsWith('mgBase')&&(cur?.i===0||cur?.i===7)){cur.pickBase=+a.slice(6);cur.paint();return true}
  if(a.startsWith('mgTop')&&(cur?.i===0||cur?.i===7)&&cur.pickBase!=null){
   const t=+a.slice(5)
   if(cur.pickBase===cur.order.base&&t===cur.order.top){
    cur.served++;cur.combo++;cur.order=cur.nextOrder();cur.pickBase=null
    if(cur.served>=6){finish(cur.i,10,'Luar biasa! 6 gelas super cepat · +'+(tasks[cur.i][2]+10)+' koin');return true}
    cur.paint()
   }else{
    cur.combo=0;cur.pickBase=null;msg('Racikan salah! Combo reset');cur.paint()
   }
   return true
  }
  if(a.startsWith('mflip')&&cur?.i===3&&!cur.lock){
   const idx=+a.slice(5),c=cur.cards[idx]
   if(!c||c.open||c.done)return true
   c.open=true;cur.flipped.push(idx);cur.paint()
   if(cur.flipped.length===2){
    const [a0,b0]=cur.flipped,c0=cur.cards[a0],c1=cur.cards[b0]
    if(c0.label===c1.label){
     c0.done=c1.done=true;cur.flipped=[];cur.matched++
     if(cur.matched>=6){finish(3,cur.time>=12?5:0,'Hebat! Semua kartu cocok!');return true}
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
