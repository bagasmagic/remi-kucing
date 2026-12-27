await document.fonts.load('900 24px Nunito').catch(()=>{})
async function load(src){
 const img=new Image()
 img.src=src
 await img.decode()
 return img
}
export const [props,atlas,rug]=await Promise.all(['props.webp','terrain.webp','rug.webp'].map(load))
export function paint(g,i,x,y,w,h){
 const a=props.width/3,b=props.height/3
 g.drawImage(props,i%3*a+3,Math.floor(i/3)*b+3,a-6,b-6,x,y,w,h)
}
const INK='#493638',TAU=Math.PI*2

function mkRng(seed){
 let s=seed
 return ()=>((s=s*16807%2147483647)-1)/2147483646
}
function tileCanvas(size,fn){
 const c=document.createElement('canvas')
 c.width=c.height=size
 const g=c.getContext('2d')
 g.lineJoin=g.lineCap='round'
 fn(g,size)
 return c
}
function drawWrapped(size,x,y,fn){
 for(const dx of [-size,0,size])for(const dy of [-size,0,size])fn(x+dx,y+dy)
}
export const tiles=[
 // 0: Seamless cel-shaded storybook meadow grass
 tileCanvas(480,(g,S)=>{
  const r=mkRng(13579)
  g.fillStyle='#b2ce6f'
  g.fillRect(0,0,S,S)
  // Soft cel-shaded sunlit & shaded organic patches
  for(let i=0;i<22;i++){
   const x=r()*S,y=r()*S,rx=28+r()*46,ry=16+r()*24,ang=(r()-.5)*.4
   const col=i%2?'#bed77b':'#a5c668'
   g.fillStyle=col
   drawWrapped(S,x,y,(wx,wy)=>{
    g.beginPath();g.ellipse(wx,wy,rx,ry,ang,0,TAU);g.fill()
   })
  }
  // Small rounded kawaii grass tufts
  for(let i=0;i<30;i++){
   const x=r()*S,y=r()*S,k=.72+r()*.42
   drawWrapped(S,x,y,(wx,wy)=>{
    for(const [dx,ang,h,col] of [[-5,-.42,9,'#6c9a4a'],[0,0,12,'#84b455'],[5,.42,8.5,'#6c9a4a']]){
     g.save();g.translate(wx+dx*k,wy);g.rotate(ang)
     g.beginPath();g.moveTo(-2.8*k,0);g.quadraticCurveTo(-3.2*k,-h*.65*k,0,-h*k);g.quadraticCurveTo(3.2*k,-h*.65*k,2.8*k,0);g.closePath()
     g.fillStyle=col;g.fill()
     g.lineWidth=1.1;g.strokeStyle='#52783e';g.stroke()
     g.restore()
    }
   })
  }
  // Cute tiny 5-petal meadow daisies
  for(let i=0;i<11;i++){
   const x=r()*S,y=r()*S,rad=3.3+r()*1.2
   drawWrapped(S,x,y,(wx,wy)=>{
    drawBlossom(g,wx,wy,rad,'#fff9e0','#ffd55a')
   })
  }
 }),
 // 1: Seamless cel-shaded warm sandy dirt road
 tileCanvas(480,(g,S)=>{
  const r=mkRng(24681)
  g.fillStyle='#eab87d'
  g.fillRect(0,0,S,S)
  // Soft warm sand patches
  for(let i=0;i<23;i++){
   const x=r()*S,y=r()*S,rx=26+r()*48,ry=14+r()*22,ang=(r()-.5)*.35
   g.fillStyle=i%2?'#efc28b':'#e3b174'
   drawWrapped(S,x,y,(wx,wy)=>{
    g.beginPath();g.ellipse(wx,wy,rx,ry,ang,0,TAU);g.fill()
   })
  }
  // Small rounded cel-shaded pebbles
  for(let i=0;i<19;i++){
   const x=r()*S,y=r()*S,rx=4+r()*5.5,ry=2.6+r()*2.6,ang=(r()-.5)*.4
   const body=i%2?'#d59d65':'#f5d39f'
   drawWrapped(S,x,y,(wx,wy)=>{
    g.beginPath();g.ellipse(wx,wy+1,rx,ry,ang,0,TAU)
    g.fillStyle='rgba(73,54,56,.14)';g.fill()
    g.beginPath();g.ellipse(wx,wy,rx,ry,ang,0,TAU)
    g.fillStyle=body;g.fill()
    g.lineWidth=1.2;g.strokeStyle='#7a533c';g.stroke()
    g.beginPath();g.ellipse(wx-rx*.26,wy-ry*.28,rx*.32,ry*.28,ang,0,TAU)
    g.fillStyle='rgba(255,248,224,.65)';g.fill()
   })
  }
 }),
 // 2: Seamless cel-shaded honey-cedar wood planks (interior & --plank frame)
 tileCanvas(480,(g,S)=>{
  const r=mkRng(97531)
  const rows=6,ph=S/rows
  const tones=['#b97a49','#c38350','#af7042','#be7f4d','#b67746','#c68754']
  for(let row=0;row<rows;row++){
   const y=row*ph
   g.fillStyle=tones[row%tones.length]
   g.fillRect(0,y,S,ph)
   // Subtle top highlight strip & bottom shadow band
   g.fillStyle='rgba(255,236,192,.22)'
   g.fillRect(0,y+3,S,8)
   g.fillStyle='rgba(73,54,56,.12)'
   g.fillRect(0,y+ph-11,S,8)
   // Gentle curved woodgrain lines
   g.strokeStyle='rgba(105,60,34,.13)'
   g.lineWidth=2
   for(let k=0;k<3;k++){
    const gy=y+18+k*21+(r()-.5)*4
    const amp=3+r()*3.5,phase=r()*TAU
    g.beginPath()
    for(let x=0;x<=S;x+=24){
     const wy=gy+Math.sin((x/S)*TAU+phase)*amp
     if(x===0)g.moveTo(x,wy);else g.lineTo(x,wy)
    }
    g.stroke()
   }
   // Crisp horizontal plank seam
   g.strokeStyle=INK
   g.lineWidth=3
   g.beginPath();g.moveTo(0,y);g.lineTo(S,y);g.stroke()
   // Staggered vertical plank joint + tiny nail dots
   const jx=((row*173)+95)%S
   g.beginPath();g.moveTo(jx,y);g.lineTo(jx,y+ph);g.stroke()
   g.fillStyle=INK
   for(const nx of [jx-12,jx+12])for(const ny of [y+16,y+ph-16]){
    const wx=(nx+S)%S
    drawWrapped(S,wx,ny,(ux,uy)=>{
     g.beginPath();g.arc(ux,uy,2.6,0,TAU);g.fill()
    })
   }
  }
 }),
 // 3: Fallback cel-shaded terracotta clay tile pattern
 tileCanvas(224,(g,S)=>{
  g.fillStyle='#c9623e'
  g.fillRect(0,0,S,S)
  const tw=28,rh=28
  for(let r=0;r<S/rh;r++){
   const off=(r%2)*tw*.5
   for(let x=-tw+off;x<S+tw;x+=tw){
    g.beginPath();g.arc(x+tw*.5,r*rh+rh*.7,tw*.52,Math.PI*.12,Math.PI*.88)
    g.lineWidth=3;g.strokeStyle='#964026';g.stroke()
   }
  }
 })
]
document.documentElement.style.setProperty('--plank','url('+tiles[2].toDataURL()+')')
export function propIcon(i){
 return '<i class="propIcon" style="background-position:'+i%3*50+'% '+Math.floor(i/3)*50+'%"></i>'
}

