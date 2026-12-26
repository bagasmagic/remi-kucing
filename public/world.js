import {paint,tiles} from './art.js'
import {routine,residents,residentChatter,windowFor,light} from './stories.js'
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
 {x:185,y:495,w:224,h:126,title:'Kafe',side:1}
]
let saved=null
export function mountWorld(container,{avatar,enter,outfit=0,fruitReady,hasMission=()=>false}){
 const canvas=document.createElement('canvas'),screen=canvas.getContext('2d')
 canvas.setAttribute('aria-label','Kampung. Jalan dengan tombol panah atau WASD, tekan E di dekat bangunan.')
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
   for(let i=-2;i<=2;i++)oval(i*5,-10+Math.abs(i)*2,4,11,i%2?'#639053':'#99b855','#426346',1.3,i*.55)
  },k)
 }
 function garden(x,y){
  oval(x,y,29,11,'#6f543c30',null)
  for(let i=0;i<5;i++)tuft(x+rand()*46-23,y-rand()*10,rand()*.5+.45)
  for(let i=0;i<8;i++)oval(x+rand()*38-19,y-rand()*15-5,3,3,choice(flowers),'#89603b',.7)
 }
 function tree(x,y,palm=false,size=1,orchard=false){
  if(inPlot(x,y,45)||onRoad(x,y,94)||sites.some(b=>Math.abs(x-b.x)<b.w/2+60&&y>b.y-195&&y<b.y+135))return false
  const w=(orchard?158:palm?166:84)*size,h=(orchard?164:palm?218:75)*size
  sprite(x,y,260,350,()=>{
   oval(0,0,w*.33,12,'#4c341d39',null)
   paint(ctx,orchard?0:palm?1:8,palm?-w*.34:-w*.5,-h+5,w,h)
  },y,1.5)
  blocks.push((u,v)=>dist(u-x,(v-y)*1.3)<23*size)
  return true
 }
 function planter(x,y){
  put(x,y,()=>{
   oval(1,1,18,6,'#693b2d44',null)
   poly([-15,-22,15,-22,11,0,-10,0],'#c66948');box(-17,-25,34,8,'#f29a59',ink,1.6,3)
   tuft(0,-22,1.35)
   for(let j=0;j<6;j++)oval(rand()*28-14,-42+rand()*12,4,4,choice(flowers),umber,1)
  })
 }
 // Horizontal façades with receding sides and roofs.
 function shop(i,{w,h,title,side:d}){
  const friend=i===6
  if(friend)i=2
  let a=w/2
  const wall=['#f5bc79','#c08154','#f9c780','#fff0ce','#ed9e9b','#92b8a0','#f9c780','#eed8be'][i]
  ctx.save()
  box(-a,-h,w,h,friend?'#9dc8bc':wall)
  for(let j=0;j<2;j++)box(j?a-10:-a,-h,10,h,'#975537')
  box(-a,-14,w,15,'#976349')
  if(i===1){
   box(-a+7,-h,w-14,h-20,'#684338')
   for(let j=0;j<15;j++)box(-a+10+j*15,-h+10,12,80,'#986447','#583935',1)
   for(let j=0;j<3;j++)box(-a+14+76*j,-h+10,68,50,'#446561',ink,2)
   line([-a+15,-h+50,a-15,-h+50],'#261d29',5)
   poly([-a,-33,-a+54,-72,a,-72,a,-33],'#df9e63')
   for(let j=1;j<5;j++)line([-a+13*j,-33-9*j,a,-33-9*j],umber,1)
   box(-a,-36,w,14,'#ecb374')
   for(const x of [-a,-a+61,a-64,a-11]){
    box(x,-h,11,h-16,'#ad623a')
    line([x+3,-h,x+3,-18],'#ffd692',2)
   }
   for(const x of [-a,a-59]){
    for(let j=0;j<4;j++)box(x+j*15,-69,7,36,'#bd7248')
    box(x-4,-77,67,11,'#f3b977')
   }
   for(let k=0;k<3;k++)box(-40-k*7,-21+k*9,80+k*14,12,'#c4814e')
   box(-38,-57,82,9,'#57342a')
   for(const x of [-35,29])box(x,-48,5,9,umber)
   poly([-38,-57,-28,-68,53,-68,43,-57],'#569373')
   for(let j=0;j<6;j++)box(-10+rand()*20,-66+rand()*5,6,4,'#fff9e0','#672c2e',.7)
   for(let x of [-30,36])box(x,-74,8,12,cream,umber,1,2)
  }else if(i===0||i===7){
   if(i===7){
    // Facade Kafe: jendela kaca hangat + meja kecil luar + papan cangkir
    box(-a+12,-104,w-24,66,'#fff4cf',ink,2,6)
    for(let j=0;j<2;j++){
     box(-a+18+j*96,-98,86,54,'#f8d89c',ink,1.5,4)
     line([-a+28+j*96,-54,-a+52+j*96,-88],'#fffdf5aa',2.4)
    }
    box(-a+6,-58,w-12,44,'#6e4532')
    for(let j=0;j<10;j++)line([-a+16+j*19,-18,-a+16+j*19,-54],'#4a2c1e',1.2)
    box(-a,-63,w,11,'#d9a566')
    for(let j=0;j<3;j++){
     oval(-56+j*32,-73,7,6,cream,ink,1.2)
     oval(-56+j*32,-76,6,2.5,'#6b3d28',null)
    }
   }else{
    box(-a+11,-107,w-22,68,'#604038')
    for(let r=0;r<2;r++)for(let j=0;j<14;j++){
     let x=-a+19+j*14,y=-100+25*r
     box(x,y,11,19,choice(['#da533c','#f7b450','#549794','#e0a271']),ink,1,2)
     box(x,y+6,11,7,cream,null)
    }
    box(-a+6,-58,w-12,44,'#559788')
    for(let j=0;j<14;j++)line([-a+14+j*15,-18,-a+14+j*15,-55],'#365a54',1)
    box(-a,-63,w,11,'#cd794d')
   }
   for(let j=0;j<4;j++){
    box(-95+j*27,-86,22,24,['#fcc268','#e29b64','#f3dbb4','#e87448'][j],ink,1.5,5)
    box(-94+j*27,-89,20,6,'#fff4cc',ink,1.3,2)
   }
   for(let j=0;j<11;j++)oval(43+j%5*11,-68-7*Math.floor(j/5),7,6,choice(flowers),umber,1)
  }else{
   const frame=i===2?'#855044':'#23696c'
   for(const x of [-a+14,a-68]){
    box(x,-104,54,74,frame)
    for(let j=0;j<2;j++){
     box(x+5+j*24,-99,20,64,i===2?'#ffd378':'#81c4c0',ink,1.5)
     line([x+11+j*24,-55,x+19+j*24,-80],cream,2)
    }
    box(x-5,-32,64,8,'#de9258')
   }
   if(i>=4)for(const c of [-1,1]){
    put(c*(a-41),-65,()=>{
     if(i===4){
      poly([-8,-18,-22,-10,-15,1,-11,-2,-11,16,11,16,11,-2,15,1,22,-10,8,-18,0,-10],c<0?'#f99c79':'#c390ed')
      line([-9,7,9,7],cream,3)
     }else{
      box(-14,-10,28,25,'#e89961',ink,2,5);box(-20,0,40,17,'#fab665',ink,2,5)
      box(-14,17,5,6,umber);box(9,17,5,6,umber)
     }
    })
   }
   box(-32,-107,64,95,frame)
   for(let j=0;j<2;j++)box(-27+j*29,-101,25,84,i===2?'#699984':'#aed4c9')
   oval(8,-55,3,3,'#ffcd67')
   box(-43,-11,86,13,'#ebae72')
  }
  // Bent clay tiles and hand-painted ridge caps.
  const e=-h+9,b=-a-18,t=a+18
  if(i!==3){
   const roof=['#c55639','#ab4e37','#bd5937','#20746b','#a6496e','#327669','#bd5937','#6e4532'][i]
   poly([b,e,t,e,t-38,e-121,b+38,e-121],roof)
   ctx.save()
   poly([b,e,t,e,t-38,e-121,b+38,e-121],ctx.createPattern(tiles[3],'repeat'))
   ctx.clip()
   ctx.globalAlpha=.34
   box(b,e-121,t-b,122,friend?'#185967':roof,0,null)
   ctx.restore()
   box(b+32,e-126,w-28,11,'#cf7048',ink,2.5,4)
  }else{
   poly([b,e,t,e,t-27,e-92,b+27,e-92],'#edb883')
   for(let j=0;j<8;j++)line([b+15+j*30,e,b+35+j*25,e-92],umber,1)
   box(b,e-29,t-b,44,'#23696c')
   box(b,e-3,t-b,11,'#f0a13e')
   box(b,e+7,t-b,8,'#de533d')
  }
  box(b,e,t-b,12,'#8e4e37')
  if(i===0||i===7){
   for(let j=0;j<14;j++){
    const x=b+(t-b)*j/14,c=j%2?cream:(i===7?'#5c8d7a':'#ec5540')
    poly([x,e+5,x+19,e+5,x+19,e+32,x,e+32],c,ink,1.2)
    box(x,e+31,19,11,c,ink,1.3,5)
   }
  }
  const sw=[142,172,168,177,168,176,168,142][i],sy=e-(i===3?18:40)
  box(-sw/2+3,sy+6,sw,41,'#402923',ink,2,7)
  box(-sw/2,sy,sw,41,cream,ink,2.8,6)
  box(-sw/2+4,sy+4,sw-8,33,['#8a4730','#265c51','#964b3a','#23696c','#934360','#315b51','#964b3a','#5a3929'][i],null,0,4)
  text(title,0,sy+21,i===2?23:25)
  for(let x of [-sw/2+9,sw/2-9])oval(x,sy+21,2,2,'#ffc671',null)
  if(i===1){
   line([-a,e+19,0,e+42,a,e+19],ink,1.7)
   for(let k=-4;k<=4;k++){
    const px=k*21,py=e+44-Math.abs(k)*4
    box(px-2,py-3,4,8,ink,ink,1)
    oval(px,py+6,5,7,k%2?'#ff973b':'#ffe68c',ink,1.4)
    oval(px-1,py+6,3,4,'#fffac1',null)
   }
  }
  if(i===1||i===2)for(let x of [-a+24,a-23]){
   line([x,e+12,x,e+32])
   box(x-8,e+20,16,25,'#ffcf6e',ink,1.7,7)
   line([x-6,e+34,x+6,e+34],umber,1)
   line([x,e+44,x,e+51],ink,2)
  }
  planter(-a+10,3);planter(a-10,4)
  ctx.restore()
 }

 // Static scenery is painted only once. The projected y at each footprint controls occlusion.
 const plots=[[-940,-716],[-670,-716],[353,-718],[642,-718],[730,618]]
 const inPlot=(x,y,r=0)=>plots.some(([u,v])=>x>=u-r&&x<=u+197+r&&y>=v-r&&y<=v+135+r)
 const stream=y=>-296-.83*(y-200)-.0014*(y-200)**2
 const roads=[
  [-1410,40,1400,40],[-1400,-325,1400,-325],
  [-1390,550,1390,550],[10,-325,10,550],
  [-1050,-790,-1050,550],[1030,-325,1030,830],
  [355,40,355,550],[-555,40,-555,180,-296,180,-30,180],
  [-731,40,-731,260,-1050,260],[764,-325,1010,-325]
 ]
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
  for(let j=0;j<1800;j++){
   let x=rand()*2900-1450,y=rand()*1900-950
   oval(x,y,rand()*54+10,rand()*20+4,choice(['#bed47480','#80a95955','#dfdb7d50']),null)
  }
  for(let j=0;j<3400;j++){
   let x=rand()*2500-1250,y=rand()*1600-800
   line([x-4,y-3,x,y,x+4,y-5],choice(['#77954c','#e7df88']),1.6)
  }
  // Two lanes intersect under the central courtyard.
  for(const [color,width] of [['#8e9453',150],['#ffda99',144],['#d4a76b',131],[ctx.createPattern(tiles[1],'repeat'),127]]){
   for(const r of roads)line(r,color,width)
   oval(0,0,143+width*.5,58+width*.5,color,null)
  }
  for(let j=0;j<1400;j++){
   const x=rand()*2100-1050,y=rand()*1220-610
   oval(x,y,rand()*9+1,rand()*3+.5,choice(['#fbdf9c60','#87663220']),null)
  }
  for(const [i,b] of sites.entries()){
   put(b.x,b.y,()=>{
    
    poly([-b.w/2-35,-85,b.w/2+40,-85,b.w/2+40,27,-b.w/2-35,27],'#dac193','#887d51',1.7)
    for(let k=-3;k<4;k++)line([k*45,-75,k*45,27],'#a48662',1.2)
    line([-b.w/2-35,14,b.w/2+40,14],'#a48662',1)
    for(let k=0;k<7;k++){
     const y=40+k*16,x=Math.sin(k)*8
     if(i===2)break
     oval(x,y,30+rand()*13,7.3,'#dfbc92','#976f53',1)
     line([x-23,y-3,x-14,y-4,x+12,y-4],'#fff1c6',1.5)
    }
    if(i===2)for(let k=0;k<5;k++)oval(-135-k*14,30+k*11,21,7,'#ebc996','#a5835b',1)
    poly([-b.w/2,8,b.w/2+20,8,b.w/2+95,-28,b.w/2+29,-153,-b.w/2,-160],'#66463845',null)
   })
  }
  // Rice paddies and fruit plots on the outer walking loop.
  for(const [a,b] of plots){
   box(a,b,197,135,'#e7b36f','#967045',2,14)
   for(let k=0;k<4;k++){
    box(a+9,b+9+k*30,178,24,k%2?'#98ad56':'#8eb973','#657d46',1,8)
    for(let j=0;j<8;j++)tuft(a+21+j*22,b+26+k*30,.7)
   }
  }
  const water=[]
  for(let y=-5;y<=950;y+=5)water.push(stream(y),y)
  for(const [w,c] of [[124,'#906a47'],[117,'#dfa76d'],[106,'#875640'],[99,'#438477'],[87,'#6db8ac']])line(water,c,w)
  for(let j=0;j<175;j++){
   const y=rand()*920,x=stream(y)+rand()*66-33
   line([x-7,y,x+rand()*15,y-2],choice(['#9dd7bb','#3f9c93','#f7e5a5']),1.5)
  }
  for(let y=16;y<690;y+=33){
   if(Math.abs(y-178)<64)continue
   for(let side of [-1,1]){
    let x=stream(y)+side*73*Math.sqrt(1+(.83+.0028*(y-200))**2)
    oval(x,y,12,8,'#b5aa7b','#6e684f',1.5);tuft(x+7,y-2,.7)
   }
  }
  put(stream(180),180,()=>{
   for(let i=-8;i<8;i++){
    box(18*i,-49,18,98,i%2?'#c38b57':'#da9961','#5b4032',1.5)
    for(const y of [-39,39])oval(18*i+9,y,2,2,ink,null)
    line([18*i+5,-28,18*i+3,12,18*i+4,28],umber,1.2)
   }
  })
  for(let k=0;k<95;k++){
   const x=rand()*1700-850,y=rand()*1120-560
   if(inPlot(x,y,40)||onRoad(x,y,95))continue
   if(Math.abs(y-x*.4)<90||Math.abs(y+x*.32)<95||Math.abs(x)<110||y>0&&Math.abs(x-stream(y))<140)continue
   garden(x,y)
  }
  for(let k=0;k<9;k++){
   garden(-515+k*24,-112+k*2);garden(306+k*27,-95-k*5)
  }
  for(let j=0;j<8;j++){
   const x=-229+j*12,y=-41-Math.sin(j*.48)*7
   oval(x,y,12,7,'#b9aa83','#725c46',1.2)
   if(j%2)tuft(x,y-2,.8)
  }
  for(let j=0;j<5;j++){
   const x=-216+rand()*34,y=5+rand()*42
   oval(x,y,9,5,'#82ac67','#3e694e',1.2)
   if(j%2)oval(x-2,y-3,5,4,'#ffb6a8','#a86652',1)
  }
 }),1)
 sites.forEach((b,i)=>{
  sprite(b.x,b.y,500,425,()=>shop(i,b),b.y+7,1.65)
  blocks.push((x,y)=>{
   const u=x-b.x,v=y-b.y
   return v<7&&v>-127&&Math.abs(u)<b.w/2+13
  })
  objects.push({x:b.x,z:b.y+1200,draw(t){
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
  [268,-141,0,.88],[567,-177,1],[641,15,0,.88],[-506,267,1],[-981,106],
  [739,179],[845,487,1],[153,390,0,.78],[234,364,0,.57],[-90,363,1],
  [-587,381],[-49,-391],[-569,-366,1],[560,-376],[-661,14,0,.76]
 ])tree(x,y,p,s)
 for(const [u,v] of [[-1144,-210],[-806,-618],[-315,-329],[1120,97],[-1068,326]]){
  for(let k=0;k<4;k++)tree(u+75*(k%2),v+90*Math.floor(k/2),k===3,.69)
 }
 for(let j=0;j<21;j++){
  tree(-1110+j*109,-768-rand()*97,j%3===0,.95)
  tree(-1120+j*111,804+rand()*95,j%4===0,1.12)
 }
 for(let i=0;i<10;i++)for(const d of [-1,1])tree(d*(1265+rand()*90),-567+i*133,i%3===0,.85)
 for(const y of [132,228])sprite(stream(180),y,320,150,()=>{
  for(let x=-138;x<=138;x+=46){
   box(x-4,-46,8,48,'#ad6239')
   box(x-6,-50,12,8,'#ffd084')
  }
  for(const v of [-40,-20])box(-143,v,286,7,'#df9d58')
 })
 for(const [a,b] of plots){
  sprite(a+98,b,240,148,()=>{
   for(const y of [-12,-28])box(-99,y,198,6,'#b77a51',ink,1.6)
   for(let i=-4;i<=4;i++){
    const x=i*23
    poly([x-6,0,x-6,-34,x,-40,x+6,-34,x+6,0],'#f9d296','#674331',1.5)
    oval(x,-25,1.6,1.6,umber,null)
   }
  })
 }
 // Bicycles, an outdoor table, a string of laundry and roadside food cart.
 function bicycle(x,y,d){
  blocks.push((u,v)=>Math.abs(u-x)<54&&Math.abs(v-y)<17)
  sprite(x,y,130,160,()=>{
   ctx.transform(d,.16,0,1,0,0)
   for(const x of [-30,30]){
    oval(x,-21,21,21,null,ink,4)
    for(let i=0;i<12;i++)line([x,-21,x+Math.cos(i*pi/6)*19,-21+Math.sin(i*pi/6)*19],umber,.9)
   }
   let frame=[-30,-21,-17,-41,-6,-21,-30,-21,19,-43,-6,-21,19,-43,30,-21]
   line(frame,ink,4);line(frame,'#d2513c',2)
   line([-19,-45,-14,-36],ink,3);line([-26,-46,-11,-46],ink,5)
   line([21,-42,14,-55,25,-55],ink,3)
   box(24,-53,17,13,'#e7a856',ink,1.2,2)
  })
 }
 bicycle(-206,-73,-1);bicycle(913,-123,1)
 function stool(x,y){
  for(let d of [-1,1])box(x+10*d-2,y-23,4,23,umber)
  oval(x,y-24,16,9,'#c98855')
 }
 function tea(x,y){
  sprite(x,y,210,190,()=>{
   stool(-58,-22);stool(62,4)
   box(-6,-48,12,56,umber);oval(0,5,22,8,umber)
   oval(0,-37,52,26,'#ae6749');oval(0,-43,52,26,'#eeb469')
   for(let x of [-29,29]){
    oval(x,-45,12,7,cream)
    box(x-6,-56,12,12,cream,ink,1,3);oval(x,-56,6,3,'#704337')
   }
   oval(0,-36,13,6,cream);oval(0,-40,9,6,'#ef9251',umber,1)
  })
  blocks.push((u,v)=>dist((u-x)*.64,v-y)<48)
 }
 tea(-901,157);tea(-540,298);tea(843,-70);tea(-907,-457)
 function lights(x,y,toX,toY,n){
  blocks.push((u,v)=>Math.min(dist(u-x,v-y),dist(u-toX,v-toY))<16)
  const dx=toX-x,dy=toY-y
  const coord=i=>[x+dx*i,y+dy*i-138+Math.sin(i*pi)*52]
  objects.push({x:0,z:Math.min(y,toY),draw(t){
   for(const [a,b] of [[x,y],[toX,toY]]){
    box(a-4,b-149,8,150,'#82513a');tuft(a,b,.8)
   }
   line(Array.from({length:31},(_,j)=>coord(j/30)).flat(),ink,2)
   for(let k=1;k<n;k++){
    const [u,v]=coord(k/n)
    box(u-2,v,4,8,ink);oval(u,v+12,7,9,'#ffdf77',ink,1.6)
    oval(u-1,v+12,5,7,cream,null)
    oval(u,v+12,12+Math.sin(k+t/500)*3,14,'#ffdd682a',null)
   }
  }})
 }
 lights(-587,339,-330,409,8);lights(175,-170,283,-85,5)
 lights(-278,-70,-145,-112,6)
 function silks(x,y){
  blocks.push((u,v)=>Math.abs(u-x)<165&&Math.abs(v-y)<16)
  sprite(x,y,365,220,()=>{
   for(let d of [-1,1])box(d*155,-139,7,139,umber)
   line([-154,-129,0,-109,157,-129],ink,2)
   for(let i=0;i<6;i++){
    const x=-135+i*48,y=-107-Math.abs(x*.13)
    box(x,y,39,62,['#ffbd66','#fff3bf','#a4c7b9','#ffe098','#cf6654','#f6dabc'][i],ink,1.8,2)
    for(let j=0;j<2;j++)box(x+7+j*20,y-4,4,11,umber,ink,1)
    line([x+2,y+52,x+37,y+52],cream,3)
   }
  })
 }
 silks(490,676)
 const harvest=[[-368,-151],[-536,-151],[462,196],[749,211],[-886,-178],[222,-170]]
 harvest.forEach(([u,v],k)=>{
  tree(u,v,false,.87,true)
  objects.push({x:u,z:v+.2,draw(t){
   if(!fruitReady(k))return
   put(u,v-96+Math.sin(t*.003+k)*4,()=>{
    oval(0,0,22,22,cream,ink,2)
    paint(ctx,2,-18,-18,36,36)
    text('+',17,-15,20,ink)
   })
  }})
 })
 const lanterns=[[-113,-61],[237,-53],[492,297],[-584,-70],[-600,-208],[578,-183],[142,412]]
 for(const [u,v] of lanterns){
  objects.push({x:u,z:v,draw(t){put(u,v,()=>{
   box(-4,-104,8,104,'#62423c')
   box(-11,-122,22,26,'#ffdc82',ink,2,4)
   poly([-18,-122,0,-139,18,-122],'#345957')
   oval(0,-109,24+Math.sin(t*.003)*4,24,'#ffde712e',null)
   tuft(0,0)
  })}})
  blocks.push((x,y)=>dist(x-u,y-v)<12)
 }
 const mod=(n,m)=>((n%m)+m)%m
 const comicBubble=(msg,cx,cy)=>{
  const w=Math.max(64,Math.min(196,msg.length*5.8+18)),h=22
  put(cx,cy,()=>{
   box(-w/2,-h/2+2,w,h,'rgba(45,25,18,.15)',null,0,10)
   box(-w/2,-h/2,w,h,'#fffef8',ink,1.3,10)
   poly([-5,h/2-1,5,h/2-1,0,h/2+5],'#fffef8',null)
   line([-5,h/2-0.5,0,h/2+5,5,h/2-0.5],ink,1.3)
   text(msg,0,0,10.5,ink)
  })
 }
 const allCats=[]
 const hasListener=(px,pz,self)=>
  dist(x-px,y-pz)<155||
  neighbours.some(n=>n!==self&&n.inside==null&&dist(n.x-px,n.z-pz)<155)||
  allCats.some(c=>c!==self&&dist(c.x-px,c.z-pz)<155)
 const neighbours=residents.map((n,i)=>{
  const person={x:0,z:0,draw(t){
   const open=windowFor(n).open
   if(person.inside!=null)return
   drawActor(ctx,{x:person.x,y:person.z,dir:person.dir,moving:true,time:t,scale:1.0,avatar:n.avatar,id:'neighbour'+i})
   put(person.x,person.z-86+Math.sin(t*.003+i)*2,()=>{
    const nw=Math.max(46,n.name.length*6.4+16)
    box(-nw/2,-9,nw,18,open?'#ffd66bee':'#fff9ebdd',ink,1.2,9)
    text(n.name+(open?' !':''),0,0,10.5,ink)
   })
   const chat=hasListener(person.x,person.z,person)?residentChatter(i,t/1000):''
   if(chat)comicBubble(chat,person.x,person.z-114)
  }}
  objects.push(person);return person
 })
 // 4 pairs of lively village cats (8 cats total) that only chat when talking to another cat or the player.
 const pairs=[
  {a:['Cemong',0,-635,55],b:['Milo',2,-575,55],lines:[['Es kopinya mantap ya!','Iya nih, seger banget~'],['Mau remi abis ini?','Ayok, tunggu bentar']]},
  {a:['Poci',1,-70,-22],b:['Bubu',3,-10,-22],lines:[['Tadi kamu hampir Ngebom!','Ssst jangan kenceng-kenceng'],['Awas Joker ngunci lho','Siap, aman kok']]},
  {a:['Kiko',4,410,-195],b:['Neko',0,470,-195],lines:[['Baju baru Oyen lucu ya','Iya, mau nabung juga ah'],['Mampir Griya Kayu yuk','Gaskeun!']]},
  {a:['Taro',2,-190,155],b:['Susu',1,-130,155],walk:[[-190,155],[60,170],[180,95],[-90,75]],lines:[['Sore adem banget ya','Enak buat jalan-jalan~'],['Nanti mampir Kafe yuk','Boleh, aku traktir!']]}
 ]
 pairs.forEach((pr,pi)=>{
  const makeCat=(info,side)=>{
   const [name,av,bx,bz]=info
   const cat={x:bx,z:bz,draw(t){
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
    drawActor(ctx,{x:px,y:pz,dir:d,moving,time:t,scale:.96,avatar:av,id:'vcat'+pi+'_'+side})
    put(px,pz-80,()=>{
     const nw=Math.max(42,name.length*6.2+14)
     box(-nw/2,-9,nw,18,'#fff9ebdd',ink,1.2,9)
     text(name,0,0,10.5,ink)
    })
    const cyc=sec%10
    const talkIdx=mod(Math.floor(sec/10),pr.lines.length)
    const speaking=!moving&&(side?cyc>=5.6&&cyc<9.2:cyc>=1.0&&cyc<4.6)
    if(speaking&&hasListener(px,pz,cat)){
     comicBubble(pr.lines[talkIdx][side],px,pz-108)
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
  if(Math.abs(x-stream(180))<149&&Math.abs(Math.abs(y-180)-48)<13)return true
  if(y>-53&&Math.abs(x-stream(Math.max(0,y)))<75*Math.hypot(1,.83+.0028*(y-200))&&Math.abs(y-180)>35)return true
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
  if(document.querySelector('dialog[open]'))return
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
  drawActor(ctx,{x,y,dir,moving:walk,time:t,avatar,outfit,id:'me',scale:1.02})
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
   for(const p of sites){
    const g=ctx.createRadialGradient(p.x,p.y-22,3,p.x,p.y-22,160)
    g.addColorStop(0,'rgba(255,189,58,'+dark*.55+')');g.addColorStop(1,'rgba(255,185,55,0)')
    oval(p.x,p.y-22,160,160,g,null)
    for(let j=0;j<7;j++)oval(p.x-135+j*47,p.y+24+Math.sin(time*.001+j)*10,2,2,cream,null)
   }
  }
  ctx.restore()
  const a=near(),hint=document.querySelector('#near')
  if(hint){
   const str=a<0?'':a>=20?'Bicara · '+residents[a-20].name:a>=10?'Petik jeruk':'Masuk · '+sites[a].title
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
 return cleanup
}






