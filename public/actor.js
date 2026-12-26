// All poses share a foot anchor. Head layers also supply the lobby portraits.
const ink = '#422e32', ivory = '#fff5dd', paper = '#fff9e9', pink = '#f78e7e'
const residents = [
  {fur:'#f6af57', mark:'#b96037', shade:'#da8442', coat:'#397e8a', dark:'#275669', accent:'#ee5646',sky:'#ffd884'},
  {fur:'#fff3de', mark:'#d48b77', shade:'#efc4ac', coat:'#59986f', dark:'#326052', accent:'#dc5966',sky:'#abdccd'},
  {fur:'#fff0cf', mark:'#98513c', shade:'#e7bc90', coat:'#f0ab44', dark:'#b66843', accent:'#41857b',sky:'#f9b9a5'},
  {fur:'#a6a5ae', mark:'#4f485c', shade:'#817886', coat:'#dd674e', dark:'#9c4138', accent:'#edb653',sky:'#c4d4ef'},
  {fur:'#474458',mark:'#2c2c3b',shade:'#333041',coat:'#9672bd',dark:'#67497f',accent:'#fbd472',sky:'#b2e3a0'}
]
function pens(c){
  c.lineCap=c.lineJoin='round'
  function paint(p,f,s,w){
    if(f){c.fillStyle=f;c.fill(p)}
    if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke(p)}
  }
  return {
    path:(d,f=null,s=ink,w=1.65)=>paint(new Path2D(d),f,s,w),
    dot:(x,y,a,b,f,s=null,w=1.5,tilt=0)=>{
      const p=new Path2D()
      p.ellipse(x,y,a,b,tilt,0,Math.PI*2)
      paint(p,f,s,w)
    }
  }
}
function drawHead(c,n,pose,blink){
  const {path,dot}=pens(c), {fur,mark,shade,accent}=residents[n]
  const side=pose===1, back=pose===2
  // Ears behind the head stay visible above the paper edge.
  path('M-19 -7 Q-24 -32 -17 -27 L-4 -16 M6 -16 L17 -27 Q23 -32 19 -6',fur)
  path('M-17 -10 L-18 -23 L-8 -14 M9 -14 L18 -23 L16 -9',back?shade:pink,null)
  const contour='M-20 -4 Q-18 -17 -5 -17 Q8 -19 16 -12 Q20 -8 20 -1 C26 11 11 17 0 17 C-15 17 -26 10 -20 -4Z'
  path(contour,fur,null)
  path('M-20 -5 Q-15 11 0 12 Q15 13 20 5 Q17 17 0 17 Q-26 15 -20 -5',shade,null)
  if(n===4&&!back)path('M-12 11 L0 -10 L12 11 Q0 21 -12 11',ivory,null)
  if(n===0||n===3){
    path('M-8 -16 L-6 -10 Q-5 -8 -4 -11 L-4 -17 M-1 -17 L1 -9 Q2 -7 3 -10 L4 -17 M7 -16 L7 -11 Q8 -9 9 -11 L11 -15',mark,null)
    path('M-20 -2 Q-9 0 -20 1 M-20 3 Q-9 4 -19 6 M20 -3 Q10 0 20 1',mark,null)
  }
  if(n===2&&!back)dot(side?13:8,-3,7.2,9,mark)
  if(!back){
    c.save()
    if(side){c.translate(11,0);c.scale(.8,1)}
    if(n!==1)dot(0,8,side?11:10,6.5,ivory)
    for(const k of [-1,1]){
      if(k===1&&side)continue
      const x=side?-4:8*k
      dot(x+3.7*k,5.6,3.6,2.2,pink)
      if(n===4||n===2&&k===1)dot(x,-.4,3.15,3.9,ivory)
      if(blink)path('M'+(x-2)+' 0 q2 2 4 0',null,ink,1.9)
      else{
        dot(x,-.6,2.2,3.3,'#321f25')
        dot(x-.6,-2,.85,1,ivory)
      }
      if(n===0||n===1)path('M'+(x-1.6)+' -6 q2 -1.5 3 0',null,ink,1.1)
    }
    if(side)c.translate(6,0)
    path('M-2 3 Q0 2 2 3 L0 5 Z',n===1?pink:ink,ink,1)
    path('M0 5 Q-1 9 -4 7 M0 5 Q1 9 4 7',null,ink,1.35)
    c.restore()
    {
      path('M-15 5 L-24 3 M-15 8 L-23 10',null,ink,1.2)
      if(!side)path('M15 5 L24 3 M15 8 L23 10',null,ink,1.2)
    }
  }else if(n===0){
    path('M-8 -1 Q-1 8 8 -1 M-6 5 Q0 12 6 5',null,mark,2.5)
  }
  if(n>1)path(contour,null,ink,1.7)
  else path('M-19 -8 L-20 -4 C-26 10 -15 17 0 17 C11 17 26 11 20 -1 Q20 -6 18 -9 M-9 -16 Q0 -19 9 -16')
  if(n===1)path('M-19 -8 Q-18 -11 -15 -13 M14 -13 Q17 -11 18 -9')
  if(n===1){
    path('M-12 -15 Q-23 -27 -22 -13 Q-23 -5 -12 -15 Q-4 -5 -3 -15 Q-1 -24 -12 -15Z',accent)
    dot(-12,-15,3,3,'#ffd873',ink,1)
  }
  if(n===2)path('M-17 -10 Q-16 -21 -6 -16 L-10 -6Z','#e49839',null)
  path('M-12 10 l2 1 M-10 9 l2 1 M12 10 l-2 1',null,'#87493077',.9)
}

