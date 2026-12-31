import {chromium} from 'playwright-core'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
const page=await browser.newPage({viewport:{width:1000,height:900}})
await page.setContent('<style>body{margin:0}@font-face{font-family:N;src:url(data:font/woff2;base64,'+fs.readFileSync('public/nunito.woff2','base64')+')}</style><canvas width="1000" height="900"></canvas>')
await page.addScriptTag({content:fs.readFileSync('public/actor.js','utf8').replaceAll('export ','')+'\nwindow.cat=drawHead'})
await page.evaluate(async()=>{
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
box(0,0,1000,900,0,'#fff5df')
for(let i=0;i<3;i++){
c.save();c.translate(0,170+i*286)
if(i)box(35,-143,930,2,1,'#e7d6bd')
c.fillStyle=ink;c.font='900 24px N';c.textAlign='center';c.fillText('ABC'[i],45,6)
function stamp(x,y,s){c.save();c.translate(x,y);c.scale(s/208,s/208);mark(i);c.restore()}
if(i===0){stamp(181,0,184);label('Remi',421,-7,94,cream);label('Kucing',449,76,96,gold)}
if(i===1){stamp(351,-49,143);label('Remi',203,79,87,cream);label('Kucing',475,79,87,gold)}
if(i===2){face(345,-30,3.25);card(241,-43,-.32,1.23,false);card(449,-43,.32,1.23,true);label('Remi',203,75,87,cream);label('Kucing',475,75,87,gold)}
stamp(747,0,150);stamp(879,0,32);stamp(945,0,16);c.restore()}
c.fillStyle=ink;c.font='800 15px N';['LOGO','IKON','32 px','16 px'].forEach((t,i)=>c.fillText(t,[345,747,879,945][i],25))
})
await page.screenshot({path:'art-source/opsi-remi.png'})
}finally{await browser.close()}