export function drawBlossom(g,x,y,r,color='#ef6f59',center='#ffe27a'){
 g.save()
 g.translate(x,y)
 g.lineJoin=g.lineCap='round'
 const lw=Math.max(1.1,r*.28)
 // Outer dark ink silhouette pass so petals merge cleanly like a sticker
 g.fillStyle=INK
 for(let i=0;i<5;i++){
  const a=-Math.PI/2+i*TAU/5
  g.beginPath()
  g.arc(Math.cos(a)*r*.62,Math.sin(a)*r*.62,r*.56+lw*.78,0,TAU)
  g.fill()
 }
 // Petal fills
 g.fillStyle=color
 for(let i=0;i<5;i++){
  const a=-Math.PI/2+i*TAU/5
  g.beginPath()
  g.arc(Math.cos(a)*r*.62,Math.sin(a)*r*.62,r*.56,0,TAU)
  g.fill()
 }
 // Subtle inner crease dots between petals
 g.fillStyle='rgba(73,54,56,.12)'
 for(let i=0;i<5;i++){
  const a=-Math.PI/2+(i+.5)*TAU/5
  g.beginPath()
  g.arc(Math.cos(a)*r*.44,Math.sin(a)*r*.44,r*.14,0,TAU)
  g.fill()
 }
 // Warm center dot
 g.beginPath()
 g.arc(0,0,r*.38,0,TAU)
 g.fillStyle=center
 g.fill()
 g.lineWidth=Math.max(.9,lw*.82)
 g.strokeStyle=INK
 g.stroke()
 // Tiny highlight on center
 g.beginPath()
 g.arc(-r*.11,-r*.11,r*.11,0,TAU)
 g.fillStyle='#fff9e2'
 g.fill()
 g.restore()
}

