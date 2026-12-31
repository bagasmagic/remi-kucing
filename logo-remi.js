import {chromium} from 'playwright-core'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
const page=await browser.newPage({viewport:{width:1000,height:900}})
await page.setContent('<style>body{margin:0}@font-face{font-family:N;src:url(data:font/woff2;base64,'+fs.readFileSync('public/nunito.woff2','base64')+')}</style><canvas width="1000" height="900"></canvas>')
await page.addScriptTag({content:fs.readFileSync('public/actor.js','utf8').replaceAll('export ','')+'\nwindow.cat=drawHead'})
const files=await page.evaluate(async()=>{
await document.fonts.load('1000 80px N')
const c=document.querySelector('canvas').getContext('2d'),ink='#422e32',cream='#fff7df',gold='#ffbf51'
c.lineJoin='round'
function box(x,y,w,h,r,color,line=0){
c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();if(line){c.strokeStyle=ink;c.lineWidth=line;c.stroke()}}
function face(x,y,s){c.save();c.translate(x,y);c.scale(s,s);window.cat(c,0,0,false);c.restore()}
function card(x,y,a,s,red){
c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);box(-32,-42,64,84,9,cream,5)
c.fillStyle=red?'#e94e40':ink;c.font='bold 48px Arial';c.textAlign='center';c.fillText(red?'♥':'♠',0,16);c.restore()}
function label(t,x,y,size,color){
c.font='1000 '+size+'px N';c.textAlign='center';c.strokeStyle=ink;c.lineWidth=size*.15;c.strokeText(t,x,y+5);c.strokeText(t,x,y);c.fillStyle=color;c.fillText(t,x,y)}
function mark(i){
box(-100,-100,200,200,39,[gold,'#73b6ad','#ed7960'][i],7)
if(i===0){face(0,17,3.85)}
if(i===1){box(-77,-83,154,166,19,cream,5);face(0,26,3.22);card(0,-53,0,.66,true)}
if(i===2){face(0,1,3.06);card(-23,59,-.22,.70,false);card(23,59,.22,.70,true)}
}
const canvas=c.canvas
function render(scale,icon=false){
canvas.width=(icon?208:900)*scale
canvas.height=(icon?208:200)*scale
c.scale(scale,scale)
c.lineJoin='round'
c.save()
c.translate(icon?104:100,icon?104:100)
if(!icon)c.scale(.81,.81)
mark(0)
c.restore()
if(!icon){
label('Remi',334,130,111,cream)
label('Kucing',686,130,111,gold)
}
return canvas.toDataURL().split(',')[1]
}
return [render(1),render(3),render(512/208,true)]
})
files.forEach((data,i)=>fs.writeFileSync('art-source/'+['remi-a-preview','remi-a-horizontal','remi-a-icon'][i]+'.png',Buffer.from(data,'base64')))
}finally{await browser.close()}