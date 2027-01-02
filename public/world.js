import {setWindowTerrain} from './views.js'
import {mist,reflect,bridgeGlow,vignette} from './river.js'
import {contact,falloff,silhouette,cast,bloom,sunEdge,grade} from './lighting.js'
import {rainAt,ripples,shower,roadWater,wetRoads} from './weather.js'
import {rivals,outings} from './rivals.js'
import {gathering,availability} from './challenges.js'
import {good,homeSticker,natureSticker,buildingSticker} from './stickers.js'
import {tiles,drawBlossom,scatterGrain} from './art.js'
import {time as villageTime,routine,residents,residentChatter,pairChatter,isActiveAt,isShopOpen,minute,hasFavor,light} from './stories.js'
import {createGait} from './audio.js'

import {drawActor} from './actor.js'

const ink='#493638', umber='#865340', sand='#f3cb94', cream='#fff1c9'
const pi=Math.PI,TAU=pi*2,dist=Math.hypot,clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
import {sites,worldPlots,worldStream,worldRoads,fishingBanks,worldBridges,bridgeHalf,lanterns,trees} from './geography.js'
export {sites,worldPlots,worldStream,worldRoads,fishingBanks,worldBridges,bridgeHalf}
// The seeded map, obstacles and scheduled routes are identical on each return.
// Keep only coordinates here, never a canvas, player state or a scene closure.
const grid=new Map(),journeys=new Map(),visitorLegs=[]
const directions=[1,-1,200,-200,199,-199,201,-201]
// Grid IDs range from -10688 to 10688. Offset them into reusable BFS storage.
const origin=11000,previous=new Int16Array(22001),queue=new Int16Array(22001)
let saved=null
export function mountWorld(container,{avatar,enter,outfit=0,fruitReady,hasMission=()=>false,user=null}){
 const canvas=document.createElement('canvas'),screen=canvas.getContext('2d')
 canvas.setAttribute('aria-label','Kampung Kucing. Jalan dengan tombol panah atau WASD, tekan E di dekat bangunan.')
 canvas.tabIndex=0;container.replaceChildren(canvas)
 let shadowLength=1,rim=0
 let rain=0,clearance=0,wet=0,water=[]
 function outdoorCat(cat){
  cat.shadowLength=shadowLength
  cat.rain=rain
  for(const p of water){
   if(Math.abs(cat.x-p.x)>p.w+53||cat.y>p.y+p.h||cat.y+68<p.y-p.h)continue
   ctx.save();ctx.clip(p.path)
   ctx.globalAlpha*=wet*.59
   ctx.translate(cat.x,cat.y);ctx.scale(1,-.49)
   ctx.transform(1,0,calm?0:.035*Math.sin(cat.time*.006),1,0,0)
   ctx.translate(-cat.x,-cat.y)
   drawActor(ctx,cat)
   ctx.restore()
   if(cat.moving&&!calm&&Math.abs(cat.x-p.x)<p.w&&Math.abs(cat.y-p.y)<p.h){
    ctx.save();ctx.clip(p.path)
    const phase=(cat.time%470)/470
    ctx.globalAlpha=wet*(1-phase)
    oval(cat.x,cat.y,6+phase*16,2+phase*6,null,'#efffff',1.6)
    ctx.restore()
   }
  }
  drawActor(ctx,cat)
 }
 let ctx=screen,seed=54988
 const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646
 const choice=a=>a[Math.floor(rand()*a.length)]
 const put=(x,y,fn,sx=1,sy=sx)=>{ctx.save();ctx.translate(x,y);ctx.scale(sx,sy);fn();ctx.restore()}
 function fill(f,s=ink,w=2){
  if(f){ctx.fillStyle=f;ctx.fill()}
  if(s){ctx.lineWidth=w;ctx.strokeStyle=s;ctx.stroke()}
 }
 function poly(arr,f,s,w){
  ctx.beginPath()
  for(let i=0;i<arr.length;i+=2)ctx.lineTo(arr[i],arr[i+1])
  if(f)ctx.closePath()
  fill(f,s,w)
 }
 const line=(a,s=ink,w=1.7)=>poly(a,null,s,w)
 function oval(x,y,rx,ry,f,s,w,angle=0){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,TAU);fill(f,s,w)
 }
 function box(x,y,w,h,f,s,l,r=0){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);fill(f,s,l)
 }
 function text(t,x,y,n,f=cream){
  ctx.font='900 '+n+'px Nunito, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillStyle=f;ctx.fillText(t,x,y)
 }
 function layer(w,h,fn,ratio=1){
  const c=document.createElement('canvas'),old=ctx
  c.width=w*ratio;c.height=h*ratio;ctx=c.getContext('2d')
  ctx.scale(ratio,ratio);ctx.lineJoin=ctx.lineCap='round';fn();ctx=old;return c
 }
 // Use the post nearest the current below the bridge, including the bend at Pos Ronda.
 const lampOffset=(x,y)=>46*Math.round((stream(y+25)-x)/46)
 const rails=[]
 const objects=[],blocks=[],flowers=['#ffe68b','#f18158','#fff7df','#eb7987']
 // Share identical scenery within this map. Build each layer only when visible.
 const shared=new Map()
 function sprite(x,y,w,h,fn,z=y,ratio=1.25,kind='prop',key=null){
  const art=shared.get(key)||{}
  if(key)shared.set(key,art)
  const image=()=>art.img??=layer(w,h,()=>put(w/2,h-60,fn),ratio)
  if(kind==='rail')rails.push({img:image(),x,y,lampX:x+lampOffset(x,y)})
  objects.push({x,z,shade(){
   art.mask??=silhouette(image(),w,h)
   cast(ctx,art.mask,x,y,w,h,60,shadowLength)
  },draw(){
   ctx.drawImage(image(),x-w/2,y-h+60,w,h)
   if(rim&&(kind==='tree'||kind==='roof')){
    art.edge??=sunEdge(image(),w,h,kind==='tree')
    ctx.save();ctx.globalAlpha*=rim;ctx.drawImage(art.edge,x-w/2,y-h+60,w,h);ctx.restore()
   }
  }})
 }
 function tuft(x,y,k=1){
  put(x,y,()=>{
   const blades=[[-7,-10,-.48,'#639e53'],[0,-14,0,'#8ec15d'],[7,-9,.5,'#639e53']]
   for(const [bx,bh,ang,col] of blades){
    ctx.save();ctx.translate(bx*.45,0);ctx.rotate(ang)
    ctx.beginPath()
    ctx.moveTo(-4,0)
    ctx.quadraticCurveTo(-4.5,bh*.65,0,bh)
    ctx.quadraticCurveTo(4.5,bh*.65,4,0)
    ctx.closePath()
    fill(col,ink,1.6)
    ctx.restore()
   }
  },k)
 }
 function garden(x,y){
  if(Math.abs(Math.round(x*7+y))%4===1)return
  put(x,y,()=>{
   oval(0,3,34,9,'rgba(73,54,56,.16)',null)
   natureSticker(ctx,4,-38,-34,76,40)
  })
 }
 trees.length=0
 function tree(x,y,palm=false,size=1,orchard=false){
  if(Math.abs(x-stream(y))<100||inPlot(x,y,45)||onRoad(x,y,94)||sites.some(b=>Math.abs(x-b.x)<b.w/2+60&&y>b.y-195&&y<b.y+135))return false
  const w=(palm?172:108)*size,h=(palm?182:88)*size
  const variant=Math.abs(Math.round(palm?(x+y):(x*3+y)))
  trees.push({x,y,w,h,id:palm?0:1+variant%3,mirror:palm&&variant%2===1})
  sprite(x,y,260,350,()=>{
   contact(ctx,0,3,w*.43,14)
   if(palm){
    ctx.save()
    if(variant%2===1)ctx.scale(-1,1)
    natureSticker(ctx,0,-w*.5,-h+10,w,h)
    ctx.restore()
   }else{
    natureSticker(ctx,1+(variant%3),-w*.5,-h+8,w,h)
   }
  },y,1.5,'tree',(palm?'palm'+variant%2:'tree'+variant%3)+'/'+size)
  blocks.push((u,v)=>Math.abs(u-x)<23*size&&dist(u-x,(v-y)*1.3)<23*size)
  return true
 }
 function planter(x,y){
  put(x,y,()=>{
   oval(0,3,20,6.5,'rgba(73,54,56,.2)',null)
   natureSticker(ctx,5,-23,-48,46,54)
  })
 }
 // Generated cozy sticker buildings with crisp Indonesian signboard plaques.
 const buildSizes=[
  [292,273],[302,279],[300,245],[302,238],
  [302,268],[312,263],[298,252],[290,280],[286,279]
 ]
 const signPos=[136,158,136,192,158,154,142,148,162]
 const signBg=['#8a4730','#265c51','#964b3a','#23696c','#934360','#315b51','#266973','#5a3929','#7d4a68']
 function shop(i,{w,title}){
  ctx.save()
  const [bw,bh]=buildSizes[i]
  buildingSticker(ctx,i,-bw/2,-bh+12,bw,bh)
  if(i===0)falloff(ctx,-85,-106,170,24,.48)
  const sw=Math.max(138,Math.min(186,title.length*14+44))
  const sy=-signPos[i]-20
  box(-sw/2+2,sy+5,sw,40,'#402923',ink,2,8)
  box(-sw/2,sy,sw,40,cream,ink,2.8,7)
  box(-sw/2+4,sy+4,sw-8,32,signBg[i],null,0,4)
  text(title,0,sy+20,title.length>10?21:24)
  for(const sx of [-sw/2+9,sw/2-9])oval(sx,sy+20,2.2,2.2,'#ffc671',null)
  if(i===1&&typeof window!=='undefined'&&window.__festivalPhase&&window.__festivalPhase!=='closed'){
   const fp=window.__festivalPhase
   // H-3..open: small warm festival poster on Pos Ronda post
   box(bw/2-44,-72,26,34,'#fff2cc',ink,2,3)
   box(bw/2-40,-68,18,8,'#c6473a',null,0,1)
   // H-1..open: festive pennant banners across the eave
   if(fp==='h1'||fp==='open'){
    ctx.strokeStyle=ink;ctx.lineWidth=2
    ctx.beginPath();ctx.moveTo(-bw/2+18,-102);ctx.quadraticCurveTo(0,-84,bw/2-18,-102);ctx.stroke()
    const cols=['#e05a47','#ffca4f','#fff2cc','#d47a3e']
    for(let k=0;k<7;k++){
     const px=-bw/2+34+k*((bw-68)/6),py=-96+Math.sin((k/6)*Math.PI)*10
     ctx.fillStyle=cols[k%cols.length]
     ctx.beginPath();ctx.moveTo(px-8,py);ctx.lineTo(px+8,py);ctx.lineTo(px,py+15);ctx.closePath();ctx.fill()
     ctx.stroke()
    }
   }
  }
  ctx.restore()
 }

 // Static scenery is painted only once. The projected y at each footprint controls occlusion.
 const plots=worldPlots
 const inPlot=(x,y,r=0)=>plots.some(([u,v])=>x>=u-r&&x<=u+197+r&&y>=v-r&&y<=v+135+r)
 const stream=worldStream
 const streamSlope=y=>(stream(y+1)-stream(y-1))/2
 const roads=worldRoads,waterMap=roadWater(roads,stream,sites)
 const onRoad=(x,y,r=81)=>roads.some(a=>{
  for(let j=2;j<a.length;j+=2){
   const u=a[j-2],v=a[j-1],dx=a[j]-u,dy=a[j+1]-v
   const p=clamp(((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy),0,1)
   if(dist(u+p*dx-x,v+p*dy-y)<r)return true
  }
  return false
 })
 const terrain=layer(2900,1900,()=>put(1450,950,()=>{
  box(-1450,-950,2900,1900,ctx.createPattern(tiles[0],'repeat'),0,null)
  for(let j=0;j<1100;j++){
   let x=rand()*2900-1450,y=rand()*1900-950
   oval(x,y,rand()*54+10,rand()*20+4,choice(['#bed47480','#80a95955','#dfdb7d50']),null)
  }
  for(let j=0;j<750;j++){
   let x=rand()*2500-1250,y=rand()*1600-800
   line([x-3.5,y-2.5,x,y,x+3.5,y-4],choice(['#7da052','#e2dc88']),1.4)
  }
  // Two lanes intersect under the central courtyard.
  for(const [color,width] of [['#8e9453',150],['#ffda99',144],['#d4a76b',131],[ctx.createPattern(tiles[1],'repeat'),127]]){
   for(const r of roads)line(r,color,width)
   oval(0,0,143+width*.5,58+width*.5,color,null)
  }
  for(let j=0;j<850;j++){
   const x=rand()*2100-1050,y=rand()*1220-610
   oval(x,y,rand()*9+1,rand()*3+.5,choice(['#fbdf9c60','#87663220']),null)
  }
  scatterGrain(ctx)
  for(const [i,b] of sites.entries()){
   put(b.x,b.y,()=>{
    
    box(-b.w/2-32,-82,b.w+68,108,'#e2caa0','#a48b66',1.6,14)
    for(let k=-3;k<4;k++)line([k*45,-72,k*45,25],'#bfa27b',1.2)
    line([-b.w/2-28,12,b.w/2+32,12],'#bfa27b',1)
    for(let k=0;k<5;k++){
     const y=40+k*23,x=Math.sin(k*2+i)*13
     if(i===2)break
     const rw=22+rand()*13
     oval(x,y+1.8,rw,7.2,'rgba(73,54,56,.16)',null)
     oval(x,y,rw,7+k%3,'#f1d2a2','#8c5d43',1.5)
     line([x-rw*.68,y-2.5,x-rw*.2,y-4,x+rw*.4,y-3],'#fff4cc',1.8)
    }
    if(i===2)for(let k=0;k<5;k++){
     const sx=-135-k*14,sy=30+k*11
     oval(sx,sy+1.8,21,7,'rgba(73,54,56,.16)',null)
     oval(sx,sy,21,7,'#efd09e',ink,1.6)
     line([sx-13,sy-2.5,sx+10,sy-2.5],'#fff4cc',1.6)
    }
    contact(ctx,0,0,b.w*.75,25)
   })
  }
  // Rice paddies and fruit plots on the outer walking loop.
  for(const [a,b] of plots){
   box(a,b,197,135,'#e9b875',ink,2,14)
   for(let k=0;k<4;k++){
    box(a+9,b+9+k*30,178,24,k%2?'#a2b860':'#91be72','#5e7e46',1.5,9)
    for(let j=0;j<8;j++)tuft(a+21+j*22,b+25+k*30,.68)
   }
  }
  const water=[]
  for(let y=-950;y<=950;y+=5)water.push(stream(y),y)
  for(const [w,c] of [[124,'#906a47'],[117,'#dfa76d'],[106,'#875640'],[99,'#346e70'],[91,'#77cabe'],[76,'#52b4b0'],[51,'#409fa5']])line(water,c,w)
  for(let y=-950;y<950;y+=3){
   const edge=45.5*Math.hypot(1,streamSlope(y))
   for(const d of [-1,1]){
    const x=stream(y)+d*edge
    const grad=ctx.createLinearGradient(x,0,x-d*22,0)
    grad.addColorStop(0,'#102a3c82');grad.addColorStop(1,'#102a3c00')
    ctx.fillStyle=grad;ctx.fillRect(x,y,-d*22,3)
   }
  }
  for(let j=0;j<108;j++){
   const y=rand()*1900-950,x=stream(y)+rand()*66-33
   line([x-7,y,x+rand()*15,y-2],choice(['#9dd7bb','#3f9c93','#f7e5a5']),1.5)
  }
  for(let y=-930;y<930;y+=45){
   if(worldBridges.some(by=>Math.abs(y-by)<bridgeHalf(by)+22))continue
   for(let side of [-1,1]){
    let x=stream(y)+side*73*Math.hypot(1,streamSlope(y))
    oval(x,y+2,12,7.5,'rgba(73,54,56,.18)',null)
    oval(x,y,12,8,'#c6ba8c',ink,1.7)
    oval(x-3,y-2.5,5,2.5,'#ebe2ba',null)
    tuft(x+7,y-2,.65)
   }
  }
  for(const by of worldBridges)put(stream(by),by,()=>{
   // Soft water shadow under the bridge deck
   const h=bridgeHalf(by)
   falloff(ctx,-144,h,288,20,.42)
   falloff(ctx,-142,-h,284,-8,.24)
   for(let i=-8;i<8;i++){
    box(18*i,-h-1,18,2*h+2,i%2?'#c98e59':'#dfa067',ink,1.6,3)
    line([18*i+4,7-h,18*i+4,h-8],'rgba(255,238,195,.36)',1.6)
    for(const y of [10-h,h-10])oval(18*i+9,y,2,2,ink,null)
   }
  })
  for(let k=0;k<95;k++){
   const x=rand()*1700-850,y=rand()*1120-560
   if(inPlot(x,y,40)||onRoad(x,y,95))continue
   if(Math.abs(y-x*.4)<90||Math.abs(y+x*.32)<95||Math.abs(x)<110||Math.abs(x-stream(y))<140)continue
   garden(x,y)
  }
  for(let k=0;k<3;k++){
   garden(-537+k*62,-112+k*3);garden(328+k*76,-98-k*5)
  }
  for(const y of [-723,-508,-162,-137,302,678,702]){
   const x=stream(y)+(y%2?32:-32)
   put(x,y,()=>{
    ctx.beginPath()
    ctx.arc(0,0,10,.3,TAU-.3)
    fill('#84ba62',ink,1.4)
    if(y%2)drawBlossom(ctx,-1,-3,5,'#ffa8bd','#ffe27a')
   },1,.75)
  }
 }),1)
 setWindowTerrain(terrain)
 sites.forEach((b,i)=>{
  sprite(b.x,b.y,500,425,()=>shop(i,b),b.y+7,1.65,'roof')
  blocks.push((x,y)=>{
   const u=x-b.x,v=y-b.y
   return v<7&&v>-127&&Math.abs(u)<b.w/2+13
  })
  objects.push({x:b.x,z:b.y+1200,draw(t){
   if(!isShopOpen(i)){
    put(b.x,b.y-46,()=>{
     box(-31,-13,62,24,'#6d342c',ink,2,6)
     text('TUTUP',0,-1,11,cream)
    })
    return
   }
   if(!hasMission(i))return
   const by=b.y-b.h-145+(calm?0:Math.sin(t*.0015+i)*6)
   put(b.x,by,()=>{
    oval(0,0,12,12,'#ffcf48',ink,2.4)
    text('!',0,1,16,ink)
   })
  }})
 })
 for(const [x,y,p,s] of [
  [-592,-62,1],[-302,-210],[-205,-187,1],[-230,-115,0,.76],[147,-259,1],
  [330,-205,0,.88],[567,-177,1],[641,15,0,.88],[-506,267,1],[-981,106],
  [739,140],[845,487,1],[153,390,0,.78],[234,364,0,.57],[-90,363,1],
  [-610,370],[-49,-391],[-569,-366,1],[560,-376],[-661,14,0,.76]
 ])tree(x,y,p,s)
 for(const [u,v] of [[-1144,-210],[-806,-618],[-315,-329],[1120,97],[-1068,326]]){
  for(let k=0;k<4;k++)tree(u+75*(k%2),v+90*Math.floor(k/2),k===3,.69)
 }
 for(let j=0;j<21;j++){
  tree(-1110+j*109,-768-rand()*97,j%3===0,.95)
  tree(-1120+j*111,804+rand()*95,j%4===0,1.12)
 }
 for(let i=0;i<10;i++)for(const d of [-1,1])tree(d*(1265+rand()*90),-567+i*133,i%3===0,.85)
 for(const by of worldBridges)for(const y of [by-bridgeHalf(by),by+bridgeHalf(by)])sprite(stream(by),y,320,150,()=>{
  for(let x=-138;x<=138;x+=46){
   oval(x,2,9,4,'rgba(73,54,56,.22)',null)
   box(x-4,-46,8,48,'#b56b3f',ink,1.7,2)
   box(x-7,-52,14,9,'#ffd388',ink,1.8,4)
  }
  for(const v of [-40,-20]){
   box(-143,v,286,8,'#e5a662',ink,1.7,3)
   line([-139,v+2.5,139,v+2.5],'#ffe0a0',1.4)
  }
  if(y>by){
   ctx.save();ctx.translate(lampOffset(stream(by),y),0)
   box(-6,-65,12,6,'#704233',ink,1.5,2)
   oval(0,-49,11,13,'#f16b38',ink,1.7)
   oval(0,-49,6,12,'#ffb740','#b94d29',1)
   line([0,-60,0,-38],'#ffe181',2)
   box(-6,-39,12,5,'#704233',ink,1.4,2)
   line([0,-33,0,-27],'#c43c22',2)
   ctx.restore()
  }
 },y,1.25,y>by?'rail':'prop')
 for(const [a,b] of plots){
  sprite(a+98,b,240,148,()=>{
   for(let i=-4;i<=4;i++)oval(i*23,1,8,3.5,'rgba(73,54,56,.2)',null)
   for(const y of [-12,-28])box(-99,y,198,6,'#be8054',ink,1.6,2)
   for(let i=-4;i<=4;i++){
    const x=i*23
    poly([x-6,0,x-6,-34,x,-41,x+6,-34,x+6,0],'#f9d69c',ink,1.6)
    oval(x,-25,1.8,1.8,umber,null)
   }
  },b,1.25,'prop','fence')
 }
 // Bicycles, an outdoor table, a string of laundry and roadside food cart.
 function bicycle(x,y,d){
  blocks.push((u,v)=>Math.abs(u-x)<54&&Math.abs(v-y)<17)
  sprite(x,y,140,160,()=>{
   oval(0,3,44,10,'rgba(73,54,56,.2)',null)
   ctx.save()
   ctx.scale(d,1)
   natureSticker(ctx,6,-54,-78,108,84)
   ctx.restore()
  })
 }
 bicycle(-940,-52,-1);bicycle(660,-52,1)
 function stripHaloCanvas(c){
  const g=c.getContext('2d'),W=c.width,H=c.height
  const id=g.getImageData(0,0,W,H),d=id.data,vis=new Uint8Array(W*H)
  const isH=i=>{const p=i*4;if(d[p+3]<20)return true;const r=d[p],gr=d[p+1],b=d[p+2],lum=r*.299+gr*.587+b*.114;return lum>=200&&r>=215&&gr>=198&&b>=165&&(r-b)<=52}
  const st=new Int32Array(W*H);let sp=0
  const push=(x,y)=>{if(x<0||y<0||x>=W||y>=H)return;const i=y*W+x;if(vis[i]||!isH(i))return;vis[i]=1;st[sp++]=i}
  for(let x=0;x<W;x++){push(x,0);push(x,H-1)}
  for(let y=0;y<H;y++){push(0,y);push(W-1,y)}
  while(sp>0){const i=st[--sp];d[i*4+3]=0;const x=i%W,y=(i/W)|0;push(x-1,y);push(x+1,y);push(x,y-1);push(x,y+1)}
  g.putImageData(id,0,0)
  return c
 }
 function stripHomeSticker(i,dx,dy,w,h){
  // Seated visitors also use these stools every frame.
  const key='home/'+i+'/'+w+'/'+h
  if(!shared.has(key)){
   const raw=layer(w+16,h+16,()=>homeSticker(ctx,i,8,8,w,h),1.5)
   shared.set(key,stripHaloCanvas(raw))
  }
  ctx.drawImage(shared.get(key),dx-8,dy-8,w+16,h+16)
 }
 function stool(x,y){
  oval(x,y+3,18,6.5,'rgba(73,54,56,.2)',null)
  stripHomeSticker(2,x-21,y-36,42,39)
 }
 function tea(x,y){
  sprite(x,y,220,200,()=>{
   stool(-58,-18);stool(62,4)
   oval(0,6,34,11,'rgba(73,54,56,.2)',null)
   stripHomeSticker(1,-52,-86,104,92)
  },y,1.25,'prop','tea')
  blocks.push((u,v)=>dist((u-x)*.64,v-y)<48)
 }
 tea(-901,157);tea(1165,355);tea(895,-55);tea(-945,-435)
 const windows=[[-53,-90],[0,-85],[-55,-65],[0,-68],[-64,-75],[0,-73],[-55,-65],[-53,-80],[0,-89]]
 const bulbs=[]
 function lights(x,y,toX,toY,n){
  blocks.push((u,v)=>Math.min(dist(u-x,v-y),dist(u-toX,v-toY))<16)
  const dx=toX-x,dy=toY-y
  const coord=i=>[x+dx*i,y+dy*i-138+Math.sin(i*pi)*52]
  for(let k=1;k<n;k++){const [u,v]=coord(k/n);bulbs.push([u,v+12])}
  objects.push({x:0,z:Math.min(y,toY),draw(t){
   for(const [a,b] of [[x,y],[toX,toY]]){
    oval(a,b+2,11,4.5,'rgba(73,54,56,.2)',null)
    box(a-4.5,b-149,9,150,'#8c573d',ink,1.8,2)
    box(a-6.5,b-153,13,7,'#c48252',ink,1.6,3)
    tuft(a,b,.75)
   }
   line(Array.from({length:31},(_,j)=>coord(j/30)).flat(),ink,2)
   for(let k=1;k<n;k++){
    const [u,v]=coord(k/n)
    box(u-2.5,v,5,8,ink,ink,1,1);oval(u,v+12,7.5,9,'#ffdf77',ink,1.7)
    oval(u-1.5,v+11,4.5,6.2,cream,null)
    oval(u,v+12,12+Math.sin(k+t/500)*3,14,'#ffdd682a',null)
   }
  }})
 }
 lights(-75,-455,85,-455,8);lights(795,430,910,455,5)
 lights(155,140,265,180,6)
 function silks(x,y){
  blocks.push((u,v)=>Math.abs(u-x)<126&&Math.abs(v-y)<16)
  sprite(x,y,365,240,()=>{
   oval(0,2,126,11,'rgba(73,54,56,.18)',null)
   natureSticker(ctx,8,-132,-196,264,199)
  })
 }
 silks(-10,725)
 // Interaction IDs 16–18 sit between the garden plots and residents.
 const banks=fishingBanks
 banks.forEach(([u,v])=>objects.push({x:u,z:v,draw(t){
  put(stream(v),v+Math.sin(t*.003)*3,()=>{
   oval(0,0,10,10,'#ffcf53',ink,1.6)
   text('!',0,0,15,ink)
  })
 }}))
 const harvest=[[-455,-145],[-135,-430],[560,150],[835,235],[-920,-165],[190,-180]]
 harvest.forEach(([u,v],k)=>{
  blocks.push((x,y)=>dist(x-u,(y-v)*1.3)<25)
  objects.push({x:u,z:v+.2,draw(t){
   put(u,v,()=>{
    oval(0,2,32,8,'rgba(73,54,56,.22)',null)
    poly([-24,-20,24,-20,18,0,-18,0],'#d4734d',null)
    poly([4,-20,24,-20,18,0,2,0],'#b15536',null)
    poly([-24,-20,24,-20,18,0,-18,0],null,ink,2)
    box(-28,-29,56,11,'#f4a265',ink,2,5)
    line([-20,-25,4,-25],'#ffd49c',2)
    good(ctx,13,-26,-(fruitReady(k)?71:49),52,fruitReady(k)?49:26)
   })
   if(!fruitReady(k))return
   put(u,v-96+Math.sin(t*.003+k)*4,()=>{
    oval(0,0,22,22,cream,ink,2)
    good(ctx,13,-18,-18,36,36)
    text('+',17,-15,20,ink)
   })
  }})
 })

 for(const [u,v] of lanterns){
  objects.push({x:u,z:v,draw(t){put(u,v,()=>{
   contact(ctx,0,3,22,8)
   line([0,0,36*shadowLength,27*shadowLength],'#291a3924',6)
   natureSticker(ctx,7,-44,-140,82,142)
   oval(16,-88,26+Math.sin(t*.003)*4,26,'#ffde7134',null)
  })}})
  blocks.push((x,y)=>dist(x-u,y-v)<14)
 }
 const mod=(n,m)=>((n%m)+m)%m
 const speech=[]
 const comicBubble=(...args)=>speech.push(args)
 const paintSpeech=(msg,speakerX,speakerY)=>{
  if(document.querySelector('.villageCoach'))return
  ctx.font='900 10.5px Nunito, sans-serif'
  const maxLineW=168,words=String(msg).split(/\s+/).filter(Boolean),lines=[]
  let cur=''
  for(const word of words){
   const next=cur?cur+' '+word:word
   if(cur&&ctx.measureText(next).width>maxLineW){lines.push(cur);cur=word}
   else cur=next
  }
  if(cur)lines.push(cur)
  if(!lines.length)return
  const maxW=Math.max(...lines.map(l=>ctx.measureText(l).width))
  const w=Math.max(64,Math.ceil(maxW)+20),lh=13,h=lines.length*lh+10
  const half=width/(2*z)
  if(Math.abs(speakerX-cx)>half)return
  const limit=Math.max(0,half-w/2-6)
  const bx=clamp(speakerX,cx-limit,cx+limit)
  const tail=clamp(speakerX-bx,14-w/2,w/2-14)
  const by=speakerY-(h-22)/2
  put(bx,by,()=>{
   box(-w/2,-h/2+2,w,h,'rgba(45,25,18,.15)',null,0,10)
   box(-w/2,-h/2,w,h,'#fffef8',ink,1.3,10)
   poly([tail-5,h/2-1,tail+5,h/2-1,tail,h/2+5],'#fffef8',null)
   line([tail-5,h/2-0.5,tail,h/2+5,tail+5,h/2-0.5],ink,1.3)
   const y0=-((lines.length-1)*lh)/2
   lines.forEach((l,i)=>text(l,0,y0+i*lh,10.5,ink))
  })
 }
 const allCats=[]
 const hasListener=(px,pz,self)=>
  dist(x-px,y-pz)<155||
  neighbours.some(n=>n!==self&&n.inside==null&&dist(n.x-px,n.z-pz)<155)||
  allCats.some(c=>c!==self&&c.active!==false&&dist(c.x-px,c.z-pz)<155)
 function favorMark(px,pz,t,height=99){
  const lift=calm?0:Math.sin(t*.0015)*3
  put(px,pz-height-clearance-lift,()=>{
   oval(0,0,13,13,'#fffdf2',null)
   oval(0,0,10,10,'#ffcf48',ink,1.6)
   text('!',0,1,15,ink)
  })
 }
 const neighbours=residents.map((n,i)=>{
  const person={x:0,z:0,draw(t){
   const open=hasFavor(user,i)
   if(person.inside!=null)return
   if(open)favorMark(person.x,person.z,t)
   outdoorCat({x:person.x,y:person.z,dir:person.dir,moving:true,time:t,scale:1.0,avatar:n.avatar,outfit:n.outfit,accessory:n.accessory,id:'neighbour'+i})
   const chat=hasListener(person.x,person.z,person)?residentChatter(i,t/1000,{minute:minute(),user,place:'jalan'}):''
   if(chat&&!open)comicBubble(chat,person.x,person.z-114-clearance)
  }}
  objects.push(person);return person
 })
 // 4 pairs of lively village cats with active hours (only ronda pair active at dini hari).
 const pairs=[
  {id:'warung',activeStart:360,activeEnd:1260,ronda:false,a:['Cemong',0,-635,55,1,0],b:['Milo',2,-575,55,3,2]},
  {id:'ronda',activeStart:1110,activeEnd:330,ronda:true,a:['Poci',1,-70,-22,4,0],b:['Bubu',3,-10,-22,2,0]},
  {id:'butik',activeStart:480,activeEnd:1290,ronda:false,a:['Kiko',4,410,-195,1,1],b:['Neko',0,470,-195,2,2]},
  {id:'jalan',activeStart:390,activeEnd:1230,ronda:false,a:['Taro',2,-190,155,0,0],b:['Susu',1,-130,155,3,1],walk:[[-90,145],[60,170],[180,95],[-90,75]]}
 ]
 pairs.forEach((pr,pi)=>{
  const makeCat=(info,side)=>{
   const [name,av,bx,bz,outfit=0,accessory=0]=info
   const cat={x:bx,z:bz,active:true,draw(t){
    const m=minute()
    const id=4+pi*2+side
    const active=isActiveAt(pr.activeStart,pr.activeEnd,m)&&!gathering.has(id)&&availability(id,m)==='Senggang'
    cat.active=active
    if(!active)return
    let px=bx,pz=bz,d=side?Math.PI:0,moving=false
    const sec=Math.max(0,t/1000)+pi*3.3
    if(pr.walk){
     const seg=mod(Math.floor(sec/6),pr.walk.length)
     const f=Math.min(1,(sec%6)/4)
     const p0=pr.walk[seg],p1=pr.walk[mod(seg+1,pr.walk.length)]
     const cxp=p0[0]+(p1[0]-p0[0])*f,czp=p0[1]+(p1[1]-p0[1])*f
     px=cxp+(side?26:-26);pz=czp
     moving=f<1;d=moving?Math.atan2(p1[1]-p0[1],p1[0]-p0[0]):(side?Math.PI:0)
    }else{
     d=side?Math.PI:0
    }
    cat.x=px;cat.z=pz
    outdoorCat({x:px,y:pz,dir:d,moving,time:t,scale:.96,avatar:av,outfit,accessory,id:'vcat'+pi+'_'+side})
    const cyc=sec%10
    const speaking=!moving&&(side?cyc>=5.6&&cyc<9.2:cyc>=1.0&&cyc<4.6)
    if(hasFavor(user,id))favorMark(px,pz,t)
    else if(speaking&&hasListener(px,pz,cat)){
     comicBubble(pairChatter(pr.id,side,sec,{minute:m,user}),px,pz-108-clearance)
    }
   }}
   allCats.push(cat);objects.push(cat)
  }
  makeCat(pr.a,0);makeCat(pr.b,1)
 })
 let x=saved?.x??0,y=saved?.y??41,dir=saved?.dir??1.27,cx=x,cy=y-77
 let width,height,z,dpr,raf,time=0,last=performance.now(),drew=false,walk=false,drag=null,destination=null,route=[],entrance=null
 const pressed=new Set(),keys=['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d']
 function resize(){
  width=container.clientWidth;height=container.clientHeight
  dpr=Math.min(2,devicePixelRatio||1)
  canvas.width=width*dpr;canvas.height=height*dpr
  z=clamp(Math.max(width/1540,Math.min(width/750,height/820)),.58,1.65)
  if(width<550&&height>600)z=.82
 }
 const observer=new ResizeObserver(resize);observer.observe(container);resize()
 function blocked(x,y){
  if(Math.abs(x)>1232||Math.abs(y)>742)return true
  if(inPlot(x,y,11))return true
  for(const by of worldBridges)if(Math.abs(x-stream(by))<149&&Math.abs(Math.abs(y-by)-bridgeHalf(by))<13)return true
  if(Math.abs(x-stream(y))<75*Math.hypot(1,streamSlope(y))&&!worldBridges.some(by=>Math.abs(y-by)<=bridgeHalf(by)-13))return true
  return blocks.some(fn=>fn(x,y))
 }
 const index=(x,y)=>Math.round(x/14)+Math.round(y/14)*200
 const pos=n=>[((n+20100)%200-100)*14,Math.round(n/200)*14]
 if(!grid.size)for(let u=-88;u<=88;u++)for(let v=-53;v<=53;v++)if(!blocked(u*14,v*14))grid.set(u+200*v,[u*14,v*14])
 // Grid points can both be clear while the segment grazes a tree.
 // Check only the chosen path and remember impassable edges for rerouting.
 const edgeId=(a,b)=>Math.min(a,b)*512+Math.abs(a-b)
 function find(u,v,sx=x,sy=y,npc=false,blockedEdges=new Set()){
  const start=index(sx,sy)
  previous.fill(-32768)
  previous[start+origin]=start
  queue[0]=start
  let count=1
  let best=start,score=Infinity
  for(let k=0;k<count;k++){
   const n=queue[k],a=((n+20100)%200-100)*14,b=Math.round(n/200)*14,d=(a-u)**2+(b-v)**2
   if(d<score){best=n;score=d}
   if(d<99)break
   for(const delta of directions){
    const m=n+delta
    if(previous[m+origin]===-32768&&grid.has(m)&&(!blockedEdges.size||!blockedEdges.has(edgeId(n,m)))){
     const [h,k]=grid.get(m)
     if(h!==a&&k!==b&&(!grid.has(index(h,b))||!grid.has(index(a,k))))continue
     previous[m+origin]=n;queue[count++]=m
    }
   }
  }
  const result=[]
  for(let i=best;i!==start;i=previous[i+origin]){
   const prev=previous[i+origin],[a,b]=prev===start?[sx,sy]:pos(prev),[h,k]=pos(i)
   for(let step=1;step<8;step++){
    if(!blocked(a+(h-a)*step/8,b+(k-b)*step/8))continue
    blockedEdges.add(edgeId(prev,i))
    return find(u,v,sx,sy,npc,blockedEdges)
   }
   result.unshift([h,k])
  }
  if(npc)return [pos(start),...result]
  route=result;destination=result.at(-1)
 }
 function locate(person,i){
  const {inside,from,to,progress}=routine(i),a=sites[from],b=sites[to]
  if(gathering.has(i)){person.inside=1;return}
  person.inside=inside
  if(inside!=null){person.x=a.x;person.z=a.y+35;return}
  const key=from*10+to
  if(!journeys.has(key))journeys.set(key,find(b.x,b.y+18,a.x,a.y+18,true))
  const path=journeys.get(key),f=progress*(path.length-1),j=Math.floor(f)
  const [u,v]=path[j],[h,k]=path[j+1]||path[j]
  person.x=u+(h-u)*(f-j);person.z=v+(k-v)*(f-j);person.dir=Math.atan2(k-v,h-u)
 }
 // Meeting points are in front of the shops, keeping their entrances clear.
 const stops={
  warung:[-815,-9,-745,-9,'Es tehnya dua, Bu!','Sekalian pisang goreng, ya.'],
  pos:[40,-55,109,-55,'Nanti malam siapa yang ronda?','Aku ikut habis magrib.'],
  market:[695,-154,779,-154,'Susu sama roti sudah?','Sudah, tinggal bayar!'],
  cafe:[18,523,93,523,'Kopinya wangi banget.','Coba kue kelapanya juga.'],
  hulu:[-358,-192,-350,-108,'Pelampungnya goyang!','Ssst, tunggu sebentar…'],
  hilir:[-541,269,-628,386,'Ada ikan di bawah situ.','Umpanku malah habis!']
 }
 // Times mark departures. The last time is when they reach the village boundary.
 const visitors=[]
 outings.forEach(([first,second,side,road,...plan],pair)=>{
  for(const seat of [0,1]){
   const i=pair*2+seat,name=seat?second:first,speed=77+pair*2
   const gate=[side*1232,Math.round(road/14)*14+seat*14]
   const outside=[side*1460,gate[1]],legs=visitorLegs[i]??=[]
   function buildRoute(){
    let from=gate
    for(let k=0;k<plan.length;k+=2){
     const activity=plan[k+1],stop=stops[activity]
     const to=stop?stop.slice(2*seat,2*seat+2):gate
     const path=find(...to,...from,true)
     if(!k)path.unshift(outside)
     if(!stop)path.push(outside)
     const lengths=[0]
     for(let j=1;j<path.length;j++){
      lengths.push(lengths[j-1]+dist(path[j][0]-path[j-1][0],path[j][1]-path[j-1][1]))
     }
     const duration=lengths.at(-1)/speed
     const start=plan[k]+(stop?seat*1.4:-duration-seat*2)
     legs.push({start,path,lengths,activity,arrival:start+duration})
     from=path.at(-1)
    }
   }
   const departure=plan[0]+seat*1.4,returnTime=plan.at(-1)-seat*2
   const cat={x:0,z:0,active:false,update(m){
    cat.active=!gathering.has(i+12)&&m>=departure&&m<returnTime
    if(!cat.active)return
    if(!legs.length)buildRoute()
    const leg=legs.findLast(l=>l.start<=m)
    const {path,lengths,arrival,activity}=leg
    cat.shopping=legs.some(l=>l.activity==='market'&&m>=l.arrival+8)
    cat.activity=m>=arrival?activity:null
    if(cat.activity){
     cat.x=path.at(-1)[0];cat.z=path.at(-1)[1]
     cat.dir=activity==='hulu'||activity==='hilir'?0:seat?pi:0
     return
    }
    const distance=(m-leg.start)*speed
    let j=1
    while(j<path.length-1&&lengths[j]<distance)j++
    const [a,b]=path[j-1],[u,v]=path[j]
    const f=(distance-lengths[j-1])/(lengths[j]-lengths[j-1])
    cat.x=a+(u-a)*f;cat.z=b+(v-b)*f;cat.dir=Math.atan2(v-b,u-a)
   },draw(t){
    const {x:u,z:v,activity:a}=cat
    const fishing=a==='hulu'||a==='hilir',drink=a==='warung'||a==='cafe'
    const d=Math.cos(cat.dir)>=0?1:-1,bob=Math.sin(t*.004+i)
    if(drink)stool(u,v)
    outdoorCat({x:u,y:v,dir:cat.dir,moving:!a,shopping:a==='market'||(!a&&cat.shopping),sitting:drink||fishing,time:t,scale:.91,avatar:rivals[12+i].avatar,outfit:rivals[12+i].outfit,accessory:i%3,id:'visitor'+i})
    if(fishing){
     const fx=stream(v)+d*5,fy=v+3*bob
     line([u+d*12,v-21,fx-d*18,v-64,fx,v-69],ink,4)
     line([u+d*12,v-21,fx-d*18,v-64,fx,v-69],'#f6bc65',2)
     line([fx,v-69,fx+3,v-32,fx,fy],'#fffad7',1.2)
     oval(fx,fy,9+3*bob,3+bob,null,'#dcfff7',1.3)
     oval(fx,fy-3,4,6,'#ff6043',ink,1.2)
     oval(fx,fy,4,2,cream,null)
    }else if(drink){
     put(u+d*19,v-23+bob*3,()=>{
      box(-7,-8,14,16,cream,ink,1.6,3)
      oval(0,-7,6,2,'#98532c',ink,1)
      line([2,-8,4,-17,8,-18],'#de5c49',2)
     })
    }
    const partner=visitors[i^1],turn=(t/1000+pair*3)%18-seat*4
    if(hasFavor(user,12+i))favorMark(u,v,t,drink||fishing?80:92)
    else if(a&&partner.active&&partner.activity===a&&turn>=0&&turn<3.4)
     comicBubble(stops[a][4+seat],u,v-110-clearance)
   }}
   visitors.push(cat);objects.push(cat)
  }
 })
 const people=[...neighbours,...allCats,...visitors]
 // A scheduled guest walks the same collision grid as the player.
 const walks=new Map()
 function updateInvites(t){
  for(const [id,walk] of walks)if(!gathering.has(id)){
   objects.splice(objects.indexOf(walk),1);walks.delete(id)
  }
  for(const [id,at] of gathering){
   if(walks.has(id)||performance.now()-at>1200)continue
   const p=people[id],n=rivals[id]
   const site=id<4?sites[routine(id).inside]:availability(id)==='Di kafe'?sites[7]:null
   const u=site?.x??p.x,v=site?site.y+42:p.z
   const path=find(sites[1].x,sites[1].y+40,u,v,true)
   const walk={x:u,z:v,update(time){
    const step=Math.max(0,(time-at)/90),j=Math.floor(step),f=step-j
    if(!path[j+1]){this.active=false;return}
    const [a,b]=path[j],[h,k]=path[j+1]
    this.x=a+(h-a)*f;this.z=b+(k-b)*f
    this.dir=Math.atan2(k-b,h-a);this.active=true
   },draw(time){
    outdoorCat({x:this.x,y:this.z,time,moving:true,dir:this.dir,avatar:n.avatar,outfit:n.outfit,id:'walk'+id})
   }}
   walks.set(id,walk);objects.push(walk)
  }
  for(const [id,w] of walks){
   // Keep off-camera walkers moving so they can enter the viewport.
   w.update(t)
   const p=people[id]
   if(id>=4)p.active=false
  }
 }
 const visible=p=>p.inside==null&&p.active!==false
 neighbours.forEach(locate)
 function go(i){
  if(i>=20){
   const a=people[i-20];find(a.x,a.z+18);entrance=i;return
  }
  if(i>=16){find(banks[i-16][0],banks[i-16][1]);entrance=i;return}
  if(i>=10){
   const [u,v]=harvest[i-10]
   find(u,v+40);entrance=i;return
  }
  const b=sites[i]
  if(!b)return
  find(b.x,b.y+47);entrance=i
 }
 function clear(){route=[];destination=null;entrance=null}
 const destinations=[...banks.map(([u,v],i)=>[16+i,u,v]),...sites.map((s,i)=>[i,s.x,s.y+36])]
 function near(){
  let nearest=-1,best=136*136
  function check(id,u,v){
   const d=(x-u)**2+(y-v)**2
   if(d<best){best=d;nearest=id}
  }
  for(const [id,u,v] of destinations)check(id,u,v)
  // Keep the cafe doorway usable even when a cat walks across it.
  if(nearest===7&&Math.abs(x-sites[7].x)<=52&&isShopOpen(7))return 7
  for(const [i,p] of people.entries())if(visible(p))check(20+i,p.x,p.z)
  for(const [i,[u,v]] of harvest.entries())if(fruitReady(i))check(10+i,u,v)
  return nearest
 }
 function input(e){
  if(document.querySelector('dialog[open],#coach'))return
  const k=/^Key[WASD]$/.test(e.code)?e.code.slice(3).toLowerCase():e.key.toLowerCase()
  if(keys.includes(k)){
   e.preventDefault();pressed.add(k);clear()
  }else if((k==='e'||k==='enter'&&e.target===canvas)&&!e.repeat){
   const i=near()
   if(i>=0)go(i)
  }
 }
 const release=e=>pressed.delete(/^Key[WASD]$/.test(e.code)?e.code.slice(3).toLowerCase():e.key.toLowerCase())
 const reset=()=>{pressed.clear();drag=null}
 window.addEventListener('keydown',input);window.addEventListener('keyup',release);window.addEventListener('blur',reset)
 const convert=(a,b)=>[(a-width*.5)/z+cx,(b-height*.5)/z+cy]
 function hit(a,b){
  const [u,v]=convert(a,b)
  const spot=banks.findIndex(([,y])=>dist(u-stream(y),v-y)<33)
  if(spot>=0)return spot+16
  const person=people.findIndex(p=>visible(p)&&Math.abs(u-p.x)<38&&v>p.z-115&&v<p.z+8)
  if(person>=0)return 20+person
  const fruit=harvest.findIndex(([x,y],k)=>fruitReady(k)&&dist(u-x,v-y+96)<42)
  if(fruit>=0)return fruit+10
  return sites.findIndex(p=>{
   const dx=u-p.x,dy=v-p.y
   return Math.abs(dx)<p.w/2+18&&dy>-p.h-123&&dy<22
  })
 }
 canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  drag={a:e.offsetX,b:e.offsetY,dx:0,dy:0};clear()
 }
 canvas.onpointermove=e=>{
  if(!drag)canvas.style.cursor=hit(e.offsetX,e.offsetY)>=0?'pointer':'crosshair'
  else if(e.isPrimary){
   drag.dx=e.offsetX-drag.a;drag.dy=e.offsetY-drag.b
   if(dist(drag.dx,drag.dy)>9)drag.active=true
  }
 }
 canvas.onpointercancel=()=>drag=null
 canvas.onpointerup=e=>{
  if(!e.isPrimary||!drag)return
  if(!drag.active){
   const i=hit(e.offsetX,e.offsetY)
   if(i<0)find(...convert(e.offsetX,e.offsetY));else go(i)
  }
  drag=null
 }
 const held=(a,b)=>Number(pressed.has(a)||pressed.has(b))
 const gait=createGait()
 let stride=0
 function ground(){
  if(worldBridges.some(v=>Math.abs(y-v)<=bridgeHalf(v)&&Math.abs(x-stream(v))<144))return 'wood'
  if(onRoad(x,y,54)||Math.hypot(x/205,y/119)<1)return 'road'
  if(onRoad(x,y,76)||sites.some(b=>Math.abs(x-b.x)<b.w/2+32&&Math.abs(y-b.y)<38))return 'gravel'
  return 'grass'
 }
 function tick(dt){
  const oldX=x,oldY=y
  let dx=held('arrowright','d')-held('arrowleft','a'),dy=held('arrowdown','s')-held('arrowup','w')
  const speed=dt*(route.length?322:246)
  if(drag?.active){dx=drag.dx;dy=drag.dy}
  if(route.length){
   const [u,v]=route[0]
   dx=u-x;dy=v-y
   if(dist(dx,dy)<=speed)route.shift()
  }
  const l=dist(dx,dy)
  if(l>.01){
   dir=Math.atan2(dy,dx)
   let scale=speed/l
   if(destination)scale=Math.min(1,scale)
   const nx=x+dx*scale,ny=y+dy*scale
   if(!blocked(nx,ny)){x=nx;y=ny}
   else if(destination)clear()
   else if(!blocked(nx,y))x=nx
   else if(!blocked(x,ny))y=ny
  }
  const travelled=dist(x-oldX,y-oldY)
  walk=travelled>.01
  if(walk)stride=gait(travelled,ground())
  if(!route.length&&entrance!=null){
   const i=entrance;if(i>=24&&!visible(people[i-20])){clear();return}if(i>=20&&dist(x-people[i-20].x,y-people[i-20].z)>105){go(i);return}clear();dir=i>=16&&i<20?(x<stream(y)?0:pi):-pi/2;walk=false;reset();enter(i)
  }
  if(!route.length)destination=null
  const tx=clamp(x,-Math.max(0,1400-width/2/z),Math.max(0,1400-width/2/z))
  const ty=clamp(y-77,-Math.max(0,945-height/2/z),Math.max(0,945-height/2/z))
  const smooth=1-Math.exp(-7*dt)
  cx+=(tx-cx)*smooth;cy+=(ty-cy)*smooth
 }
 const hero={x,z:y,draw(t){
  outdoorCat({x,y,dir,moving:walk,stride,time:t,avatar,outfit:user?.outfit??outfit,accessory:user?.accessory,id:'me',scale:1.02})
  put(x,y-108-clearance+Math.sin(t*.003)*3,()=>{
   poly([-10,-6,10,-6,0,4],'#ffb344',ink,2)
  })
 }}
 objects.push(hero)
 const motes=Array.from({length:69},()=>[rand()*2000-1000,rand()*1400-700,rand()*8])
 let lastWaterFrame=0
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
 function frame(now){
  const dt=Math.max(0,Math.min(.055,(now-last)/1000));last=now
  const modal=!!document.querySelector('dialog[open]')
  if(!modal){
   if(!calm)time+=dt*1000
   tick(dt)
  }else if(drew){reset();raf=requestAnimationFrame(frame);return}
  rain=rainAt()
  wet=Math.max(rain,wet-Math.min(1000,Math.max(0,time-lastWaterFrame))/35000)
  lastWaterFrame=time
  clearance=rain?24:0
  drew=true
  ctx.setTransform(dpr,0,0,dpr,0,0)
  ctx.fillStyle='#adc580';ctx.fillRect(0,0,width,height)
  ctx.save();ctx.translate(width/2,height/2);ctx.scale(z,z);ctx.translate(-cx,-cy)
  ctx.lineCap='round';ctx.lineJoin='round'
  ctx.drawImage(terrain,-1450,-950)
  const sunlight=light()
  water=wet?wetRoads(ctx,waterMap,cx,cy,width/(2*z),height/(2*z),wet,calm?0:rain,calm?0:time,sunlight.dark,lanterns):[]
  rim=sunlight.sunset*(1-.8*rain)
  shadowLength=(.68+sunlight.warm*.67)*(1-sunlight.dark*.7)*(1-rain*.55)
  for(const obj of objects)if(obj.shade&&Math.abs(obj.x-cx)<width/(2*z)+340&&Math.abs(obj.z-cy)<height/(2*z)+150)obj.shade()
  reflect(ctx,rails,time,cy,height/(2*z),sunlight.dark)
  if(sunlight.dark)reflect(ctx,rails,time,cy,height/(2*z),sunlight.dark,true)
  // Downstream streaks follow the bends and disappear under each deck.
  for(let j=0;j<176;j++){
   const lane=(j*37%79)-39
   const v=(j*127+time*(.059-Math.abs(lane)*.0008))%1900-950
   if(Math.abs(v-cy)>height/(2*z)+36||worldBridges.some(by=>Math.abs(v-by)<bridgeHalf(by)+15))continue
   const offset=lane+3*Math.sin(v*.034+j)
   const u=stream(v)+offset
   const len=4+8*(1+Math.sin(time*.003+j))
   line([stream(v-len)+offset,v-len,u,v,u+3,v+1],j%3?'#ccfff68a':'#207e8a80',1.8)
   if(j%7===0)oval(u-3,v+5,2.5,1.6,'#fff9d8',null)
   if(j%17===0)oval(u,v,6,3,j%2?'#ffca63':'#bade70',umber,1,v*.025)
  }
  if(rain&&!calm)ripples(ctx,time,rain,176,(a,b)=>{
   const v=b*1900-950
   if(Math.abs(v-cy)>height/(2*z)+12||worldBridges.some(by=>Math.abs(v-by)<bridgeHalf(by)+12))return
   return [stream(v)+(a-.5)*64,v]
  })
  mist(ctx,time,sunlight.morning,cy,height/(2*z))
  if(destination){
   oval(...destination,19+Math.sin(time*.006)*4,10,null,'#fff6ce',3)
   for(let k=0;k<route.length;k+=2)oval(...route[k],3,2,'#fff1c9',null)
  }
  if(!rain)for(let k=0;k<12;k++){
   const u=(k*241+time*.026)%2200-1100,v=Math.sin(time*.002+k)*21+Math.sin(k*67)*475
   for(let d of [-1,1])oval(u+d*4,v,2+Math.abs(Math.sin(time*.013))*4,4,k%2?'#ffba53':'#fffac9',umber,1,d*.55)
  }
  speech.length=0
  neighbours.forEach(locate)
  const dayMinute=mod(villageTime(),1440)
  for(const cat of visitors)cat.update(dayMinute)
  updateInvites(now)
  hero.z=y;hero.x=x
  objects.sort((a,b)=>a.z-b.z)
  for(const obj of objects){
   if(obj.update&&!obj.active)continue
   if(obj!==hero&&Math.abs(obj.x-cx)>width/(2*z)+330&&obj.x!==0)continue
   if(obj.z<cy-height/(2*z)-80||obj.z>cy+height/(2*z)+400)continue
   const fade=obj!==hero&&obj.x!==0&&obj.z>y&&obj.z-y<190&&Math.abs(obj.x-x)<(sites.some(b=>b.x===obj.x)?165:72)
   if(fade)ctx.globalAlpha=.47
   obj.draw(time)
   if(fade)ctx.globalAlpha=1
  }
  if(!rain)for(const [a,b,j] of motes){
   if(Math.abs(a-cx)>width/(2*z)+60||Math.abs(b-cy)>height/(2*z)+30)continue
   const u=a+54*Math.cos(time*.00034+j),v=b+25*Math.sin(time*.00055+j)
   oval(u,v,3.2,1.7,j<3?'#fcf7cfbb':'#fff198a6',null,0,j+time*.001)
  }
  grade(ctx,sunlight,-1500,-1000,3000,2000)
  const {dark}=sunlight
  if(dark){
   bridgeGlow(ctx,rails,dark)

   for(const [u,v] of lanterns){
    const x=u+16,y=v-88
    bloom(ctx,x,y,87,86,dark*.86)
    ctx.save();ctx.globalAlpha*=dark
    // The paper lights up between the three darker ribs.
    for(const dx of [-9,0,9])oval(x+dx,y,3.8,10-Math.abs(dx)*.13,'#fff3a3bc',null)
    ctx.restore()
    bloom(ctx,u,v,74,23,dark*.32)
   }
   for(const [x,y] of bulbs)bloom(ctx,x,y,38,38,dark)
   for(const [idx,p] of sites.entries()){
    if(!isShopOpen(idx))continue
    const [dx,dy]=windows[idx]
    bloom(ctx,p.x+dx,p.y+dy,112,81,dark*.76)
    if(idx===0){
     bloom(ctx,p.x+46,p.y-90,104,81,dark*.74)
     ctx.save();ctx.globalAlpha=dark*.3
     box(p.x-84,p.y-113,168,46,'#ffd86a',null,0,3)
     ctx.restore()
    }
    bloom(ctx,p.x,p.y+11,122,38,dark*.32)
   }
  }
  ctx.restore()
  vignette(ctx,width,height)
  if(rain)shower(ctx,time,width,height,rain)
  if(speech.length){
   ctx.save();ctx.translate(width/2,height/2);ctx.scale(z,z);ctx.translate(-cx,-cy)
   for(const args of speech)paintSpeech(...args)
   ctx.restore()
  }
  const a=near(),hint=document.querySelector('#near')
  if(hint){
   const str=a<0?'':a>=20?'Ngobrol':a>=16?'Mancing':a>=10?'Petik catnip':isShopOpen(a)?'Masuk '+sites[a].title:sites[a].title+' (Tutup)'
   if(hint.textContent!==str)hint.textContent=str
   const action=a<0?'':'go'+a
   if(hint.dataset.a!==action)hint.dataset.a=action
  }
  if(drag?.active){
   const {a,b,dx,dy}=drag,s=Math.min(1,42/dist(dx,dy))
   oval(a,b,49,49,'#34273044','#fff6dfcc')
   oval(a+dx*s,b+dy*s,20,20,'#fff5d9ac','#674338')
  }
  if(canvas.isConnected)raf=requestAnimationFrame(frame)
 }
 frame(performance.now())
 function cleanup(){
  saved={x,y,dir};window.removeEventListener('keydown',input);window.removeEventListener('keyup',release)
  window.removeEventListener('blur',reset);observer.disconnect();cancelAnimationFrame(raf);canvas.remove()
 }
 cleanup.mapPeople=()=>({
  visitors:visitors.filter(c=>c.active).map(c=>[c.x,c.z]),
  residents:neighbours.map(c=>[c.x,c.z])
 })
 cleanup.go=go;cleanup.center=()=>{cx=x;cy=y-77};cleanup.pos=()=>({x,y})
 cleanup.guideCat=()=>{
  clear();reset()
  const [u,v]=[...grid.values()].filter(([a,b])=>Math.abs(a-x)<145&&Math.abs(b-y)<135)
   .sort(([a,b],[c,d])=>dist(a-x-85,b-y+65)-dist(c-x-85,d-y+65))[0]||[x,y]
  const guest={x:u,z:v,draw(t){
   outdoorCat({x:u,y:v,dir:1.8,moving:false,time:t,avatar:1,id:'guide',scale:1.08})
   put(u,v-107-clearance,()=>{box(-38,-13,76,26,'#ffcf53',ink,2,12);text('Mochi !',0,0,14,ink)})
  }}
  objects.push(guest)
  return {
   rect(){
    const r=canvas.getBoundingClientRect()
    return {left:r.left+width/2+(u-cx-48)*z,top:r.top+height/2+(v-cy-126)*z,width:96*z,height:140*z}
   },
   approach(){find(u,v+35)},
   arrived(){return !route.length},
   remove(){objects.splice(objects.indexOf(guest),1);clear()}
  }
 }
 return cleanup
}






