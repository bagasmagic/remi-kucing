import {drawActor,drawSipArm} from './actor.js'
import {brushes} from './furnish.js'
import {effect} from './audio.js'

export const cafeScale=1.03
export function pickCafeGuests(random=Math.random){
 return ['Cemong','Milo','Poci','Taro'].map(name=>random()<.35?name:null)
}
export const tables=[[605,278],[184,419],[600,419]]
const aisle=404,bar=285,station=294,placeSetting=26
const smooth=t=>t*t*(3-2*t)
const mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>Math.max(0,Math.min(1,t))

// Each occupied seat owns its cup. A new guest at the same seat needs a new order.
export function createService(sound=effect){
 const served=new Map(),ages=new Map()
 const staff={x:aisle,y:323,dir:1.57,stride:0,walking:false,served,order:[],phase:'idle',progress:0,trayOffset:0}
 let queue=[],elapsed=0,waiting=0
 const walk=(x,y,carrying=false)=>({phase:'walk',x,y,carrying})
 const pause=(phase,duration,seat)=>({phase,duration,seat})
 function route(steps){
  queue=steps
  elapsed=0
 }
 function returnTray(row){
  return [walk(aisle,row,true),walk(aisle,bar,true),walk(station,bar,true),
   pause('dock',.42),walk(aisle,bar),walk(aisle,323)]
 }
 function begin(seats){
  staff.order=seats.map(seat=>({...seat,filled:false}))
  const [x,y]=tables[seats[0].index>>1]
  // Approach the back of each table; stay in the cross aisle between rows.
  const row=y-29
  route([walk(aisle,bar),walk(station,bar),pause('prepare',.42),
   ...staff.order.map(seat=>pause('pour',1.12,seat)),pause('lift',.45),
   walk(aisle,bar,true),walk(aisle,row,true),walk(x,row,true),
   pause('align',.28),...staff.order.map(seat=>pause('serve',.68,seat)),pause('settle',.24),
   ...returnTray(row)])
 }
 function update(dt,guests){
  const reach=staff.carrying?Math.cos(staff.dir)*19:0
  staff.trayOffset+=(reach-staff.trayOffset)*(1-Math.exp(-12*dt))
  for(const [i,guest] of served){
   if(guests[i]!==guest){served.delete(i);ages.delete(i)}
   else ages.set(i,ages.get(i)+dt)
  }
  if(staff.order.some(s=>!s.delivered&&guests[s.index]!==s.guest)){
   staff.order=[]
   route(staff.carrying||['align','serve'].includes(staff.phase)
    ?returnTray(staff.y):[walk(aisle,staff.y),walk(aisle,323)])
  }
  if(!queue.length){
   staff.phase='idle';staff.walking=false;staff.dir=1.57;staff.order=[]
   const pending=guests.map((guest,index)=>({guest,index})).filter(s=>s.guest&&!served.has(s.index))
   if(!pending.length){waiting=0;return}
   waiting+=dt
   if(waiting<.55)return
   waiting=0
   const first=pending.find(s=>s.guest==='player')||pending[0]
   begin(pending.filter(s=>(s.index>>1)===(first.index>>1)))
  }
  const step=queue[0]
  staff.phase=step.phase;staff.current=step.seat
  staff.walking=step.phase==='walk'
  staff.carrying=!!step.carrying
  if(staff.walking){
   const dx=step.x-staff.x,dy=step.y-staff.y,d=Math.hypot(dx,dy)
   const distance=Math.min(d,dt*(staff.carrying?134:166))
   if(d>.01){
    staff.dir=Math.atan2(dy,dx)
    staff.stride+=distance*Math.PI/38
    staff.x+=dx*distance/d;staff.y+=dy*distance/d
   }
   if(d<=distance+.01){staff.x=step.x;staff.y=step.y;queue.shift()}
   return
  }
  staff.dir=Math.PI/2
  if(!elapsed&&dt>0){
   if(step.phase==='prepare')sound('cup',{volume:.33})
   if(step.phase==='pour')sound('pour',{volume:.56,delay:.2})
  }
  elapsed+=dt
  staff.progress=clamp(elapsed/step.duration)
  if(elapsed<step.duration)return
  if(step.phase==='pour')step.seat.filled=true
  if(step.phase==='serve'){
   served.set(step.seat.index,step.seat.guest)
   ages.set(step.seat.index,0)
   step.seat.delivered=true
   sound('serve',{volume:.48})
  }
  if(step.phase==='dock')sound('cup',{volume:.23})
  elapsed=0;queue.shift()
 }
 return {staff,update,ages}
}

