import {contact} from './lighting.js'
import {drawFish} from './fishing.js'
import {homeSticker} from './stickers.js'
const ink='#4a302a',ivory='#fff4cf',gold='#ffca5f'
export function brushes(g){
 const draw=(f,s=ink,w=2)=>{if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=w;g.stroke()}}
 const rect=(x,y,w,h,f,rad=3,s=ink,l=2)=>{g.beginPath();g.roundRect(x,y,w,h,rad);draw(f,s,l)}
 const oval=(x,y,w,h,f,s=ink,l=2)=>{g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);draw(f,s,l)}
 const poly=(a,f,s=ink,w=2)=>{g.beginPath();for(let i=0;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);if(f)g.closePath();draw(f,s,w)}
 const line=(a,s=ink,w=2)=>poly(a,null,s,w)
 return {g,rect,oval,poly,line,ink,ivory,gold}
}
// The same pattern is viewed in perspective in the room and flat during play.
export function houseRug(g,color,overhead=false){
 const {poly}=brushes(g)
 const px=overhead?u=>u:project
 g.save()
 let width=227,height=209
 if(overhead){
  const scale=Math.min(g.canvas.width/width,g.canvas.height/height)
  width=g.canvas.width/scale
  height=g.canvas.height/scale
  g.scale(scale,scale)
  g.translate(-230,-247)
 }
 const frame=(d,fill,stroke,w)=>{
  const l=230+d,r=230+width-d,a=247+d,b=247+height-d
  poly([px(l,a),a,px(r,a),a,px(r,b),b,px(l,b),b,px(l,a),a],fill,stroke,w)
 }
 frame(0,color,ink,2.4)
 frame(7,null,ivory,2);frame(15,null,ivory,1)
 const count=Math.floor((width-20)/16)
 for(const y of [258,236+height])for(let i=0;i<count;i++){
  const x=px(230+width/2+(i-(count-1)/2)*16,y)
  poly([x-5,y,x,y-3,x+5,y,x,y+3],ivory,null)
 }
 const y=overhead?247+height/2:352,x=overhead?230+width/2:px(344,y),w=overhead?79:97
 poly([x-w,y,x,y-72,x+w,y,x,y+72,x-w,y],null,'#fff4d070',3)
 g.restore()
}
// Reuse the room drawing at high resolution, including its projected base.
let shelfImg
const previews=new Map()
export function drawTrophyOnShelf(g,id,cx,by,shiny=false){
 const {rect,oval,poly,line}=brushes(g)
 g.save()
 g.translate(cx,by)
 if(id==='ikan-emas'){
  rect(-10,-5,20,5,'#8a4c28',2,ink,1.6)
  rect(-4,-11,8,7,'#f3b844',1,ink,1.5)
  poly([-11,-27,11,-27,8,-12,-8,-12],'#ffd05b',ink,1.7)
  oval(0,-19,6,3.6,'#ff943d',ink,1.2)
  poly([-6,-19,-10,-22,-10,-16],'#ff943d',ink,1.1)
  oval(2.5,-19.8,1.2,1.2,ink,null)
 }else if(id==='mahkota-jawara'){
  rect(-11,-5,22,5,'#73391e',2,ink,1.6)
  rect(-4,-11,8,7,'#e8a832',1,ink,1.5)
  poly([-11,-22,-12,-33,-5,-27,0,-35,5,-27,12,-33,11,-22],'#ffd763',ink,1.7)
  oval(0,-18,10,8,'#ffcf59',ink,1.7)
  oval(-3.5,-19,1.3,1.6,ink,null);oval(3.5,-19,1.3,1.6,ink,null)
  poly([-1.8,-16,1.8,-16,0,-14],ink,null)
  if(shiny){
   const pulse=.55+.45*Math.sin(performance.now()/280)
   g.fillStyle='rgba(255,250,210,'+pulse.toFixed(2)+')'
   for(const [sx,sy] of [[-12,-30],[12,-28],[0,-38]]){
    g.beginPath();g.arc(sx,sy,2.4,0,Math.PI*2);g.fill()
   }
  }
 }else if(id==='laga-sahabat'){
  rect(-10,-5,20,5,'#6b3d24',2,ink,1.6)
  rect(-3.5,-11,7,7,'#b07244',1,ink,1.5)
  poly([-10,-27,10,-27,7,-12,-7,-12],'#c98952',ink,1.7)
  rect(-6,-22,12,6,'#fff1cc',1.5,ink,1.2)
 }else if(id==='kentongan'){
  rect(-11,-5,22,5,'#3d3559',2,ink,1.6)
  oval(0,-8,11,5,'#ffcf60',ink,1.4)
  rect(-5.5,-30,11,22,'#d4954c',4,ink,1.7)
  line([0,-25,0,-13],ink,2)
  rect(-3,-34,6,4,'#8f542c',1.5,ink,1.3)
 }
 g.restore()
}
export function trophyShelf(g,x,y,w,h,shelf=[null,null,null],details={}){
 if(!shelfImg&&typeof Image!=='undefined'){
  shelfImg=new Image()
  shelfImg.src='/rak-piala.webp'
 }
 if(shelfImg?.naturalWidth){
  g.drawImage(shelfImg,x,y,w,h)
 }else{
  const {rect,oval}=brushes(g)
  rect(x+2,y+4,w-4,h-8,'#c8844c',8,ink,2.2)
  rect(x,y+2,w,10,'#e8b36d',4,ink,2)
  rect(x+8,y+18,w/2-12,h-26,'#a9663c',4,ink,1.6)
  rect(x+w/2+4,y+18,w/2-12,h-26,'#a9663c',4,ink,1.6)
  oval(x+w/2,y+11,5,5,'#ffdf9e',ink,1.3)
 }
 const slots=[x+w*.22,x+w*.5,x+w*.78]
 const ledgeY=y+10
 for(let i=0;i<3;i++){
  const id=shelf?.[i]
  if(id)drawTrophyOnShelf(g,id,slots[i],ledgeY,!!details?.[id]?.shiny)
 }
}
export function preview(k){
 if(!previews.has(k)){
  const [x,y,w,h]=[null,[473,60,158,194],[92,49,130,216],[210,43,112,111],[481,252,247,183],[41,235,156,158]][k]
  const c=document.createElement('canvas')
  c.width=320;c.height=256
  const g=c.getContext('2d'),scale=Math.min(c.width/w,c.height/h)
  g.translate(c.width/2,c.height/2);g.scale(scale,scale);g.translate(-x-w/2,-y-h/2)
  g.lineJoin=g.lineCap='round'
  furnish(k,brushes(g))
  previews.set(k,c.toDataURL())
 }
 return '<img class="decorPreview" alt="" src="'+previews.get(k)+'">'
}
// Floor coordinates are measured on the same plane as the carpet.
// Every solid uses its footprint for collision, shadow and draw order.
export const project=(u,v)=>400+(u-400)*(1+(v-204)/650)
export const footprints={
 1:[489,613,207,241],2:[124,207,209,250],
 4:[482,635,333,419],5:[132,211,325,379]
}
export function intersects(k,x,y){
 const b=footprints[k]
 return b&&y>b[2]-10&&y<b[3]+10&&x>project(b[0],y)-14&&x<project(b[1],y)+14
}
export function stickerDraw(g,key,x,y,w,h,pad,fn){
 if(typeof document==='undefined')return false
 if(!stickerCache.has(key)){
  const rw=Math.ceil((w+pad*2)*2),rh=Math.ceil((h+pad*2)*2)
  const raw=document.createElement('canvas')
  raw.width=rw;raw.height=rh
  const rg=raw.getContext('2d')
  rg.lineCap=rg.lineJoin='round'
  rg.setTransform(2,0,0,2,pad*2,pad*2)
  fn(brushes(rg))
  stickerCache.set(key,raw)
 }
 g.drawImage(stickerCache.get(key),x-pad,y-pad,w+pad*2,h+pad*2)
 return true
}
const stickerCache=new Map()
export function furnish(k,{g,rect,line,poly,oval,ink,ivory,gold,tv=false,feedUntil=0,fish=[]}){
 if(footprints[k]){
  const [l,r,,y]=footprints[k],x=project((l+r)/2,y),w=project(r,y)-project(l,y)
  contact(g,x+14,y+3,w*.77,14,.65)
 }
 if(k===2&&homeSticker(g,4,99,88,116,164))return
 if(k===4&&homeSticker(g,3,490,275,218,148))return
 const P=(u,v,z=0)=>[project(u,v),v-z]
 const face=(a,b,c,d,color,stroke=ink,w=1.9)=>poly([...a,...b,...c,...d],color,stroke,w)
 function top(l,r,a,b,z,color,stroke=ink){
  face(P(l,a,z),P(r,a,z),P(r,b,z),P(l,b,z),color,stroke)
 }
 function solid(l,r,a,b,z,h,front,cap,side){
  const x=project(l,b),w=project(r,b)-x
  if(r<400)face(P(r,a,z),P(r,b,z),P(r,b,z+h),P(r,a,z+h),side)
  if(l>400)face(P(l,a,z),P(l,b,z),P(l,b,z+h),P(l,a,z+h),side)
  rect(x,b-z-h,w,h,front,2)
  top(l,r,a,b,z+h,cap)
 }
 function shade(y,h,...colors){
  const grad=g.createLinearGradient(0,y,0,y+h)
  colors.forEach((v,i)=>grad.addColorStop(i/(colors.length-1),v))
  return grad
 }
 function cat(x,y,size,coat){
  g.save();g.translate(x,y);g.scale(size,size)
  poly([-12,-3,-12,-14,-5,-9,5,-9,12,-14,12,-3],coat,null)
  oval(0,0,12,10,coat,null)
  for(const d of [-1,1]){
   oval(5*d,-1,1.5,2,ink,null)
   oval(3*d,4,3.5,2.8,ivory,null)
  }
  poly([-2,2,2,2,0,4],ink,null)
  g.restore()
 }
 if(k===3){
  // Wall print, hung from a brass pin.
  line([224,78,266,52,308,78],ink,1.6)
  oval(266,52,3,3,gold)
  rect(218,76,96,73,'#93542f')
  rect(223,81,86,63,ivory)
  rect(228,86,76,53,shade(86,53,'#18516b','#ef8861','#ffce75'),1)
  oval(266,109,18,18,'#ffda6e',null)
  for(const [x,y] of [[234,97],[244,105],[297,92],[289,101]])oval(x,y,1,1,ivory,null)
  poly([229,136,249,113,266,122,284,113,303,136], '#b44539',null)
  cat(266,113,1.05,'#d86b30')
  poly([255,99,253,90,261,95,266,88,271,95,279,90,276,99],gold,ink,1.3)
  rect(231,124,70,12,'#17444c',2,ink,1)
  g.save();g.font='900 9px Nunito';g.fillStyle=ivory;g.textAlign='center';g.textBaseline='middle';g.fillText('JUARA CEKI',266,130);g.restore()
  return
 }
 const [l,r,a,b]=footprints[k]
 const x=project(l,b),w=project(r,b)-x
 top(l-4,r+4,a,b+6,0,'#4e29182b',null)
 top(l,r,a,b+2,0,'#4023194d',null)
 if(k===2){
  solid(l,r,a,b,4,145,'#8dc5a4','#daf1ca','#579888')
  for(const d of [6,w-14])rect(x+d,b-6,8,6,ink,1)
  for(const [z,h] of [[5,94],[101,47]]){
   rect(x,b-z-h,w,h,shade(b-z-h,h,'#caf4d7','#8ed2bd','#5ea59b'),6)
   line([x+5,b-z-7,x+5,b-z-h+8,x+w-7,b-z-h+8],'#d6ecc3',2)
   rect(x+w-16,b-z-h+12,7,23,'#ebdbad',3)
  }
  cat(x+21,b-124,.8,'#faad53')
  for(let i=0;i<3;i++)line([x+36,b-128+i*4,x+54-i*4,b-128+i*4],'#387869',1.8)
  for(let j=0;j<3;j++)line([x+15,b-19-j*4,x+46,b-19-j*4],'#387869',1.6)
  rect(x+12,b-85,35,38,'#ffedbe',2,ink,1)
  for(let i=0;i<3;i++)line([x+18,b-71+i*7,x+40-i*4,b-71+i*7],'#b98450',1.6)
  oval(x+29,b-84,5,5,'#e66944')
  return
 }
 if(k===4){
  // Upholstered loveseat: the front feet and rear feet meet the four
  // projected floor corners. The seat widens towards the front.
  const left=x,right=x+w,mid=(left+right)/2
  const backL=project(l,a),backR=project(r,a)
  oval(mid,b-5,w*.49,11,'#52241740',null)
  for(const u of [left+14,right-26]){
   poly([u-2,b-24,u+14,b-24,u+10,b,u,b],'#914933')
   line([u+3,b-16,u+4,b-4],'#d09256',2)
  }
  rect(backL,a-64,backR-backL,98,'#ad5132',23)
  rect(backL+4,a-69,backR-backL-8,91,'#e09241',22)
  const half=(backR-backL-18)/2
  for(let i=0;i<2;i++){
   const u=backL+9+i*half
   rect(u,a-62,half,74,shade(a-62,74,'#ffcc7c','#e99a43','#af5732'),16,'#9d4f30',2)
   rect(u+5,a-57,half-10,63,null,13,'#ffcf79',1.6)
   for(const dx of [-7,7])line([u+half/2+dx,a-37,u+half/2-dx,a-24],'#cd793e',1.6)
   oval(u+half/2,a-30,3.2,3.2,'#bd642d','#874329',1)
  }
  // Continuous upholstery underneath the seat cushions.
  poly([backL,a+6,backR,a+6,right,b-49,left,b-49],'#b65b35')
  rect(left+5,b-54,w-10,38,'#b65b35',13)
  rect(left+10,b-47,w-20,25,'#de8741',9,'#984727',1.6)
  line([left+22,b-28,right-22,b-28],'#edaa59',2)
  for(let i=0;i<2;i++){
   const start=left+19+i*(w-38)/2
   rect(start,b-80,(w-38)/2,43,'#c06a3b',12)
   rect(start,b-85,(w-38)/2,39,shade(b-85,39,'#cb763e','#ffc46c','#ffda8e'),12)
   line([start+8,b-54,start+(w-38)/2-9,b-54],'#ffe2a1',2.5)
  }
  for(const side of [0,1]){
   const u=side?right-18:left+15
   const v=side?backR-10:backL+10
   poly([v-14,a-8,v+14,a-8,u+16,b-49,u-16,b-49],'#db803c')
   rect(u-16,b-78,32,56,'#e39047',13)
   oval(u,b-68,18,14,'#ffbe67')
   line([u-9,b-71,u,b-75,u+8,b-72],'#ffe39b',2)
  }
  g.save();g.translate(backR-40,a+5);g.rotate(.18)
  rect(-21,-22,42,44,'#a94035',9)
  rect(-17,-18,34,36,null,6,'#ffd495',1.6)
  cat(0,2,1,'#ffcb71');g.restore()
  g.save();g.translate(backL+42,a+5);g.rotate(-.22)
  rect(-22,-23,44,46,'#367a70',9)
  rect(-18,-19,36,38,null,7,'#f5da95',1.5)
  for(let i=0;i<6;i++){g.rotate(Math.PI/3);oval(0,-7,3,7,ivory,null)}
  oval(0,0,4,4,gold,ink,1);g.restore()
  // Woven throw folded over the right arm.
  const u=right-22
  poly([backR-17,a-12,backR+5,a-12,u+11,b-72,u+11,b-31,u-12,b-31,u-12,b-72],'#367a70',ink,1.5)
  for(let i=0;i<5;i++)line([u-10+i*4.8,b-31,u-10+i*4.8,b-26],ivory,2)
  for(const j of [39,55,71])line([u-11,b-j,u-6,b-j-5,u,b-j,u+6,b-j-5,u+10,b-j],gold,2)
  return
 }
 // Drawer units & appliances share the flat brown-outlined  sticker style.
 const mid=project((l+r)/2,b-10),base=b-52
 const drawStand=(b,key,sw)=>{
  b.rect(4,12,sw,38,'#c88450',8,ink,2.2)
  b.rect(4,6,sw,10,'#e8b36d',5,ink,2)
  b.rect(10,19,sw/2-9,23,'#a9663c',4,ink,1.6)
  b.rect(sw/2+5,19,sw/2-9,23,'#a9663c',4,ink,1.6)
  b.oval(sw/2-8,31,3.2,3.2,gold,ink,1.3)
  b.oval(sw/2+12,31,3.2,3.2,gold,ink,1.3)
  b.rect(10,50,8,7,'#6e3e29',2,ink,1.5)
  b.rect(sw-10,50,8,7,'#6e3e29',2,ink,1.5)
 }
 if(k===1){
  const sw=Math.round(w)
  stickerDraw(g,'tvStand:'+sw,x-4,b-54,sw+8,60,3.5,b2=>drawStand(b2,1,sw))
  stickerDraw(g,'tvBody',mid-57,base-121,114,130,3.5,b2=>{
   b2.line([32,4,57,28,79,2],ink,2.8)
   b2.rect(14,107,8,21,'#653824',2,ink,1.6)
   b2.rect(92,107,8,21,'#653824',2,ink,1.6)
   b2.rect(3,27,108,84,'#c9854c',10,ink,2.4)
   b2.rect(9,33,96,72,'#6b4235',7,ink,1.8)
   for(const v of [48,66])b2.oval(94,v,6,6,'#e4a85d',ink,1.6)
   for(let j=0;j<4;j++)b2.line([89,82+j*4,100,82+j*4],gold,1.5)
  })
  rect(mid-44,base-85,71,67,tv?'#235467':'#293540',12,ink,1.8)
  if(tv){
   g.save();g.clip()
   oval(mid-10+Math.sin(performance.now()/1700)*22,base-60,10,10,'#ffd47a',null)
   for(const [dx,h,tone] of [[-8,25,'#45877d'],[16,18,'#20545b'],[-35,14,'#25616b']])oval(mid+dx,base-18,38,h,tone,null)
   g.restore()
  }
  line([mid-36,base-66,mid-36,base-74,mid-30,base-78,mid-6,base-78],'#b5cbb0',2.8)
 }else{
  const sw=Math.round(w)
  stickerDraw(g,'aquaStand:'+sw,x-4,b-54,sw+8,60,3.5,b2=>drawStand(b2,5,sw))
  aquarium(mid,base,{g,rect,oval,poly,line,ink,ivory,feedUntil,fish})
 }
}
export function aquarium(mid,base,{g,rect,oval,poly,line,ink,ivory,feedUntil=0,fish=[]}){
  const remaining=Math.max(0,feedUntil-performance.now()),feeding=Math.sin(Math.PI*remaining/4100)
  rect(mid-46,base-78,92,78,'#6ec4c7',6,ink,2.8)
  rect(mid-46,base-78,92,10,'#4f7668',4,ink,2.5)
  rect(mid-46,base-9,92,9,'#7d503a',4,ink,2.5)
  line([mid-42,base-62,mid-20,base-64,mid+2,base-61,mid+24,base-64,mid+42,base-62],'#c4fff6',2)
  for(let i=0;i<5;i++)oval(mid+28+Math.sin(i*2)*4,base-16-(i*9+performance.now()/105)%44,2,2,null,'#d9faf7',1.1)
  for(let j=0;j<6;j++)oval(mid-35+j*14,base-13,7,4,j%2?'#d9b179':'#edd191',ink,1.2)
  for(let j=0;j<4;j++)oval(mid-34+j*5,base-25,4,11+j*3,'#5fa368',ink,1.2)
  if(remaining>1350)for(let j=0;j<4;j++)oval(mid-11+j*7,base-65+(4100-remaining)/120+j,1.6,1.6,gold,ink,.6)
  for(const [i,id] of fish.slice(0,2).entries()){
   const [dx,z]=i?[17,31]:[-15,51]
   const phase=performance.now()/(dx<0?1390:1760)+dx,d=Math.sign(Math.cos(phase))||1
   const u=mid+26*Math.sin(phase)*(1-feeding)+dx*feeding,v=base-z+3*Math.sin(phase*3)-(52-z)*feeding
   drawFish(g,id,u,v,31,d)
   oval(u+16*d,v-7,2,2,null,ivory,1)
  }
  line([mid+38,base-60,mid+38,base-18],'#e8fff2',2)
}
