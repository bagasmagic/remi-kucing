import {sites,worldStream,worldBridges,bridgeHalf,worldPlots,trees,lanterns} from './geography.js'
import {buildingSticker,natureSticker,stickersReady} from './stickers.js'
import {rainAt} from './weather.js'
import {bloom} from './lighting.js'

// Rear windows face north. The pavilion also includes both side openings.
export const bearings=sites.map(()=>[-90,-90])
let terrain
export function setWindowTerrain(layer){
 terrain=layer
 cache.clear()
}
const cache=new Map()
stickersReady.then(()=>cache.clear())
function vista(site,pane){
 const key=[site,pane,trees.length].join('/')
 if(cache.has(key))return cache.get(key)
 const wide=site===1,W=wide?800:250,H=wide?570:178
 const a=(bearings[site][pane]??bearings[site][0])*Math.PI/180,dx=Math.cos(a),dy=Math.sin(a)
 const origin=sites[site],ox=origin.x+(pane?origin.w*.29:0),oy=origin.y-105
 const tile=document.createElement('canvas')
 const ratio=wide?2:1
 tile.width=W*ratio;tile.height=H*ratio
 const c=tile.getContext('2d'),horizon=wide?57:H*.29,focal=W*(wide?.31:.8)
 // Ground is sampled along horizontal sightlines, with distance increasing toward the horizon.
 const ground=terrain
 const distance=wide?205*98:H*68,center=W/2
 c.scale(ratio,ratio)
 if(wide)c.imageSmoothingQuality='high'
 c.fillStyle='#99bf74';c.fillRect(0,horizon,W,H)
 // Wrap the map around the observer without moving the camera to the bridge.
 if(wide&&ground){
  // Sample the near field at map resolution. Filter distant ground before projection.
  const sw=ground.width,sh=ground.height
  const sample=document.createElement('canvas')
  sample.width=1450;sample.height=950
  const ctx=sample.getContext('2d')
  const left=ox+1450-300,top=oy+950-300
  ctx.drawImage(ground,left*sw/2900,top*sh/1900,600*sw/2900,600*sh/1900,0,0,600,600)
  const near=new Uint32Array(ctx.getImageData(0,0,600,600).data.buffer)
  ctx.clearRect(0,0,600,600)
  ctx.drawImage(ground,0,0,1450,950)
  const far=new Uint32Array(ctx.getImageData(0,0,1450,950).data.buffer)
  const width=tile.width,height=tile.height
  const pixels=c.getImageData(0,0,width,height),dst=new Uint32Array(pixels.data.buffer)
  for(let u=0;u<width;u++){
   const angle=((u+.5)/ratio-center)/focal,sin=Math.sin(angle),cos=Math.cos(angle)
   for(let v=horizon*ratio;v<height;v++){
    const r=distance/((v+.5)/ratio-horizon)
    const x=ox+r*sin+1450,y=oy-r*cos+950
    if(x<0||x>=2900||y<0||y>=1900)continue
    dst[v*width+u]=r>=300?far[Math.floor(y/2)*1450+Math.floor(x/2)]
     :near[Math.floor(y-top)*600+Math.floor(x-left)]
   }
  }
  c.putImageData(pixels,0,0)
 }else for(let y=Math.ceil(horizon);y<H;y++){
  const d=distance/(y-horizon)-80
  if(!ground||d>1400)continue
  const scale=focal/(d+80)
  c.save();c.beginPath();c.rect(0,y,W,1);c.clip()
  c.translate(center,y);c.scale(scale,scale);c.rotate(-a-Math.PI/2)
  c.drawImage(ground,-1450-ox-dx*d,-950-oy-dy*d,2900,1900)
  c.restore()
 }
 function project(x,y){
  const forward=(x-ox)*dx+(y-oy)*dy,across=(y-oy)*dx-(x-ox)*dy
  const depth=wide?Math.hypot(forward,across):forward
  const scale=focal/(wide?depth:depth+80)
  const u=center+(wide?Math.atan2(across,forward)*focal:across*scale)
  return {depth,scale,u,v:horizon+distance*scale/focal}
 }
 const objects=[],lights=[]
 // The garden fences are upright sprites in the village, separate from the ground.
 for(const [x,y] of worldPlots)add(x+98,y,198,41,(g,left,top,w)=>{
  g.fillStyle='#97613d'
  for(const rail of [-28,-12])g.fillRect(left,rail,w,6)
  for(let j=-4;j<=4;j++){
   const u=j*23
   g.beginPath();g.moveTo(u-6,0);g.lineTo(u-6,-34);g.lineTo(u,top)
   g.lineTo(u+6,-34);g.lineTo(u+6,0);g.closePath()
   g.fillStyle='#f9d69c';g.fill();g.strokeStyle='#704228';g.lineWidth=2;g.stroke()
  }
 })
 function add(x,y,w,h,draw,lit=false){
  const {depth,scale:s,u,v}=project(x,y)
  if(depth<(wide?125:1)||depth>1200)return
  if(u+w*s/2<0||u-w*s/2>W)return
  objects.push({depth,paint(){
   c.save();c.translate(u,v);c.scale(s,s)
   c.globalAlpha=Math.min(1,1.2-depth/2100)
   draw(c,-w/2,-h,w,h)
   c.restore()
   if(lit)lights.push([u+16*s,v-88*s,55*s])
  }})
 }
 sites.forEach(({x,y},i)=>{if(i!==site)add(x,y,280,242,(c,...args)=>buildingSticker(c,i,...args))})
 for(const {x,y,w,h,id,mirror} of trees)add(x,y,w,h,(c,...args)=>{
  if(mirror)c.scale(-1,1)
  natureSticker(c,id,...args)
 })
 for(const [x,y] of lanterns)add(x,y,82,142,(c,...args)=>natureSticker(c,7,...args),true)
 // Project timber corners with the same camera as the deck.
 for(const by of worldBridges)for(const side of [-1,1]){
  const x=worldStream(by),y=by+side*(bridgeHalf(by)-5)
  const {depth}=project(x,y)
  if(depth<1||depth>1200)continue
  objects.push({depth,paint(){
   function face(color,...points){
    c.beginPath()
    for(const [u,v,z] of points){
     const point=project(x+u,y+v)
     c.lineTo(point.u,point.v-z*point.scale)
    }
    c.closePath();c.fillStyle=color;c.fill()
    c.strokeStyle='#643821';c.lineWidth=Math.min(1.6,1.1*focal/(depth+80));c.stroke()
   }
   function beam(l,r,w,b,t){
    const end=x+(l+r)/2<ox?r:l
    face('#824426',[end,-w,b],[end,w,b],[end,w,t],[end,-w,t])
    const edge=y<oy?w:-w
    face('#b56739',[l,edge,b],[r,edge,b],[r,edge,t],[l,edge,t])
    face('#f4bd78',[l,-w,t],[r,-w,t],[r,w,t],[l,w,t])
   }
   if((y<oy)===(side===1))beam(-144,144,5,-6,0)
   for(let u=-138;u<138;u+=46){
    if(wide)post(u)
    beam(u+4,u+42,2,8,11)
    beam(u+4,u+42,3,18,22)
   }
   for(let u=wide?138:-138;u<=138;u+=46)post(u)
   function post(u){
    beam(u-4,u+4,4,0,24)
    beam(u-5,u+5,5,24,27)
   }
  }})
 }
 objects.sort((a,b)=>b.depth-a.depth).forEach(o=>o.paint())
 const result={tile,lights,W,H}
 cache.set(key,result);return result
}
export function landscape(g,x,y,w,h,site,pane,t,light){
 const {tile,lights,W,H}=vista(site,pane),{dark,sunset,morning}=light
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);g.scale(w/W,h/H)
 const sky=g.createLinearGradient(0,0,0,site===1?102.5:H*.5)
 sky.addColorStop(0,dark>.55?'#293c65':sunset>.3?'#fdab77':'#79c5dc')
 sky.addColorStop(1,morning>.3?'#fff2bd':'#fff2d4')
 g.fillStyle=sky;g.fillRect(0,0,W,H)
 g.drawImage(tile,0,0,W,H)
 if(dark){
  g.fillStyle='rgba(21,36,74,'+dark*.58+')';g.fillRect(0,0,W,H)
  for(const [u,v,r] of lights)bloom(g,u,v,r,r,dark)
 }
 const wet=rainAt()
 if(wet){
  g.fillStyle='rgba(48,67,94,'+wet*.24+')';g.fillRect(0,0,W,H)
  g.strokeStyle='#ecffffa6';g.lineWidth=1.4;g.beginPath()
  for(let j=0;j<W*wet/8;j++){
   const u=j*73%W,v=(t*.31+j*41)%H
   g.moveTo(u,v);g.lineTo(u-3,v+12)
  }
  g.stroke()
 }
 g.restore()
}
export function drapes(g,x,color,t,closed){
 g.save();g.translate(x,45)
 g.lineCap='round';g.strokeStyle='#593638';g.lineWidth=5
 g.beginPath();g.moveTo(-7,0);g.lineTo(146,0);g.stroke()
 for(const side of [1,-1]){
  g.save();if(side<0){g.translate(139,0);g.scale(-1,1)}
  const width=closed?69.5:36,waist=closed?width:14,hem=closed?width:24+2*Math.sin(t*.0017+side)
  const cloth=new Path2D('M-1 1H'+width+' Q'+(waist+3)+' 44 '+waist+' 68 L'+hem+' 110 Q'+hem*.75+' 114 '+hem*.46+' 110 Q6 113 -1 110Z')
  g.fillStyle='#41203145';g.save();g.translate(3,4);g.fill(cloth);g.restore()
  g.fillStyle=color;g.fill(cloth);g.strokeStyle='#532e32';g.lineWidth=2;g.stroke(cloth)
  g.save();g.clip(cloth)
  const folds=closed?7:4
  for(let i=0;i<folds;i++){
   const u=i/folds
   for(const [offset,shade] of [[0,'#36132b40'],[.34,'#fff7db42']]){
    const a=u+offset/folds
    g.fillStyle=shade;g.beginPath();g.moveTo(a*width,1)
    g.lineTo(a*waist,68);g.lineTo(a*hem,113);g.lineTo((a+.28/folds)*hem,113)
    g.lineTo((a+.18/folds)*waist,68);g.lineTo((a+.34/folds)*width,1);g.fill()
   }
  }
  g.fillStyle='#57213851';g.fillRect(0,105,width,2);g.restore()
  g.fillStyle='#ffc460'
  for(let i=0;i<folds;i++)g.fillRect((i+.4)*width/folds,-3,2.5,8)
  if(!closed){
   g.fillRect(-2,65,18,5);g.fillStyle='#aa5c2e';g.fillRect(-2,69,18,1)
   g.fillStyle='#ffca63';g.beginPath();g.arc(14,68,3.6,0,Math.PI*2);g.fill()
  }
  g.restore()
 }
 g.restore()
}
