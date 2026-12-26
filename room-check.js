import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:1000,height:760}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://localhost:4173')
 await p.waitForSelector('#village canvas')
 for(const [id,time] of [[0,480],[2,560],[1,1250],[3,930],[4,660],[5,790]]){
  await p.evaluate(async ([id,time])=>{
   const {room}=await import('/interior.js')
   window.dispose?.()
   localStorage.skipTime=time-Math.floor((Date.now()-Number(localStorage.kampungOrigin))/1000)
   document.body.innerHTML='<div id="floor"></div>'
   window.dispose=room(document.querySelector('#floor'),id,{avatar:0,decor:[1,2,3,4,5]},a=>window.lastAction=a,()=>null)
  },[id,time])
  await p.waitForTimeout(320)
  await p.locator('#floor').screenshot({path:'inside'+id+'.png'})
  if(id===2){
   await p.keyboard.press('e')
   await p.waitForFunction(()=>window.lastAction==='outside',null,{timeout:2500})
   console.log('E by the house door exits')
  }
  if(id===0){
   await p.keyboard.down('w');await p.waitForFunction(()=>window.dispose.pos().y<=360);await p.keyboard.up('w')
   await p.keyboard.down('a');await p.waitForTimeout(630);await p.keyboard.up('a')
   const pos=await p.evaluate(()=>window.dispose.pos())
   console.log(pos)
   assert.ok(pos.y>293&&pos.y<389&&pos.x>=374&&pos.x<390)
  }
 }
 assert.deepEqual(errors,[])
 console.log('Room rendering and counter collision OK')
}finally{await browser.close()}
