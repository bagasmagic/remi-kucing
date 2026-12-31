import {texture} from './materials.js'
const villageLoaded=[]
// Mask only enclosed gaps in the original atlas coordinates. Cream paint
// elsewhere (cups, shirts, signs) must stay opaque.
const gaps={
 'shops.webp':[[127,375,208,406],[1092,558,1181,597,[1137,615,43]],[79,951,346,978],[79,978,113,990],[315,978,346,990],[340,1045,349,1090],[941,174,985,203]],
 'home.webp':[[138,182,288,216],[138,288,278,317]]
}
function maskGaps(img,regions){
 const layer=document.createElement('canvas')
 layer.width=img.width
 layer.height=img.height
 const g=layer.getContext('2d',{willReadFrequently:true})
 g.drawImage(img,0,0)
 const pixels=g.getImageData(0,0,img.width,img.height),d=pixels.data
 const stride=img.width*4,original=d.slice()
 for(let y=1;y<img.height-1;y++)for(let x=1;x<img.width-1;x++){
  const i=y*stride+x*4
  if(!d[i+3])continue
  // Both sheets have dark outlines. Remove light matte along exposed edges.
  const edge=!original[i-1]||!original[i+7]||!original[i-stride+3]||!original[i+stride+3]
  if(d[i+3]<20||(edge&&d[i+1]>110))d[i+3]=0
 }
 for(const [left,top,right,bottom,disc] of regions){
  for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
   if(disc&&Math.hypot(x-disc[0],y-disc[1])<disc[2])continue
   const i=y*stride+x*4
   if(d[i]-d[i+1]>32)continue
   d[i+3]*=Math.max(0,Math.min(1,(180-d[i+1])/115))
  }
 }
 g.putImageData(pixels,0,0)
 return layer
}
function atlas(src,n,crops,eager=false){
 let img,source
 function load(){
  img=new Image()
  img.decoding='async'
  img.src=src
  const ready=img.decode?img.decode():!('onload' in img)?Promise.resolve():new Promise((resolve,reject)=>{
   img.onload=resolve;img.onerror=reject
  })
  return ready.then(()=>{
   source=gaps[src]?maskGaps(img,gaps[src]):img
  }).catch(()=>{if(img.naturalWidth)source=img})
 }
 if(eager)villageLoaded.push(load())
 return (ctx,i,x,y,w,h)=>{
  if(!img)load()
  if(!source)return false
  if(crops){ctx.drawImage(source,...crops[i],x,y,w,h);return true}
  const size=img.width/n
  ctx.drawImage(img,Math.round(i%n*size),Math.round(Math.floor(i/n)*size),Math.floor(size),Math.floor(size),x,y,w,h)
  return true
 }
}
const snackShelf=atlas('etalase.webp',1,[[0,0,512,384]])
const snackIcon=atlas('jajanan.webp',2)
export function snackCounter(g,x,y){
 // The four trays mirror the order grid. Every serving uses the same sprite as the menu.
 snackShelf(g,0,x-108,y-162,216,162)
 for(let i=0;i<4;i++){
  const cx=x+(i%2?37:-37),cy=y-(i<2?119:79)
  for(const offset of [-19,0,19])snackIcon(g,i,cx+offset-14,cy-14,28,28)
 }
}
export const good=atlas('goods.webp',4)
export const shopSticker=atlas('shops.webp',3,[
 [15,53,391,393],[420,55,392,387],[826,86,412,361],
 [9,553,400,280],[421,473,389,359],[816,494,426,338],
 [11,896,397,325],[436,868,362,359],[859,874,345,351]
])
export const homeSticker=atlas('home.webp',3,[
 [94,59,256,354],[439,85,375,330],[887,121,295,272],
 [5,507,436,300],[475,434,297,398],[828,495,410,307],
 [69,841,295,389],[376,905,454,307],[832,906,404,271]
],true)
export const natureSticker=atlas('nature.webp',3,[
 [42,46,281,297],[376,100,272,217],[709,103,272,214],
 [42,431,271,215],[365,476,294,144],[735,402,217,257],
 [35,741,310,236],[441,713,146,267],[699,757,287,212]
],true)
export const wallSticker=atlas('shop-walls.webp',3,[
 [80,59,407,444],[543,80,450,409],[1064,52,393,458],
 [61,553,440,440],[559,570,418,378],[1056,550,409,439]
])
const buildingA=atlas('buildings-a.webp',2,[
 [54,82,424,396],[541,83,437,402],
 [44,601,445,360],[546,613,427,333]
],true)
const buildingB=atlas('buildings-b.webp',3,[
 [50,84,341,301],[444,84,360,301],[853,97,349,294],
 [57,463,330,318],[450,451,334,327],[854,531,345,209]
],true)
export const bridgeSticker=(ctx,x,y,w,h)=>buildingB(ctx,5,x,y,w,h)