function drawChunkyFrond(g,len,droop,thick,base,shade,rib,flip=1){
 g.save()
 g.scale(flip,1)
 // Curved frond silhouette with chunky rounded leaflets along the underside
 const cp1x=len*.34,cp1y=-thick*1.35
 const cp2x=len*.76,cp2y=droop*.32-thick*.55
 const tipx=len,tipy=droop
 // Scalloped bottom edge returning to base
 const p=new Path2D()
 p.moveTo(0,-thick*.15)
 p.quadraticCurveTo(cp1x,cp1y,tipx,tipy)
 // 3 soft rounded chunky lobes underneath
 const b1x=len*.76,b1y=droop*.56+thick*.68
 const m1x=len*.64,m1y=droop*.36+thick*.18
 const b2x=len*.49,b2y=droop*.24+thick*.85
 const m2x=len*.36,m2y=droop*.08+thick*.24
 const b3x=len*.21,b3y=thick*.66
 p.quadraticCurveTo(len*.92,droop*.82+thick*.15,b1x,b1y)
 p.quadraticCurveTo(len*.69,droop*.46+thick*.28,m1x,m1y)
 p.quadraticCurveTo(len*.56,droop*.3+thick*.85,b2x,b2y)
 p.quadraticCurveTo(len*.41,droop*.16+thick*.32,m2x,m2y)
 p.quadraticCurveTo(len*.29,droop*.08+thick*.76,b3x,b3y)
 p.quadraticCurveTo(len*.09,thick*.48,0,thick*.22)
 p.closePath()
 g.fillStyle=base
 g.fill(p)
 // Clip for cel-shaded underside band & top sun highlight
 g.save()
 g.clip(p)
 g.beginPath()
 g.moveTo(-4,thick*.2)
 g.quadraticCurveTo(len*.45,droop*.12+thick*.25,len+4,droop+thick*.25)
 g.lineTo(len+6,droop+thick*2.2)
 g.lineTo(-4,thick*2.2)
 g.closePath()
 g.fillStyle=shade
 g.fill()
 g.beginPath()
 g.moveTo(len*.08,-thick*.32)
 g.quadraticCurveTo(len*.38,-thick*.95,len*.72,droop*.28-thick*.22)
 g.lineWidth=thick*.32
 g.strokeStyle='rgba(255,250,210,.26)'
 g.stroke()
 g.restore()
 // Central rib line
 if(rib){
  g.beginPath()
  g.moveTo(2,0)
  g.quadraticCurveTo(len*.4,droop*.02-thick*.42,len*.88,droop*.84)
  g.lineWidth=2.1
  g.strokeStyle=rib
  g.stroke()
 }
 // Crisp outline
 g.lineWidth=2.8
 g.strokeStyle=INK
 g.stroke(p)
 g.restore()
}

