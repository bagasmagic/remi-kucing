// All poses share a foot anchor. Head layers also supply the lobby portraits.
const ink = '#422e32', ivory = '#fff5dd', paper = '#fff9e9', pink = '#f78e7e'
const residents = [
  {fur:'#f6af57', mark:'#b96037', shade:'#da8442', coat:'#397e8a', dark:'#275669', accent:'#ee5646',sky:'#ffd884'},
  {fur:'#fff3de', mark:'#d48b77', shade:'#efc4ac', coat:'#59986f', dark:'#326052', accent:'#dc5966',sky:'#abdccd'},
  {fur:'#fff0cf', mark:'#98513c', shade:'#e7bc90', coat:'#f0ab44', dark:'#b66843', accent:'#41857b',sky:'#f9b9a5'},
  {fur:'#a6a5ae', mark:'#4f485c', shade:'#817886', coat:'#dd674e', dark:'#9c4138', accent:'#edb653',sky:'#c4d4ef'},
  {fur:'#474458',mark:'#2c2c3b',shade:'#333041',coat:'#9672bd',dark:'#67497f',accent:'#fbd472',sky:'#b2e3a0'},
  {fur:'#f9e6c7',mark:'#705048',shade:'#ddb798',coat:'#407a91',sky:'#b6e1ed',dark:ink,accent:pink},
  {fur:'#fdf7ef',mark:'#ad7257',shade:'#f1d3bf',coat:'#ba4554',sky:'#f3c6dd',dark:ink,accent:pink},
  {fur:'#cd9266',mark:'#703d33',shade:'#ac684a',coat:'#47886f',sky:'#efce78',dark:ink,accent:pink}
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
  if(n===5)path('M-17 -5 Q-15 -14 0 -9 Q16 -14 17 -5 Q14 11 0 13 Q-14 11 -17 -5',mark,null)
  if(n===6)path('M-18 -9 Q-10 -20 -2 -16 Q-9 -1 -18 -9 M6 -15 Q21 -11 19 1 Q8 2 6 -15',mark,null)
  if(n===7)for(const x of [-13,-6,2,10])dot(x,-12+Math.abs(x)/4,2,2.7,mark)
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
      if(n===5||n===4||n===2&&k===1)dot(x,-.4,3.15,3.9,ivory)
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
function layer(key,fn,w=210,h=222,ox=105,oy=132){
  if(!layers.has(key)){
    const raw=document.createElement('canvas'), sticker=document.createElement('canvas')
    raw.width=sticker.width=w;raw.height=sticker.height=h
    const ctx=raw.getContext('2d'), g=sticker.getContext('2d')
    ctx.setTransform(3,0,0,3,ox,oy);fn(ctx)
    for(let a=0;a<Math.PI*2;a+=Math.PI/6)g.drawImage(raw,8*Math.cos(a),8*Math.sin(a))
    g.globalCompositeOperation='source-in';g.fillStyle=paper;g.fillRect(0,0,w,h)
    g.globalCompositeOperation='source-over';g.drawImage(raw,0,0)
    layers.set(key,sticker)
  }
  return layers.get(key)
}
const head=(n,pose,blink)=>layer('h'+n+pose+blink,c=>drawHead(c,n,pose,blink))
export const fabrics=[['#46998e','#326960',ivory],['#c04249','#812d39',ivory],['#344877','#222e55','#ffc340'],['#8ac699','#508968',ivory],['#87365c','#582343','#ffbe48'],['#496f9c','#2e4a6e','#f5c762'],['#d4694a','#9c3e2c','#ffe082'],['#2c3852','#1b2338','#ffd257']]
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
  // Keep costume details below the moving chin. The near sleeve is drawn last.
  if(outfit===1){
    path('M-13 -15 Q0 -11 13 -15',null,ivory,2)
    if(!back){
      path('M-1 -33V-12',null,dark,1.5)
      for(const y of [-28,-22,-16])dot(1,y,1.4,1.4,ivory)
      path('M-10 -18l5 -3 M10 -18l-5 -3',null,ivory,2)
    }
  }else if(outfit===2){
    path(back?'M-11 -35H11V-22H-11Z':'M-13 -31L0 -24L13 -31L10 -37H-10Z',ivory,ink,1)
    path(back?'M-9 -32V-24H9V-32':'M-11 -32L0 -26L11 -32',null,coat,1.5)
    if(!back){
      path('M0 -26Q-6 -23 -5 -16Q0 -17 0 -23Q0 -17 5 -16Q6 -23 0 -26',accent,ink,1.1)
      dot(0,-25,2.4,2.4,accent,ink,1)
    }
  }else if(outfit===3){
    path('M-12 -32Q-16 -41 0 -39Q16 -41 12 -32Q0 -22 -12 -32Z',dark,ink,1.3)
    if(!back){
      path('M-6 -21H6L9 -15Q0 -12 -9 -15Z',coat,dark,1.1)
      path('M-5 -31v7M-1 -30v5',null,ivory,1.5)
      dot(6,-24,2.3,1.6,ivory)
      for(const k of [-1,0,1])dot(6+k*2.1,-27+Math.abs(k)*.6,.8,1,ivory)
    }
  }else if(outfit===4){
    if(!back)path('M-9 -35L7 -20 M9 -35L0 -27',null,accent,2.4)
    for(const x of [-8,8])path('M'+x+' -27 l2 2 -2 2 -2 -2Z',accent,null)
    path('M-13 -20Q0 -17 13 -20',null,accent,3.2)
    if(!back)path('M5 -21Q11 -22 9 -17L12 -10L7 -9L6 -16Q1 -16 5 -21Z',accent,ink,1)
  }else if(outfit===5){
    path('M-13 -34Q-6 -26 0 -30Q6 -26 13 -34L9 -39H-9Z',dark,ink,1.2)
    if(!back){
      path('M0 -30V-12',null,dark,1.6)
      for(const y of [-26,-20,-15])dot(2,y,1.3,1.3,accent,ink,.8)
      path('M-10 -24H-4V-19H-10Z M4 -24H10V-19H4Z',dark,ink,1)
    }else{
      path('M-10 -28H10',null,accent,1.5)
    }
  }else if(outfit===6){
    if(!back){
      path('M-8 -36L6 -19 M8 -36L-2 -25',null,ivory,2.4)
      path('M-13 -21Q0 -18 13 -21L14 -15Q0 -12 -14 -15Z',accent,ink,1.2)
      dot(0,-17,2.4,2.4,'#e85563',ink,.8)
    }else{
      path('M-13 -21Q0 -18 13 -21L14 -15Q0 -12 -14 -15Z',accent,ink,1.2)
      path('M-7 -24H7V-13H-7Z',accent,ink,1.2)
    }
  }else if(outfit===7){
    path('M-12 -36Q0 -28 12 -36L14 -31Q0 -24 -14 -31Z',accent,ink,1.2)
    path('M-13 -14Q0 -10 13 -14',null,accent,2.6)
    if(!back){
      dot(0,-22,3.4,3.4,accent,ink,1)
      dot(0,-22,1.4,1.4,ivory,null,0)
    }
  }else{
    path('M-13 -15Q0 -11 13 -15',null,ivory,2)
    path(back?'M10 -34L-10 -15':'M-10 -34L9 -15',null,ink,4)
    path(back?'M10 -34L-10 -15':'M-10 -34L9 -15',null,'#da9047',2.5)
    if(!back){
      path('M0 -21Q5 -23 11 -21L12 -14Q7 -10 1 -12Z','#df984c',ink,1.4)
      path('M1 -19Q6 -16 11 -19',null,ink,1)
      dot(6,-18,1.2,1.2,ivory)
    }
  }
  for(const k of [-1,1]){
    if(side&&k===1)continue
    c.save();c.translate(side?-4:k*11,-29);c.rotate(side?gait*.77:k*(-.24+gait*.27))
    dot(0,11,4,4,fur,ink)
    path('M-4 1 Q0 -4 4 1 L5 9 L-5 9 Z',outfit===1?ivory:coat,ink,1.45)
    path('M-4 6 L4 6',null,[ivory,coat,ivory,dark,accent,accent,accent,accent][outfit]||ivory,2);c.restore()
  }
}
function drawAccessory(c,accessory,pose){
  const {path,dot}=pens(c)
  if(accessory===1){
    path('M8 -17 Q-2 -28 0 -15 Q0 -10 8 -15 Q19 -8 17 -20 Q15 -24 8 -17Z','#e85563')
    dot(8,-16,2,2,'#ffcf59',ink,1)
  }else if(accessory===2){
    path('M-5 -17 Q-13 -32 1 -24 Q5 -35 12 -25 Q12 -16 -5 -17Z','#79b961')
    path('M-5 -17 L5 -24',null,ink,1)
  }else if(accessory===3&&pose!==2){
    if(pose===1){
      dot(7,-0.5,5.2,4.6,'#fffef255',ink,1.7)
      path('M2 -1L-11 -3',null,ink,1.5)
    }else{
      dot(-8,-0.5,5.5,4.8,'#fffef255',ink,1.7)
      dot(8,-0.5,5.5,4.8,'#fffef255',ink,1.7)
      path('M-2.5 -0.8Q0 -2.4 2.5 -0.8',null,ink,1.6)
      path('M-13.5 -1L-19 -2 M13.5 -1L19 -2',null,ink,1.4)
    }
  }
}
function sleepingCat(c,n,outfit,accessory){
  c.save()
  c.translate(-16,-6)
  c.rotate(1.48)
  body(c,n,0,0,outfit,false)
  c.translate(0,-47)
  c.rotate(-0.18)
  drawHead(c,n,0,true)
  drawAccessory(c,accessory,0)
  c.restore()
}
export function drawActor(ctx,{x,y,dir=Math.PI/2,moving=false,time=0,avatar=0,outfit=0,sitting=false,sleeping=false,scale=1,id=avatar,accessory=0}){
  const n=Number(avatar)%residents.length, t=time+n*462
  if(sleeping){
    const breath=1+Math.sin(t*.0025)*.025
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.translate(18,-8)
    pens(ctx).dot(16,2,34,7,'#57352c40')
    ctx.translate(16,-6);ctx.scale(breath,2-breath);ctx.translate(-16,6)
    ctx.drawImage(layer('sleep'+n+':'+outfit+':'+accessory,c=>sleepingCat(c,n,outfit,accessory),420,240,150,150),-50,-50,140,80)
    ctx.restore()
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.translate(18,-8)
    ctx.font='900 10px Nunito, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
    for(let i=0;i<2;i++){
      const p=((t/2200)+i*.5)%1
      ctx.globalAlpha=Math.sin(p*Math.PI)
      const zx=36+p*10+i*4,zy=-28-p*26
      ctx.lineWidth=2.5;ctx.strokeStyle=paper;ctx.strokeText(i?'Z':'z',zx,zy)
      ctx.fillStyle=ink;ctx.fillText(i?'Z':'z',zx,zy)
    }
    ctx.restore()
    return
  }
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
  drawAccessory(ctx,accessory,pose)
  ctx.restore()
}
export function portrait(i){
  const n=Number(i)%residents.length
  if(!portraits.has(n)){
    const tile=document.createElement('canvas')
    tile.width=tile.height=150
    const g=tile.getContext('2d')
    g.fillStyle=residents[n].fur;g.fillRect(0,0,150,150)
    g.drawImage(head(n,0,false),52,84,106,106,0,0,150,150)
    portraits.set(n,tile.toDataURL())
  }
  return '<img class="face" width="40" height="40" style="border-radius:50%;vertical-align:middle" draggable="false" alt="" src="'+portraits.get(n)+'">'
}



