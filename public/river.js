import {worldStream as stream} from './geography.js'
import {bloom} from './lighting.js'

let haze
export function mist(g,time,morning,cy,half){
 if(!morning)return
 if(!haze){
  haze=document.createElement('canvas');haze.width=192;haze.height=64
  const c=haze.getContext('2d')
  c.scale(3,1)
  const a=c.createRadialGradient(32,32,1,32,32,32)
  a.addColorStop(0,'#fffef4c9');a.addColorStop(.6,'#fffef460');a.addColorStop(1,'#ffffff00')
  c.fillStyle=a;c.fillRect(0,0,64,64)
 }
 g.save();g.globalAlpha=morning*.42
 for(let n=0;n<2;n++)for(let i=0;i<21;i++){
  const y=(i*96+time*(.003+n*.002)+n*52)%2016-1008
  if(Math.abs(y-cy)>half+45)continue
  const x=stream(y)+Math.sin(i*7+time*.0004)*26
  g.drawImage(haze,x-86,y-30,172,46+n*18)
 }
 g.restore()
}
export function reflect(g,rails,time,cy,half,dark,glints=false){
 for(const {img,x,y,lampX} of rails){
  if(Math.abs(y-cy)>half+78)continue
  g.save()
  // Mirror around the downstream rail and displace narrow strips within the banks.
  g.translate(0,y+3);g.scale(1,-1)
  for(let j=0;j<60;j+=3){
   const v=y+3+j,mid=stream(v)
   const radius=43*Math.hypot(1,(stream(v+1)-stream(v-1))/2)
   const wave=Math.sin(time*.003+j*.46)*2+Math.sin(time*.0018+j*.15)*3.4
   const alpha=1-j/65
   if(glints){
    const u=lampX+wave
    if(Math.abs(mid-u)>radius-9)continue
    const size=4+4*Math.sin(j+time*.003)
    g.globalAlpha=dark*Math.sqrt(alpha)*(.66+.33*Math.sin(j*.4+time*.004))
    bloom(g,u,-j-1,18,4,.56)
    g.fillStyle='#ffdc6d';g.fillRect(u-size-5,-j-2,10+2*size,2)
   }else{
    g.globalAlpha=.36*alpha
    const scale=img.width/320
    g.drawImage(img,(160+mid-radius-x-wave)*scale,(90-(j+3)*1.25)*scale,2*radius*scale,3.75*scale,mid-radius,-j-3,2*radius,3.1)
   }
  }
  g.restore()
 }
}
export function bridgeGlow(g,rails,dark){
 for(const {lampX,y} of rails){
  bloom(g,lampX,y-49,57,54,dark)
 }
}
let shade
export function vignette(g,width,height){
 if(!shade){
  shade=document.createElement('canvas');shade.width=shade.height=256
  const c=shade.getContext('2d'),a=c.createRadialGradient(128,128,74,128,128,182)
  a.addColorStop(0,'#19132900');a.addColorStop(.62,'#19132909');a.addColorStop(1,'#19132931')
  c.fillStyle=a;c.fillRect(0,0,256,256)
 }
 g.drawImage(shade,0,0,width,height)
}
