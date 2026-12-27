const loaded=[]
function atlas(src,n,crops){
 const img=new Image()
 img.src=src
 if(img.decode)loaded.push(img.decode().catch(()=>{}))
 return (ctx,i,x,y,w,h)=>{
  if(!img.width)return false
  if(crops){ctx.drawImage(img,...crops[i],x,y,w,h);return true}
  const size=img.width/n
  ctx.drawImage(img,Math.round(i%n*size),Math.round(Math.floor(i/n)*size),Math.floor(size),Math.floor(size),x,y,w,h)
  return true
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
])
export const natureSticker=atlas('nature.webp',3,[
 [42,46,281,297],[376,100,272,217],[709,103,272,214],
 [42,431,271,215],[365,476,294,144],[735,402,217,257],
 [35,741,310,236],[441,713,146,267],[699,757,287,212]
])
export const wallSticker=atlas('shop-walls.webp',3,[
 [80,59,407,444],[543,80,450,409],[1064,52,393,458],
 [61,553,440,440],[559,570,418,378],[1056,550,409,439]
])
const buildingA=atlas('buildings-a.webp',2,[
 [54,82,424,396],[541,83,437,402],
 [44,601,445,360],[546,613,427,333]
])
const buildingB=atlas('buildings-b.webp',3,[
 [50,84,341,301],[444,84,360,301],[853,97,349,294],
 [57,463,330,318],[450,451,334,327],[854,531,345,209]
])
export const buildingSticker=(ctx,i,x,y,w,h)=>i<4?buildingA(ctx,i,x,y,w,h):buildingB(ctx,i-4,x,y,w,h)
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
export const stickersReady=Promise.all(loaded)
await stickersReady
