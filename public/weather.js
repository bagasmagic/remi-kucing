// One village day lasts 24 real minutes. Use a shared epoch because each
// player's displayed clock can advance independently when they sleep.
const cycle=1440_000
const rainChance=.30
// Integer mixing keeps the daily forecast identical across JS engines.
function forecast(seed){
 let x=Math.imul(seed^(seed>>>16),0x7feb352d)
 x=Math.imul(x^(x>>>15),0x846ca68b)
 return ((x^(x>>>16))>>>0)/4294967296
}
const fraction=n=>n-Math.floor(n)
const random=n=>fraction(Math.sin(n*12.9898)*43758.5453)
export function rainAt(now=Date.now()){
 const slot=Math.floor(now/cycle)
 const seed=slot*3
 if(forecast(seed)>=rainChance)return 0
 const duration=75000+70000*forecast(seed+1)
 const start=30000+(cycle-duration-60000)*forecast(seed+2)
 const age=now-slot*cycle-start
 return Math.max(0,Math.min(1,age/6000,(duration-age)/9000))
}

const colors=[['#ef5652','#ff9381'],['#078c98','#55ddd0'],['#ef982a','#ffda63'],['#8160bb','#c6a2ff'],['#2681c8','#7ccaff']]
// The near edge reveals more of the lining when facing the camera.
export function umbrella(g,avatar,time,step,rain,pose){
 const [base,light]=colors[avatar%colors.length]||colors[0]
 const side=pose===1,back=pose===2
 const open=Math.min(1,rain*5)
 const outline='#382e40'
 g.save()
 // One local axis runs from the grip through the rib joint to the finial.
 g.rotate((back ? .012 : side ? -.019 : -.028)+Math.sin(time*.003)*.009+step*.012)
 g.translate(0,-60)
 const path=(d,fill,stroke=outline,width=1.65)=>{
  const p=new Path2D(d)
  if(fill){g.fillStyle=fill;g.fill(p)}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p)}
 }
 const rim=back?4:side?1:0
 const spread=open*(side ? 1.14 : 1.12)
 g.save()
 g.scale(spread,1)
 const lining='M-45 3 Q0 14 45 3 Q0 -27 -45 3Z'
 path(lining,base,null)
 path(lining,'#301e4c66')
 path('M-30 6 L0 0 L30 6 M-13 8 L0 0 L13 8',null,'#532c46',1.2)
 g.restore()
 // Draw over the lining, then conceal the upper shaft beneath the fabric.
 const shaft='M0 -28 V66 C0 72 7 72 7 66'
 path(shaft,null,outline,3.8)
 path(shaft,null,'#ffd790',1.65)
 path('M-2.6 -1 H2.6 V2 Q0 4 -2.6 2Z','#ffbf52',outline,1.2)
 g.scale(spread,1)
 path('M-45 3 C-42 -15 -22 -28 0 -28 C22 -28 42 -15 45 3 Q31 -4 16 '+rim+' Q0 '+(rim-8)+' -16 '+rim+' Q-31 -4 -45 3Z',base)
 path('M-16 '+rim+' Q-13 -23 0 -28 Q13 -23 16 '+rim+' Q0 '+(rim-8)+' -16 '+rim+'Z',light)
 path('M-34 -9 Q-31 -13 -26 -15',null,'#fff5dc',2.6)
 path('M-3 -28 Q-3 -35 2 -32 Q4 -31 3 -28Z','#ffce60')
 g.restore()
}

export function ripples(g,t,rain,count,point){
 g.save()
 g.strokeStyle='#d9ffff';g.lineWidth=1.4
 for(let i=0;i<count*rain;i++){
  const phase=t/820+i*.618034
  const age=fraction(phase),seed=i*37+Math.floor(phase)
  const p=point(random(seed),random(seed+.35))
  if(!p)continue
  const [x,y]=p,r=1+11*age
  g.globalAlpha=.87*(1-age)
  g.lineWidth=1.6-age
  g.beginPath();g.ellipse(x,y,r,r*.39,0,0,Math.PI*2);g.stroke()
  if(age>.25){
   g.beginPath();g.ellipse(x,y,r*.63,r*.24,0,.3,2.6);g.stroke()
  }
  if(age<.22){
   g.beginPath();g.moveTo(x,y-2);g.lineTo(x+1,y-5);g.stroke()
  }
 }
 g.restore()
}

