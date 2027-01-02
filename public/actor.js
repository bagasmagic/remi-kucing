import {contact,cast,silhouette} from './lighting.js'
import {umbrella} from './weather.js'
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
// Oyen uses the actual app icon in a circular portrait like other residents,
// clip only the outer yellow field when attaching the head to the body.
residents.push(residents[0],
  {...residents[4],fur:'#242631',shade:'#141520',sky:'#ffc767'},
  {...residents[3],fur:'#35323a',shade:'#221f2c',mark:'#ed9853',sky:'#9cdace'},
  {...residents[7],fur:'#ac6346',shade:'#85432f',mark:'#66362c',sky:'#ffda99'},
  {...residents[1],fur:'#e0ebf1',shade:'#b4c7da',mark:'#7186a2',sky:'#efb5c2'}
)
const mascot=typeof Image==='undefined'?null:new Image()
if(mascot)mascot.src='/icon-512.png'
function iconHead(c){
 c.save()
 c.scale(.095,.095);c.translate(-256,-292)
 const edge=new Path2D('M49 256 Q21 27 69 25 Q98 20 172 114 Q251 93 337 114 Q420 14 449 25 Q491 36 462 258 L483 329 L476 376 Q442 473 256 474 Q68 470 35 383 L30 332Z')
 c.clip(edge);c.drawImage(mascot,0,0,512,512);c.restore()
}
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
  if(n===8&&pose!==2&&mascot?.naturalWidth)return iconHead(c)
  if(n===8)n=0
  const side=pose===1, back=pose===2
  // Ears behind the head stay visible above the paper edge.
  path('M-19 -7 Q-24 -32 -17 -27 L-4 -16 M6 -16 L17 -27 Q23 -32 19 -6',fur)
  path('M-17 -10 L-18 -23 L-8 -14 M9 -14 L18 -23 L16 -9',back?shade:pink,null)
  const contour='M-20 -4 Q-18 -17 -5 -17 Q8 -19 16 -12 Q20 -8 20 -1 C26 11 11 17 0 17 C-15 17 -26 10 -20 -4Z'
  path(contour,fur,null)
  path('M-20 -5 Q-15 11 0 12 Q15 13 20 5 Q17 17 0 17 Q-26 15 -20 -5',shade,null)
  if(n===10){
    path('M-18 -7 Q-14 -17 -3 -16 L-7 -9 Q-9 -5 -18 -7 M10 -12 Q18 -9 19 0 L12 -3Z',mark,null)
    dot(-14,4,4,3,mark)
  }
  if(n===11||n===12){
    for(const x of [-7,0,7])path('M'+(x-2)+' -15 q2 '+(x?15:21)+' 4 0Z',mark,null)
    if(n===12)path('M-19 -4 Q-18 -12 -5 -7 L-1 0 Q-10 8 -19 -4 M19 -4 Q18 -12 5 -7 L1 0 Q10 8 19 -4',mark,null)
  }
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
    if(n!==1&&n!==9)dot(0,8,side?11:10,6.5,ivory)
    for(const k of [-1,1]){
      if(k===1&&side)continue
      const x=side?-4:8*k
      if(n!==9)dot(x+3.7*k,5.6,3.6,2.2,pink)
      if(n===5||n===4||n===2&&k===1)dot(x,-.4,3.15,3.9,ivory)
      if(n>=9&&!blink)dot(x,-.5,3.65,4.35,['#ffca59','#98dfaa','#ffdc86','#a6eeff'][n-9])
      if(blink)path('M'+(x-2)+' 0 q2 2 4 0',null,n===9||n===10?ivory:ink,1.9)
      else{
        dot(x,-.6,2.2,3.3,'#321f25')
        dot(x-.6,-2,.85,1,ivory)
      }
      if(n===0||n===1)path('M'+(x-1.6)+' -6 q2 -1.5 3 0',null,ink,1.1)
    }
    if(side)c.translate(6,0)
    path('M-2 3 Q0 2 2 3 L0 5 Z',n===1||n===9?pink:ink,ink,1)
    path('M0 5 Q-1 9 -4 7 M0 5 Q1 9 4 7',null,n===9?ivory:ink,1.35)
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
const previewLayers=new Map()
function layer(key,fn,w=210,h=222,ox=105,oy=132,density=1){
  const cache=density===1?layers:previewLayers
  w*=density;h*=density
  if(!cache.has(key)){
    const raw=document.createElement('canvas'), sticker=document.createElement('canvas')
    raw.width=sticker.width=w;raw.height=sticker.height=h
    const ctx=raw.getContext('2d'), g=sticker.getContext('2d')
    ctx.scale(density,density);ctx.transform(3,0,0,3,ox,oy);fn(ctx)
    for(let a=0;a<Math.PI*2;a+=Math.PI/6)g.drawImage(raw,8*density*Math.cos(a),8*density*Math.sin(a))
    g.globalCompositeOperation='source-in';g.fillStyle=paper;g.fillRect(0,0,w,h)
    g.globalCompositeOperation='source-over'
    // Leave the neckline open so there is no sticker seam across the collar.
    if(key.startsWith('h')){
      g.clearRect(57*density,147*density,96*density,74*density)
    }
    g.drawImage(raw,0,0)
    if(cache.size>=(density===1?128:5))cache.delete(cache.keys().next().value)
    cache.set(key,sticker)
  }
  return cache.get(key)
}
if(mascot)mascot.onload=()=>{previewLayers.clear();for(const k of layers.keys())if(/^(h8|sleep8)/.test(k))layers.delete(k)}
const head=(n,pose,blink,density=1)=>layer('h'+n+pose+blink,c=>drawHead(c,n,pose,blink),210,222,105,132,density)
export const fabrics=[['#46998e','#326960',ivory],['#c04249','#812d39',ivory],['#344877','#222e55','#ffc340'],['#8ac699','#508968',ivory],['#87365c','#582343','#ffbe48'],['#496f9c','#2e4a6e','#f5c762'],['#d4694a','#9c3e2c','#ffe082'],['#2c3852','#1b2338','#ffd257'],['#e73543','#84152d',ivory]]
// Coordinates relative to the feet. A pose is mirrored only after assembly.
const joints=[
  {neck:[0,-49],shoulder:11,hip:6,grip:[23,-29],width:1},
  {neck:[2,-49],shoulder:4,hip:0,grip:[26,-28],width:.87},
  {neck:[0,-49],shoulder:11,hip:6,grip:[24,-29],width:1}
]
function garment(outfit=0){
  const [coat,dark,accent]=fabrics[outfit]||fabrics[0]
  return {id:outfit,coat,dark,accent,short:outfit===8||outfit===0||outfit===2,flare:[0,0,0,0,1,0,1.6,1][outfit]||0,sleeve:outfit===1?ivory:coat,
    cuff:[ivory,coat,ivory,dark,accent,accent,accent,accent][outfit]||ivory}
}
function body(c,n,pose,step,outfit,sitting,shopping,handsBusy,holding){
  const rig=joints[pose],gait=step/4,cloth=garment(outfit)
  tail(c,n,gait,holding&&pose===2)
  legs(c,n,rig,gait,sitting,cloth.dark)
  c.save();c.scale(rig.width,1)
  // Keep the shoulders fixed while the hem follows the stride or rests on the lap.
  c.save()
  c.translate(0,-29)
  if(sitting)c.scale(1.04,.86)
  else if(step){
    const drape=[.018,.014,.02,.022,.045,.012,.062,.083][outfit]||.018
    c.transform(1,0,-gait*drape,1-.025*Math.abs(gait),0,0)
  }
  c.translate(0,29)
  jacket(c,pose,outfit,cloth)
  c.restore()
  if(!handsBusy)arms(c,n,pose,gait,cloth,shopping,holding)
  c.restore()
}
function tail(c,n,gait,flip){
  const {path,dot}=pens(c),{fur,mark}=residents[n]
  // A curved tail peeks past the jacket on each step.
  {
    c.save();if(flip)c.scale(-1,1)
    c.translate(-9,-12);c.rotate(gait*.14)
    const d='M1 2 C-19 3 -19 -9 -16 -15'
    path(d,null,ink,10);path(d,null,n===2?mark:fur,7)
    if(n!==2)path('M-17 -8 l-1 0 M-15 -3 l-1 1',null,mark,4)
    dot(-16,-15,3.4,3.4,ivory);c.restore()
  }
}
function legs(c,n,rig,gait,sitting,dark){
  const {path,dot}=pens(c),{fur}=residents[n]
  for(const k of [-1,1]){
    if(sitting){
      dot(k*7,-8,9,6,dark,ink)
      dot(k*5,-5,6,4,fur,ink)
      continue
    }
    c.save();c.translate(k*rig.hip,-12)
    c.rotate(k*gait*(rig.hip ? .2 : .8))
    path('M-3 -1 L-3 7 Q-1 11 4 8 L3 -1Z',fur)
    dot(1,8.5,5,2.6,dark,ink,1.4)
    c.restore()
  }
}
function fabricLight(c,left,right,base,shadow){
  const g=c.createLinearGradient(left,0,right,0)
  for(const [at,col] of [[0,shadow],[.18,base],[.33,base],[.67,base],[1,shadow]])g.addColorStop(at,col)
  return g
}
// The chin ends at -32. Keep the collar and fasteners below it in both views.
const patterns=[
 'M-7 -35 Q-13 -34 -14 -27 Q-13 -20 -15 -13 Q-2 -8 15 -13 Q13 -20 14 -27 Q13 -34 7 -35Z',
 'M-7 -35 Q-15 -34 -15 -27 Q-17 -19 -14 -15 L-13 -11 Q0 -8 13 -11 L14 -15 Q17 -19 15 -27 Q15 -34 7 -35Z',
 'M-8 -35 Q-16 -33 -14 -24 L-14 -13 Q0 -8 14 -13 L14 -24 Q16 -33 8 -35Z',
 'M-9 -35 Q-17 -31 -15 -22 Q-18 -16 -14 -13 L-14 -10 Q0 -7 14 -10 L14 -13 Q18 -16 15 -22 Q17 -31 9 -35Z',
 'M-9 -35 Q-15 -33 -13 -22 Q-13 -17 -16 -10 Q0 -6 16 -10 Q13 -17 13 -22 Q15 -33 9 -35Z',
 'M-7 -35 Q-15 -34 -14 -26 L-14 -12 Q0 -9 14 -12 L14 -26 Q15 -34 7 -35Z',
 'M-7 -35 Q-14 -32 -12 -22 Q-14 -14 -17 -10 Q0 -5 17 -10 Q14 -14 12 -22 Q14 -32 7 -35Z',
 'M-8 -35 Q-13 -32 -12 -25 Q-13 -16 -19 -9 Q0 -3 19 -9 Q13 -16 12 -25 Q13 -32 8 -35Z'
]
function jacket(c,pose,outfit,{coat,dark,accent}){
  const {path,dot}=pens(c),back=pose===2,side=pose===1
  const cut=patterns[outfit]||patterns[0]
  const gold='#ffe29b',shade='#30162d4d'
  path(cut,fabricLight(c,-15,16,coat,dark),ink,1.45)
  c.save();c.clip(new Path2D(cut))
  // Volume across the shoulders, folds pulled toward the waist.
  path('M-15 -34 Q-1 -25 15 -34 L16 -26 Q1 -24 -15 -29Z',shade,null)
  path('M-10 -29 Q-6 -24 -7 -16 L-9 -13 Q-8 -22 -12 -25Z','#fff8db31',null)
  path('M-13 -19L-5 -16L-12 -17 M14 -20L6 -15L14 -17 M10 -29Q8 -23 13 -18L15 -29Z',shade,null)
  const belt=(y,col,width)=>{
    const d='M-18 '+y+' q18 5 36 0'
    path(d,null,dark,width+1.4);path(d,null,col,width)
    path('M-18 '+(y-width*.35)+' q18 5 36 0',null,'#fff7d582',.65)
  }
  const face=fn=>{
    c.save()
    // Front panel rolls around the belly in profile. The seam and hem stay put.
    if(side){c.translate(10,0);c.scale(.55,1)}
    fn();c.restore()
  }
  const stud=(x,y,col)=>{dot(x,y,1.25,1.25,col,dark,.65);dot(x-.32,y-.4,.42,.4,ivory)}
  const cherry=(x,y,s)=>{
    c.save();c.translate(x,y);c.scale(s,s)
    path('M-3 0Q0 -2 0 -5L3 1',null,'#5a833f',1.3)
    path('M0 -4Q1 -8 5 -6Q4 -3 0 -4Z','#9ed46f',null)
    for(const k of [-1,1]){
      dot(k*2.6,k*.5,2.6,2.5,'#f34749',ivory,.85)
      dot(k*2.6-.7,k*.5-.8,.7,.65,ivory)
    }
    c.restore()
  }
  if(outfit===8){
    belt(-14,ivory,1)
    face(()=>{
      path('M-10 -33L0 -27L10 -33',null,ivory,2)
      if(!back)path('M5 -27h5v4l-2.5 2L5 -23Z',gold,dark,.8)
      c.fillStyle=ivory;c.font='900 '+(back?14:10)+'px sans-serif';c.textAlign='center'
      c.fillText('10',back?0:-2,-16)
    })
  }else if(outfit===0){
    belt(-15,ivory,1.35)
    if(!back)face(()=>path('M-9 -33Q0 -23 9 -33',null,ivory,2.1))
    path(back?'M10 -34L-10 -13':side?'M-6 -34L12 -16':'M-10 -33L8 -15',null,ink,4.5)
    path(back?'M10 -34L-10 -13':side?'M-6 -34L12 -16':'M-10 -33L8 -15',null,'#be743a',2.6)
    if(!back){
      c.save();c.translate(side?3:-2,0)
      path('M0 -21Q5 -22 12 -21L12 -13Q8 -10 1 -12Z','#c9793a',ink,1.25)
      path('M0 -21H12L11 -18Q6 -15 1 -18Z','#efa954',ink,1)
      stud(6,-17,gold);c.restore()
    }
  }else if(outfit===1){
    belt(-14,dark,3.6);belt(-14,ivory,1.25)
    if(back)cherry(0,-21,1.15)
    else face(()=>{
      path('M-9 -33Q0 -24 9 -33',null,dark,4)
      path('M-9 -33Q0 -24 9 -33',null,ivory,1.3)
      path('M-1 -28V-10',null,dark,1.5)
      path('M1 -27V-10',null,'#ffb7a655',.8)
      for(const y of [-25.8,-20.9,-16])stud(.5,y,ivory)
      path('M-10 -16l4 -4 M10 -16l-4 -4',null,ivory,1.3)
      cherry(5.4,-24,.56)
    })
  }else if(outfit===2){
    belt(-15,ivory,1.15)
    if(back||side){
      c.save();if(side)c.translate(-12,0)
      path('M-11 -34H11V-22Q0 -20 -11 -22Z',ivory,ink,1)
      path('M-9 -32V-24H9V-32',null,coat,1.4);c.restore()
    }
    if(!back)face(()=>{
      path('M-14 -31L0 -22L14 -31L10 -36H-10Z',ivory,ink,1)
      path('M-13 -32L0 -24L13 -32',null,coat,1.3)
      path('M0 -24Q-6 -22 -5 -15Q-1 -16 0 -21Q1 -16 5 -15Q6 -22 0 -24',accent,ink,1)
      dot(0,-23,2.3,2,accent,ink,.8)
    })
  }else if(outfit===3){
    belt(-13,dark,2.8)
    if(!back)face(()=>{
      path('M-5 -20H5L9 -14Q0 -12 -9 -14Z',coat,dark,1)
      path('M-5 -19L-8 -15 M5 -19L8 -15',null,ivory,.85)
      for(const x of [-3,3]){
        path('M'+x+' -30l'+(x*.4)+' 8',null,ivory,1.25)
        dot(x*1.4,-22,.8,1,dark)
      }
    })
  }else if(outfit===4||outfit===6){
    const silk=outfit===6
    path('M-11 -19L-16 -8H-10L-7 -17 M8 -18L7 -7H14Z',shade,null)
    if(!back)face(()=>{
      const cross='M-10 -34L5 -18 M10 -34L0 -24'
      path(cross,null,dark,4.5);path(cross,null,silk?ivory:accent,2.6)
    })
    if(!silk){
      for(let i=-3;i<=3;i++)path('M'+(i*4.5)+' -14l1.6 1.7 -1.6 1.7 -1.6 -1.7Z',gold,null)
      belt(-19,accent,2.7)
      if(!back&&!side)path('M4 -18Q10 -21 9 -16L12 -11L7 -10L6 -15Q2 -15 4 -18Z',accent,ink,.8)
    }else{
      belt(-19,accent,5)
      if(back){
        path('M0 -18Q-10 -26 -8 -15L-7 -12L0 -16Q10 -10 8 -20L7 -22Z',accent,ink,1)
      }
      face(()=>dot(0,-16.8,2.2,2,'#df5251',ink,.9))
    }
  }else if(outfit===5){
    belt(-14,dark,2.5)
    path('M-14 -26Q0 -24 14 -26 M-14 -12Q0 -10 14 -12',null,'#e8c987',.8)
    if(!back)face(()=>{
      path('M-1 -31V-11',null,dark,2.1)
      path('M-12 -33L-6 -25L0 -30L6 -25L12 -33',coat,ink,1.1)
      for(const y of [-26,-21,-16])stud(.7,y,accent)
      for(const k of [-1,1]){
        c.save();c.translate(5.9*k,-23)
        path('M-2.6 0H2.6V4L0 5L-2.6 4Z',dark,'#d0b486',.65)
        path('M-2.6 0L0 2L2.6 0','#779fc0',null);c.restore()
      }
    })
  }else if(outfit===7){
    for(const k of [-1,1]){
      c.save();c.scale(k,1)
      path('M4 -28Q5 -18 12 -7L5 -7Z',dark,null)
      path('M8 -28Q10 -16 16 -8L12 -8Z','#91b4ec44',null);c.restore()
    }
    belt(-12,accent,2.1)
    path('M-15 -32Q0 -22 15 -32',null,accent,3.5)
    if(back)path('M-6 -24L-3 -21L0 -26L3 -21L6 -24L4 -17H-4Z',accent,ink,1)
    else face(()=>{
      path('M0 -25V-8',null,accent,1.2)
      dot(0,-23,3.9,3.9,accent,ink,1)
      dot(0,-23,2.3,2.3,'#c94442',ink,.6)
      dot(-.5,-23.7,.8,.8,ivory)
    })
  }
  c.restore()
  if(outfit===3){
    c.save();if(side){c.translate(-9,0);c.scale(.66,1)}
    path(back||side?'M-14 -33Q-17 -18 0 -18Q17 -18 14 -33Q0 -29 -14 -33Z':'M-15 -34Q-21 -26 -5 -26L0 -29L5 -26Q21 -26 15 -34Q0 -30 -15 -34Z',dark,ink,1.2)
    path(back||side?'M-11 -31Q-10 -22 0 -21Q10 -22 11 -31':'M-14 -32Q-13 -28 -6 -28 M14 -32Q13 -28 6 -28',null,coat,2.7)
    c.restore()
  }
}
const garmentImages=new Map()
export function drawGarment(c,id){
  const cloth=garment(id)
  jacket(c,0,id,cloth)
  arms(c,0,0,0,cloth,false,false,true)
}
export function outfitIcon(id){
  if(!garmentImages.has(id)){
    const tile=document.createElement('canvas')
    tile.width=tile.height=144
    const c=tile.getContext('2d'),cloth=garment(id)
    c.setTransform(3,0,0,3,72,134)
    drawGarment(c,id)
    garmentImages.set(id,tile.toDataURL())
  }
  return garmentImages.get(id)
}
function arms(c,n,pose,gait,{id,sleeve,cuff,flare,dark,short},shopping,holding,icon=false){
  const {path,dot}=pens(c),{fur}=residents[n],side=pose===1,back=pose===2
  for(const k of [-1,1]){
    if(side&&k===1&&!(holding&&shopping))continue
    if(holding&&k===(side||back?-1:1))continue
    const carrying=shopping&&(holding||k===(side?-1:1))
    const angle=carrying&&holding ? (back?-.69:.69)+gait*.18:carrying?(side?-.92:-.69)+gait*.18:side?gait*.77:k*(-.24+gait*.27)
    c.save();c.translate(side?(holding?-6:carrying?0:-joints[pose].shoulder):k*joints[pose].shoulder,-29);c.rotate(angle)
    if(carrying){
      // Anchor the handles behind the paw. Gravity keeps the bag upright.
      c.save();c.translate(0,11);c.rotate(-angle-gait*.13)
      path('M-5 8 Q-5 -4 0 0 Q5 -4 5 8',null,ink,2)
      path('M-8 6 H8 L10 19 Q0 22 -10 19 Z','#ffcf78',ink,1.5)
      path('M-8 7 L-5 10 L-6 19 L-10 19 Z','#da8442',ink,1)
      path('M-4 9 H7',null,ivory,1.2)
      dot(1,14,3,3,'#dc593a')
      dot(2,11,2,1,'#47855c',null,0,-.55)
      c.restore()
    }
    const end=short?6:id===6?11:9
    if(!icon){
      path('M-3 4Q-5 15 0 15Q5 15 3 4Z',fur,ink,1.45)
      dot(0,11.5,3.4,2.8,fur)
      path('M-1.2 13.4v1M1 13.4v1',null,'#63342677',.75)
    }
    // The sleeve rounds over the shoulder, with a folded cuff around the wrist.
    const edge=4.45+flare
    const cut='M-4.3 1C-4.1 -5 4 -5 4.3 1L'+edge+' '+end+'Q0 '+(end+2)+' '+(-edge)+' '+end+'Z'
    const shade=id===1?'#d4ab8b':dark
    path(cut,fabricLight(c,-5,5,sleeve,shade),ink,1.3)
    c.save();c.clip(new Path2D(cut))
    path('M-3.1 1Q-2 -2 .2 -2',null,'#fff5d977',1.1)
    path('M-5 3L.5 5L-5 4.5 M4 1L1 3L5 2','#35193035',null)
    const band='M-7 '+(end-2.8)+'Q0 '+(end+.2)+' 7 '+(end-2.8)
    path(band,null,dark,2.35);path(band,null,cuff,1.5)
    if(id===1||id===2)path('M-6 '+(end-4.4)+'Q0 '+(end-2)+' 6 '+(end-4.4),null,cuff,.75)
    if(id===4)path('M0 -1l2 2 -2 2 -2 -2Z',cuff,null)
    if(id===6){
      for(const u of [-2,0,2])dot(u,2+Math.abs(u)*.5,1,1,ivory)
      dot(0,3.6,1.2,1.2,cuff)
    }
    c.restore();c.restore()
  }
}
function drawAccessory(c,accessory,pose){
  const {path,dot}=pens(c)
  if(accessory===4){
    path('M-15 -14Q-14 -28 0 -28Q14 -28 15 -14Q0 -11 -15 -14Z','#246ba3')
    path('M0 -27Q5 -24 5 -14',null,'#154368',1)
    dot(0,-28,2,1.4,'#ffce69',ink,1)
    if(pose!==2)path(pose===1?'M3 -15Q28 -17 24 -11Q16 -10 3 -13Z':'M-14 -15Q0 -18 14 -15Q13 -7 0 -10Q-13 -7 -14 -15Z','#489fc3')
  }else if(accessory===5){
    path('M-11 -15L-14 -28L-6 -23L0 -32L6 -23L14 -28L11 -15Q0 -12 -11 -15Z','#ffc434')
    path('M-10 -18Q0 -15 10 -18',null,'#fff59b',2)
    for(const x of [-14,0,14])dot(x,x?-28:-32,1.8,1.8,'#ffe795',ink,1)
    if(pose!==2)dot(pose?7:0,-20,2.4,3,'#e9324c',ink,1)
  }else if(accessory===1){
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
  c.translate(...joints[0].neck)
  c.rotate(-0.18)
  drawHead(c,n,0,true)
  drawAccessory(c,accessory,0)
  c.restore()
}
export function drawSipArm(g,guest,x,y,side,gripX,gripY,pose){
 const cat=residents[guest.avatar%residents.length]
 const cloth=garment(guest.outfit)
 const sx=x+side*joints[1].shoulder*joints[1].width,sy=y-24
 const px=sx+(gripX-sx)*pose.reach,py=sy+12+(gripY-sy-12)*pose.reach
 const elbow=(sx+px)/2+side*pose.lift*4
 const path=new Path2D()
 path.moveTo(sx,sy)
 path.quadraticCurveTo(elbow,Math.max(sy,py)+pose.reach*6,px,py)
 g.save()
 g.lineCap='round'
 for(const [color,width] of [[ink,11],[cloth.sleeve,8],[ '#fff7d42e',4]] ){
  g.strokeStyle=color;g.lineWidth=width;g.stroke(path)
 }
 const angle=Math.atan2(py-Math.max(sy,py)-pose.reach*6,px-elbow)
 g.save();g.translate(px,py);g.rotate(angle)
 foldedCuff(g,cloth,cat.fur);g.restore()
 pens(g).dot(px,py,5,4.5,cat.fur,ink,1.6)
 g.restore()
}
// The folded sleeve follows the forearm axis at the cup and umbrella grip.
function foldedCuff(g,{id,cuff,short,dark,flare},fur){
 const {path,dot}=pens(g)
 const at=short?-8:-5.6
 if(short){
   path('M-8 -3.8L-1 -3V3L-8 3.8',fur,null)
 }
 g.save();g.translate(at,0)
 const h=4.1+flare*.33
 path('M0 '+(-h)+'Q-1.6 0 0 '+h,null,dark,2.9)
 path('M0 '+(-h)+'Q-1.6 0 0 '+h,null,cuff,1.65)
 if(id===1||id===2)path('M-2.2 -3.8Q-4 0 -2.2 3.8',null,cuff,.8)
 if(id===4)path('M-4 -2l2 2 -2 2 -2 -2Z',cuff,null)
 if(id===6)for(const y of [-1.7,0,1.7])dot(-4+Math.abs(y)*.7,y,1,1,ivory)
 g.restore()
}
function holdUmbrella(ctx,n,outfit,pose,t,wave,rain){
  const cat=residents[n]
  const cloth=garment(outfit)
  const [gx,gy]=joints[pose].grip
  const {path}=pens(ctx)
  const side=pose===1,back=pose===2
  ctx.save()
  if(back)ctx.scale(-1,1)
  ctx.translate(gx,gy+wave*.45)
  umbrella(ctx,n,t,wave,rain,pose)
  // Shoulder, outer elbow and folded cuff are one continuous sleeve.
  const sleeve=side
    ?'M-21 -2 C-26 2 -18 11 -11 10 Q-6 10 0 3 L-6 -2 Q-10 3 -12 1 Q-15 -5 -19 -2Z'
    :back?'M-16 -1 Q-7 -2 -6 3 L-4 0 L3 3 Q2 12 -7 11 Q-16 10 -16 -1Z'
    :'M-15 0 C-19 5 -11 12 -5 11 Q2 11 3 2 L-5 0 Q-6 5 -9 2 Q-12 -1 -15 0Z'
  path(sleeve,fabricLight(ctx,-18,1,cloth.sleeve,cloth.id===1?'#ce9b76':cloth.dark))
  ctx.save();ctx.clip(new Path2D(sleeve));ctx.rotate(side?-.47:-.85)
  foldedCuff(ctx,cloth,cat.fur);ctx.restore()
  path('M-4 2 C-6 -1 -3 -5 0 -4.5 C4 -5 6 -2 4 2 Q1 6 -4 2Z',cat.fur,ink,1.55)
  if(!back)path('M2 -1.5 L4 -1.5 M2 1 L4 1',null,ink,.95)
  ctx.restore()
}
const catShadows=new Map()
export function drawActor(ctx,{x,y,preview=false,shadowLength=1,dir=Math.PI/2,moving=false,stride,time=0,avatar=0,outfit=0,sitting=false,sleeping=false,shopping=false,scale=1,id=avatar,accessory=0,sip=null,rain=0,handsBusy=!!sip}){
  const n=Number(avatar)%residents.length, t=time+n*462
  if(sleeping){
    const breath=1+Math.sin(t*.0025)*.025
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.translate(18,-8)
    contact(ctx,16,2,46,9)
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
  if(!turns.has(id)&&turns.size>=128)turns.delete(turns.keys().next().value)
  const old=turns.get(id)
  if(!old||old.pose!==pose||old.mirror!==mirror)turns.set(id,{pose,mirror,start:old?time:time-200})
  const phase=Math.min(1,Math.max(0,(time-turns.get(id).start)/150))
  const fold=Math.sin(phase*Math.PI)
  const wave=moving?Math.sin(stride??t*.016):0
  const bounce=moving?Math.abs(wave)*3.4:Math.sin(t*.003)*.85
  const step=Math.round(wave*4)
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale)
  if(!sitting&&shadowLength){
    if(!catShadows.has(pose)){
      const mask=document.createElement('canvas');mask.width=70;mask.height=90
      const g=mask.getContext('2d');g.translate(35,89)
      body(g,0,pose,0,0,false,false,false,false)
      g.translate(...joints[pose].neck);drawHead(g,0,pose,false)
      catShadows.set(pose,silhouette(mask,70,90))
    }
    cast(ctx,catShadows.get(pose),0,0,70,90,1,shadowLength,.16)
  }
  contact(ctx,0,sitting?-1:0,sitting?22:23,sitting?7:6)
  ctx.scale(mirror*(1-.56*fold),1)
  ctx.translate(0,(sitting?5:0)-bounce*.48)
  const lean=sip?(.18*sip.reach-.11*sip.lift):0
  ctx.rotate(lean)
  ctx.drawImage(layer('b'+n+':'+outfit+':'+pose+step+':'+sitting+':'+shopping+':'+handsBusy+':'+!!rain,c=>body(c,n,pose,step,outfit,sitting,shopping,handsBusy,!!rain),210,222,105,132,preview?3:1),-35,-44,70,74)
  if(rain){
    if(pose===2)holdUmbrella(ctx,n,outfit,pose,t,wave,rain)
    ctx.save()
  }
  const [nx,ny]=joints[pose].neck
  ctx.translate(nx,ny-bounce*.52)
  ctx.rotate(wave*.065+Math.sin(t*.0022)*.023+fold*.11-(sip?.tilt||0)*.15)
  ctx.drawImage(head(n,pose,t%3270<104||sip?.tilt>.6,preview?3:1),-35,-44,70,74)
  drawAccessory(ctx,accessory,pose)
  if(rain){
    ctx.restore()
    if(pose!==2)holdUmbrella(ctx,n,outfit,pose,t,wave,rain)
  }
  ctx.restore()
}
export function portrait(i){
  if(Number(i)===8)return '<span class="face oyenFace"><img width="40" height="40" draggable="false" alt="Oyen" src="/icon-512.png"></span>'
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



