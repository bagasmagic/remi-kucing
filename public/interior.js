import {drawGarment} from './actor.js'
import {landscape,drapes} from './views.js'
import {grade} from './lighting.js'
import {rivals} from './rivals.js'
import {gathering} from './challenges.js'
import {cafeScene,cafeScale,pickCafeGuests,tables as cafeTables} from './cafe.js'
import {texture} from './materials.js'
import {buildingSticker,stallCounter,snackCounter,shopSticker,homeSticker,good,cafeChair,natureSticker,wallSticker} from './stickers.js'
import {brushes,houseRug,aquarium,furnish,trophyShelf,project as roomProject,footprints,intersects,stickerDraw} from './furnish.js'
import {tiles} from './art.js'
import {houseStyles,placedDecor} from './market.js'
import {placeNames as places,light,dayShort,watchDay,watchId,routine,residents,residentChatter,pairChatter,isActiveAt,isResidentActive,minute,hasFavor,residentMission,stationMission} from './stories.js'
import {drawActor} from './actor.js'
export {places}
const wall=['#f7cc8b','#ebbc7a','#f9dea7','#cbe4c9','#ffd3bf','#d8c9a8','#f9dea7','#eed8be','#f9dea7']
const tones=['#b34a32','#236055','#3f7890','#288678','#bf5574','#755442','#3f7890','#6e4532','#7d4a68']
export const workbenchOnLeft=site=>site===4||site===5
export const minimarketStations=[['Galeri kartu','cards']]
const stations=[
 [['Jual hasil','sell'],['Siapkan jajanan','task']],
 [['Duduk & main','sit'],['Galeri kartu','cards']],
 [['Main remi','sit'],['Koleksi rumah','decor']],
 minimarketStations,
 [['Lihat baju','shirts'],['Pilah kain','task']],
 [['Perabot','furnish'],['Susun balok','task']],
 [['Kode undangan','join'],['Kembali','outside']],
 [['Racik minuman','task'],['Duduk','sitCafe']],
 [['Daftar kamar','directory'],['Kembali','outside']]
]
const ink='#4a302a',ivory='#fff4cf',gold='#ffca5f'
import {monitorTV,createGait,effect,stopEffect} from './audio.js'
export function room(root,index,user,interact,session,stationAvailable=stationMission,tenant=null){
 const r=()=>session(),privateRoom=()=>!!r()?.private
 const c=document.createElement('canvas'),g=c.getContext('2d')
 c.width=1600;c.height=1140;c.style.touchAction='none'
 c.setAttribute('aria-label',places[index]);root.append(c)
 const site=index
 const friend=index===6,kos=index===8
 const visiting=kos&&tenant!=null
 const rooms=[
  {wall:1,floor:1,rug:2,decor:[2]},       // Mochi (Warung/Kebun)
  {wall:4,floor:1,rug:4,decor:[4]},     // Boba (Butik)
  {wall:2,floor:3,rug:0,decor:[3,5]},   // Cimol (Minimarket)
  {wall:3,floor:2,rug:3,decor:[1,4]}    // Oyen (Pos Ronda)
 ]
 const kosLobby={wall:4,floor:1,rug:4,decor:[2,4]}
 const friendLobby={wall:3,floor:0,rug:1,decor:[3]}
 const home=visiting?rooms[tenant]:kos?kosLobby:friend?friendLobby:null
 if(friend||kos)index=2
 const project=index===1?(u,v)=>400+(u-400)*(240+140*(v-204)/366)/300:roomProject
 const house=index===2,play=house||index===1
 const st=()=>house?(privateRoom()?r().style:(home||user.houseStyle))||{wall:0,floor:0,rug:0}:{wall:0,floor:0,rug:0}
 const wallStyle=()=>houseStyles.wall[st().wall]||houseStyles.wall[0]
 const floorStyle=()=>houseStyles.floor[st().floor]||houseStyles.floor[0]
 const rugStyle=()=>houseStyles.rug[st().rug]||houseStyles.rug[0]
 const tone=house?rugStyle()[2]:tones[index]
 const decor=()=>privateRoom()?r().decor:home?home.decor:placedDecor(user)
 // Keep toolbar actions stable even when the workbench is on the left.
 const left=workbenchOnLeft(index)?1:0,right=1-left
 const actions=(visiting?[[residents[tenant].name,'resident'+tenant],['Kamar lain','directory']]:friend?[['Kode undangan','join'],['Kembali','outside']]:kos?stations[8]:stations[index]).map(([label,id],j)=>({label,id,x:j===right?(play?631:606):play?341:245,y:j===right?268:play?350:335}))
 const wood=g.createPattern(tiles[2],'repeat')
 const spots=[[335,414],[232,368],[438,368],[270,282],[400,282],[195,318],[475,318],[335,260]]
 const exit=document.createElement('button')
 exit.className='roomExit'
 exit.dataset.a='outside'
 exit.setAttribute('aria-label','Keluar')
 exit.innerHTML='<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v15M5 12l7 7 7-7"/></svg>'
 exit.hidden=true
 const hint=document.createElement('button')
 hint.className='roomHint'
 hint.hidden=true
 root.append(exit,hint)
 const initialMember=r()?.members[r().me]
 let x=initialMember?.x??400,y=initialMember?.y??478,dir=-1.57,goal,drag=null,keys=new Set(),raf,last=performance.now(),seat=false,mySpot=null
 const peers=new Map()
 const desk=actions[left]
 const taskIndex=actions.findIndex(a=>a.id==='task')
 const markers=[]
 const atExit=()=>y>=468
 let restedAt=0,resting=null,feedUntil=0,fridgeUntil=0
 const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches
 const cafe=index===7?cafeScene(g,reduceMotion):null
 let focusX=x
 const cafeSeats=cafeTables.flatMap(([cx,y])=>[-1,1].map(side=>({x:cx+72*side,y,dir:side<0?0:Math.PI})))
 // Keep the first table free for the Duduk shortcut.
 const visitors=cafe?pickCafeGuests().map((name,i)=>{
  const guest=rivals.find(n=>n.name===name)
  return guest?{...guest,...cafeSeats[i+2],accessory:name==='Milo'?2:0}:null
 }):[]
 const visitorAt=n=>{
  const guest=visitors[n-2]
  return guest&&!gathering.has(guest.id)?guest:null
 }
 const occupied=n=>!!visitorAt(n)

 const gait=createGait()
 let stride=0
 function ground(){
  if(house&&y>=247&&y<=456&&x>=project(230,y)&&x<=project(457,y))return 'rug'
  return index===3||house&&st().floor>=3?'tile':'wood'
 }
 function toggleFridge(){
  effect('switch')
  fridgeUntil=performance.now()<fridgeUntil?0:performance.now()+3400
 }
 const couch={x:553,y:373,dir:1.57,sleep:true,item:4}
 function busy(item){
  return locals.some(p=>p.sleeping&&p.item===item)||privateRoom()&&r().members.some((m,i)=>i!==r().me&&!m.seated&&pose(m)?.item===item)
 }
 function pose(m){
  if(m.x===couch.x&&m.y===373)return couch
  if(m.x===couch.x&&m.y===374)return {...couch,y:374,sleep:false}
 }
 function rest(at){
  if(resting?.sleep)stopEffect('sleep')
  if(at)effect(at.sleep?'sleep':'sit')
  restedAt=performance.now()
  resting=at
  const button=root.parentNode?.querySelector('[data-a=seat1]')
  if(index===7&&button)button.lastChild.textContent=at?'Berdiri':'Duduk'
 }
 function obstacle(u,v){
  if(visiting&&tenant!==3&&u>505&&u<685&&v<245)return true
  if(house&&!visiting&&u>205&&u<326&&v<250)return true
  if(index===7&&v>404&&v<460&&(Math.abs(u-184)<112||Math.abs(u-600)<112))return true
  const margin=project(100,v)
  if(v<215||v>495||u<margin+28||u>800-margin-28)return true
  if(!play&&u>490&&u<716&&v>(index===7?247:index===3?190:280)&&v<(index===7?331:380))return true
  if(!play&&Math.abs(u-desk.x)<129&&v>293&&v<389)return true
  if((house?decor():index===5?[1,2]:[]).some(k=>intersects(k,u,v)))return true
  if(v<243&&(u<227||u>526))return true
  if(index!==1&&index!==7&&((!house||!decor().includes(5))&&Math.hypot(u-84,v-427)<32||(!house||!decor().includes(4))&&Math.hypot(u-735,v-454)<32))return true
  return false
 }
 // Short indoor routes follow the aisles between furniture.
 let path=[]
 function navigate(target){
  rest(null)
  const queue=[[x,y,null]],seen=new Set()
  let best=queue[0],distance=Infinity
  for(let j=0;j<queue.length;j++){
   const a=queue[j],gap=Math.hypot(a[0]-target.x,a[1]-target.y)
   if(gap<distance){distance=gap;best=a}
   if(gap<13)break
   for(const [du,dv] of [[15,0],[-15,0],[0,15],[0,-15],[15,15],[-15,15],[15,-15],[-15,-15]]){
    const u=a[0]+du,v=a[1]+dv,k=Math.round(u)*1000+Math.round(v)
    if(v<215||v>495||u<80||u>720||obstacle(u,v)||obstacle(a[0],v)||obstacle(u,a[1])||seen.has(k))continue
    queue.push([u,v,a]);seen.add(k)
   }
  }
  path=[]
  if(distance<16&&!obstacle(target.x,target.y))path.push(target)
  for(let a=best;a[2];a=a[2])path.unshift({x:a[0],y:a[1]})
  if(!path.length)path.push({x,y})
  path[path.length-1].i=target.i
  goal=path.shift()
 }
 const {rect,oval,poly,line}=brushes(g)
 const text=(t,x,y,n=16,color=ink)=>{g.fillStyle=color;g.font='bold '+n+'px Nunito';g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y)}
 function flower(x,y){
  if(homeSticker(g,6,x-32,y-86,64,86))return
  oval(x,y,22,6,'#53281635',null)
  poly([x-17,y-28,x+17,y-28,x+12,y,x-12,y],'#bc6442')
  rect(x-20,y-33,40,9,'#ec9a60')
  for(let i=-2;i<=2;i++){
   g.save();g.translate(x,y-33);g.rotate(i*.51)
   oval(0,-22,8,24,i%2?'#589461':'#8eaf52');line([0,-4,0,-35],'#386554',1.4);g.restore()
  }
 }
 function box(x,y,w,h,color){
  rect(x,y,w,h,color,2)
  poly([x,y,x+13,y-14,x+w+13,y-14,x+w,y],'#f1bd7d')
  poly([x+w,y,x+w+13,y-14,x+w+13,y+h-14,x+w,y+h],'#9f6142')
 }
 function windowPane(x,t){
  const sun=light(),night=sun.dark>.55,clock=reduceMotion?0:t
  rect(x,48,139,107,'#854f36',5)
  if(!night){
   landscape(g,x+7,55,125,89,site,x>500?1:0,clock,sun)
   poly([x+16,143,x+52,55,x+68,55,x+32,143],'#ffffff25',null)
  }
  for(const u of [x+47,x+90])rect(u,54,5,93,night?'#6e4d3a':'#e9bf86',0)
  rect(x+5,92,128,5,night?'#624231':'#d49a65');rect(x-6,148,151,10,night?'#7c5138':'#e0a562')
  const curColor=house?rugStyle()[2]:tone
  drapes(g,x,curColor,clock,night)
  if(!night){
   const beam=Math.sin(clock/2750)*8
   poly([x+5,157,x+127,157,x+58+beam,267,x-61+beam,267],'#fffbb346',null)
  }
 }
 function shelf(x,y,kind){
  oval(x+74,y+140,76,9,'#3f201438',null)
  box(x,y,136,137,'#995c43')
  for(const fx of [x+6,x+118])rect(fx,y+134,12,7,'#5c3526',2)
  for(let j=0;j<3;j++){
   rect(x+6,y+6+j*43,124,36,'#603f33')
   for(let k=0;k<6;k++){
    const a=x+10+k*20,b=y+40+j*43,h=18+(j*5+k*7)%12
    const color=['#e88a61','#639d85','#f0bb43','#ebe6b5','#7ea1ad'][(k+j*2+index)%5]
    if(kind===4){
     for(let p=0;p<3;p++)rect(a,b-p*7-7,19,7,p===1?ivory:color,3,ink,1)
    }else{
     rect(a,b-h,15,h,color,3,ink,1.5)
     rect(a+2,b-h+5,11,9,ivory,1,null)
     oval(a+7,b-h+9,3,3,tone,null)
     line([a+2,b-h+2,a+12,b-h+2],ivory,1)
     line([a+3,b-3,a+12,b-3],ink,1)
     if(kind===0||kind===7)rect(a+3,b-h-5,9,5,'#f0b252')
    }
   }
   rect(x+1,y+41+j*43,135,6,'#d1905a',1)
  }
 }
 function cabinet(x,y,w){
  oval(x+w/2,y+39,w*.53,8,'#3f201440',null)
  for(const fx of [x+6,x+w-16])rect(fx,y+34,10,7,'#5c3526',2)
  rect(x,y,w,37,'#985739',7,ink,2.6)
  for(let k=0;k<2;k++){
   const u=x+5+k*(w/2-2)
   rect(u,y+5,w/2-8,26,'#cb8650',5,ink,2)
   line([u+w/4-10,y+15,u+w/4+4,y+15],gold,3)
  }
  rect(x-4,y-5,w+8,8,'#ecb56d')
 }
 const installed=new Set(decor()||[]),stamps=new Map()
 function furniture(k){
  const cur=decor()||[]
  for(const id of installed)if(!cur.includes(id))installed.delete(id)
  if(house&&!installed.has(k)&&!document.querySelector('dialog[open]')){
   installed.add(k);stamps.set(k,performance.now())
  }
  const elapsed=performance.now()-stamps.get(k)
  g.save()
  if(elapsed<550&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const [l,r,,v]=footprints[k]||[218,314,0,149],u=project((l+r)/2,v),p=elapsed/550
   const zoom=1+.28*Math.exp(-5*p)*Math.cos(12*p)
   g.translate(u,v-52*(1-p)**5);g.rotate(-.14*(1-p)**4);g.scale(zoom,zoom);g.translate(-u,-v)
   g.shadowColor='#4a302a77';g.shadowOffsetY=18*(1-p);g.shadowBlur=12
  }
  furnish(k,{g,rect,line,poly,oval,ink,ivory,gold,tv:house&&user.tvOn,feedUntil,fish:home?[1,2]:privateRoom()&&r().me!==r().host?r().tank:user.tank})
  if(k===2&&fridgeUntil>performance.now()){
   const p=Math.max(0,Math.min(1,(fridgeUntil-performance.now())/230,(3400-fridgeUntil+performance.now())/230))
   rect(106,155,103,87,'#cff1dc',9)
   for(const v of [193,227])rect(110,v,95,5,ivory,2)
   for(const [u,v,i] of [[116,164,2],[154,164,3],[130,197,13],[165,197,13]])good(g,i,u,v,28,28)
   g.save();g.translate(208,155);g.scale(Math.cos(Math.PI*.8*p),1);rect(-101,0,102,87,'#9aceb2',9);rect(-92,10,9,30,ivory,4);g.restore()
  }
  g.restore()
 }
 function rondaRug(){
  function band(d,fill,stroke,width){
   const a=230+d,b=466-d,l=218+d,r=582-d
   poly([project(l,a),a,project(r,a),a,project(r,b),b,project(l,b),b,project(l,a),a],fill,stroke,width)
  }
  band(0,'#a34135',ink,3)
  band(6,'#783137','#f1b963',2)
  band(24,'#b44b3a','#f3c481',2)
  band(30,null,'#d68051',2)
  for(const y of [245,451])for(let i=-5;i<=5;i++){
   const x=project(400+i*30,y)
   poly([x-10,y,x,y-6,x+10,y,x,y+6],i%2?'#e98e54':'#ffe1a0',null)
  }
  for(const u of [233,567])for(let y=273;y<440;y+=30){
   const x=project(u,y)
   poly([x-7,y,x,y-10,x+7,y,x,y+10],'#efb168',null)
  }
  for(const w of [130,110])poly([400-w,348,400,348-w*.52,400+w,348,400,348+w*.52,400-w,348],null,'#d97a52',3)
 }
 function pavilion(t){
  landscape(g,0,0,800,570,site,0,reduceMotion?0:t,light())
  for(let x=170;x<=630;x+=29)rect(x,124,11,80,'#b26f44',1)
  for(const v of [117,188])rect(160,v,480,14,'#e0a264')
  for(const x of [147,627])rect(x,0,26,206,'#925234')
  rect(0,0,800,22,'#81452c')
  g.save();g.translate(55,45)
  rect(133,48,184,109,'#b47041')
  rect(140,55,170,95,'#254e47')
  text('JADWAL RONDA',225,71,17,ivory)
  line([152,83,298,83],ivory,1)
  text(dayShort[watchDay()],225,97,15,gold)
  text('22.00 – 06.00',225,117,15,ivory)
  text(residents[watchId()].name,225,138,15,gold)
  const fp=typeof window!=='undefined'?window.__festivalPhase:'closed'
  if(fp&&fp!=='closed'){
   // Temporary Festival Malam Kentongan poster beside the ronda board
   rect(348,54,116,96,'#fff3d6',2.5,ink)
   rect(354,60,104,22,'#c6473a',0,null)
   text('FESTIVAL',406,75,13,ivory)
   text('MALAM',406,104,14,ink)
   text('KENTONGAN',406,123,13,'#993636')
   text(fp==='open'?'BUKA':'SEGERA',406,141,11,'#6b3c20')
  }
  g.restore()
  if(typeof window!=='undefined'&&(window.__festivalPhase==='h1'||window.__festivalPhase==='open')){
   // Temporary festive pennant banner along the top beam
   const cols=['#e05a47','#ffca4f','#fff2cc','#d47a3e']
   for(let k=0;k<11;k++){
    const px=175+k*45
    poly([px-12,22,px+12,22,px,44],cols[k%cols.length],ink,2)
   }
  }
 }
 function frontPost(){
  for(const x of [0,766]){
   rect(x,-4,34,574,'#915032')
   texture(g,'wood',.8,true)
   rect(x+6,0,7,570,'#bc8052',1,null)
   rect(x,548,34,22,'#77432e')
  }
  rect(0,-4,800,31,'#935232')
  texture(g,'wood')
  line([4,4,796,4],'#bd8050',4)
  // A single cord tied to both front posts.
  for(let i=-3;i<=3;i++){
   const x=400+i*127,y=60-i*i*4
   if(i<3)line([x,y,x+127,60-(i+1)**2*4],ink,3)
   if(Math.abs(i)===3){oval(x,y,5,5,'#e2a366');continue}
   line([x,y,x,y+11],ink,3)
   oval(x,y+23,23,23,'#ffdc8744',null)
   rect(x-6,y+7,12,9,'#845033')
   oval(x,y+23,12,13,'#fff5af','#cb823b',3)
  }
 }
 function backdrop(t){
  const pos=index===1
  const ws=wallStyle(),fs=floorStyle(),rs=rugStyle()
  if(pos)pavilion(t)
  else{
   rect(-2,-2,804,574,house?ws[2]:wall[index],0)
   texture(g,'plaster')
   rect(98,3,604,17,house?ws[4]:'#99543b')
   texture(g,'wood')
   rect(100,181,600,23,house?ws[4]:'#8e5339')
   texture(g,'wood')
  }
  const tileFloor=house&&st().floor>=3
  g.save();if(house&&!tileFloor&&fs[2]!=='none')g.filter=fs[2]
  poly([project(100,204),204,project(700,204),204,project(700,574),574,project(100,574),574],index===3?'#e3ecd9':house?(tileFloor?fs[3]:wood):({0:'#dfaa72',1:'#bf8559',4:'#edd0b9',5:'#ce9567',7:'#d89b6c'})[index])
  g.restore()
  if(index===3||tileFloor){
   texture(g,'stone')
   // Symmetric checkered floor tiles centered at x = 400
   for(let rIdx=0;rIdx<9;rIdx++){
    const v0=204+rIdx*42,v1=Math.min(574,v0+42)
    for(let cIdx=0;cIdx<6;cIdx++){

     const u0=100+cIdx*100,u1=u0+100
     poly([project(u0,v0),v0,project(u1,v0),v0,project(u1,v1),v1,project(u0,v1),v1],(rIdx+cIdx)%2?(tileFloor?'#fffceb48':'#c5dcc088'):'#ffffff06','#67492d44',1.4)
    }
   }
  }
  if(!house&&index!==3)texture(g,'wood')
  if(!house&&index!==3)for(let v=204,d=33,j=0;v<570;v+=d,d+=3,j++){
   line([project(100,v),v,project(700,v),v],'#502d2055',1.6)
   for(let a=145+j%2*92;a<700;a+=185)line([project(a,v),v,project(a,v+d),v+d],'#502d203d',1.5)
  }
  for(const side of [0,1]){
   g.save();if(side){g.translate(800,0);g.scale(-1,1)}
   if(!pos){
    poly([0,0,100,0,100,204,0,projectY(0)],house?ws[3]:'#c58458')
    texture(g,'wood',.8,true)
    for(let a=0;a<100;a+=20)line([a,0,a,projectY(a)],house?ws[4]:'#77412d',1.5)
    rect(91,0,14,205,house?ws[4]:'#915335')
    texture(g,'wood',.7,true)
   }else{
    // The two rails share the back fence heights. Draw their top and inner faces separately.
    for(let i=1;i<=6;i++){
     const t=i/7,x=160-140*t,base=195+363*t,w=9+5*t,h=71+29*t
     rect(x-w/2,base-h,w,h,'#96502f',1,ink,1.5)
     rect(x-w/2+1,base-h,w*.42,h-1,'#d89856',0,null)
    }
    for(const [back,front] of [[188,548],[117,448]]){
     const edge=[167,back,30,front]
     poly([...edge,30,front+21,167,back+14],'#a35e36',ink,2)
     poly([153,back,...edge,10,front],'#efb970',ink,2)
     line([156,back+2,14,front-2],'#ffda8b',2.5)
     line([167,back+4,30,front+4],'#83492c',1.5)
    }
    g.restore()
    continue
   }
   line([0,projectY(0),100,204],ink,10);line([0,projectY(0)-2,100,202],'#e2af71',5)
   g.restore()
  }
  function projectY(a){return 204+(100-a)*650/300}
  if(!pos)windowPane(330.5,t)
  if(house)houseRug(g,rs[2])
  if(pos)rondaRug()
  if(!house&&!pos){
   if(index===7){
    rect(149,52,112,94,'#a96b43',8);rect(155,58,100,82,'#34554a',5)
    text('KOPI',205,77,15,ivory);text('Susu dan Teh',205,103,12,ivory)
    line([176,119,234,119],ivory,1.5)
   }
   else if(index===0)homeSticker(g,8,126,54,148,99)
   else if(index===3)wallSticker(g,2,122,74,148,160)
   else if(index===4)wallSticker(g,0,122,76,148,154)
   else if(index===5)wallSticker(g,4,120,56,154,136)
   else shelf(127,65,index)
   if(index===3)wallSticker(g,3,522,78,154,150)
   else if(index===4)clothesRack(597,108,[6,3,4],'#d38b50')
   else if(index===5)wallSticker(g,5,522,78,154,152)
   else if(index===7)homeSticker(g,7,527,58,141,95)
   else if(index===0)homeSticker(g,8,526,54,146,99)
   else shelf(index===3?537:527,65,index)
  }else if(house){
   if(!decor().includes(2)&&!(visiting&&(tenant===1||tenant===3)))flower(161,224)
   if(visiting&&tenant===0){homeSticker(g,7,523,60,147,99)}
   else if(visiting&&tenant===1){shopSticker(g,6,521,98,149,133);wallSticker(g,0,114,92,134,138)}
   else if(visiting&&tenant===2){shopSticker(g,7,523,83,146,148)}
   else if(visiting&&tenant===3){shopSticker(g,5,114,102,136,130)}
   else if(kos){homeSticker(g,7,523,62,147,99)}
   else if(friend&&!privateRoom()){homeSticker(g,8,523,62,147,99)}
   else if(!decor().includes(1))windowPane(526,t)
   if(decor().includes(3))furniture(3)
   if(!visiting){
    if(kos)homeSticker(g,8,206,72,118,80)
    else shopSticker(g,8,221,151,93,94)
   }
  }
  for(const a of house||index===5||pos?[]:[292,504]){
   line([a,0,a,56],ink,3);oval(a,78,42+Math.sin(t*.002)*3,44,'#ffed983a',null)
   oval(a,76,12,14,'#fff5af');poly([a-25,74,a-12,54,a+12,54,a+25,74],tone)
  }
  

 }
 function clothesRack(x,y,ids,color){
  oval(x,y+111,80,8,'#54212130',null)
  for(const side of [-1,1]){
   const u=x+side*73
   rect(u-4,y,8,110,color,4)
   rect(u-12,y+102,24,10,color,5)
  }
  rect(x-77,y,154,9,color,4)
  ids.forEach((id,i)=>{
   const u=x+(i-1)*46
   line([u-5,y+3,u-5,y-3,u+4,y-3,u+5,y+7,u,y+12,u,y+17],ink,3)
   line([u-21,y+30,u,y+16,u+21,y+30],ink,5)
   line([u-21,y+30,u,y+16,u+21,y+30],gold,2)
   g.save();g.translate(u,y+95);g.scale(1.85,1.85);drawGarment(g,id);g.restore()
  })
 }
 function displayStand(t){
  if(index===4)return clothesRack(606,238,[2,8,1],'#ef9991')
  if(index===7)return
  const art={3:7,4:6}[index]
  if(art!=null&&shopSticker(g,art,515,187,182,182))return
  if(index===5){
   stickerDraw(g,'griyaAquaStand',527,315,154,60,3.5,b2=>{
    b2.rect(4,12,146,38,'#c88450',8,ink,2.2)
    b2.rect(4,6,146,10,'#e8b36d',5,ink,2)
    b2.rect(10,19,64,23,'#a9663c',4,ink,1.6)
    b2.rect(78,19,64,23,'#a9663c',4,ink,1.6)
    b2.oval(65,31,3.2,3.2,gold,ink,1.3)
    b2.oval(87,31,3.2,3.2,gold,ink,1.3)
    b2.rect(10,50,8,7,'#6e3e29',2,ink,1.5)
    b2.rect(136,50,8,7,'#6e3e29',2,ink,1.5)
   })
   aquarium(604,317,{g,fish:[0,2],rect,oval,poly,line,ink,ivory})
   return
  }
  if(index===0){
   oval(606,365,91,12,'#48231f44',null)
   snackCounter(g,606,373)
   return
  }
  cabinet(531,321,146)
  if(index===4){
   for(let j=0;j<5;j++){
    rect(545,305-j*10,61,10,[tone,gold,'#6aa791',ivory,'#82649c'][j],5)
    line([555,310-j*10,594,310-j*10],'#72394266',1.5)
   }
   for(let j=0;j<3;j++){
    const u=616+j*17
    rect(u,278,14,35,[tone,ivory,'#64a6ad'][j],6)
    for(let k=0;k<4;k++)line([u+2,286+k*6,u+12,286+k*6],'#8a433b',1)
   }
  }else for(let j=0;j<3;j++){
   const u=543+j*44
   rect(u,257,34,58,['#ce5443','#409885','#e9a041'][j],5)
   line([u+3,264,u+31,264],ivory,2)
   oval(u+17,283,12,12,ivory)
   text(['A','K','Q'][j],u+17,284,15,tone)
   line([u+4,307,u+30,307],ivory,2)
  }
 }
 function counter(a,b){
  if(index===0){
   oval(a,b+35,114,14,'#48231f44',null)
   rect(a-102,b-24,204,63,'#8ebda6')
   rect(a-110,b-31,220,12,'#d99c61')
   stallCounter(g,a,b-45);return
  }
  if(index===5){
   oval(a,b+33,113,16,'#48231f44',null)
   for(const x of [a-86,a+68])rect(x,b-17,18,54,'#91512e')
   poly([a-108,b-21,a-93,b-53,a+93,b-53,a+108,b-21],'#ecb370')
   rect(a-108,b-21,216,14,'#ad673c')
   for(let k=0;k<3;k++){
    const w=142-k*16,x=a-w/2+[0,-5,6][k],y=b-61-k*28
    poly([x,y,x+7,y-12,x+w-7,y-12,x+w,y],'#f6c684')
    rect(x,y,w,28,['#a7613f','#d5995e','#b77547'][k],2)
    texture(g,'wood',.6)
    line([x+3,y+3,x+w-3,y+3],'#ffdca0',2)
    for(const d of [9,w-9])oval(x+d,y+14,2.5,2.5,'#67391f',null)
   }
   return
  }
  if(shopSticker(g,({3:1,4:2})[index],a-113,b-158,226,206))return
  oval(a,b+25,120,26,'#48231f44',null)
  cabinet(a-102,b,204)
  poly([a-109,b,a-99,b-32,a+102,b-32,a+109,b],'#edbd81')
  rect(a+45,b-48,42,34,'#6a7164',6)
  rect(a+49,b-43,34,12,'#b2e3bc',2)
  for(let j=0;j<4;j++)rect(a+51+8*j,b-26,5,5,ivory,1,ink,1)
  if(index===4){
   for(let k=0;k<4;k++){
    rect(a-80,b-25-k*8,66,10,[tone,ivory,gold,'#619588'][k],5)
    line([a-70,b-21-k*8,a-22,b-21-k*8],'#63372d80',1)
   }
   oval(a,b-19,13,12,'#e19767');line([a-5,b-27,a+8,b-14],ivory)
  }else{
   for(let k=0;k<4;k++){
    const u=a-85+k*26
    rect(u+6,b-54,9,15,'#658d70')
    rect(u+4,b-56,13,5,gold)
    rect(u,b-44,21,32,k%2?'#ed9253':'#65947c',7)
    rect(u+1,b-36,19,15,ivory,2,ink,1)
    oval(u+10,b-29,5,5,k%2?'#ec8134':'#60936a',null)
   }
  }
 }
 let asleepLastFrame
 const locals=[];let seatedGuests=[]
 function updateResidents(){
  locals.length=0
  if(privateRoom())return
  const m=minute()
  residents.forEach((n,i)=>{
   if(gathering.has(i))return
   const p=routine(i)
   if((visiting&&tenant!==i)||p.inside!==(kos?8:friend?6:index))return
   const sleeping=visiting&&!isResidentActive(i,m)
   if(sleeping){
    const spot=decor().includes(4)?couch:{x:272,y:340}
    locals.push({...spot,i,n,walking:false,dir:1.57,sleeping:true})
    return
   }
   const [u,v]=visiting?[247,340]:friend?[[180,271],[250,341],[480,278],[565,341]][i]:
    play?[[224,348],[531,357],[306,273],[571,280]][i]:
    [423,305]
   const route=play?[[400,485],[u<400?230:503,399],[u<400?230:503,v],[u,v]]:[[400,485],[437,387],[437,271],[u,v]]
   const f=p.indoor*3,j=Math.min(2,Math.floor(f)),[a,b]=route[j],[h,k]=route[j+1]
   locals.push({x:a+(h-a)*(f-j),y:b+(k-b)*(f-j),i,n,walking:f<3,sleeping:false,dir:f<3?Math.atan2(k-b,h-a)+(p.leaving?Math.PI:0):play?Math.atan2(360-v,400-u):1.57})
  })
 }
 function tag(label,u,v,highlight=false){
  const w=Math.max(46,Math.min(130,label.length*6.8+16))
  rect(u-w/2,v-10,w,20,highlight?'#ffd66bee':'#fff9ebdd',10,ink,1.3);text(label,u,v,11.5)
 }
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 function nearestSpot(px,py,taken=new Set()){
  let best=-1,dist=Infinity
  for(let k=0;k<spots.length;k++){
   if(taken.has(k)||obstacle(spots[k][0],spots[k][1]))continue
   const d=Math.hypot(spots[k][0]-px,spots[k][1]-py)
   if(d<dist){dist=d;best=k}
  }
  if(best<0)for(let k=0;k<spots.length;k++)if(!taken.has(k))return k
  return best<0?0:best
 }
 function takenSpots(){
  const taken=new Set()
  if(!privateRoom())return taken
  r().members.forEach((m,k)=>{
   if(k===r().me||!m.seated)return
   taken.add(nearestSpot(m.x,m.y,taken))
  })
  return taken
 }
 function go(i){
  if(index===7&&i===1){
   if(resting){rest(null);return}
   i=10
  }
  if(i>=10&&i<16){navigate({x:cafeSeats[i-10].x,y:i<12?344:474,i});return}
  if(house&&i>=16&&i<=18){
   const item=4
   if(!decor().includes(item))return
   if(busy(item))return interact('occupied')
   if(i===16)return interact('sofa')
   navigate({x:480,y:432,i});return
  }
  if(i>=20){
   const p=locals.find(p=>p.i===i-20)
   if(p&&!p.sleeping)navigate({x:p.x,y:p.y+(!play&&p.x<360?132:48),i})
   return
  }
  const a=actions[i];if(!a)return
  if(a.id==='sit'){
   mySpot=nearestSpot(x,y,takenSpots())
   const [sx,sy]=spots[mySpot]
   navigate({x:sx,y:sy,i})
   return
  }
  navigate({x:a.x,y:play?a.y+(i?54:41):401,i})
 }
 function key(e){
  if(document.querySelector('dialog[open]'))return
  const k=e.key.toLowerCase()
  if(['a','s','d','w','arrowdown','arrowup','arrowleft','arrowright'].includes(k)){
   e.preventDefault();keys.add(k);goal=null
  }else if(k==='e'&&!e.repeat){
   if(resting){rest(null);return}
   if(r()?.members[r().me]?.seated){interact('stand');return}
   if(atExit()){interact('outside');return}
   const guest=seatedGuests.find(p=>Math.hypot(p.x-x,p.y-y)<95)
   if(guest)return interact('talk'+guest.id)
   const p=locals.find(p=>Math.hypot(p.x-x,p.y-y)<(p.sleeping?135:!play?145:87))
   if(p){go(20+p.i);return}
   if(house){
    if(Math.hypot(x-actions[0].x,y-actions[0].y)<130){go(0);return}
    if(decor().includes(4)&&Math.hypot(x-560,y-375)<135){go(16);return}
    if(!visiting&&!home&&Math.hypot(x-400,y-224)<92){interact('trophyShelf');return}
 if(!visiting&&Math.hypot(x-265,y-225)<105){interact('wardrobe');return}
    if(!visiting&&decor().includes(1)&&Math.hypot(x-555,y-220)<110){interact('tv');return}
    if(decor().includes(5)&&Math.hypot(x-165,y-335)<110){if(!home)interact('fishList');return}
    if(decor().includes(2)&&Math.hypot(x-160,y-240)<110){toggleFridge();return}
    return
   }
   const i=actions.findIndex(a=>Math.hypot(x-a.x,y-a.y)<150)
   if(actions.length===1){if(x<400)go(left);return}
   if(!play&&x>508&&y<437)go(right);else if(i>=0)go(i);else go(Math.abs(x-actions[0].x)<Math.abs(x-actions[1].x)?0:1)
  }
 }
 const release=e=>keys.delete(e.key.toLowerCase())
 window.addEventListener('keydown',key);window.addEventListener('keyup',release)
 const toRoom=(clientX,clientY)=>{
  const b=c.getBoundingClientRect()
  return {u:(clientX-b.left)*800/b.width,v:(clientY-b.top)*570/b.height,sx:800/b.width,sy:570/b.height}
 }
 c.onpointerdown=e=>{
  if(document.querySelector('dialog[open]'))return
  c.setPointerCapture?.(e.pointerId)
  drag={id:e.pointerId,a:e.clientX,b:e.clientY,dx:0,dy:0,active:false}
  goal=null;path=[]
 }
 c.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dx=e.clientX-drag.a,dy=e.clientY-drag.b
  if(drag.active||Math.hypot(dx,dy)>12){
   drag.active=true;drag.dx=dx;drag.dy=dy
  }
 }
 const endDrag=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const wasDrag=drag.active
  drag=null
  if(wasDrag||r()?.members[r().me]?.seated)return
  const {u,v}=toRoom(e.clientX,e.clientY)

  const guest=seatedGuests.find(p=>Math.abs(u-p.x)<34&&v>p.y-105&&v<p.y+5)
  if(guest){interact('talk'+guest.id);return}
  const marker=markers.find(m=>Math.hypot(u-m.x,v-m.y)<24)
  if(marker){if(marker.guest!=null)interact('talk'+marker.guest);else go(marker.target);return}
  if(index===7){
   const n=cafeSeats.findIndex(at=>Math.abs(at.x-u)<37&&v>=at.y-71&&v<=at.y+39)
   if(n>=0&&cafeSeats[n]!==resting&&!occupied(n)){go(10+n);return}
  }
  if(resting){rest(null);return}
  if(house&&decor().includes(2)&&u>99&&u<215&&v>88&&v<250){toggleFridge();return}
  if(house&&decor().includes(5)&&u>60&&u<166&&v>244&&v<380){if(!home)interact('fishList');return}
  if(visiting&&tenant!==3&&u>520&&u<675&&v>60&&v<235){interact('resident'+tenant);return}
  if(house&&!home&&u>328&&u<472&&v>98&&v<210){interact('trophyShelf');return}
 if(house&&!visiting&&u>211&&u<320&&v>145&&v<252){interact('wardrobe');return}
  if(house&&decor().includes(1)&&u>495&&u<620&&v>70&&v<235){interact('tv');return}
  if(house&&decor().includes(4)&&u>490&&u<708&&v>275&&v<423){
   go(16);return
  }
  if(index===7&&u>492&&u<717&&v>204&&v<322){go(u>605?11:10);return}
  const p=locals.find(p=>Math.abs(u-p.x)<36&&v>p.y-113&&v<p.y+5)
  if(p){go(20+p.i);return}
  const i=actions.findIndex((a,j)=>j===left&&Math.abs(u-a.x)<110&&v>=a.y-(play?70:158)&&v<=a.y+45)
  if(index===3&&u>515&&u<696&&v>190&&v<366)navigate({x:606,y:401})
  else if(!play&&actions[right]&&u>515&&u<696&&v>190&&v<366)go(right)
  else if(i>=0)go(i)

  else navigate({x:clamp(u,86,714),y:clamp(v,216,490)})
 }
 c.onpointerup=endDrag
 c.onpointercancel=()=>{drag=null}
 let alive=true
 function frame(t){
  if(!alive)return
  const dt=Math.max(0,Math.min(.05,(t-last)/1000));last=t
  const paused=!!document.querySelector('dialog[open]')
  if(paused){keys.clear();drag=null}
  const hold=(k,alt)=>Number(keys.has(k)||keys.has(alt))
  let dx=hold('d','arrowright')-hold('a','arrowleft'),dy=hold('s','arrowdown')-hold('w','arrowup')
  if(drag?.active){dx=drag.dx;dy=drag.dy;goal=null;path=[]}
  else if(goal){dx=goal.x-x;dy=goal.y-y}
  if(paused||r()?.members[r().me]?.seated){dx=dy=0;drag=null}
  const l=Math.hypot(dx,dy),oldX=x,oldY=y
  if(l>0){
   if(resting)rest(null)
   dir=Math.atan2(dy,dx)
   const d=goal?Math.min(dt*283,l):dt*250
   const nx=clamp(x+dx*d/l,80,720),ny=clamp(y+dy*d/l,215,495)
   if(!obstacle(nx,ny)){x=nx;y=ny}
   else if(goal){goal=null;path=[]}
   else if(!obstacle(nx,y))x=nx
   else if(!obstacle(x,ny))y=ny
  }
  const travelled=Math.hypot(x-oldX,y-oldY),moving=travelled>.01
  if(moving)stride=gait(travelled,ground())
  if(!paused&&goal&&Math.hypot(goal.x-x,goal.y-y)<2){
   const {i,x:targetX,y:targetY}=goal
   goal=path.shift()
   if(i>=10&&i<16)rest(occupied(i-10)?null:cafeSeats[i-10])
   else if(i>=17&&i<=18){
    const at=i===18?couch:{...couch,y:374,sleep:false}
    if(decor().includes(at.item)&&!busy(at.item))rest(at)
   }
   else if(i>=20){if(locals.some(p=>!p.sleeping&&p.i===i-20&&Math.hypot(x-p.x,y-p.y)<160))interact('talk'+(i-20))}
   else if(i!=null){
    seat=actions[i]?.id==='sit'
    if(seat){x=targetX;y=targetY}
    dir=seat?Math.atan2(350-y,341-x):-Math.PI/2
    interact(actions[i].id)
   }
  }
  if(!alive)return
  const hidden=c.clientWidth-root.clientWidth
  if(cafe){
   const follow=resting&&!reduceMotion&&cafe.staff.order.some(s=>s.guest==='player'&&!cafe.staff.served.has(s.index))
   const target=follow?cafe.staff.x:resting?.x??x
   focusX+=reduceMotion?target-focusX:(target-focusX)*(1-Math.exp(-5*dt))
  }
  const pan=hidden>0?clamp((cafe?focusX:x)/800*c.clientWidth-root.clientWidth/2,0,hidden):0
  if(hidden>0){
   c.style.left=-pan+'px'
  }else if(c.style.left)c.style.left=''
  g.setTransform(2,0,0,2,0,0);g.lineJoin=g.lineCap='round'
  backdrop(t)
  const list=[],add=(z,f)=>list.push({z,f})
  function bubble(msgText,u,v){
   g.font='bold 10.5px Nunito'
   const maxLineW=172,words=String(msgText).split(/\s+/).filter(Boolean),lines=[]
   let cur=''
   for(const word of words){
    const next=cur?cur+' '+word:word
    if(cur&&g.measureText(next).width>maxLineW){lines.push(cur);cur=word}
    else cur=next
   }
   if(cur)lines.push(cur)
   if(!lines.length)return
   const maxW=Math.max(...lines.map(l=>g.measureText(l).width))
   const w=Math.max(64,Math.ceil(maxW)+20),lh=13,h=lines.length*lh+10
   const tipY=v+17,bv=tipY-5-h/2
   const cx=Math.max(w/2+10,Math.min(790-w/2,u))
   const tx=Math.max(cx-w/2+12,Math.min(cx+w/2-12,u))
   rect(cx-w/2,bv-h/2+2,w,h,'rgba(45,25,18,.16)',10,null)
   rect(cx-w/2,bv-h/2,w,h,'#fffef8',10,ink,1.4)
   poly([tx-5,bv+h/2-1,tx+5,bv+h/2-1,tx,bv+h/2+5],'#fffef8',null)
   line([tx-5,bv+h/2-0.5,tx,bv+h/2+5,tx+5,bv+h/2-0.5],ink,1.4)
   const y0=bv-((lines.length-1)*lh)/2
   lines.forEach((l,i)=>text(l,cx,y0+i*lh,10.5,ink))
  }
 const m=minute()
 const posPairs=[
  {id:'pos1',activeStart:1080,activeEnd:360,ronda:true,a:{name:'Bubu',x:220,y:428,avatar:2,outfit:2,accessory:0,dir:0},b:{name:'Susu',x:294,y:428,avatar:1,outfit:3,accessory:1,dir:Math.PI}}
 ]
 seatedGuests=[]
 if(index===1){
  let slot=0
  for(const [id,at] of gathering){
   const n=rivals[id],j=slot++,f=Math.max(0,Math.min(1,(t-at-j*130)/1750))
   const cols=Math.min(4,gathering.size-Math.floor(j/4)*4)
   const u=400+(j%4-(cols-1)*.5)*73,v=312+105*Math.floor(j/4)
   const px=400+(u-400)*f,py=548+(v-548)*f
   seatedGuests.push({x:px,y:py,id})
   add(py,()=>{
    drawActor(g,{x:px,y:py,avatar:n.avatar,outfit:n.outfit,time:t,moving:f<1,dir:f<1?Math.atan2(v-548,u-400):1.57,id:'waiting'+id})
   })
  }
 }
 if(house&&!home&&user.league?.badges?.includes(2)){
  const gold=user.league.badges.includes(5)
  rect(359,52,82,66,ink,10);const metal=gold?'#ffca5f':'#d6e3e4'
  for(const x of [386,414])oval(x,71,8,8,ink,metal,3)
  poly([384,62,416,62,410,80,400,86,390,80],metal,ink,1)
  rect(397,82,6,9,metal,1);rect(387,90,26,4,metal,2)
  text(gold?'Jawara':'Penakluk',400,105,11,ivory)
 }
 if(house&&!home){
  const hostShelf=privateRoom()&&r().me!==r().host?r().shelf:null
  const shelfSlots=hostShelf?hostShelf.shelf:(user.tournament?.shelf||[null,null,null])
  const shelfDetails=hostShelf?hostShelf.details:(user.tournament?.trophies||{})
  trophyShelf(g,332,136,136,68,shelfSlots,shelfDetails)
 }
 const activePairs=privateRoom()?[]:cafe?
  [2,4].map((n,i)=>({id:'cafe'+(i+1),a:visitorAt(n),b:visitorAt(n+1)})):
  index===1&&!gathering.size?posPairs.filter(pr=>isActiveAt(pr.activeStart,pr.activeEnd,m)):[]
 const indoorListener=(px,py,self)=>
  Math.hypot(x-px,y-py)<180||
  locals.some(l=>l!==self&&Math.hypot(l.x-px,l.y-py)<180)||
  activePairs.some(pr=>[pr.a,pr.b].some(c=>c&&c!==self&&Math.hypot(c.x-px,c.y-py)<180))
 updateResidents()
 if(visiting){
  const asleep=locals.some(p=>p.sleeping)
  if(asleep!==asleepLastFrame){
   const button=document.querySelector('[data-a="resident'+tenant+'"]')
   if(button){button.disabled=asleep;button.hidden=asleep;asleepLastFrame=asleep}
  }
 }
 if(resting?.item&&(!decor().includes(resting.item)||locals.some(p=>p.sleeping&&p.item===resting.item)))rest(null)
  for(const p of locals)add(p.item?footprints[p.item][3]+1:p.y,()=>{
   const npcSleep=!!p.sleeping
   drawActor(g,{x:p.x,y:p.y,dir:npcSleep?1.57:p.dir,time:t,moving:!npcSleep&&p.walking,sitting:play&&!p.walking&&!npcSleep,sleeping:npcSleep,avatar:p.n.avatar,outfit:p.n.outfit,accessory:p.n.accessory,scale:cafe?cafeScale:1.08,id:'npc'+p.i})
   const chat=!npcSleep&&!p.walking&&indoorListener(p.x,p.y,p)?residentChatter(p.i,t/1000,{minute:m,user,place:kos?8:friend?6:index}):''
   if(chat)bubble(chat,p.x,p.y-(play&&!p.walking?138:150))
  })
  if(index===7){
   for(const chair of cafeSeats)add(chair.y-1,()=>{oval(chair.x,chair.y+44,33,6,'#431c1726',null);cafeChair(g,chair)})
   const guests=cafeSeats.map((chair,i)=>chair===resting?user:privateRoom()?null:visitorAt(i))
   if(!paused)cafe.update(dt,guests.map(g=>g===user?'player':g?.name))
   cafe.draw(add,t,guests)
  }
  activePairs.forEach((pr,pi)=>{
   const sec=Math.max(0,t/1000)+pi*4
   const cyc=sec%10
   ;[pr.a,pr.b].forEach((c,side)=>{
    if(!c)return
    const guest=cafe?c:rivals.find(n=>n.name===c.name)
    if(gathering.has(guest.id))return
    seatedGuests.push({...c,id:guest.id})
    add(c.y,()=>{
     drawActor(g,{x:c.x,y:c.y,dir:c.dir,time:t,moving:false,sitting:true,avatar:guest.avatar,outfit:guest.outfit,accessory:c.accessory,scale:cafe?cafeScale:1.05,sip:cafe?.sip(cafeSeats.findIndex(at=>at.x===c.x&&at.y===c.y)),id:'reg'+pi+'_'+side})
     const speaking=side?cyc>=5.4&&cyc<9.0:cyc>=0.8&&cyc<4.4
     if(pr.a&&pr.b&&speaking&&!resting)bubble(pairChatter(pr.id,side,sec,{minute:m,user}),c.x,c.y-120)
    })
   })
  })
  if(index===1)add(570,frontPost)
  if(!play)add(358,()=>displayStand(t))
  if(!play&&!cafe)add(370,()=>counter(desk.x,desk.y))
  if(house)for(const k of decor())if(footprints[k])add(footprints[k][3],()=>furniture(k))
  if(index!==1&&index!==7&&(!house||!decor().includes(5)))add(427,()=>flower(84,427));if(index!==1&&index!==7&&(!house||!decor().includes(4)))add(454,()=>flower(735,454))
  const members=privateRoom()?r().members:[user]
  const taken=new Set(),seatByMember=new Map()
  members.forEach((m,i)=>{
   const self=!privateRoom()||i===r().me,sitting=m.seated||self&&seat&&paused
   if(!sitting)return
   const px=self?x:m.x,py=self?y:m.y
   const chosen=self&&mySpot!=null&&!taken.has(mySpot)?mySpot:nearestSpot(px,py,taken)
   if(self)mySpot=chosen
   taken.add(chosen);seatByMember.set(i,chosen)
  })
  const meIdx=privateRoom()?r().me:0
  if(!seatByMember.has(meIdx)&&!(goal&&actions[goal.i]?.id==='sit')&&!path.some(p=>actions[p.i]?.id==='sit'))mySpot=null
  members.forEach((m,i)=>{
   const self=!privateRoom()||i===r().me,sitting=m.seated||self&&seat&&paused
   if(self&&m.seated&&resting)rest(null)
   if(self&&resting&&!m.seated){
    const at=resting
    add(index===7?at.y:footprints[at.item][3]+1,()=>drawActor(g,{...at,y:at.y-(reduceMotion?0:5)*Math.max(0,1-(performance.now()-restedAt)/180),time:t,avatar:user.avatar,outfit:user.outfit,accessory:user.accessory,sitting:!at.sleep,sleeping:!!at.sleep,scale:cafe?cafeScale:1.06,sip:cafe?.sip(cafeSeats.indexOf(at)),id:'room'+i}))
    return
   }
   const [u,v]=sitting?spots[seatByMember.get(i)??0]:self?[x,y]:[m.x,m.y]
   const p=peers.get(i)||{x:u,y:v,dir:m.dir||-1.57,walkUntil:0};peers.set(i,p)
   if(self||sitting){
    p.x=u;p.y=v;p.dir=sitting?Math.atan2(350-v,341-u):dir
   }else{
    const distLeft=Math.hypot(u-p.x,v-p.y)
    if(distLeft>1.2)p.walkUntil=t+180
    const k=1-Math.exp(-10*dt)
    p.x+=(u-p.x)*k;p.y+=(v-p.y)*k
    let dd=(m.dir??p.dir)-p.dir
    while(dd>Math.PI)dd-=Math.PI*2;while(dd<-Math.PI)dd+=Math.PI*2
    p.dir+=dd*k
   }
   const sofa=!self&&house&&!m.seated&&pose(m)
   const walking=self?moving:!sofa&&t<p.walkUntil
   add(sofa?footprints[sofa.item][3]+1:p.y,()=>{
    const lift=self&&!sitting&&!reduceMotion&&restedAt?4*Math.max(0,1-(performance.now()-restedAt)/170):0
    drawActor(g,{x:p.x,y:p.y-lift,dir:p.dir,moving:walking&&!sitting,stride:self?stride:undefined,sitting:sofa?!sofa.sleep:sitting,sleeping:!!sofa?.sleep,time:t,avatar:m.avatar,outfit:self?user.outfit:m.outfit,accessory:self?user.accessory:m.accessory,id:'room'+i,scale:cafe?cafeScale:1.10})
    if(privateRoom())tag(m.name.slice(0,12),p.x,p.y-(sofa?74:96),self)
    else text('▼',p.x,p.y-(sofa?74:96),13,gold)
    if(privateRoom()&&m.emote)bubble(m.emote,p.x,p.y-(sofa?102:124))
   })
  })
  list.sort((a,b)=>a.z-b.z).forEach(o=>o.f())
  markers.length=0
  if(!privateRoom()){
   if(taskIndex>=0&&stationAvailable(index,user)){
    const a=actions[taskIndex]
    markers.push({x:cafe?198:a.x,y:taskIndex===left?218:index===0?196:234,job:true,target:taskIndex})
   }
   for(const p of locals)if(!p.sleeping&&residentMission(p.i,index,user)){
    const height=play&&!p.walking?93:107
    markers.push({x:p.x,y:p.y-height,target:20+p.i})
   }
   for(const p of seatedGuests)if(p.id>=4&&hasFavor(user,p.id)){
    markers.push({x:p.x,y:p.y-(cafe?91:100),guest:p.id})
   }
  }
  const ambient=light(),shade=ambient.dark
  grade(g,ambient,0,0,800,570,house?.75:.48)
  if(shade){

   if(house&&shade>.25){
    const glow=g.createRadialGradient(400,140,18,400,260,340)
    glow.addColorStop(0,'rgba(255,221,153,'+(shade*.28)+')')
    glow.addColorStop(1,'rgba(255,221,153,0)')
    g.fillStyle=glow;g.fillRect(0,0,800,570)
   }
  }
  for(const marker of markers){
   const mx=marker.x,base=marker.y
   const lift=reduceMotion?0:Math.sin(t*.0015+(marker.job?1.6:0))*(marker.job?6:3)
   const my=base-(marker.job?32:0)-lift
   marker.y=my
   const radius=marker.job?12:10
   oval(mx,my,radius+3,radius+3,'#fffdf2',null)
   oval(mx,my+2,11,11,'rgba(45,25,18,.22)',null)
   if(marker.job){
    oval(mx,my,12,12,'#ee9332',ink,1.7)
    oval(mx,my-1,9,9,'#ffda59','#b3631b',1.3)
    poly([mx,my-8,mx+4,my-1,mx,my+6,mx-4,my-1],'#ce771c',null)
    oval(mx-5,my-6,2,1.5,'#fff9c6',null)
   }else{
    oval(mx,my,10,10,'#ffcf48',ink,1.6)
    text('!',mx,my+1,15,ink)
   }
  }
  const showExit=atExit()&&!paused&&!resting&&!r()?.members[r().me]?.seated
  if(exit.hidden===showExit)exit.hidden=!showExit
  let label=''
  if(!paused&&!resting&&!visiting&&!atExit()&&!r()?.members[r().me]?.seated){
   const nearby=house&&!home?[
    [1,555,220,'TV'],[2,160,240,'Kulkas'],[4,560,375,'Sofa'],[5,165,335,'Akuarium'],[7,400,224,'Rak piala'],[0,265,225,'Lemari']
   ].find(([id,u,v])=>(!id||id===7||decor().includes(id))&&Math.hypot(u-x,v-y)<105):null
   if(nearby){
    label=nearby[3]
    hint.onclick=()=>[()=>interact('wardrobe'),()=>interact('tv'),toggleFridge,null,()=>go(16),()=>interact('fishList'),null,()=>interact('trophyShelf')][nearby[0]]()
   }else if(!house&&!play&&index!==3){
    const i=actions.findIndex(a=>Math.hypot(a.x-x,a.y-y)<108)
    if(i>=0){label=actions[i].label;hint.onclick=()=>go(i)}
   }
  }
  if(hint.textContent!==label){hint.textContent=label;hint.hidden=!label}
  if(drag?.active){
   const {u,v,sx,sy}=toRoom(drag.a,drag.b)
   const len=Math.hypot(drag.dx,drag.dy)||1,s=Math.min(1,42/len)
   oval(u,v,42,42,'#34273044','#fff6dfcc',2.5)
   oval(u+drag.dx*s*sx,v+drag.dy*s*sy,18,18,'#fff5d9bc','#674338',2.5)
  }
  syncTv()
  raf=requestAnimationFrame(frame)
 }
 let tvVid=null,tvGeom=''
 function syncTv(){
  const active=house&&!visiting&&decor().includes(1)&&user.tvOn&&user.tvVideo
  let tvBox=document.querySelector('#tvPlayer')
  if(!active){
   if(tvBox&&document.body.dataset.keepTv!=='1')tvBox.remove()
   tvVid=null;tvGeom=''
   return
  }
  if(!tvBox||tvBox.dataset.vid!==user.tvVideo){
   tvBox?.remove()
   tvBox=document.createElement('div');tvBox.id='tvPlayer';tvBox.className='tvScreen';tvBox.dataset.vid=user.tvVideo
   tvBox.innerHTML='<iframe title="YouTube" allow="autoplay; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="https://www.youtube-nocookie.com/embed/'+user.tvVideo+'?enablejsapi=1&origin='+encodeURIComponent(location.origin)+'&autoplay=1&playsinline=1&controls=0&modestbranding=1&iv_load_policy=3&fs=0&rel=0&loop=1&playlist='+user.tvVideo+'"></iframe>'
   document.body.append(tvBox);monitorTV(tvBox.querySelector('iframe'));tvVid=user.tvVideo;tvGeom=''
  }
  tvBox.classList.remove('audioOnly')
  const cb=c.getBoundingClientRect()
  if(!cb.width||!cb.height)return
  const mid=project(551,231)
  const left=cb.left+(mid-44)*cb.width/800
  const top=cb.top+104*cb.height/570
  const width=71*cb.width/800
  const height=67*cb.height/570
  const radius=12*cb.width/800
  const scale=Math.max(width/320,height/180)
  const key=[left,top,width,height,radius].map(n=>n.toFixed(1)).join(',')
  if(key!==tvGeom){
   tvGeom=key
   Object.assign(tvBox.style,{left:left.toFixed(1)+'px',top:top.toFixed(1)+'px',width:width.toFixed(1)+'px',height:height.toFixed(1)+'px',borderRadius:radius.toFixed(1)+'px'})
   const frame=tvBox.querySelector('iframe')
   if(frame)frame.style.transform='translate(-50%,-50%) scale('+scale.toFixed(4)+')'
  }
 }
 raf=requestAnimationFrame(frame)
 const stop=()=>{
  exit.remove();hint.remove()
  alive=false;drag=null;stopEffect('sleep')
  const tvBox=document.querySelector('#tvPlayer')
  if(tvBox){
   if(document.body.dataset.keepTv==='1')tvBox.classList.add('audioOnly')
   else tvBox.remove()
  }
  cancelAnimationFrame(raf);window.removeEventListener('keydown',key);window.removeEventListener('keyup',release)
 }
 stop.feed=()=>{feedUntil=performance.now()+4100}
 stop.go=go;stop.pos=()=>resting||{x,y,dir}
 return stop
}