export function drawPalm(g,x,y,w,h,variant=0){
 g.save()
 const flip=variant%2===1?-1:1
 g.translate(x+w/2,y+h)
 g.scale((w/166)*flip,h/218)
 g.lineJoin=g.lineCap='round'

 // Trunk path (curved gently right, base at 0,0, crown at 15,-144)
 const trunk=new Path2D()
 trunk.moveTo(-18,0)
 trunk.quadraticCurveTo(-24,-6,-20,-13)
 trunk.bezierCurveTo(-18,-58,-12,-104,5,-144)
 trunk.lineTo(25,-142)
 trunk.bezierCurveTo(10,-102,6,-56,14,-12)
 trunk.quadraticCurveTo(20,-5,15,0)
 trunk.quadraticCurveTo(0,5,-18,0)
 trunk.closePath()

 // Back fronds behind trunk crown
 g.save()
 g.translate(15,-146)
 g.save();g.rotate(-.58);drawChunkyFrond(g,70,22,19,'#4b8451','#3a6c41','#74a85a',-1);g.restore()
 g.save();g.rotate(-.42);drawChunkyFrond(g,74,24,19,'#4b8451','#3a6c41','#74a85a',1);g.restore()
 g.save();g.rotate(-1.05);drawChunkyFrond(g,52,10,16,'#528d54','#3d7042','#7fb25e',-1);g.restore()
 g.restore()

 // Trunk base fill + cel-shading
 g.fillStyle='#c98654'
 g.fill(trunk)
 g.save()
 g.clip(trunk)
 // Right shadow band
 g.beginPath()
 g.moveTo(0,-150)
 g.bezierCurveTo(-2,-100,-2,-55,4,6)
 g.lineTo(32,6)
 g.lineTo(32,-150)
 g.closePath()
 g.fillStyle='#9e603c'
 g.fill()
 // Left highlight strip
 g.beginPath()
 g.moveTo(-11,-4)
 g.bezierCurveTo(-11,-52,-6,-96,9,-142)
 g.lineWidth=6
 g.strokeStyle='#e5aa74'
 g.stroke()
 // Chunky ring bands along the trunk
 g.strokeStyle='#864d32'
 g.lineWidth=3.2
 for(let i=0;i<6;i++){
  const t=(i+1)/7
  const ry=-136*t-4
  const rx=-10+22*t*t
  g.beginPath()
  g.moveTo(rx-24,ry+3)
  g.quadraticCurveTo(rx,ry-5,rx+24,ry+4)
  g.stroke()
 }
 g.restore()
 g.lineWidth=3.2
 g.strokeStyle=INK
 g.stroke(trunk)

 // Root accent curves
 g.beginPath()
 g.moveTo(-10,-3);g.quadraticCurveTo(-5,-9,-1,-3)
 g.moveTo(5,-3);g.quadraticCurveTo(9,-8,13,-2)
 g.lineWidth=2.1
 g.strokeStyle='#7b482e'
 g.stroke()

 // Crown: front arching fronds + chunky coconuts
 g.save()
 g.translate(15,-146)
 // Lower drooping side fronds
 g.save();g.rotate(.10);drawChunkyFrond(g,84,38,22,'#669e52','#4b7f48','#a6cb69',-1);g.restore()
 g.save();g.rotate(.18);drawChunkyFrond(g,82,38,22,'#669e52','#4b7f48','#a6cb69',1);g.restore()
 // Upper sunlit fronds
 g.save();g.rotate(-.30);drawChunkyFrond(g,82,16,21,'#7ab45b','#5b914c','#c3df7c',-1);g.restore()
 g.save();g.rotate(-.18);drawChunkyFrond(g,80,18,20,'#82bc5e','#61964f','#cce484',1);g.restore()
 // Top tuft
 g.save();g.rotate(-1.32);drawChunkyFrond(g,46,-4,15,'#89c361','#659a4f','#d2e88a',1);g.restore()

 // 3 chunky coconuts tucked under the crown
 const nuts=[[-10,14,10.5],[9,13,10.5],[0,20,10.8]]
 for(const [nx,ny,nr] of nuts){
  g.beginPath()
  g.ellipse(nx,ny,nr,nr*1.04,0,0,TAU)
  g.fillStyle='#a8bd52'
  g.fill()
  g.save()
  g.clip()
  g.beginPath()
  g.ellipse(nx+nr*.35,ny+nr*.32,nr*.95,nr*.95,0,0,TAU)
  g.fillStyle='#7e943c'
  g.fill()
  g.restore()
  g.beginPath()
  g.ellipse(nx-nr*.32,ny-nr*.32,nr*.28,nr*.2,-.4,0,TAU)
  g.fillStyle='#eef0a8'
  g.fill()
  g.beginPath()
  g.ellipse(nx,ny,nr,nr*1.04,0,0,TAU)
  g.lineWidth=2.6
  g.strokeStyle=INK
  g.stroke()
 }
 g.restore()
 g.restore()
}

const bushPalettes=[
 ['#ef6f59','#ffe27a'], // coral hibiscus
 ['#fff5d4','#ffbf47'], // kamboja cream
 ['#f28da2','#fff1b8']  // pink bougainvillea
]