export function cafeScene(g,reduced){
 const {rect,oval,poly,line,ink}=brushes(g)
 const {staff,update,ages}=createService()
 const cream='#fff1d3'
 function saucer(x,y){
  oval(x,y+1,14,4,'#65301a55',null)
  oval(x,y,13,3.6,cream,ink,1.5)
 }
 function cup(x,y,side,fill,t,tilt=0){
  g.save();g.translate(x,y);g.scale(side,1);g.rotate(tilt)
  oval(9,-8,4.5,4,cream,ink,1.7)
  oval(9,-8,2.2,1.8,'#bd8455',null)
  g.beginPath();g.moveTo(-10,-13);g.quadraticCurveTo(-9,1,0,-1)
  g.quadraticCurveTo(9,1,10,-13);g.closePath()
  g.fillStyle=cream;g.fill();g.strokeStyle=ink;g.lineWidth=1.8;g.stroke()
  oval(0,-13,10,3.6,'#ffe5b8',ink,1.6)
  if(fill>0){
   oval(0,-12,8*fill,2.1*fill,'#582e1e',null)
   if(!reduced&&fill>=1&&!tilt){
    const f=(t/2100+x*.03)%1,u=Math.sin(f*6)*2
    line([0,-18-f*11,u+2,-22-f*11,u,-26-f*11],'rgba(255,251,220,'+.75*Math.sin(f*Math.PI)+')',1.6)
   }
  }
  g.restore()
 }
 function table(i,t){
  const [x,y]=tables[i]
  oval(x,y+42,39,6,'#431c1726',null)
  for(const sign of [-1,1])line([x,y+27,x+sign*15,y+34],ink,8)
  for(const sign of [-1,1])line([x,y+27,x+sign*15,y+34],'#985531',4)
  rect(x-5,y-13,10,44,'#97532d',5)
  oval(x,y-15,44,14,'#315952')
  oval(x,y-21,44,14,'#74b6a6')
  oval(x,y-21,39,11,null,'#b6e0cc',1.4)
  for(const j of [2*i,2*i+1])if(staff.served.has(j)){
   const side=j%2?1:-1
   saucer(x+side*placeSetting,y-22)
  }
 }
 function counter(){
  rect(158,303,174,62,'#5e4132',4)
  rect(155,301,180,58,'#295954',4)
  for(let u=165;u<333;u+=12)line([u,308,u,354],'#41766c',4)
  rect(147,289,196,16,'#d2ac79',4)
  poly([147,293,159,273,331,273,343,293,147,293],'#ffebbe')
  line([153,297,337,297],'#fff1cd',2)
  rect(184,248,64,32,'#74655b',4)
  rect(191,256,50,23,'#453830',2)
  rect(181,277,70,7,'#a99c90',2)
  rect(179,232,74,24,'#ffe3ac',6)
  for(let i=0;i<3;i++)oval(212+i*13,244,3,3,i?'#7e7366':'#64a982',ink,1.4)
  rect(209,256,13,7,'#978779')
  line([222,259,237,259],ink,4)
  line([204,281,230,281],'#6a5750',1.4)
 }
 function pot(x,y,angle){
  g.save();g.translate(x,y);g.rotate(angle)
  oval(11,0,6,7,null,ink,3)
  poly([-6,0,-17,-9,-14,-11,-4,-6],'#817269')
  poly([-7,-9,7,-9,11,9,8,11,-8,11,-11,9,-7,-9],'#a7a39c')
  rect(-8,-12,16,4,'#66524a',2)
  oval(0,-14,2.5,2,'#604439')
  g.restore()
 }
 // Reach, lift the cup off its saucer, sip, then lower it before releasing.
 function sip(index){
  if(reduced||!ages.has(index))return null
  const elapsed=ages.get(index)-1.35-(index%2)*.48
  const time=elapsed%(8.6+index*.53)
  if(time<=0||time>=2.65)return null
  const window=(start,end,duration)=>smooth(clamp((time-start)/duration))*smooth(clamp((end-time)/duration))
  return {reach:window(0,2.65,.4),lift:window(.4,2.25,.58),tilt:window(.98,1.67,.22)}
 }
 function drink(i,guest,t){
  const [x,y]=tables[i>>1],side=i%2?1:-1
  const pose=sip(i)
  const lift=pose?.lift||0,tilt=pose?.tilt||0
  const u=x+side*mix(placeSetting,46,lift)
  const v=y-22-6*lift-3*Math.sin(Math.PI*lift)
  cup(u,v,side,1,t,.28*tilt)
  if(pose)drawSipArm(g,guest,x+side*72,y,side,u+side*10,v-6,pose)
 }
 function tray(x,y){
  oval(x,y+2,34,7,'#723f27')
  oval(x,y,34,6,'#d69653',ink,1.6)
 }
 function draw(add,t,guests){
  const {x,y,phase,walking,carrying,progress:p,order,current,served}=staff
  const pouring=phase==='pour',lifting=phase==='lift',serving=phase==='serve'
  const docking=phase==='dock'
  const prep=phase==='prepare'||pouring||lifting
  const holding=carrying||serving||lifting||docking||phase==='align'||phase==='settle'
  const bob=reduced?0:Math.abs(Math.sin(staff.stride))*1.4
  const bend=!reduced&&pouring?Math.sin(p*Math.PI)*3:0
  add(y,()=>drawActor(g,{x,y:y+bend,dir:staff.dir,moving:walking,stride:staff.stride,time:t,avatar:7,outfit:3,id:'barista',scale:cafeScale,handsBusy:holding}))
  add(365,counter)
  for(let i=0;i<tables.length;i++)add(tables[i][1]+2,()=>table(i,t))
  for(const i of served.keys())if(guests[i])add(tables[i>>1][1]+3,()=>drink(i,guests[i],t))
  add(366,()=>{
   if(!pouring)pot(326,272,0)
  })
  const slot=s=>order.length===1?0:s===order[0]?-15:15
  const tx=x+staff.trayOffset
  // Only the cup and saucer cross onto the tabletop. Keep the tray with the barista.
  if(serving){
   const [cx,cy]=tables[current.index>>1],sign=current.index%2?1:-1
   const a=smooth(p)
   const u=mix(tx+slot(current),cx+sign*placeSetting,a),v=mix(y-15,cy-22,a)
   add(cy+3,()=>{
    saucer(u,v)
    cup(u,v,sign,1,t)
   })
  }
  add(prep||docking?367:y+.1,()=>{
   const pour=pouring?smooth(clamp(p*5))*smooth(clamp((1-p)*5)):0
   const target=station+(pouring?slot(current):0)
   const px=mix(326,target+18,pour),py=272-19*pour
   if(!prep&&!holding)return
   const lift=docking?1-smooth(p):lifting?smooth(p):prep?0:1
   // Lower the empty tray behind the back edge of the counter.
   const ty=docking?mix(285,y-15,lift):mix(284,y-15-(walking?bob:0),lift)
   if(docking){
    g.save()
    g.beginPath();g.rect(0,0,800,273);g.clip()
   }
   if(holding){
    for(const sign of [-1,1]){
     const paw=tx+sign*13
     line([x+sign*10,y-21,paw,ty+3],ink,9)
     line([x+sign*10,y-21,paw,ty+3],'#cd9266',6)
    }
   }
   if(phase==='prepare')g.globalAlpha=smooth(p)
   tray(tx,ty)
   if(docking){g.restore();return}
   for(const s of order){
    if(s.delivered||serving&&current===s)continue
    const u=tx+slot(s),sign=s.index%2?1:-1
    saucer(u,ty)
    cup(u,ty,sign,s.filled?1:pouring&&current===s?clamp((p-.2)/.6):0,t)
   }
   g.globalAlpha=1
   if(pouring){
    const grip=px+9,gy=py-6
    line([x+11,y-20,grip,gy],ink,10)
    line([x+11,y-20,grip,gy],'#cd9266',7)
    if(pour>.96)line([target,py+5,target,272],'#6c331d',2)
    pot(px,py,-pour*.86)
    oval(grip,gy,5,5,'#cd9266',ink,1.4)
   }
  })
 }
 return {staff,update,draw,sip}
}
