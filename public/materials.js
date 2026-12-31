// Transparent material tiles retain the paint and dye chosen by the player.
// Build them once. No random samples or image reads in the animation loop.
const tiles=new Map(),patterns=new WeakMap()
function material(kind){
 if(tiles.has(kind))return tiles.get(kind)
 const tile=document.createElement('canvas')
 const n=tile.width=tile.height=kind==='wood'||kind==='pile'?480:240
 const g=tile.getContext('2d')
 let seed=421
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 g.lineCap='round'
 if(kind==='pile'){
  // Short bent fibres lie in irregular tufts. Wrap the edges for a seamless nap.
  const tau=Math.PI*2
  for(let k=0;k<7200;k++){
   const x=rand()*n,y=rand()*n
   const angle=-1.3+.6*Math.sin(x*tau*3/n)+.45*Math.cos(y*tau*4/n)+(rand()-.5)*1.9
   const light=rand()
   for(let f=0;f<4;f++){
    const a=angle+(rand()-.5)*.85,len=3+rand()*8
    const u=x+rand()*7-3,v=y+rand()*6-3
    const dx=Math.cos(a)*len,dy=Math.sin(a)*len
    const shade=light+rand()*.44
    g.lineWidth=.75+rand()*1.2
    g.strokeStyle=shade<.65?'#200f223a':shade<.92?'#29132720':'#fff2de38'
    const ox=u<16?n:u>n-16?-n:0,oy=v<16?n:v>n-16?-n:0
    g.beginPath()
    for(const px of ox?[u,u+ox]:[u])for(const py of oy?[v,v+oy]:[v]){
     g.moveTo(px,py)
     g.quadraticCurveTo(px+dx*.4-dy*.16,py+dy*.4+dx*.16,px+dx,py+dy)
    }
    g.stroke()
   }
  }
 }else if(kind==='wood'){
  // Periodic grain curves around knots. The same tile rotates for uprights.
  const knots=[[108,84],[365,215],[187,371]]
  for(let y=2;y<n;y+=3+rand()*5){
   const phase=rand()*6
   g.beginPath()
   for(let x=0;x<=n;x+=3){
    const t=x/n*Math.PI*2
    let v=y+Math.sin(t*2+y*.04)*2+Math.sin(t*4+phase)*.8
    for(const [a,b] of knots){
     const dy=y-b
     if(Math.abs(dy)<27)v+=Math.sign(dy)*11*Math.exp(-(((x-a)/49)**2)-Math.abs(dy)/14)
    }
    g.lineTo(x,v)
   }
   g.strokeStyle=rand()<.38?'#ffe0a442':'#632f183b'
   g.lineWidth=.7+rand()*1.6;g.stroke()
  }
  for(const [x,y] of knots)for(const r of [4,9,16,25]){
   g.beginPath();g.ellipse(x,y,r,r*.34,0,0,Math.PI*2)
   g.strokeStyle='#61291545';g.lineWidth=1.4;g.stroke()
   if(r===4){g.fillStyle='#53271970';g.fill()}
  }
  for(let i=0;i<430;i++){
   g.fillStyle=i%2?'#62311836':'#ffe8b640'
   g.fillRect(rand()*n,rand()*n,rand()*26+3,1)
  }
 }else{
  const soil=kind==='soil',stone=kind==='stone'
  for(let i=0;i<1400;i++){
   const x=rand()*n,y=rand()*n,r=rand()**3*(soil?2.6:stone?1.8:1.2)+.35
   g.fillStyle=i%2?'#fff7db59':soil?'#68331145':'#6235242d'
   g.beginPath();g.ellipse(x,y,r*(soil?1.55:1),r*.72,rand()-.5,0,Math.PI*2);g.fill()
   if(soil&&r>2.3){g.fillStyle='#fff2c695';g.fillRect(x-1,y-1,r,1)}
  }
  if(!soil)for(let i=0;i<65;i++){
   const x=rand()*n,y=rand()*n
   g.fillStyle=i%2?'#fff7d91e':'#8449280d'
   g.beginPath();g.ellipse(x,y,rand()*13+3,rand()*5+2,rand()-.5,0,Math.PI*2);g.fill()
  }
 }
 tiles.set(kind,tile)
 return tile
}

// Fill the current path without changing the caller's paint or transform.
export function texture(g,kind,scale=1,vertical=false){
 let cache=patterns.get(g)
 if(!cache){cache=new Map();patterns.set(g,cache)}
 const key=kind+scale+vertical
 if(!cache.has(key)){
  const pattern=g.createPattern(material(kind),'repeat')
  pattern.setTransform(new DOMMatrix().rotate(vertical?90:0).scale(scale))
  cache.set(key,pattern)
 }
 g.save()
 if(kind==='pile')g.globalAlpha*=.64
 if(kind==='plaster')g.globalAlpha*=.72
 g.fillStyle=cache.get(key);g.fill();g.restore()
}
export function textureTile(tile,kind){
 const g=tile.getContext('2d')
 g.beginPath();g.rect(0,0,tile.width,tile.height);texture(g,kind)
}
