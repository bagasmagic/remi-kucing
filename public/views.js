import {sites,worldStream,worldBridges,bridgeHalf,worldRoads,worldPlots,trees,lanterns} from './geography.js'
import {buildingSticker,natureSticker,stickersReady} from './stickers.js'
import {rainAt} from './weather.js'
import {bloom} from './lighting.js'

// Bearings clockwise from east. Adjacent windows on a wall have separate sightlines.
export const bearings=[[-58],[-90],[-119,-64],[167],[29],[136],[-46],[-110],[-34]]
const cache=new Map()
stickersReady.then(()=>cache.clear())
function vista(site,pane){
 const key=[site,pane,trees.length].join('/')
 if(cache.has(key))return cache.get(key)
 const wide=site===1,W=wide?800:250,H=wide?205:178
 const a=(bearings[site][pane]??bearings[site][0])*Math.PI/180,dx=Math.cos(a),dy=Math.sin(a)
 const origin=sites[site],ox=origin.x-dy*(pane?67:0),oy=origin.y+dx*(pane?67:0)
 const tile=document.createElement('canvas')
 tile.width=W;tile.height=H
 const c=tile.getContext('2d'),horizon=H*.29,focal=W*(wide?.44:.8)
 // Ground is sampled along horizontal sightlines, with distance increasing toward the horizon.
 const ground=document.createElement('canvas')
 ground.width=1450;ground.height=950
 const g=ground.getContext('2d')
 g.setTransform(.5,0,0,.5,725,475)
 g.fillStyle='#9fc86f';g.fillRect(-1450,-950,2900,1900)
 g.lineJoin=g.lineCap='round';g.lineWidth=116;g.strokeStyle='#eabc84'
 for(const road of worldRoads){
  g.beginPath()
  for(let i=0;i<road.length;i+=2)g.lineTo(road[i],road[i+1])
  g.stroke()
 }
 for(const [x,y] of worldPlots)for(let k=0;k<4;k++){
  g.fillStyle=k%2?'#729f4f':'#b3cb60';g.fillRect(x,y+k*32,197,28)
 }
 g.beginPath()
 for(let y=-950;y<=950;y+=6)g.lineTo(worldStream(y),y)
 g.lineWidth=118;g.strokeStyle='#b58452';g.stroke()
 g.lineWidth=94;g.strokeStyle='#45a7ad';g.stroke()
 for(const y of worldBridges){
  const h=bridgeHalf(y)
  for(let j=-8;j<8;j++){
   g.fillStyle=j%2?'#b27143':'#dc9b56';g.fillRect(worldStream(y)+18*j,y-h,18,h*2)
  }
 }
 const distance=H*126
 c.fillStyle='#99bf74';c.fillRect(0,horizon,W,H)
 for(let y=Math.ceil(horizon);y<H;y++){
  const d=distance/(y-horizon)-80
  if(d>1400)continue
  const scale=focal/(d+80)
  c.save();c.beginPath();c.rect(0,y,W,1);c.clip()
  c.translate(W/2,y);c.scale(scale,scale);c.rotate(-a-Math.PI/2)
  c.drawImage(ground,-1450-ox-dx*d,-950-oy-dy*d,2900,1900)
  c.restore()
 }
 const objects=[],lights=[]
 function add(x,y,w,h,draw,lit=false){
  const depth=(x-ox)*dx+(y-oy)*dy,lateral=(y-oy)*dx-(x-ox)*dy
  if(depth<64||depth>1200)return
  const s=focal/(depth+80),u=W/2+lateral*s,v=horizon+distance/(depth+80)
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
 for(const y of worldBridges)for(const side of [-1,1])add(worldStream(y),y+side*bridgeHalf(y),288,52,(c,x,y,w)=>{
  c.fillStyle='#98582f';c.fillRect(x,y,w,8)
  for(let j=0;j<=6;j++)c.fillRect(x+j*46,y,8,52)
 })
 objects.sort((a,b)=>b.depth-a.depth).forEach(o=>o.paint())
 const result={tile,lights}
 cache.set(key,result);return result
}
export function landscape(g,x,y,w,h,site,pane,t,light){
 const {tile,lights}=vista(site,pane),{dark,sunset,morning}=light
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);g.scale(w/tile.width,h/tile.height)
 const sky=g.createLinearGradient(0,0,0,tile.height*.5)
 sky.addColorStop(0,dark>.55?'#293c65':sunset>.3?'#fdab77':'#79c5dc')
 sky.addColorStop(1,morning>.3?'#fff2bd':'#fff2d4')
 g.fillStyle=sky;g.fillRect(0,0,tile.width,tile.height)
 g.drawImage(tile,0,0)
 if(dark){
  g.fillStyle='rgba(21,36,74,'+dark*.58+')';g.fillRect(0,0,tile.width,tile.height)
  for(const [u,v,r] of lights)bloom(g,u,v,r,r,dark)
 }
 const wet=rainAt()
 if(wet){
  g.fillStyle='rgba(48,67,94,'+wet*.24+')';g.fillRect(0,0,tile.width,tile.height)
  g.strokeStyle='#ecffffa6';g.lineWidth=1.4;g.beginPath()
  for(let j=0;j<tile.width*wet/8;j++){
   const u=j*73%tile.width,v=(t*.31+j*41)%tile.height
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
