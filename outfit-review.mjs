import fs from 'node:fs'
import {chromium} from 'playwright-core'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage()
 await p.route('**/*',r=>{
  const f=new URL(r.request().url()).pathname.slice(1)
  if(!f)return r.fulfill({contentType:'text/html',body:'<canvas width="1120" height="840"></canvas>'})
  if(!/^[\w.-]+$/.test(f)||!fs.existsSync('public/'+f))return r.fulfill({status:404})
  return r.fulfill({path:'public/'+f})
 })
 await p.goto('http://localhost/')
 const data=await p.evaluate(async()=>{
  const {drawActor,outfitIcon}=await import('/actor.js')
  const c=document.querySelector('canvas'),g=c.getContext('2d')
  const names=['Kaus Jalan','Varsity Ceri','Pelaut','Hoodie Mint','Songket Plum','Jaket Denim','Kimono Senja','Jubah Juara']
  for(let i=0;i<8;i++){
   const x=280*(i%4),y=420*Math.floor(i/4)
   g.fillStyle='#f8eedc';g.fillRect(x,y,280,420)
   g.fillStyle='#e7d7b9';g.fillRect(x,y,279,38)
   g.fillStyle='#442c30';g.font='bold 17px sans-serif';g.textAlign='center';g.fillText(names[i],x+140,y+25)
   const im=new Image();im.src=outfitIcon(i);await im.decode()
   g.drawImage(im,x+3,y+86,106,106)
   for(const [j,[u,v,dir,scale]] of [[187,249,1.57,2.53],[72,401,0,1.75],[203,401,-1.57,1.75]].entries()){
    drawActor(g,{avatar:0,id:i+'-'+j,outfit:i,x:x+u,y:y+v,dir,scale,time:1500})
   }
  }
  return c.toDataURL().split(',')[1]
 })
 const dest='art-source/visual/butik'
 fs.mkdirSync(dest,{recursive:true})
 fs.writeFileSync(dest+'/'+(process.argv[2]||'pakaian')+'.png',Buffer.from(data,'base64'))
}finally{await browser.close()}
