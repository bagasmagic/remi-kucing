import {brushes,aquarium,furnish,project,footprints,intersects} from './furnish.js'
import {paint,tiles,rug} from './art.js'
import {houseStyles} from './market.js'
import {light,routine,residents,residentChatter,windowFor} from './stories.js'
import {drawActor} from './actor.js'
export const places=['Warung','Pos Ronda','Rumahku','Minimarket','Butik','Griya Kayu','Rumah Teman','Kafe']
const wall=['#f7cc8b','#ebbc7a','#f9dea7','#cbe4c9','#ffd3bf','#e1d4a1','#f9dea7','#eed8be']
const tones=['#b34a32','#236055','#3f7890','#288678','#bf5574','#755442','#3f7890','#6e4532']
const stations=[
 [['Jual jeruk','sell'],['Bantu warung','task']],
 [['Duduk & main','sit'],['Galeri kartu','cards']],
 [['Duduk di karpet','sit'],['Koleksi rumah','decor']],
 [['Tantang Cimol','task'],['Galeri kartu','cards']],
 [['Lihat baju','shirts'],['Pilah kain','task']],
 [['Perabot','furnish'],['Susun peti','task']],
 [['Kode undangan','join'],['Kembali','outside']],
 [['Racik kopi','task'],['Santai','sitCafe']]
]
const ink='#4a302a',ivory='#fff4cf',gold='#ffca5f'
export function room(root,index,user,interact,session,hasMission=()=>false){
 const r=()=>session(),privateRoom=()=>!!r()?.private
 const c=document.createElement('canvas'),g=c.getContext('2d')
 c.width=1600;c.height=1140;c.style.touchAction='none'
 c.setAttribute('aria-label',places[index]);root.append(c)
 const friend=index===6
 if(friend)index=2
 const house=index===2,play=house||index===1
 const st=()=>house?(privateRoom()?r().style:friend?null:user.houseStyle)||{wall:0,floor:0,rug:0}:{wall:0,floor:0,rug:0}
 const wallStyle=()=>houseStyles.wall[st().wall]||houseStyles.wall[0]
 const floorStyle=()=>houseStyles.floor[st().floor]||houseStyles.floor[0]
 const rugStyle=()=>houseStyles.rug[st().rug]||houseStyles.rug[0]
 const tone=house?rugStyle()[2]:tones[index]
 const decor=()=>privateRoom()?r().decor:friend?[]:user.decor
 const actions=(friend?[['Kode undangan','join'],['Kembali','outside']]:stations[index]).map(([label,id],j)=>({label,id,x:j?631:play?341:245,y:j?268:play?350:335}))
 const wood=g.createPattern(tiles[2],'repeat')
 const spots=[[335,414],[232,368],[438,368],[270,282],[400,282]]
 const isFine=matchMedia('(pointer:fine)').matches
 let x=r()?.members[r()?.me]?.x??400,y=478,dir=-1.57,goal,drag=null,keys=new Set(),raf,last=performance.now(),seat=false
 const peers=new Map()
 const desk=actions[0]
 const atExit=()=>Math.abs(x-400)<=68&&y>=(house?468:488)
 function obstacle(u,v){
  if(v<215||v>495||u<project(100,v)+28||u>project(700,v)-28)return true
  if(!play&&u>510&&u<700&&v>280&&v<380)return true
  if(!play&&Math.abs(u-desk.x)<129&&v>293&&v<389)return true
  if(play&&Math.hypot((u-(house?335:400))/70,(v-(house?334:335))/31)<1)return true
  if((house?decor():index===5?[1,2]:[]).some(k=>intersects(k,u,v)))return true
  if(v<243&&(u<227||u>526))return true
  if((!house||!decor().includes(5))&&Math.hypot(u-84,v-427)<32||(!house||!decor().includes(4))&&Math.hypot(u-735,v-454)<32)return true
  return false
 }
 // Short indoor routes follow the aisles between furniture.
 let path=[]
 function navigate(target){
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
  rect(x,48,139,107,'#854f36',5)
  rect(x+7,55,125,89,'#a1d8d0')
  for(let i=0;i<9;i++)oval(x+19+i*12,125,12,12+((i*23)%25),i%2?'#85b863':'#608f56',null)
  for(const u of [x+47,x+90])rect(u,54,5,93,'#e9bf86',0)
  rect(x+5,92,128,5,'#d49a65');rect(x-6,148,151,10,'#e0a562')
  for(const d of [0,1]){
   const cur=x+d*139,b=d?-1:1
   poly([cur,45,cur+34*b,45,cur+11*b,113,cur+23*b,155,cur,155],house?rugStyle()[2]:tone)
   line([cur,112,cur+13*b,112],gold,5)
  }
  const beam=Math.sin(t/2750)*8
  poly([x+5,157,x+127,157,x+58+beam,267,x-61+beam,267],'#fffbb346',null)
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
  rect(x,y,w,37,'#985739')
  for(let k=0;k<2;k++){
   const u=x+5+k*(w/2-2)
   rect(u,y+5,w/2-8,26,'#cb8650',3,ink,1.4)
   line([u+w/4-10,y+15,u+w/4+4,y+15],gold,3)
  }
  rect(x-4,y-5,w+8,8,'#ecb56d')
 }
 function furniture(k){
  furnish(k,{g,rect,line,poly,oval,ink,ivory,gold})
 }
 const mat=document.createElement('canvas')
 mat.width=1600;mat.height=1140
 const mg=mat.getContext('2d')
 const top=house?247:230,h=house?209:236
 for(let j=0;j<h*2;j++){
  const v=top+j/2,l=project(house?230:218,v),r=project(house?457:582,v)
  mg.drawImage(rug,0,rug.height*j/(2*h),rug.width,rug.height/(2*h),2*l,2*v,2*(r-l),1)
 }
 function pavilion(t){
  const night=light().dark>.4
  rect(0,0,800,440,night?'#344367':'#a6dcdb',0,null)
  oval(596,57,27,27,night?'#fff4c4':'#fff3ab',null)
  for(let i=0;i<10;i++)oval(i*96,172,99,66+Math.sin(i*5)*32,night?'#243d54':'#77ac89',null)
  for(const x of [18,621])paint(g,1,x,25,138,187)
  for(let i=0;i<22;i++)oval(i*39,198,44,62+Math.sin(i*4)*19,night?'#213d43':'#49846a',null)
  for(let x=110;x<=690;x+=29)rect(x,147,11,58,'#b26f44',1)
  for(const v of [140,188])rect(100,v,600,14,'#e0a264')
  for(const x of [87,687])rect(x,0,26,206,'#925234')
  rect(0,0,800,22,'#81452c')
  rect(139,49,121,115,'#b47041')
  rect(146,56,107,101,'#254e47')
  text('RONDA',199,77,17,ivory)
  line([157,91,241,91],ivory,1)
  text('18.00 – 06.00',199,111,13,gold)
  text('Boba',199,136,17,ivory)
  line([666,17,666,52],ink,4)
  rect(651,48,30,85,'#d78b42',15)
  rect(662,61,8,57,ink,4)
  line([645,105,628,140],'#6f382a',6);oval(645,105,7,8,'#de9e51')
 }
 function backdrop(t){
  const pos=index===1
  const ws=wallStyle(),fs=floorStyle(),rs=rugStyle()
  if(pos)pavilion(t)
  else{
   rect(-2,-2,804,574,house?ws[2]:wall[index],0)
   for(let k=0;k<28;k++)line([107+22*k,15,107+22*k,199],'#88442022',1)
   rect(98,3,604,17,house?ws[4]:'#99543b')
   rect(100,181,600,23,house?ws[4]:'#8e5339')
  }
  g.save();if(house&&fs[2]!=='none')g.filter=fs[2]
  poly([100,204,700,204,project(700,574),574,project(100,574),574],index===3?'#e3ecd9':wood)
  g.restore()
  if(index===3){
   // Symmetric checkered floor tiles centered at x = 400
   for(let rIdx=0;rIdx<9;rIdx++){
    const v0=204+rIdx*42,v1=Math.min(574,v0+42)
    for(let cIdx=0;cIdx<6;cIdx++){
     if((rIdx+cIdx)%2===0)continue
     const u0=100+cIdx*100,u1=u0+100
     poly([project(u0,v0),v0,project(u1,v0),v0,project(u1,v1),v1,project(u0,v1),v1],'#c5dcc088',null)
    }
   }
  }
  for(let v=204,d=33;v<570;v+=d,d+=3)line([project(100,v),v,project(700,v),v],'#502d2055',1.6)
  for(const side of [0,1]){
   g.save();if(side){g.translate(800,0);g.scale(-1,1)}
   if(!pos){
    poly([0,0,100,0,100,204,0,projectY(0)],house?ws[3]:'#c58458')
    for(let a=0;a<100;a+=20)line([a,0,a,projectY(a)],house?ws[4]:'#77412d',1.5)
    rect(91,0,14,205,house?ws[4]:'#915335')
   }else{
    for(let a=3;a<90;a+=19)rect(a-5,projectY(a)-77,10,77,'#bf8756')
    line([0,projectY(0)-77,100,127],ink,14)
    line([0,projectY(0)-77,100,127],'#e4ac69',10)
   }
   line([0,projectY(0),100,204],ink,10);line([0,projectY(0)-2,100,202],'#e2af71',5)
   g.restore()
  }
  function projectY(a){return 204+(100-a)*650/300}
  if(!pos)windowPane(330.5,t)
  if(play){
   g.save();if(house)g.filter=rs[3]
   g.drawImage(mat,0,0,800,570);g.restore()
  }
  if(!house){
   if(pos)flower(130,226)
   else if(index===5){
    furniture(2);furniture(3)
   }else shelf(127,65,index)
   if(pos)flower(660,226)
   else if(index===5)furniture(1)
   else if(index===4){
    rect(523,57,139,132,'#945a44')
    line([527,86,663,86],ivory,4)
    for(let i=0;i<3;i++){
     const a=550+i*39
     line([a,85,a,96])
     poly([a-8,96,a-22,108,a-13,122,a-11,118,a-12,151,a+12,151,a+11,118,a+16,122,a+22,108,a+8,96,a,104],['#e77165','#6ba985','#8058a9'][i])
    }
   }else if(index===7){
    cabinet(520,166,144)
    rect(549,86,92,75,'#6b3f2b',6);rect(563,107,63,40,'#3d3131')
    for(const a of [571,602]){
     oval(a+18,138,8,6,ivory);rect(a,127,20,19,ivory,5);rect(a+7,106,6,12,ink)
     oval(a+10,128,9,3,'#693e2a');line([a+10,118,a+10,127],'#c09157',2)
    }
    line([557,152,632,152],gold,3)
    for(let j=0;j<3;j++)oval(559+29*j,96,4,4,gold)
    for(let k=0;k<4;k++)oval(584+Math.sin(t*.004+k)*5,78-k*9,4,7,'#fffbd4aa',null)
   }else shelf(index===3?537:527,65,index)
  }else{
   if(!decor().includes(2))flower(161,224)
   if(!decor().includes(1))windowPane(526,t)
   if(decor().includes(3))furniture(3)
  }
  for(const a of house||index===5?[]:[292,504]){
   line([a,0,a,56],ink,3);oval(a,78,42+Math.sin(t*.002)*3,44,'#ffed983a',null)
   oval(a,76,12,14,'#fff5af');poly([a-25,74,a-12,54,a+12,54,a+25,74],tone)
  }
  
  rect(354,518,92,30,atExit()?gold:'#935238',8,ink,2);text(atExit()&&isFine?'E · Keluar':'Keluar',400,533,13.5,atExit()?ink:ivory)
 }
 function displayStand(t){
  cabinet(531,321,146)
  if(index===0){
   for(let j=0;j<3;j++){
    const x=543+44*j
    rect(x,267,34,48,'#b4d5c5',7)
    for(let k=0;k<10;k++)oval(x+8+k%3*9,306-Math.floor(k/3)*9,5,5,['#f4ab49','#a45535',ivory][j],'#83452d',1)
    rect(x-2,261,38,9,tone)
    line([x+5,274,x+5,291],ivory,2)
   }
  }else if(index===7){
   // Etalase kaca kue & croissant hangat di Kafe
   rect(541,269,80,46,'#d8eff288',14,ink,1.8)
   rect(545,303,72,10,'#e8b878',3,ink,1.2)
   for(let k=0;k<3;k++){
    oval(558+k*23,296,9,6,'#e29b45',ink,1.4)
    line([554+k*23,295,562+k*23,295],'#ffe1a6',1.5)
   }
   oval(648,300,12,12,ivory,ink,1.6)
   rect(632,291,18,22,ivory,4,ink,1.6)
   oval(641,293,8,3,'#6b3d28',null)
   line([548,277,564,277],'#ffffffcc',2)
  }else if(index===4){
   for(let j=0;j<5;j++){
    rect(545,305-j*10,61,10,[tone,gold,'#6aa791',ivory,'#82649c'][j],5)
    line([555,310-j*10,594,310-j*10],'#72394266',1.5)
   }
   for(let j=0;j<3;j++){
    const u=616+j*17
    rect(u,278,14,35,[tone,ivory,'#64a6ad'][j],6)
    for(let k=0;k<4;k++)line([u+2,286+k*6,u+12,286+k*6],'#8a433b',1)
   }
  }else if(index===5)aquarium(604,317,{rect,oval,poly,line,ink,ivory})
  else for(let j=0;j<3;j++){
   const u=543+j*44
   rect(u,257,34,58,['#ce5443','#409885','#e9a041'][j],5)
   line([u+3,264,u+31,264],ivory,2)
   oval(u+17,283,12,12,ivory)
   text(['A','K','Q'][j],u+17,284,15,tone)
   line([u+4,307,u+30,307],ivory,2)
  }
 }
 function counter(a,b){
  if(play){
   const u=house?335:400,v=house?334:335
   oval(u,v+5,56,20,'#4b281c50',null)
   oval(u,v,53,20,'#955331')
   oval(u,v-5,53,20,'#e3a85d')
   for(const d of [-1,1]){
    const x=u+32*d
    oval(x+9,v-16,6,5,ivory)
    rect(x-9,v-23,18,18,ivory,5)
    oval(x,v-22,9,4,'#683b2f')
   }
   oval(u,v-7,18,9,ivory)
   for(let k=0;k<3;k++)oval(u-8+k*8,v-9-k%2*5,7,5,'#e39542',ink,1)
   return
  }
  oval(a,b+25,120,26,'#48231f44',null)
  cabinet(a-102,b,204)
  poly([a-109,b,a-99,b-32,a+102,b-32,a+109,b],'#edbd81')
  rect(a+45,b-48,42,34,'#6a7164',6)
  rect(a+49,b-43,34,12,'#b2e3bc',2)
  for(let j=0;j<4;j++)rect(a+51+8*j,b-26,5,5,ivory,1,ink,1)
  if(index===0){
   oval(a-42,b-12,51,13,'#b47036')
   for(let k=0;k<9;k++)paint(g,2,a-90+k%5*19,b-39+Math.floor(k/5)*10,24,24)
  }else if(index===4){
   for(let k=0;k<4;k++){
    rect(a-80,b-25-k*8,66,10,[tone,ivory,gold,'#619588'][k],5)
    line([a-70,b-21-k*8,a-22,b-21-k*8],'#63372d80',1)
   }
   oval(a,b-19,13,12,'#e19767');line([a-5,b-27,a+8,b-14],ivory)
  }else if(index===5){
   rect(a-74,b-23,36,7,'#824b30')
   line([a-56,b-24,a-56,b-64],ink,5)
   poly([a-86,b-47,a-73,b-78,a-39,b-78,a-26,b-47],gold)
   g.save();g.translate(a+4,b-14);g.scale(.6,.6);flower(0,0);g.restore()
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
 const locals=[]
 function updateResidents(){
  locals.length=0
  if(privateRoom())return
  residents.forEach((n,i)=>{
   const p=routine(i)
   if(p.inside!==(friend?6:index))return
   const [u,v]=friend?[[180,271],[250,341],[480,278],[565,341]][i]:
    play?[[224,348],[531,357],[306,273],[571,280]][i]:
    [296,280]
   const route=play?[[400,485],[u<400?230:503,399],[u<400?230:503,v],[u,v]]:[[400,485],[437,387],[437,271],[u,v]]
   const f=p.indoor*3,j=Math.min(2,Math.floor(f)),[a,b]=route[j],[h,k]=route[j+1]
   locals.push({x:a+(h-a)*(f-j),y:b+(k-b)*(f-j),i,n,walking:f<3,dir:f<3?Math.atan2(k-b,h-a)+(p.leaving?Math.PI:0):play?Math.atan2(360-v,400-u):1.57})
  })
 }
 function tag(label,u,v,highlight=false){
  const w=Math.max(46,Math.min(130,label.length*6.8+16))
  rect(u-w/2,v-10,w,20,highlight?'#ffd66bee':'#fff9ebdd',10,ink,1.3);text(label,u,v,11.5)
 }
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 function go(i){
  if(i>=20){
   const p=locals.find(p=>p.i===i-20)
   if(p)navigate({x:p.x,y:p.y+(!play&&p.x<360?132:48),i})
   return
  }
  if(i===-1){keys.clear();navigate({x:400,y:493,i});return}
  const a=actions[i];navigate({x:a.x,y:i&&!play?401:a.y+(i?54:play?41:67),i})
 }
 function key(e){
  if(document.querySelector('dialog[open]'))return
  const k=e.key.toLowerCase()
  if(['a','s','d','w','arrowdown','arrowup','arrowleft','arrowright'].includes(k)){
   e.preventDefault();keys.add(k);goal=null
  }else if(k==='e'&&!e.repeat){
   if(r()?.members[r().me]?.seated){interact('stand');return}
   if(atExit()){go(-1);return}
   const p=locals.find(p=>Math.hypot(p.x-x,p.y-y)<(!play?145:87))
   if(p){go(20+p.i);return}
   const i=actions.findIndex(a=>Math.hypot(x-a.x,y-a.y)<150)
   if(!play&&x>508&&y<437)go(1);else if(i>=0)go(i);else if(!house)go(Math.abs(x-actions[0].x)<Math.abs(x-actions[1].x)?0:1)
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
  const p=locals.find(p=>Math.abs(u-p.x)<36&&v>p.y-113&&v<p.y+5)
  if(p){go(20+p.i);return}
  const i=actions.findIndex((a,j)=>j===0&&Math.abs(u-a.x)<110&&v>=a.y-70&&v<=a.y+45)
  if(!play&&u>515&&u<696&&v>249&&v<366)go(1)
  else if(i>=0)go(i)
  else if(v>512&&Math.abs(u-400)<52)go(-1)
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
  const l=Math.hypot(dx,dy),moving=l>0
  if(moving){
   dir=Math.atan2(dy,dx)
   const d=goal?Math.min(dt*283,l):dt*250
   const nx=clamp(x+dx*d/l,80,720),ny=clamp(y+dy*d/l,215,495)
   if(!obstacle(nx,ny)){x=nx;y=ny}
   else if(goal){goal=null;path=[]}
   else if(!obstacle(nx,y))x=nx
   else if(!obstacle(x,ny))y=ny
  }
  if(!paused&&goal&&Math.hypot(goal.x-x,goal.y-y)<2){
   const i=goal.i;goal=path.shift()
   if(i>=20){if(locals.some(p=>p.i===i-20&&Math.hypot(x-p.x,y-p.y)<160))interact('talk'+(i-20))}
   else if(i!=null){dir=-Math.PI/2;seat=actions[i]?.id==='sit';interact(i===-1?'outside':actions[i].id)}
  }
  if(!alive)return
  const hidden=c.clientWidth-root.clientWidth
  if(hidden>0){
   const pan=clamp(x/800*c.clientWidth-root.clientWidth/2,0,hidden)
   c.style.left=-pan+'px'
  }else if(c.style.left)c.style.left=''
  g.setTransform(2,0,0,2,0,0);g.lineJoin=g.lineCap='round'
  backdrop(t)
  const list=[],add=(z,f)=>list.push({z,f})
  function bubble(msgText,u,v){
   const w=Math.max(64,Math.min(200,msgText.length*6.0+18)),h=24
   const cx=Math.max(w/2+10,Math.min(790-w/2,u))
   const tx=Math.max(cx-w/2+12,Math.min(cx+w/2-12,u))
   rect(cx-w/2,v-h/2+2,w,h,'rgba(45,25,18,.16)',10,null)
   rect(cx-w/2,v-h/2,w,h,'#fffef8',10,ink,1.4)
   poly([tx-5,v+h/2-1,tx+5,v+h/2-1,tx,v+h/2+5],'#fffef8',null)
   line([tx-5,v+h/2-0.5,tx,v+h/2+5,tx+5,v+h/2-0.5],ink,1.4)
   text(msgText,cx,v,10.5,ink)
  }
 const cafePairs=[
  {a:{name:'Cemong',x:148,y:428,avatar:3,dir:0},b:{name:'Milo',x:220,y:428,avatar:0,dir:Math.PI},lines:[['Es kopinya seger banget!','Iya, favoritku di sini~'],['Sore gini pas buat santai','Setuju, adem banget']]},
  {a:{name:'Poci',x:562,y:440,avatar:2,dir:0},b:{name:'Taro',x:636,y:440,avatar:1,dir:Math.PI},lines:[['Tadi hampir Ngebom haha','Untung masih selamat!'],['Habis ini ke Pos yuk?','Boleh, gaskeun!']]}
 ]
 const posPairs=[
  {a:{name:'Bubu',x:220,y:428,avatar:2,dir:0},b:{name:'Susu',x:294,y:428,avatar:1,dir:Math.PI},lines:[['Siapa yang udah Ceki nih?','Jangan lupa umumkan ya!'],['Awas Joker ngunci sampah','Aman, aku udah siap']]}
 ]
 const activePairs=privateRoom()?[]:index===7?cafePairs:index===1?posPairs:[]
 const indoorListener=(px,py,self)=>
  Math.hypot(x-px,y-py)<180||
  locals.some(l=>l!==self&&Math.hypot(l.x-px,l.y-py)<180)||
  activePairs.some(pr=>[pr.a,pr.b].some(c=>c!==self&&Math.hypot(c.x-px,c.y-py)<180))
 updateResidents()
  for(const p of locals)add(p.y,()=>{
   drawActor(g,{x:p.x,y:p.y,dir:p.dir,time:t,moving:p.walking,sitting:play&&!p.walking,avatar:p.n.avatar,scale:1.08,id:'npc'+p.i})
   if(Math.hypot(p.x-x,p.y-y)<155||windowFor(p.n).open)tag(p.n.name,p.x,p.y-(play&&!p.walking?102:115),windowFor(p.n).open)
   const chat=!p.walking&&indoorListener(p.x,p.y,p)?residentChatter(p.i,t/1000):''
   if(chat)bubble(chat,p.x,p.y-(play&&!p.walking?138:150))
  })
  activePairs.forEach((pr,pi)=>{
   const sec=Math.max(0,t/1000)+pi*4
   const cyc=sec%10,talkIdx=Math.floor(sec/10)%pr.lines.length
   ;[pr.a,pr.b].forEach((c,side)=>{
    add(c.y,()=>{
     drawActor(g,{x:c.x,y:c.y,dir:c.dir,time:t,moving:false,sitting:true,avatar:c.avatar,scale:1.05,id:'reg'+pi+'_'+side})
     tag(c.name,c.x,c.y-88,false)
     const speaking=side?cyc>=5.4&&cyc<9.0:cyc>=0.8&&cyc<4.4
     if(speaking)bubble(pr.lines[talkIdx][side],c.x,c.y-120)
    })
   })
  })
  if(!play)add(358,()=>displayStand(t))
  add(play?351:370,()=>counter(actions[0].x,actions[0].y))
  if(house)for(const k of decor())if(footprints[k])add(footprints[k][3],()=>furniture(k))
  if(!house||!decor().includes(5))add(427,()=>flower(84,427));if(!house||!decor().includes(4))add(454,()=>flower(735,454))
  const members=privateRoom()?r().members:[user]
  members.forEach((m,i)=>{
   const self=!privateRoom()||i===r().me,sitting=m.seated||self&&seat&&paused
   const seatIdx=m.seated?members.filter((x,k)=>k<i&&x.seated).length:-1
   const [u,v]=sitting&&seatIdx>=0&&seatIdx<spots.length?spots[seatIdx]:sitting?spots[Math.min(i,spots.length-1)]:self?[x,y]:[m.x,m.y]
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
   const walking=self?moving:(t<p.walkUntil)
   add(p.y,()=>{
    drawActor(g,{x:p.x,y:p.y,dir:p.dir,moving:walking&&!sitting,sitting,time:t,avatar:m.avatar,outfit:m.outfit,id:'room'+i,scale:1.10})
    if(privateRoom())tag(m.name.slice(0,12),p.x,p.y-96,self)
    else text('▼',p.x,p.y-96,13,gold)
    if(privateRoom()&&m.emote)bubble(m.emote,p.x,p.y-124)
   })
  })
  list.sort((a,b)=>a.z-b.z).forEach(o=>o.f())
  if(!privateRoom()&&hasMission(index)){
   const mx=index===7?245:604,my=242+Math.sin(t*.006)*5
   oval(mx,my+2,15,15,'rgba(45,25,18,.22)',null)
   oval(mx,my,15,15,'#ffcf48',ink,2.2)
   text('!',mx,my+1,19,ink)
  }
  const shade=light().dark
  if(shade)rect(0,0,800,570,'rgba(38,25,60,'+shade*.23+')',0,null)
  if(drag?.active){
   const {u,v,sx,sy}=toRoom(drag.a,drag.b)
   const len=Math.hypot(drag.dx,drag.dy)||1,s=Math.min(1,42/len)
   oval(u,v,42,42,'#34273044','#fff6dfcc',2.5)
   oval(u+drag.dx*s*sx,v+drag.dy*s*sy,18,18,'#fff5d9bc','#674338',2.5)
  }

  raf=requestAnimationFrame(frame)
 }
 raf=requestAnimationFrame(frame)
 const stop=()=>{alive=false;drag=null;cancelAnimationFrame(raf);window.removeEventListener('keydown',key);window.removeEventListener('keyup',release)}
 stop.go=go;stop.pos=()=>({x,y,dir})
 return stop
}