// Small, bounded sprite caches avoid re-drawing paths on every animation tick.
const layers=new Map(), portraits=new Map(), turns=new Map()
function layer(key,fn){
  if(!layers.has(key)){
    const raw=document.createElement('canvas'), sticker=document.createElement('canvas')
    raw.width=sticker.width=210;raw.height=sticker.height=222
    const ctx=raw.getContext('2d'), g=sticker.getContext('2d')
    ctx.setTransform(3,0,0,3,105,132);fn(ctx)
    for(let a=0;a<Math.PI*2;a+=Math.PI/6)g.drawImage(raw,5*Math.cos(a),5*Math.sin(a))
    g.globalCompositeOperation='source-in';g.fillStyle=paper;g.fillRect(0,0,210,222)
    g.globalCompositeOperation='source-over';g.drawImage(raw,0,0)
    layers.set(key,sticker)
  }
  return layers.get(key)
}
const head=(n,pose,blink)=>layer('h'+n+pose+blink,c=>drawHead(c,n,pose,blink))
export const fabrics=[null,['#b52e44','#6a1834','#ffe7ad'],['#324d8c','#182c52','#ffd55a'],['#49ad93','#10564f','#f9edc5'],['#803ea9','#46245e','#ffaf5d']]
function body(c,n,pose,step,outfit,sitting){
  const {path,dot}=pens(c), {fur,mark}=residents[n]
  const [coat,dark,accent]=fabrics[outfit]||[residents[n].coat,residents[n].dark,residents[n].accent]
  const side=pose===1,back=pose===2
  const gait=step/4
  // A curved tail peeks past the jacket on each step.
  {
    c.save();c.translate(-9,-12);c.rotate(gait*.14)
    const d='M1 2 C-19 3 -19 -9 -16 -15'
    path(d,null,ink,10);path(d,null,n===2?mark:fur,7)
    if(n!==2)path('M-17 -8 l-1 0 M-15 -3 l-1 1',null,mark,4)
    dot(-16,-15,3.4,3.4,ivory);c.restore()
  }
  for(const k of [-1,1]){
    if(sitting){
      dot(k*7,-8,9,6,dark,ink)
      dot(k*5,-5,6,4,fur,ink)
      continue
    }
    c.save();c.translate(side?0:k*6,-12)
    c.rotate(k*gait*(side?.8:.2))
    path('M-3 -1 L-3 7 Q-1 11 4 8 L3 -1Z',fur)
    dot(1,8.5,5,2.6,dark,ink,1.4)
    c.restore()
  }
  if(side)c.scale(.87,1)
  path('M-8 -39 Q-16 -30 -14 -13 Q0 -8 14 -13 Q16 -29 9 -39Z',coat)
  path('M-12 -18 Q0 -13 13 -18 L14 -13 Q1 -8 -14 -13Z',dark,null)
  if(outfit===1){
   // Jaket hoodie dengan resleting krem & saku depan
   if(!back){
    path('M-10 -37 Q0 -29 10 -37 Q13 -30 0 -27 Q-13 -30 -10 -37Z',dark,ink,1.1)
    path('M0 -30 L0 -12',null,accent,2.2)
    path('M-10 -20 h6 v5 h-6Z M4 -20 h6 v5 h-6Z',dark,ink,1)
   }else{
    path('M-9 -37 Q0 -26 9 -37 L7 -29 Q0 -23 -7 -29Z',dark,ink,1.1)
   }
  }else if(outfit===2){
   // Kemeja lurik garis-garis horizontal tradisional & kancing
   for(let y=-31;y<=-17;y+=4.5)path('M-13 '+y+' Q0 '+(y+2)+' 13 '+y,null,accent,1.7)
   if(!back){
    path('M-10 -36 L-1 -28 L-6 -24 L-12 -32Z M10 -36 L1 -28 L6 -24 L12 -32Z',ivory,ink,1.1)
    for(let y=-26;y<=-16;y+=5)dot(0,y,1.3,1.3,ivory,ink,.8)
   }
  }else if(outfit===3){
   // Sweater mint rajut dengan polkadot ceria & kerah putih
   for(const [dx,dy] of [[-8,-29],[0,-25],[8,-29],[-5,-20],[5,-20]])dot(dx,dy,2.3,2.3,accent,ink,.6)
   path('M-14 -16 Q0 -11 14 -16',null,ivory,2.4)
   if(!back)path('M-9 -36 Q0 -30 9 -36 L7 -31 Q0 -26 -7 -31Z',ivory,ink,1.1)
  }else if(outfit===4){
   // Rompi songket ungu di atas kemeja gading dengan bros emas
   if(!back){
    path('M-4 -36 L4 -36 L5 -12 L-5 -12Z',ivory,ink,.9)
    path('M-11 -35 L-3 -25 L-3 -13 M11 -35 L3 -25 L3 -13',null,accent,1.8)
    dot(0,-27,3,3,accent,ink,.9)
    path('M-11 -20 l3 -3 l3 3 l-3 3Z M5 -20 l3 -3 l3 3 l-3 3Z',accent,null)
   }else{
    path('M-9 -28 l9 -7 l9 7 l-9 7Z',null,accent,1.8)
   }
  }else{
   // Kaos kasual dengan motif kecil & selempang
   if(n===1){dot(-6,-24,1.5,1.5,ivory);dot(6,-24,1.5,1.5,ivory);dot(0,-19,1.5,1.5,ivory)}
   else path('M-2 -25 l2 -3 l2 3 l-2 3Z',ivory,null)
   if(!back){
    path('M-10 -36 Q0 -28 10 -36',null,accent,2.2)
    path('M-9 -32 L10 -13',null,ink,3.2)
    path('M-9 -32 L10 -13',null,'#db9d58',1.5)
   }
  }
  
  for(const k of [-1,1]){
    if(side&&k===1)continue
    c.save();c.translate(side?-4:k*11,-29);c.rotate(side?gait*.77:k*(-.24+gait*.27))
    dot(0,11,4,4,fur,ink)
    path('M-4 1 Q0 -4 4 1 L5 9 L-5 9 Z',coat,ink,1.45)
    path('M-4 6 L4 6',null,dark,2);c.restore()
  }
}
export function drawActor(ctx,{x,y,dir=Math.PI/2,moving=false,time=0,avatar=0,outfit=0,sitting=false,scale=1,id=avatar}){
  const n=Number(avatar)%5, t=time+n*462
  const facing=Math.cos(dir),pose=Math.abs(facing)>.69?1:Math.sin(dir)<0?2:0
  const mirror=facing<-.1?-1:1
  const old=turns.get(id)
  if(!old||old.pose!==pose||old.mirror!==mirror)turns.set(id,{pose,mirror,start:old?time:time-200})
  const phase=Math.min(1,Math.max(0,(time-turns.get(id).start)/150))
  const fold=Math.sin(phase*Math.PI)
  const wave=moving?Math.sin(t*.016):0
  const bounce=moving?Math.abs(wave)*3.4:Math.sin(t*.003)*.85
  const step=Math.round(wave*4)
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale)
  pens(ctx).dot(1,0,18,5,'#57352c48')
  ctx.scale(mirror*(1-.56*fold),1)
  ctx.translate(0,(sitting?5:0)-bounce*.48)
  ctx.drawImage(layer('b'+n+':'+outfit+':'+pose+step+':'+sitting,c=>body(c,n,pose,step,outfit,sitting)),-35,-44,70,74)
  ctx.translate(pose===1?2:0,-49-bounce*.52)
  ctx.rotate(wave*.065+Math.sin(t*.0022)*.023+fold*.11)
  ctx.drawImage(head(n,pose,t%3270<104),-35,-44,70,74)
  ctx.restore()
}
export function portrait(i){
  const n=Number(i)%5
  if(!portraits.has(n)){
    const tile=document.createElement('canvas')
    tile.width=tile.height=150
    const g=tile.getContext('2d')
    g.fillStyle=residents[n].sky;g.fillRect(0,0,150,150)
    g.drawImage(head(n,0,false),-30,-43)
    portraits.set(n,tile.toDataURL())
  }
  return '<img class="face" width="40" height="40" style="border-radius:50%;vertical-align:middle" draggable="false" alt="" src="'+portraits.get(n)+'">'
}



