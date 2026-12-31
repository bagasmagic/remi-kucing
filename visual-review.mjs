import fs from 'node:fs'
import {chromium} from 'playwright-core'
const stage=process.argv[2]||'review',dir='art-source/visual/'+stage
fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:800,height:570},serviceWorkers:'block'})
 const errors=[]
 p.on('pageerror',e=>{if(!errors.length)console.error(e);errors.push(e.message)})
 await p.route('**/*',r=>{
  const name=new URL(r.request().url()).pathname.slice(1)
  if(!name)return r.fulfill({contentType:'text/html',body:'<style>*{margin:0}main{height:100vh}canvas{width:100%;height:100%}button{display:none}</style><main></main>'})
  if(!/^[\w.-]+$/.test(name)||!fs.existsSync('public/'+name))return r.fulfill({status:404})
  if(name==='world.js'||name==='stories.js'||name==='weather.js')return r.fulfill({contentType:'text/javascript',body:fs.readFileSync('public/'+name,'utf8').replace('const slot=', 'return window.wet;const slot=').replace('rain=rainAt()','rain=window.wet;[cx,cy]=window.cam;if(!window.bench)time=1800').replace('export const time=()=> ','export const time=()=>window.minutes??')})
  return r.fulfill({path:'public/'+name})
 })
 await p.goto('http://localhost/')
 await p.evaluate(async()=>{
  Object.assign(window,{root:document.querySelector('main'),wet:0,minutes:720,cam:[-731,-120],user:{name:'Mimi',avatar:0,outfit:1,decor:[],houseStyle:{wall:0,floor:0,rug:0}}})
  Object.assign(window,await import('/actor.js'),await import('/world.js'),await import('/interior.js'))
  await new Promise(r=>setTimeout(r,700))
 })
 const save=async(name,w=800,h=570)=>{
  const data=await p.evaluate(([w,h])=>{
   const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(root.querySelector('canvas'),0,0,w,h);return c.toDataURL().split(',')[1]
  },[w,h]);fs.writeFileSync(dir+'/'+name+'.png',Buffer.from(data,'base64'))
 }
 await p.evaluate(()=>{
  root.innerHTML='<canvas width="1920" height="1680"></canvas>'
  const g=root.firstChild.getContext('2d');g.fillStyle='#a5bf88';g.fillRect(0,0,1920,1680);g.scale(1.5,1.5)
  for(let i=0;i<8;i++)for(let j=0;j<8;j++)drawActor(g,{avatar:[0,4,8,1][i%4],outfit:i,id:i*8+j,time:1720,dir:[1.57,0,3.14,-1.57,0,1.57,0,-1.57][j],moving:j===2,stride:1,sitting:j===4,rain:j>=5?1:0,x:75+j*160,y:130+i*140,accessory:i%3})
 })
 await save('cats',1920,1680)
 if(stage.startsWith('V7')){
  await p.evaluate(async()=>{
   const c=root.firstChild;c.width=2080;c.height=1060
   const g=c.getContext('2d');g.fillStyle='#e6d5af';g.fillRect(0,0,c.width,c.height)
   g.scale(2,2);g.lineCap=g.lineJoin='round'
   const urls=new Set()
   for(let i=0;i<8;i++){
    const x=64+i*130
    const icon=new Image();icon.src=outfitIcon(i);urls.add(icon.src);await icon.decode()
    g.drawImage(icon,x-36,0,72,72)
    const cat={avatar:[0,4,8,1][i%4],outfit:i,x,time:1800}
    drawActor(g,{...cat,id:'shop'+i,y:162,shopping:true,moving:true,stride:.8})
    drawActor(g,{...cat,id:'sleep'+i,x:x-39,y:229,sleeping:true})
    const sip={lift:1,reach:1,tilt:.96}
    drawActor(g,{...cat,id:'sip'+i,y:340,dir:0,sip,sitting:true})
    drawSipArm(g,cat,x,340,-1,x+16,306,sip)
    drawActor(g,{...cat,id:'walk'+i,x:x-23,y:488,dir:0,rain:1,moving:true,stride:1.6})
   }
   if(urls.size!==8)throw Error('Duplicate clothing preview')
  })
  await save('actions',2080,1060)
 }
 if(!stage.startsWith('V1')&&!stage.startsWith('V2')){
 await p.evaluate(()=>{window.stopView=mountWorld(root,{...user,user,fruitReady:()=>false,enter:()=>{}})})
 const scene=async(name,cam,minutes,wet=0)=>{
  await p.evaluate(args=>Object.assign(window,args),{cam,minutes,wet});await p.waitForTimeout(180);await save(name)
 }
 await scene('warung',[-731,-120],720)
 await scene('dusk',[-731,-120],1060)
 await scene('morning',[-731,-120],420)
 await scene('open',[-731,-120],1160)
 await scene('night',[-731,-120],1210)
 for(const y of [-325,80,550])await scene('bridge'+y,[await p.evaluate(y=>worldStream(y),y),y],390)
 if(stage.startsWith('V7')){
  for(const y of [-325,80,550])await scene('nightBridge'+y,[await p.evaluate(y=>worldStream(y),y),y+50],1200)
  await scene('forest',[334,-217],1040)
  await scene('player',[0,0],720)
  await p.evaluate(async()=>{
   const {bearings}=await import('/views.js')
   const {sites}=await import('/geography.js')
   const map=document.createElement('canvas');map.width=1640;map.height=950
   const g=map.getContext('2d')
   for(const [i,{x,y,title}] of sites.entries()){
    window.cam=[x,y]
    await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame)
    const u=(i%3)*550,v=Math.floor(i/3)*318
    g.drawImage(root.firstChild,0,60,800,450,u,v,540,303)
    for(const bearing of bearings[i]){
     g.save();g.translate(u+270,v+151);g.rotate(bearing*Math.PI/180)
     g.fillStyle='#fff4ac64';g.beginPath();g.moveTo(0,0);g.lineTo(120,-58);g.lineTo(120,58);g.fill()
     g.fillStyle='#ffef87';g.strokeStyle='#502734';g.lineWidth=2
     g.beginPath();g.moveTo(0,-3);g.lineTo(84,-3);g.lineTo(84,-9);g.lineTo(104,0);g.lineTo(84,9);g.lineTo(84,3);g.lineTo(0,3);g.closePath();g.fill();g.stroke();g.restore()
    }
    g.fillStyle='#392334';g.fillRect(u,v,180,30);g.fillStyle='white';g.font='bold 17px sans-serif';g.fillText(title,u+8,v+21)
   }
   window.mapProof=map.toDataURL().split(',')[1]
  })
  fs.writeFileSync(dir+'/map.png',Buffer.from(await p.evaluate(()=>mapProof),'base64'))
 }
 await scene('wet',[-275,60],1230,1)
 if(process.argv.includes('--bench')){
  for(const [w,h] of [[320,640],[390,844],[844,390],[1366,768]]){
   await p.setViewportSize({width:w,height:h});await p.waitForTimeout(700);await save('screen'+w,w,h)
   if(w!==390)continue
   const stats=await p.evaluate(async()=>{
    window.bench=true
    const frames=[],start=performance.now();let last=start
    while(last-start<30000){
     await new Promise(requestAnimationFrame);const now=performance.now();cam[0]=-275+Math.sin((now-start)/3000)*110;frames.push(now-last);last=now
    }
    frames.sort((a,b)=>a-b);return {count:frames.length,p95:frames[Math.floor(.95*frames.length)],median:frames[Math.floor(.5*frames.length)]}
   })
   console.log(stats);fs.writeFileSync(dir+'/benchmark.json',JSON.stringify(stats))
  }
  await p.setViewportSize({width:800,height:570})
 }
 await p.evaluate(()=>{stopView();window.stopView=null;window.minutes=720;window.wet=0})
 for(const index of [0,1,2,3,4,5,6,7,8]){
  await p.evaluate(i=>{window.stopView?.();root.replaceChildren();window.stopView=room(root,i,user,()=>{},()=>null)},index)
  await p.waitForTimeout(180);await save('room'+index)
 }
 }
 if(stage.startsWith('V7')){
  await p.evaluate(()=>{window.minutes=1250})
  await p.waitForTimeout(150);await save('closed')
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.evaluate(()=>{
   stopView();root.replaceChildren()
   Object.assign(window,{bench:false,minutes:1160,cam:[-275,60],wet:1})
   window.stopView=mountWorld(root,{...user,user,fruitReady:()=>false,enter:()=>{}})
  })
  await p.waitForTimeout(350);await save('reduced')
 }
 if(errors.length)throw Error(errors[0])
 console.log(stage,'OK')
}finally{await b.close()}
