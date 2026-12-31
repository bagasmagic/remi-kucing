import fs from 'node:fs'
import {chromium} from 'playwright-core'
import {fileURLToPath,pathToFileURL} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage()
 await p.route('http://game/**',r=>{
 const f=new URL(r.request().url()).pathname.slice(1)
 if(!f)return r.fulfill({contentType:'text/html',body:'<!doctype html>'})
 if(!/^[\w.-]+$/.test(f)||!fs.existsSync('../../public/'+f))return r.fulfill({status:404})
 return r.fulfill({path:'../../public/'+f})
 })
 await p.goto('http://game/')
 const npc=[...fs.readFileSync('../../public/stories.js','utf8').matchAll(/name:'(\w+)',avatar:(\d+),outfit:(\d+),accessory:(\d+)/g)].map(([,name,a,o,h])=>({name,avatar:+a,outfit:+o,accessory:+h}))
 if(npc.length!==4)throw Error('Check resident list')
 const data={npc,rows:['front','right','back','left'],columns:['idle','walk0','walk1','walk2','walk3','sit','shop','rain'],cell:336,pivot:[168,304],scale:2,contact:true,cast:false}
 const save=(name,url)=>fs.writeFileSync(name,Buffer.from(url.split(',')[1],'base64'))
 for(const cat of npc){
 const sheet=await p.evaluate(async cat=>{
 const {drawActor}=await import('/actor.js')
 await Promise.all([...document.images].map(i=>i.decode()))
 const icon=new Image();icon.src='/icon-512.png';await icon.decode()
 const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
 const atlas=canvas(336*8,336*4),g=atlas.getContext('2d')
 for(let row=0;row<4;row++)for(let i=0;i<8;i++){
 const c=canvas(336,336),ctx=c.getContext('2d')
 drawActor(ctx,{...cat,x:168,y:304,id:row,scale:2,shadowLength:0,time:1720,dir:[Math.PI/2,0,-Math.PI/2,Math.PI][row],moving:i>=1&&i<=4,stride:(i-1)*Math.PI/2,sitting:i===5,shopping:i===6,rain:+(i===7)})
 const pixels=ctx.getImageData(0,0,336,336).data
 if(!pixels.some((v,j)=>j%4===3&&v>200)||pixels.some((v,j)=>j%4===3&&v&&(j<1344||j>=pixels.length-1344||j%1344<4||j%1344>=1340)))throw Error('Empty or clipped '+row+' '+i)
 g.drawImage(c,i*336,row*336)
 }
 return atlas.toDataURL()
 },cat)
 save(cat.name+'.png',sheet)
 }
 fs.writeFileSync('atlas.json',JSON.stringify(data,null,2))
 if(fs.existsSync('book.html')){
 await p.goto(pathToFileURL(process.cwd()+'/book.html').href)
 await p.evaluate(async()=>{await document.fonts.ready;await Promise.all(Array.from(document.images,i=>i.decode()));for(const s of document.querySelectorAll('section'))if(s.scrollHeight>s.clientHeight||s.scrollWidth>s.clientWidth)throw Error(s.innerText.slice(0,40))})
 await p.pdf({path:'Remi-Kucing.pdf',printBackground:true,preferCSSPageSize:true})
 }
}finally{await browser.close()}


