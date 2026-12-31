import {chromium} from 'playwright-core'
import {server} from './server.js'
server.listen(0,'127.0.0.1')
await new Promise(r=>server.once('listening',r))
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({hasTouch:false,viewport:{width:390,height:844}})
try{
p.on('pageerror',console.error)
await p.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'commit'})
await p.setViewportSize({width:800,height:570})
await p.evaluate(async()=>{await import('/interior.js')})
await p.waitForTimeout(900)
await p.evaluate(async()=>{
const {buildingSticker}=await import('/stickers.js')
document.body.innerHTML='<canvas width="800" height="300"></canvas>'
let g=document.querySelector('canvas').getContext('2d')
buildingSticker(g,0,0,0,292,273);buildingSticker(g,1,300,0,302,279)
})
await p.locator('canvas').first().screenshot({path:'art-source/check-front.png'})
for(let i of [0,1,2,6,3,4,5,7,8]){
await p.evaluate(async i=>{let {room}=await import('/interior.js');window.dispose?.();document.body.innerHTML='<div id="floor"></div>';window.lastAction=null;window.dispose=room(document.querySelector('#floor'),i,{avatar:0,decor:[],houseStyle:{rug:0,wall:0,floor:0}},a=>window.lastAction=a,()=>null)},i)
await p.waitForTimeout(350)
await p.locator("#floor").screenshot({path:'art-source/check-'+i+'.png'})
await p.locator('.floorExit').click({timeout:2500})
await p.waitForFunction(()=>window.lastAction==='outside',null,{timeout:2000})
if(i===2){
 await p.evaluate(()=>window.lastAction=null)
 await p.keyboard.press('e')
 await p.waitForFunction(()=>window.lastAction==='outside',null,{timeout:2500})
}
console.log('Exit OK',i)
}
}finally{await b.close();server.close()}