const chair=atlas('chair.webp',1)
// The origin is the cushion under the cat's paws. Mirror the whole chair about it.
export function cafeChair(ctx,{x,y,dir}){
 ctx.save()
 ctx.translate(x,y)
 ctx.scale(dir===0?1:-1,1)
 chair(ctx,0,-51,-49,87,96)
 ctx.restore()
}

export const residentSticker=atlas('residents.webp',2)
export const stickersReady=Promise.all(villageLoaded)
await stickersReady

// Both views use the same woven border, projected onto the floor plane.
export function rondaRug(ctx,cx,top,bottom,back,front){
 const point=(x,t)=>[cx+x*(back+(front-back)*t),top+t*(bottom-top)]
 function shape(points,color){
  ctx.beginPath()
  for(const p of points)ctx.lineTo(...point(...p))
  ctx.closePath();ctx.fillStyle=color;ctx.fill()
 }
 // For flat play surfaces, extend the border instead of stretching each diamond.
 const flat=front===back
 const unit=Math.min(front*2,bottom-top)
 const sx=flat?unit/(front*2):1,sy=flat?unit/(bottom-top):1
 for(const [d,color] of [[0,'#572c27'],[.012,'#a34135'],[.028,'#f1b963'],[.037,'#783137'],[.11,'#f3c481'],[.12,'#b44b3a'],[.14,'#d68051'],[.15,'#b44b3a']]){
  const w=1-d*(flat?2*sx:1.35),v=d*sy
  shape([[-w,v],[w,v],[w,1-v],[-w,1-v]],color)
 }
 function diamond(x,t,w,h,color){
  shape([[x-w,t],[x,t-h],[x+w,t],[x,t+h]],color)
 }
 const across=flat?Math.round((1/sx-.24)*12):11
 const down=flat?Math.round((1/sy-.24)*12):6
 for(const t of [.073*sy,1-.073*sy])for(let i=0;i<across;i++)
  diamond((2*i+1-across)/across*(flat?1-.24*sx:.8525),t,.055*sx,.028*sy,i%2?'#ffe1a0':'#e98e54')
 const edge=flat?1-.146*sx:.9
 for(const x of [-edge,edge])for(let i=1;i<=down;i++)
  diamond(x,flat?.12*sy+(i-.5)*(1-.24*sy)/down:i/7,flat?.055*sx:.038,flat?.028*sy:.043,'#efb168')
 diamond(0,.5,.67*sx,.28*sy,'#d97a52');diamond(0,.5,.61*sx,.25*sy,'#b44b3a')

}

