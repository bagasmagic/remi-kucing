import {good,homeSticker,natureSticker,buildingSticker} from './stickers.js'
import {tiles,drawBlossom} from './art.js'
import {routine,residents,residentChatter,pairChatter,isActiveAt,isShopOpen,minute,windowFor,light} from './stories.js'
import {drawActor} from './actor.js'

const ink='#493638', umber='#865340', sand='#f3cb94', cream='#fff1c9'
const pi=Math.PI,TAU=pi*2,dist=Math.hypot,clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
export const sites=[
 {x:-731,y:-46,w:232,h:129,title:'Warung',side:1},
 {x:-10,y:-104,w:256,h:118,title:'Pos Ronda',side:-1},
 {x:596,y:466,w:230,h:154,title:'Rumahku',side:1},
 {x:764,y:-191,w:244,h:155,title:'Minimarket',side:-1},
 {x:-496,y:-442,w:254,h:148,title:'Butik',side:1},
 {x:352,y:-435,w:262,h:144,title:'Griya Kayu',side:1},
 {x:-816,y:438,w:250,h:144,title:'Rumah Teman',side:1},
 {x:185,y:495,w:224,h:126,title:'Kafe',side:1},
 {x:-205,y:438,w:250,h:144,title:'Kos Sore',side:1}
]
export const worldPlots=[[-940,-716],[-670,-716],[353,-718],[642,-718],[730,618]]
export const worldStream=y=>y<180?-280+.52*(180-y):-280-270*Math.tanh((y-180)/220)
export const worldRoads=[
 [-1410,40,1400,40],[-1400,-325,1400,-325],
 [-1390,550,1390,550],[10,-325,10,550],
 [-1050,-790,-1050,550],[1030,-325,1030,830],
 [355,40,355,550],[-555,40,-555,180,-296,180,-30,180],
 [-731,40,-731,260,-1050,260],[764,-325,1010,-325]
]
export const worldBridges=[180,550]
let saved=null
export function mountWorld(container,{avatar,enter,outfit=0,fruitReady,hasMission=()=>false,user=null}){
 const canvas=document.createElement('canvas'),screen=canvas.getContext('2d')
 canvas.setAttribute('aria-label','Kampung Kucing. Jalan dengan tombol panah atau WASD, tekan E di dekat bangunan.')
 canvas.tabIndex=0;container.replaceChildren(canvas)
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
 const objects=[],blocks=[],flowers=['#ffe68b','#f18158','#fff7df','#eb7987']
 function sprite(x,y,w,h,fn,z=y,ratio=1.25){
  const img=layer(w,h,()=>put(w/2,h-60,fn),ratio)
  objects.push({x,z,draw(){ctx.drawImage(img,x-w/2,y-h+60,w,h)}})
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
 function tree(x,y,palm=false,size=1,orchard=false){
  if(inPlot(x,y,45)||onRoad(x,y,94)||sites.some(b=>Math.abs(x-b.x)<b.w/2+60&&y>b.y-195&&y<b.y+135))return false
  const w=(palm?172:108)*size,h=(palm?182:88)*size
  const variant=Math.abs(Math.round(palm?(x+y):(x*3+y)))
  sprite(x,y,260,350,()=>{
   oval(0,2,w*.32,11,'rgba(73,54,56,.2)',null)
   if(palm){
    ctx.save()
    if(variant%2===1)ctx.scale(-1,1)
    natureSticker(ctx,0,-w*.5,-h+10,w,h)
    ctx.restore()
   }else{
    natureSticker(ctx,1+(variant%3),-w*.5,-h+8,w,h)
   }
  },y,1.5)
  blocks.push((u,v)=>dist(u-x,(v-y)*1.3)<23*size)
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
  const sw=Math.max(138,Math.min(186,title.length*14+44))
  const sy=-signPos[i]-20
  box(-sw/2+2,sy+5,sw,40,'#402923',ink,2,8)
  box(-sw/2,sy,sw,40,cream,ink,2.8,7)
  box(-sw/2+4,sy+4,sw-8,32,signBg[i],null,0,4)
  text(title,0,sy+20,title.length>10?21:24)
  for(const sx of [-sw/2+9,sw/2-9])oval(sx,sy+20,2.2,2.2,'#ffc671',null)
  ctx.restore()
 }

 // Static scenery is painted only once. The projected y at each footprint controls occlusion.
 const plots=worldPlots
 const inPlot=(x,y,r=0)=>plots.some(([u,v])=>x>=u-r&&x<=u+197+r&&y>=v-r&&y<=v+135+r)
 const stream=worldStream
 const streamSlope=y=>y<180?-.52:-(270/220)/(Math.cosh((y-180)/220)**2)
 const roads=worldRoads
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
    box(-b.w/2-8,-10,b.w+20,24,'rgba(90,61,46,.22)',null,0,10)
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
  for(let y=-5;y<=950;y+=5)water.push(stream(y),y)
  for(const [w,c] of [[124,'#906a47'],[117,'#dfa76d'],[106,'#875640'],[99,'#438477'],[87,'#6db8ac']])line(water,c,w)
  for(let j=0;j<108;j++){
   const y=rand()*920,x=stream(y)+rand()*66-33
   line([x-7,y,x+rand()*15,y-2],choice(['#9dd7bb','#3f9c93','#f7e5a5']),1.5)
  }
  for(let y=16;y<690;y+=45){
   if(Math.abs(y-178)<64||Math.abs(y-550)<64)continue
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
   box(-148,-40,296,102,'rgba(36,68,66,.28)',null,0,6)
   for(let i=-8;i<8;i++){
    box(18*i,-49,18,98,i%2?'#c98e59':'#dfa067',ink,1.6,3)
    line([18*i+4,-42,18*i+4,40],'rgba(255,238,195,.36)',1.6)
    for(const y of [-39,39])oval(18*i+9,y,2,2,ink,null)
   }
  })
  for(let k=0;k<95;k++){
   const x=rand()*1700-850,y=rand()*1120-560
   if(inPlot(x,y,40)||onRoad(x,y,95))continue
   if(Math.abs(y-x*.4)<90||Math.abs(y+x*.32)<95||Math.abs(x)<110||y>0&&Math.abs(x-stream(y))<140)continue
   garden(x,y)
  }
  for(let k=0;k<3;k++){
   garden(-488+k*76,-112+k*3);garden(328+k*76,-98-k*5)
  }
  for(let j=0;j<8;j++){
   const x=-229+j*12,y=-41-Math.sin(j*.48)*7
   oval(x,y+1.8,12,6.5,'rgba(73,54,56,.16)',null)
   oval(x,y,12,7,'#c6ba90',ink,1.6)
   oval(x-3,y-2,4.5,2,'#ece3be',null)
   if(j%2)tuft(x,y-2,.72)
  }
  for(let j=0;j<5;j++){
   const x=-216+rand()*34,y=5+rand()*42
   ctx.save();ctx.translate(x,y)
   ctx.beginPath()
   ctx.moveTo(0,0);ctx.arc(0,0,9.5,.25,TAU-.25);ctx.closePath()
   ctx.scale(1,.62)
   fill('#77b462',ink,1.5)
   ctx.restore()
   if(j%2)drawBlossom(ctx,x-1,y-3,4.3,'#f69eb0','#ffe27a')
  }
 }),1)
 sites.forEach((b,i)=>{
  sprite(b.x,b.y,500,425,()=>shop(i,b),b.y+7,1.65)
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
   const by=b.y-b.h-145+Math.sin(t*.006+i)*6
   put(b.x,by,()=>{
    oval(0,3,17,17,'rgba(45,25,18,.22)',null)
    oval(0,0,17,17,'#ffcf48',ink,2.4)
    text('!',0,1,22,ink)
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
 for(const by of worldBridges)for(const y of [by-48,by+48])sprite(stream(by),y,320,150,()=>{
  for(let x=-138;x<=138;x+=46){
   oval(x,2,9,4,'rgba(73,54,56,.22)',null)
   box(x-4,-46,8,48,'#b56b3f',ink,1.7,2)
   box(x-7,-52,14,9,'#ffd388',ink,1.8,4)
  }
  for(const v of [-40,-20]){
   box(-143,v,286,8,'#e5a662',ink,1.7,3)
   line([-139,v+2.5,139,v+2.5],'#ffe0a0',1.4)
  }
 })
 for(const [a,b] of plots){
  sprite(a+98,b,240,148,()=>{
   for(let i=-4;i<=4;i++)oval(i*23,1,8,3.5,'rgba(73,54,56,.2)',null)
   for(const y of [-12,-28])box(-99,y,198,6,'#be8054',ink,1.6,2)
   for(let i=-4;i<=4;i++){
    const x=i*23
    poly([x-6,0,x-6,-34,x,-41,x+6,-34,x+6,0],'#f9d69c',ink,1.6)
    oval(x,-25,1.8,1.8,umber,null)
   }
  })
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
  const raw=layer(w+16,h+16,()=>homeSticker(ctx,i,8,8,w,h),1.5)
  ctx.drawImage(stripHaloCanvas(raw),dx-8,dy-8,w+16,h+16)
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
  })
  blocks.push((u,v)=>dist((u-x)*.64,v-y)<48)
 }
 tea(-901,157);tea(1165,355);tea(895,-55);tea(-945,-435)
 function lights(x,y,toX,toY,n){
  blocks.push((u,v)=>Math.min(dist(u-x,v-y),dist(u-toX,v-toY))<16)
  const dx=toX-x,dy=toY-y
  const coord=i=>[x+dx*i,y+dy*i-138+Math.sin(i*pi)*52]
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
 const harvest=[[-455,-145],[-245,-420],[560,150],[835,235],[-920,-165],[190,-180]]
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
 const lanterns=[[-365,-48],[275,-48],[445,215],[-535,-48],[-150,-415],[920,155],[105,330]]
 for(const [u,v] of lanterns){
  objects.push({x:u,z:v,draw(t){put(u,v,()=>{
   oval(0,3,20,6.5,'rgba(73,54,56,.2)',null)
   natureSticker(ctx,7,-44,-140,82,142)
   oval(16,-88,26+Math.sin(t*.003)*4,26,'#ffde7134',null)
  })}})
  blocks.push((x,y)=>dist(x-u,y-v)<14)
 }
 const mod=(n,m)=>((n%m)+m)%m
 const comicBubble=(msg,speakerX,speakerY)=>{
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
 const neighbours=residents.map((n,i)=>{
  const person={x:0,z:0,draw(t){
   const open=windowFor(n).open
   if(person.inside!=null)return
   drawActor(ctx,{x:person.x,y:person.z,dir:person.dir,moving:true,time:t,scale:1.0,avatar:n.avatar,outfit:n.outfit,accessory:n.accessory,id:'neighbour'+i})
   if(dist(x-person.x,y-person.z)<125)put(person.x,person.z-86+Math.sin(t*.003+i)*2,()=>{
    const nw=Math.max(46,n.name.length*6.4+16)
    box(-nw/2,-9,nw,18,open?'#ffd66bee':'#fff9ebdd',ink,1.2,9)
    text(n.name+(open?' !':''),0,0,10.5,ink)
   })
   const chat=hasListener(person.x,person.z,person)?residentChatter(i,t/1000,{minute:minute(),user,place:'jalan'}):''
   if(chat)comicBubble(chat,person.x,person.z-114)
  }}
  objects.push(person);return person
 })
 // 4 pairs of lively village cats with active hours (only ronda pair active at dini hari).
 const pairs=[
  {id:'warung',activeStart:360,activeEnd:1260,ronda:false,a:['Cemong',0,-635,55,1,0],b:['Milo',2,-575,55,3,2]},
  {id:'ronda',activeStart:1110,activeEnd:330,ronda:true,a:['Poci',1,-70,-22,4,0],b:['Bubu',3,-10,-22,2,0]},
  {id:'butik',activeStart:480,activeEnd:1290,ronda:false,a:['Kiko',4,410,-195,1,1],b:['Neko',0,470,-195,2,2]},
  {id:'jalan',activeStart:390,activeEnd:1230,ronda:false,a:['Taro',2,-190,155,0,0],b:['Susu',1,-130,155,3,1],walk:[[-190,155],[60,170],[180,95],[-90,75]]}
 ]
 pairs.forEach((pr,pi)=>{
  const makeCat=(info,side)=>{
   const [name,av,bx,bz,outfit=0,accessory=0]=info
   const cat={x:bx,z:bz,active:true,draw(t){
    const m=minute()
    const active=isActiveAt(pr.activeStart,pr.activeEnd,m)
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
    drawActor(ctx,{x:px,y:pz,dir:d,moving,time:t,scale:.96,avatar:av,outfit,accessory,id:'vcat'+pi+'_'+side})
    if(dist(x-px,y-pz)<95)put(px,pz-80,()=>{
     const nw=Math.max(42,name.length*6.2+14)
     box(-nw/2,-9,nw,18,'#fff9ebdd',ink,1.2,9)
     text(name,0,0,10.5,ink)
    })
    const cyc=sec%10
    const speaking=!moving&&(side?cyc>=5.6&&cyc<9.2:cyc>=1.0&&cyc<4.6)
    if(speaking&&hasListener(px,pz,cat)){
     comicBubble(pairChatter(pr.id,side,sec,{minute:m,user}),px,pz-108)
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
  for(const by of worldBridges)if(Math.abs(x-stream(by))<149&&Math.abs(Math.abs(y-by)-48)<13)return true
  if(y>-53&&Math.abs(x-stream(Math.max(0,y)))<75*Math.hypot(1,streamSlope(Math.max(0,y)))&&Math.abs(y-180)>35&&Math.abs(y-550)>35)return true
  return blocks.some(fn=>fn(x,y))
 }
 const grid=new Map()
 const index=(x,y)=>Math.round(x/14)+Math.round(y/14)*200
 const pos=n=>[((n+20100)%200-100)*14,Math.round(n/200)*14]
 for(let u=-88;u<=88;u++)for(let v=-53;v<=53;v++)if(!blocked(u*14,v*14))grid.set(u+200*v,[u*14,v*14])
 function find(u,v,sx=x,sy=y,npc=false){
  const start=index(sx,sy),seen=new Map([[start,null]]),q=[start]
  let best=start,score=Infinity
  for(let k=0;k<q.length;k++){
   const n=q[k],[a,b]=pos(n),d=(a-u)**2+(b-v)**2
   if(d<score){best=n;score=d}
   if(d<99)break
   for(const delta of [1,-1,200,-200,199,-199,201,-201]){
    const m=n+delta
    if(grid.has(m)&&!seen.has(m)){
     const [h,k]=grid.get(m)
     if(h!==a&&k!==b&&(blocked(h,b)||blocked(a,k)))continue
     seen.set(m,n);q.push(m)
    }
   }
  }
  const result=[]
  for(let i=best;i!==start;i=seen.get(i))result.unshift(pos(i))
  if(npc)return [pos(start),...result]
  route=result;destination=result.at(-1)
 }
 const journeys=new Map()
 function locate(person,i){
  const {inside,from,to,progress}=routine(i),a=sites[from],b=sites[to]
  person.inside=inside
  if(inside!=null){person.x=a.x;person.z=a.y+35;return}
  const key=from*10+to
  if(!journeys.has(key))journeys.set(key,find(b.x,b.y+18,a.x,a.y+18,true))
  const path=journeys.get(key),f=progress*(path.length-1),j=Math.floor(f)
  const [u,v]=path[j],[h,k]=path[j+1]||path[j]
  person.x=u+(h-u)*(f-j);person.z=v+(k-v)*(f-j);person.dir=Math.atan2(k-v,h-u)
 }
 neighbours.forEach(locate)
 function go(i){
  if(i>=20){
   const a=neighbours[i-20];find(a.x,a.z+18);entrance=i;return
  }
  if(i>=10){
   const [u,v]=harvest[i-10]
   find(u,v+40);entrance=i;return
  }
  const b=sites[i]
  if(!b)return
  find(b.x,b.y+47);entrance=i
 }
 function clear(){route=[];destination=null;entrance=null}
 function near(){
  const arr=[...sites.map((s,i)=>[i,s.x,s.y+36]),...neighbours.flatMap((p,i)=>p.inside==null?[[20+i,p.x,p.z]]:[]),...harvest.map(([u,v],i)=>[10+i,u,v]).filter(([k])=>fruitReady(k-10))]
  let nearest=-1,best=136
  for(const [id,u,v] of arr){
   const d=dist(x-u,y-v)
   if(d<best){best=d;nearest=id}
  }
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
  const person=neighbours.findIndex(p=>p.inside==null&&Math.abs(u-p.x)<38&&v>p.z-115&&v<p.z+8)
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
 function tick(dt){
  let dx=held('arrowright','d')-held('arrowleft','a'),dy=held('arrowdown','s')-held('arrowup','w')
  const speed=dt*(route.length?322:246)
  if(drag?.active){dx=drag.dx;dy=drag.dy}
  if(route.length){
   const [u,v]=route[0]
   dx=u-x;dy=v-y
   if(dist(dx,dy)<=speed)route.shift()
  }
  const l=dist(dx,dy)
  walk=l>.01
  if(walk){
   dir=Math.atan2(dy,dx)
   let scale=speed/l
   if(destination)scale=Math.min(1,scale)
   const nx=x+dx*scale,ny=y+dy*scale
   if(!blocked(nx,ny)){x=nx;y=ny}
   else if(destination)clear()
   else if(!blocked(nx,y))x=nx
   else if(!blocked(x,ny))y=ny
  }
  if(!route.length&&entrance!=null){
   const i=entrance;if(i>=20&&dist(x-neighbours[i-20].x,y-neighbours[i-20].z)>105){go(i);return}clear();dir=-pi/2;walk=false;reset();enter(i)
  }
  if(!route.length)destination=null
  const tx=clamp(x,-Math.max(0,1400-width/2/z),Math.max(0,1400-width/2/z))
  const ty=clamp(y-77,-Math.max(0,945-height/2/z),Math.max(0,945-height/2/z))
  const smooth=1-Math.exp(-7*dt)
  cx+=(tx-cx)*smooth;cy+=(ty-cy)*smooth
 }
 const hero={x,z:y,draw(t){
  drawActor(ctx,{x,y,dir,moving:walk,time:t,avatar,outfit:user?.outfit??outfit,accessory:user?.accessory,id:'me',scale:1.02})
  put(x,y-108+Math.sin(t*.003)*3,()=>{
   poly([-10,-6,10,-6,0,4],'#ffb344',ink,2)
  })
 }}
 objects.push(hero)
 const motes=Array.from({length:69},()=>[rand()*2000-1000,rand()*1400-700,rand()*8])
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
 function frame(now){
  const dt=Math.max(0,Math.min(.055,(now-last)/1000));last=now
  const modal=!!document.querySelector('dialog[open]')
  if(!modal){
   if(!calm)time+=dt*1000
   tick(dt)
  }else if(drew){reset();raf=requestAnimationFrame(frame);return}
  drew=true
  ctx.setTransform(dpr,0,0,dpr,0,0)
  ctx.fillStyle='#adc580';ctx.fillRect(0,0,width,height)
  ctx.save();ctx.translate(width/2,height/2);ctx.scale(z,z);ctx.translate(-cx,-cy)
  ctx.lineCap='round';ctx.lineJoin='round'
  ctx.drawImage(terrain,-1450,-950)
  for(let j=0;j<10;j++){
   const v=10+j*45,u=stream(v)
   line([u+Math.sin(time*.002+j)*9,v,u+22,v-1],'#fff4bc99',2)
  }
  if(destination){
   oval(...destination,19+Math.sin(time*.006)*4,10,null,'#fff6ce',3)
   for(let k=0;k<route.length;k+=2)oval(...route[k],3,2,'#fff1c9',null)
  }
  for(let k=0;k<12;k++){
   const u=(k*241+time*.026)%2200-1100,v=Math.sin(time*.002+k)*21+Math.sin(k*67)*475
   for(let d of [-1,1])oval(u+d*4,v,2+Math.abs(Math.sin(time*.013))*4,4,k%2?'#ffba53':'#fffac9',umber,1,d*.55)
  }
  neighbours.forEach(locate)
  hero.z=y;hero.x=x
  objects.sort((a,b)=>a.z-b.z)
  for(const obj of objects){
   if(obj!==hero&&Math.abs(obj.x-cx)>width/(2*z)+330&&obj.x!==0)continue
   if(obj.z<cy-height/(2*z)-80||obj.z>cy+height/(2*z)+400)continue
   const fade=obj!==hero&&obj.x!==0&&obj.z>y&&obj.z-y<190&&Math.abs(obj.x-x)<(sites.some(b=>b.x===obj.x)?165:72)
   if(fade)ctx.globalAlpha=.47
   obj.draw(time)
   if(fade)ctx.globalAlpha=1
  }
  for(let [a,b,j] of motes){
   const u=a+54*Math.cos(time*.00034+j),v=b+25*Math.sin(time*.00055+j)
   oval(u,v,3.2,1.7,j<3?'#fcf7cfbb':'#fff198a6',null,0,j+time*.001)
  }
  const {dark,warm}=light()
  if(warm)box(-1500,-1000,3000,2000,'rgba(246,109,29,'+warm*.19+')',0,null)
  if(dark){
   box(-1500,-1000,3000,2000,'rgba(12,18,69,'+dark*.56+')',0,null)
   for(const [u,v] of lanterns){
    const radius=87+Math.sin(time*.002)*4
    const halo=ctx.createRadialGradient(u,v-110,0,u,v-110,radius)
    halo.addColorStop(0,'rgba(255,246,158,'+dark+')')
    halo.addColorStop(.28,'rgba(255,184,56,'+dark*.48+')')
    halo.addColorStop(1,'rgba(255,178,59,0)')
    oval(u,v-110,radius,radius,halo,null)
    oval(u,v-110,8,10,'rgba(255,244,156,'+dark+')',null)
   }
   for(let idx=0;idx<sites.length;idx++){
    if(!isShopOpen(idx))continue
    const p=sites[idx]
    const g=ctx.createRadialGradient(p.x,p.y-22,3,p.x,p.y-22,160)
    g.addColorStop(0,'rgba(255,189,58,'+dark*.55+')');g.addColorStop(1,'rgba(255,185,55,0)')
    oval(p.x,p.y-22,160,160,g,null)
    for(let j=0;j<7;j++)oval(p.x-135+j*47,p.y+24+Math.sin(time*.001+j)*10,2,2,cream,null)
   }
  }
  ctx.restore()
  const a=near(),hint=document.querySelector('#near')
  if(hint){
   const str=a<0?'':a>=20?'Bicara '+residents[a-20].name:a>=10?'Petik catnip':isShopOpen(a)?'Masuk '+sites[a].title:sites[a].title+' (Tutup)'
   if(hint.textContent!==str)hint.textContent=str
   hint.dataset.a=a<0?'':'go'+a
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
 cleanup.go=go;cleanup.center=()=>{cx=x;cy=y-77};cleanup.pos=()=>({x,y})
 cleanup.guideCat=()=>{
  clear();reset()
  const [u,v]=[...grid.values()].filter(([a,b])=>Math.abs(a-x)<145&&Math.abs(b-y)<135)
   .sort(([a,b],[c,d])=>dist(a-x-85,b-y+65)-dist(c-x-85,d-y+65))[0]||[x,y]
  const guest={x:u,z:v,draw(t){
   drawActor(ctx,{x:u,y:v,dir:1.8,moving:false,time:t,avatar:1,id:'guide',scale:1.08})
   put(u,v-107,()=>{box(-38,-13,76,26,'#ffcf53',ink,2,12);text('Mochi !',0,0,14,ink)})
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