const drops=Array.from({length:1300},(_,i)=>[random(i+.4),random(i+.8)])
export function shower(g,t,w,h,rain){
 g.save()
 g.fillStyle='rgba(24,48,83,'+rain*.19+')';g.fillRect(0,0,w,h)
 const drift=.19+.045*Math.sin(t*.0007)
 for(let layer=0;layer<2;layer++){
  g.strokeStyle=layer?'#dbf6ff88':'#c6ebff55'
  g.lineWidth=layer?1.5:1
  g.beginPath()
  const travel=t*(layer ? .79 : .52),len=layer?15:9
  const count=Math.min(650,w*h/3100)*rain
  for(let i=0;i<count;i++){
   const [a,b]=drops[i+layer*650]
   const x=(a*(w+20)-travel*.19)%(w+20)
   const u=x<0?x+w+20:x,v=(b*(h+20)+travel)%(h+20)-20
   g.moveTo(u,v);g.lineTo(u-len*drift,v+len)
  }
  g.stroke()
 }
 g.restore()
}

// Shallow water follows the roads. Keep the outlines fixed in map coordinates.
export function roadWater(roads,stream,sites){
 const pools=[],lanes=new Path2D()
 function add(x,y,w,h){
  if(Math.abs(x-stream(y))<w+98)return
  if(sites.some(b=>Math.abs(x-b.x)<b.w/2+w&&y+h>b.y-190&&y-h<b.y+14))return
  const path=new Path2D()
  for(let i=0;i<=80;i++){
   const a=i*Math.PI/40
   const r=.91+.07*Math.sin(3*a+x)+.055*Math.cos(5*a+y)+.035*Math.sin(9*a+x)+.021*Math.cos(16*a)
   path.lineTo(x+w*r*Math.cos(a),y+h*r*Math.sin(a))
  }
  path.closePath()
  pools.push({x,y,w,h,path})
 }
 add(-8,66,91,29);add(-88,19,36,10);add(270,39,79,32)
 add(114,5,44,11);add(16,129,36,10);add(360,176,42,16)
 for(const road of roads){
  lanes.moveTo(road[0],road[1])
  for(let i=2;i<road.length;i+=2){
   const x=road[i-2],y=road[i-1],dx=road[i]-x,dy=road[i+1]-y
   lanes.lineTo(x+dx,y+dy)
   const length=Math.hypot(dx,dy)
   for(let d=102;d<length;d+=247){
    const u=x+dx*d/length,v=y+dy*d/length
    if(Math.abs(u)<425&&v>-160&&v<240)continue
    if(pools.some(p=>Math.abs(p.x-u)<128&&Math.abs(p.y-v)<60))continue
    add(u,v,dx?62:39,16+7*Math.sin(d))
   }
  }
 }
 return {lanes,pools}
}

export function wetRoads(g,map,cx,cy,hw,hh,wet,rain,t,dark,lamps){
 g.save()
 g.globalAlpha=wet
 for(const width of [92,108,118,125]){g.strokeStyle='#243b5811';g.lineWidth=width;g.stroke(map.lanes)}
 const visible=[]
 for(const p of map.pools){
  const {x,y,w,h,path}=p
  if(Math.abs(cx-x)>hw+w||Math.abs(cy-y)>hh+h)continue
  visible.push(p)
  const sky=g.createLinearGradient(x,y-h,x,y+h)
  sky.addColorStop(0,'#2c46599c');sky.addColorStop(.55,'#83bbdac4');sky.addColorStop(1,'#c4edffb5')
  g.lineWidth=3;g.strokeStyle='#3d383956';g.stroke(path)
  g.fillStyle=sky;g.fill(path)
  g.strokeStyle='#dcfbffab';g.lineWidth=1;g.stroke(path)
  g.save();g.clip(path)
  for(const [lx,ly] of lamps){
   const u=lx+16
   if(!dark||Math.abs(u-x)>w+18||y<ly||y>ly+165)continue
   const glow=g.createRadialGradient(u,y,0,u,y,46)
   glow.addColorStop(0,'#ffd86cee');glow.addColorStop(1,'#ffae3600')
   g.globalAlpha=wet*Math.min(1,dark*1.4);g.fillStyle=glow;g.fillRect(u-46,y-h,92,2*h)
   g.fillStyle='#fff5b6'
   for(let j=-h;j<h;j+=3){
    const r=10+7*Math.sin(j*7+t*.004)
    g.fillRect(u-r+4*Math.sin(j+t*.005),y+j,2*r,2.1)
   }
  }
  g.globalAlpha=wet*.57;g.fillStyle='#edffff'
  for(let j=0;j<12;j++){
   g.fillRect(x+w*.92*Math.sin(j*31+x)+2*Math.sin(t*.004+j),y+h*Math.cos(j*17),4+j,1.2)
  }
  if(rain)ripples(g,t+x*2+3000,rain,Math.ceil(w*h/215),(a,b)=>[x+(a-.5)*w*1.65,y+(b-.5)*h*1.45])
  g.restore()
 }
 g.restore()
 return visible
}