function warung(ctx){
 if(!buildingA(ctx,0,0,0,292,273))return false
 // Leaf bundles in the basket, shared by the storefront and the indoor stall.
 ctx.save()
 ctx.lineWidth=1.6;ctx.lineJoin='round'
 ctx.fillStyle='#385b35';ctx.strokeStyle='#503825'
 ctx.beginPath();ctx.ellipse(208,166,27,18,0,0,Math.PI*2);ctx.fill();ctx.stroke()
 for(const [x,y,a,len,paint] of [[205,173,-.95,33,'#81b556'],[202,169,-.38,34,'#679848'],[214,171,.2,36,'#82ba56'],[214,174,.87,32,'#6ca44c'],[204,176,-.7,25,'#a2cf66'],[210,176,.42,26,'#96c85f']]){
  ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(1,len/30)
  ctx.fillStyle=paint
  ctx.beginPath()
  for(const [u,v] of [[0,0],[-9,-9],[-6,-10],[-10,-16],[-7,-16],[-8,-21],[0,-30],[8,-21],[7,-16],[10,-16],[6,-10],[9,-9]])ctx.lineTo(u,v)
  ctx.closePath();ctx.fill();ctx.stroke()
  ctx.beginPath();ctx.moveTo(0,-2);ctx.lineTo(0,-23);ctx.strokeStyle='#436536';ctx.stroke()
  ctx.restore()
 }
 ctx.fillStyle='#d89b54'
 ctx.beginPath();ctx.moveTo(180,170);ctx.lineTo(236,170);ctx.lineTo(231,190);ctx.quadraticCurveTo(208,199,185,190);ctx.closePath();ctx.fill();ctx.stroke()
 for(let x=189;x<234;x+=8){ctx.beginPath();ctx.moveTo(x,174);ctx.lineTo(x+(208-x)*.18,190);ctx.strokeStyle='#a76736';ctx.stroke()}
 ctx.fillStyle='#f6c577';ctx.strokeStyle='#503825';ctx.beginPath();ctx.roundRect(179,168,58,7,3);ctx.fill();ctx.stroke()
 ctx.restore()
 return true
}
export function buildingSticker(ctx,i,x,y,w,h){
 if(i===0){
  ctx.save();ctx.translate(x,y);ctx.scale(w/292,h/273)
  const ready=warung(ctx)
  ctx.restore();return ready
 }
 if(i!==1)return i<4?buildingA(ctx,i,x,y,w,h):buildingB(ctx,i-4,x,y,w,h)
 ctx.save();ctx.translate(x,y);ctx.scale(w/302,h/279)
 const ready=buildingA(ctx,1,0,0,302,279)
 if(ready){
  // Floor runs from the back rail to the stair edge.
  ctx.fillStyle='#daa469'
  ctx.beginPath()
  for(const [u,v] of [[88,191],[214,191],[245,235],[57,235]])ctx.lineTo(u,v)
  ctx.closePath();ctx.fill()
  texture(ctx,'wood',.28)
  ctx.strokeStyle='#ab7045';ctx.lineWidth=1
  for(let j=1;j<=4;j++){
   ctx.beginPath();ctx.moveTo(88-j*6,191+j*9);ctx.lineTo(214+j*6,191+j*9);ctx.stroke()
  }
  rondaRug(ctx,151,195,233,60,88)
  ctx.fillStyle='#b47041';ctx.fillRect(90,139,46,36)
  ctx.fillStyle='#254e47';ctx.fillRect(92,141,42,32)
  ctx.fillStyle='#fff3c4';ctx.textAlign='center';ctx.font='bold 7px sans-serif'
  ctx.fillText('RONDA',113,151)
  for(const v of [155,161,167])ctx.fillRect(97,v,32,1)
 }
 ctx.restore();return ready
}

// Reuse the actual stall counter, including the three jars and catnip basket.
export function stallCounter(ctx,x,y){
 ctx.save();ctx.translate(x-146,y-187)
 ctx.beginPath()
 ctx.moveTo(19,76);ctx.lineTo(273,76);ctx.lineTo(292,105)
 ctx.lineTo(292,130);ctx.lineTo(247,130);ctx.lineTo(247,187)
 ctx.lineTo(257,200);ctx.lineTo(257,210);ctx.lineTo(247,210)
 ctx.lineTo(247,270);ctx.lineTo(45,270);ctx.lineTo(45,210)
 ctx.lineTo(35,210);ctx.lineTo(35,200);ctx.lineTo(45,187)
 ctx.lineTo(45,130);ctx.lineTo(0,130);ctx.lineTo(0,105)
 ctx.closePath();ctx.clip()
 const ready=warung(ctx)
 ctx.restore();return ready
}
