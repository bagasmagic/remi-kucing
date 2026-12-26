const ink='#4a302a',ivory='#fff4cf',gold='#ffca5f'
export function brushes(g){
 const draw=(f,s=ink,w=2)=>{if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=w;g.stroke()}}
 const rect=(x,y,w,h,f,rad=3,s=ink,l=2)=>{g.beginPath();g.roundRect(x,y,w,h,rad);draw(f,s,l)}
 const oval=(x,y,w,h,f,s=ink,l=2)=>{g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);draw(f,s,l)}
 const poly=(a,f,s=ink,w=2)=>{g.beginPath();for(let i=0;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);if(f)g.closePath();draw(f,s,w)}
 const line=(a,s=ink,w=2)=>poly(a,null,s,w)
 return {g,rect,oval,poly,line,ink,ivory,gold}
}
// Reuse the room drawing at high resolution, including its projected base.
const previews=new Map()
export function preview(k){
 if(!previews.has(k)){
  const [x,y,w,h]=[null,[473,60,158,194],[92,49,130,216],[210,43,112,111],[481,252,247,183],[41,235,156,158]][k]
  const c=document.createElement('canvas')
  c.width=320;c.height=256
  const g=c.getContext('2d'),scale=Math.min(c.width/w,c.height/h)
  g.translate(c.width/2,c.height/2);g.scale(scale,scale);g.translate(-x-w/2,-y-h/2)
  g.lineJoin=g.lineCap='round'
  furnish(k,brushes(g))
  previews.set(k,c.toDataURL())
 }
 return '<img class="decorPreview" alt="" src="'+previews.get(k)+'">'
}
// Floor coordinates are measured on the same plane as the carpet.
// Every solid uses its footprint for collision, shadow and draw order.
export const project=(u,v)=>400+(u-400)*(1+(v-204)/650)
export const footprints={
 1:[489,613,207,241],2:[124,207,209,250],
 4:[482,635,333,419],5:[132,211,325,379]
}
export function intersects(k,x,y){
 const b=footprints[k]
 return b&&y>b[2]-10&&y<b[3]+10&&x>project(b[0],y)-14&&x<project(b[1],y)+14
}
export function furnish(k,{g,rect,line,poly,oval,ink,ivory,gold}){
 const P=(u,v,z=0)=>[project(u,v),v-z]
 const face=(a,b,c,d,color,stroke=ink,w=1.9)=>poly([...a,...b,...c,...d],color,stroke,w)
 function top(l,r,a,b,z,color,stroke=ink){
  face(P(l,a,z),P(r,a,z),P(r,b,z),P(l,b,z),color,stroke)
 }
 function solid(l,r,a,b,z,h,front,cap,side){
  const x=project(l,b),w=project(r,b)-x
  if(r<400)face(P(r,a,z),P(r,b,z),P(r,b,z+h),P(r,a,z+h),side)
  if(l>400)face(P(l,a,z),P(l,b,z),P(l,b,z+h),P(l,a,z+h),side)
  rect(x,b-z-h,w,h,front,2)
  top(l,r,a,b,z+h,cap)
 }
 function shade(y,h,...colors){
  const grad=g.createLinearGradient(0,y,0,y+h)
  colors.forEach((v,i)=>grad.addColorStop(i/(colors.length-1),v))
  return grad
 }
 function cat(x,y,size,coat){
  g.save();g.translate(x,y);g.scale(size,size)
  poly([-12,-3,-12,-14,-5,-9,5,-9,12,-14,12,-3],coat,null)
  oval(0,0,12,10,coat,null)
  for(const d of [-1,1]){
   oval(5*d,-1,1.5,2,ink,null)
   oval(3*d,4,3.5,2.8,ivory,null)
  }
  poly([-2,2,2,2,0,4],ink,null)
  g.restore()
 }
 if(k===3){
  // Wall print, hung from a brass pin.
  line([224,78,266,52,308,78],ink,1.6)
  oval(266,52,3,3,gold)
  rect(218,76,96,73,'#93542f')
  rect(223,81,86,63,ivory)
  rect(228,86,76,53,shade(86,53,'#18516b','#ef8861','#ffce75'),1)
  oval(266,109,18,18,'#ffda6e',null)
  for(const [x,y] of [[234,97],[244,105],[297,92],[289,101]])oval(x,y,1,1,ivory,null)
  poly([229,136,249,113,266,122,284,113,303,136], '#b44539',null)
  cat(266,113,1.05,'#d86b30')
  poly([255,99,253,90,261,95,266,88,271,95,279,90,276,99],gold,ink,1.3)
  rect(231,124,70,12,'#17444c',2,ink,1)
  g.save();g.font='900 9px Nunito';g.fillStyle=ivory;g.textAlign='center';g.textBaseline='middle';g.fillText('JUARA CEKI',266,130);g.restore()
  return
 }
 const [l,r,a,b]=footprints[k]
 const x=project(l,b),w=project(r,b)-x
 top(l-4,r+4,a,b+6,0,'#4e29182b',null)
 top(l,r,a,b+2,0,'#4023194d',null)
 if(k===2){
  solid(l,r,a,b,4,145,'#8dc5a4','#daf1ca','#579888')
  for(const d of [6,w-14])rect(x+d,b-6,8,6,ink,1)
  for(const [z,h] of [[5,94],[101,47]]){
   rect(x,b-z-h,w,h,shade(b-z-h,h,'#caf4d7','#8ed2bd','#5ea59b'),6)
   line([x+5,b-z-7,x+5,b-z-h+8,x+w-7,b-z-h+8],'#d6ecc3',2)
   rect(x+w-16,b-z-h+12,7,23,'#ebdbad',3)
  }
  cat(x+21,b-124,.8,'#faad53')
  for(let i=0;i<3;i++)line([x+36,b-128+i*4,x+54-i*4,b-128+i*4],'#387869',1.8)
  for(let j=0;j<3;j++)line([x+15,b-19-j*4,x+46,b-19-j*4],'#387869',1.6)
  rect(x+12,b-85,35,38,'#ffedbe',2,ink,1)
  for(let i=0;i<3;i++)line([x+18,b-71+i*7,x+40-i*4,b-71+i*7],'#b98450',1.6)
  oval(x+29,b-84,5,5,'#e66944')
  return
 }
 if(k===4){
  // Upholstered loveseat: the front feet and rear feet meet the four
  // projected floor corners. The seat widens towards the front.
  const left=x,right=x+w,mid=(left+right)/2
  const backL=project(l,a),backR=project(r,a)
  oval(mid,b-5,w*.49,11,'#52241740',null)
  for(const u of [left+14,right-26]){
   poly([u-2,b-24,u+14,b-24,u+10,b,u,b],'#914933')
   line([u+3,b-16,u+4,b-4],'#d09256',2)
  }
  rect(backL,a-64,backR-backL,98,'#ad5132',23)
  rect(backL+4,a-69,backR-backL-8,91,'#e09241',22)
  const half=(backR-backL-18)/2
  for(let i=0;i<2;i++){
   const u=backL+9+i*half
   rect(u,a-62,half,74,shade(a-62,74,'#ffcc7c','#e99a43','#af5732'),16,'#9d4f30',2)
   rect(u+5,a-57,half-10,63,null,13,'#ffcf79',1.6)
   for(const dx of [-7,7])line([u+half/2+dx,a-37,u+half/2-dx,a-24],'#cd793e',1.6)
   oval(u+half/2,a-30,3.2,3.2,'#bd642d','#874329',1)
  }
  // Continuous upholstery underneath the seat cushions.
  poly([backL,a+6,backR,a+6,right,b-49,left,b-49],'#b65b35')
  rect(left+5,b-54,w-10,38,'#b65b35',13)
  rect(left+10,b-47,w-20,25,'#de8741',9,'#984727',1.6)
  line([left+22,b-28,right-22,b-28],'#edaa59',2)
  for(let i=0;i<2;i++){
   const start=left+19+i*(w-38)/2
   rect(start,b-80,(w-38)/2,43,'#c06a3b',12)
   rect(start,b-85,(w-38)/2,39,shade(b-85,39,'#cb763e','#ffc46c','#ffda8e'),12)
   line([start+8,b-54,start+(w-38)/2-9,b-54],'#ffe2a1',2.5)
  }
  for(const side of [0,1]){
   const u=side?right-18:left+15
   const v=side?backR-10:backL+10
   poly([v-14,a-8,v+14,a-8,u+16,b-49,u-16,b-49],'#db803c')
   rect(u-16,b-78,32,56,'#e39047',13)
   oval(u,b-68,18,14,'#ffbe67')
   line([u-9,b-71,u,b-75,u+8,b-72],'#ffe39b',2)
  }
  g.save();g.translate(backR-40,a+5);g.rotate(.18)
  rect(-21,-22,42,44,'#a94035',9)
  rect(-17,-18,34,36,null,6,'#ffd495',1.6)
  cat(0,2,1,'#ffcb71');g.restore()
  g.save();g.translate(backL+42,a+5);g.rotate(-.22)
  rect(-22,-23,44,46,'#367a70',9)
  rect(-18,-19,36,38,null,7,'#f5da95',1.5)
  for(let i=0;i<6;i++){g.rotate(Math.PI/3);oval(0,-7,3,7,ivory,null)}
  oval(0,0,4,4,gold,ink,1);g.restore()
  // Woven throw folded over the right arm.
  const u=right-22
  poly([backR-17,a-12,backR+5,a-12,u+11,b-72,u+11,b-31,u-12,b-31,u-12,b-72],'#367a70',ink,1.5)
  for(let i=0;i<5;i++)line([u-10+i*4.8,b-31,u-10+i*4.8,b-26],ivory,2)
  for(const j of [39,55,71])line([u-11,b-j,u-6,b-j-5,u,b-j,u+6,b-j-5,u+10,b-j],gold,2)
  return
 }
 // Drawer units stand on the floor. Appliances sit on the top plane.
 solid(l,r,a,b,0,42,'#9d5c3e','#ebb769','#814330')
 for(let j=0;j<2;j++){
  const u=x+4+j*w/2
  rect(u,b-37,w/2-8,31,shade(b-37,31,'#f0b96b','#bc6b40'),4)
  for(let i=0;i<3;i++)line([u+4,b-12-i*4,u+w/4-4,b-15-i*4,u+w/2-12,b-13-i*4],'#91402955',1)
  oval(u+w/4-4,b-23,5,4,'#75442b')
  oval(u+w/4-4,b-25,5,4,gold,ink,1)
 }
 const mid=project((l+r)/2,b-10),base=b-52
 if(k===1){
  for(const d of [-39,39])rect(mid+d-4,base-10,8,10,'#653824',1)
  line([mid-25,base-117,mid,base-93,mid+22,base-119],ink,2.5)
  rect(mid-54,base-94,108,86,'#b87542',9)
  rect(mid-49,base-89,98,76,'#603c31',7)
  rect(mid-44,base-85,71,67,shade(base-85,67,'#235467','#8ed8bf'),12)
  g.save();g.clip();oval(mid-20,base-60,10,10,'#ffd47a',null)
  for(const [dx,h,tone] of [[-8,25,'#45877d'],[16,18,'#20545b'],[-35,14,'#25616b']])oval(mid+dx,base-18,38,h,tone,null)
  for(let i=0;i<14;i++)line([mid-44,base-82+i*5,mid+27,base-82+i*5],'#ffffff24',1)
  g.restore()
  line([mid-36,base-66,mid-36,base-74,mid-30,base-78,mid-6,base-78],'#b5cbb0',3)
  for(const v of [base-73,base-55])oval(mid+37,v,6,6,'#d99a57')
  for(let j=0;j<4;j++)line([mid+32,base-39+j*4,mid+43,base-39+j*4],gold,1)
 }else aquarium(mid,base,{rect,oval,poly,line,ink,ivory})
}
export function aquarium(mid,base,{rect,oval,poly,line,ink,ivory}){
  rect(mid-46,base-78,92,78,'#58b9bd',2)
  rect(mid-46,base-78,92,8,'#426458',1)
  rect(mid-46,base-8,92,8,'#634332',1)
  for(let i=0;i<10;i++)rect(mid-45,base-69+i*6,90,6,'rgba(9,61,92,'+i*.055+')',0,null)
  line([mid-43,base-63,mid-24,base-65,mid-2,base-62,mid+17,base-65,mid+43,base-63],'#a6f9ee',2)
  for(let i=0;i<6;i++)oval(mid+29+Math.sin(i*2)*4,base-17-i*8,2,2,null,'#c9f6f3',1)
  for(let j=0;j<7;j++)oval(mid-36+j*12,base-12,7,4,j%2?'#d5ac76':'#e7cb87',ink,1)
  for(let j=0;j<4;j++)oval(mid-34+j*5,base-25,4,11+j*3,'#52945c',ink,1)
  for(const [dx,z] of [[-10,53],[17,31]]){
   const u=mid+dx,v=base-z
   poly([u-7,v,u-17,v-7,u-17,v+7],'#ff943f',ink,1)
   oval(u,v,11,6,'#ffa441',ink,1.5);line([u-4,v-5,u-3,v,u-4,v+5],ivory,3);oval(u+5,v,1.5,1.5,ink,null)
   oval(u+13,v-7,2,2,null,ivory,1)
  }
  line([mid+39,base-62,mid+39,base-16],'#dcffeb',2)
}
