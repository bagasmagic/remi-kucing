// Soft masks are rasterized once. All offsets are in world units.
let footprint
export function contact(g,x,y,w,h,strength=1){
 if(!footprint){
  footprint=document.createElement('canvas')
  footprint.width=footprint.height=96
  const c=footprint.getContext('2d'),a=c.createRadialGradient(48,48,0,48,48,48)
  a.addColorStop(0,'#32182a99');a.addColorStop(.45,'#40253a68');a.addColorStop(1,'#38203300')
  c.fillStyle=a;c.fillRect(0,0,96,96)
 }
 g.save();g.globalAlpha*=strength;g.drawImage(footprint,x-w,y-h,w*2,h*2);g.restore()
}
export function falloff(g,x,y,w,h,strength=.36){
 const shade=g.createLinearGradient(x,y,x,y+h)
 shade.addColorStop(0,'rgba(47,24,36,'+strength+')');shade.addColorStop(1,'rgba(47,24,36,0)')
 g.fillStyle=shade;g.fillRect(x,y,w,h)
}
export function silhouette(source,w,h){
 const mask=document.createElement('canvas')
 mask.width=Math.ceil(w*.6);mask.height=Math.ceil(h*.6)
 const g=mask.getContext('2d')
 g.filter='blur(1.6px)';g.drawImage(source,0,0,mask.width,mask.height)
 g.filter='none';g.globalCompositeOperation='source-in';g.fillStyle='#2d1937';g.fillRect(0,0,mask.width,mask.height)
 return mask
}
export function cast(g,img,x,y,w,h,base,length=1,alpha=.14){
 g.save();g.translate(x,y);g.globalAlpha*=alpha
 g.transform(1,0,-.32*length,-.24*length,0,0)
 g.drawImage(img,-w/2,-h+base,w,h)
 g.restore()
}
export function sunEdge(img,w,h,leaves){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d')
 c.drawImage(img,0,0,w,h)
 c.globalCompositeOperation='destination-out'
 c.drawImage(img,leaves?4:2,leaves?5:3,w,h)
 c.globalCompositeOperation='source-in'
 const a=c.createLinearGradient(0,0,0,h-60)
 a.addColorStop(0,leaves?'#f4ff83':'#fff3a1')
 a.addColorStop(leaves?.85:.59,leaves?'#c7fe60':'#ffa447')
 a.addColorStop(leaves?1:.76,'#ffc95b00')
 c.fillStyle=a;c.fillRect(0,0,w,h)
 return canvas
}
let lamp
export function bloom(g,x,y,w,h,intensity){
 if(!lamp){
  lamp=document.createElement('canvas');lamp.width=lamp.height=128
  const c=lamp.getContext('2d'),a=c.createRadialGradient(64,64,1,64,64,64)
  for(const [at,col] of [[0,'#fffcc4'],[.14,'#ffdf73d9'],[.38,'#ffb63770'],[1,'#ff962000']])a.addColorStop(at,col)
  c.fillStyle=a;c.fillRect(0,0,128,128)
 }
 g.save();g.globalAlpha*=intensity;g.drawImage(lamp,x-w,y-h,w*2,h*2);g.restore()
}
export function grade(g,{morning,sunset,dark},x,y,w,h,indoor=0){
 g.save()
 for(const [color,amount] of [['#ffeb87',morning*.15],['#ff7827',sunset*.21],['#101e58',dark*.56]]){
  if(!amount)continue
  g.globalAlpha=amount*(indoor||1);g.fillStyle=color;g.fillRect(x,y,w,h)
 }
 g.restore()
}