export function drawFlowerBush(g,x,y,w,h,variant=0){
 g.save()
 g.translate(x+w/2,y+h)
 g.scale(w/84,h/75)
 g.lineJoin=g.lineCap='round'
 const [fCol,fCen]=bushPalettes[Math.abs(variant)%bushPalettes.length]

 // Broad rounded tropical accent leaves peeking asymmetrically from the sides/back
 const accentLeaf=(ox,oy,ang,len,wid,col)=>{
  g.save()
  g.translate(ox,oy);g.rotate(ang)
  const p=new Path2D()
  p.moveTo(0,0)
  p.bezierCurveTo(-wid*1.15,-len*.35,-wid*.85,-len*.92,0,-len)
  p.bezierCurveTo(wid*.85,-len*.92,wid*1.15,-len*.35,0,0)
  p.closePath()
  g.fillStyle=col;g.fill(p)
  g.lineWidth=2.4;g.strokeStyle=INK;g.stroke(p)
  g.beginPath();g.moveTo(0,-3);g.lineTo(0,-len*.76)
  g.lineWidth=1.5;g.strokeStyle='rgba(255,250,210,.45)';g.stroke()
  g.restore()
 }
 accentLeaf(-24,-25,-.92,24,10,'#589250')
 accentLeaf(23,-28,.78,26,10.5,'#589250')
 accentLeaf(8,-42,.22,22,9.5,'#72ad58')

 // Chunky scalloped cloud bush lobes
 const lobes=[
  [-24,-18,16],
  [24,-18,16],
  [-17,-30,17],
  [17,-29,17],
  [0,-36,19],
  [-8,-16,18],
  [10,-16,17]
 ]
 // Outer ink silhouette pass
 g.fillStyle=INK
 for(const [lx,ly,lr] of lobes){
  g.beginPath();g.arc(lx,ly,lr+2.8,0,TAU);g.fill()
 }
 // Flat bottom grass base ink
 g.beginPath();g.roundRect(-30,-14,60,12,6)
 g.fillStyle=INK;g.fill()

 // Base shadow fill
 g.fillStyle='#4a8050'
 for(const [lx,ly,lr] of lobes){
  g.beginPath();g.arc(lx,ly,lr,0,TAU);g.fill()
 }
 g.beginPath();g.roundRect(-27,-14,54,9.5,5);g.fill()

 // Main lush green body shifted slightly up
 g.fillStyle='#6ca656'
 const mainLobes=[[-22,-21,13],[22,-21,13],[-15,-31,15],[15,-30,15],[0,-37,17],[-6,-20,15],[8,-20,14]]
 for(const [lx,ly,lr] of mainLobes){
  g.beginPath();g.arc(lx,ly,lr,0,TAU);g.fill()
 }

 // Top sunny cel-shaded highlight lobes
 g.fillStyle='#96c968'
 const hiLobes=[[-13,-36,9.5],[0,-42,11],[12,-34,8.5],[-20,-26,6.5]]
 for(const [lx,ly,lr] of hiLobes){
  g.beginPath();g.arc(lx,ly,lr,0,TAU);g.fill()
 }

 // Tiny dark leaf tuck strokes inside bush for storybook charm
 g.strokeStyle='#3f6e44'
 g.lineWidth=1.8
 g.beginPath()
 g.arc(-11,-15,5,Math.PI*.15,Math.PI*.85)
 g.stroke()
 g.beginPath()
 g.arc(13,-14,5,Math.PI*.15,Math.PI*.85)
 g.stroke()

 // Cute 5-petal flowers nestled on the bush
 const spots=[[-17,-25,7.2],[15,-28,6.6],[2,-19,7.4],[-2,-39,6.2],[21,-15,5.6]]
 for(const [fx,fy,fr] of spots){
  drawBlossom(g,fx,fy,fr,fCol,fCen)
 }
 g.restore()
}

export function drawOrange(g,x,y,r=10){
 g.save()
 g.translate(x,y)
 g.lineJoin=g.lineCap='round'
 // Main round fruit
 g.beginPath()
 g.ellipse(0,0,r,r*.94,0,0,TAU)
 g.fillStyle='#f79432'
 g.fill()
 // Cel shadow crescent
 g.save()
 g.clip()
 g.beginPath()
 g.ellipse(r*.34,r*.3,r*.92,r*.88,0,0,TAU)
 g.fillStyle='#dd7020'
 g.fill()
 g.restore()
 // Highlight
 g.beginPath()
 g.ellipse(-r*.34,-r*.3,r*.28,r*.18,-.5,0,TAU)
 g.fillStyle='#ffd68a'
 g.fill()
 // Crisp outline
 g.beginPath()
 g.ellipse(0,0,r,r*.94,0,0,TAU)
 g.lineWidth=Math.max(1.4,r*.2)
 g.strokeStyle=INK
 g.stroke()
 // Tiny stem & leaf
 g.beginPath()
 g.moveTo(0,-r*.9)
 g.quadraticCurveTo(r*.2,-r*1.25,r*.55,-r*1.12)
 g.quadraticCurveTo(r*.35,-r*.78,0,-r*.9)
 g.closePath()
 g.fillStyle='#6ca656'
 g.fill()
 g.lineWidth=Math.max(1.1,r*.15)
 g.strokeStyle=INK
 g.stroke()
 g.restore()
}
