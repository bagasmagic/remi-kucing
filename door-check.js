import {server} from './server.js'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1366,height:768},hasTouch:false})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(12000)
 await page.addInitScript(()=>{
  if(!localStorage.profile){
   localStorage.profile=JSON.stringify({registered:true,name:'Mimi',fruit:3,coins:500,decor:[5],avatar:0,questsDone:5})
   localStorage.kampungOrigin=Date.now()-600000
  }
 })
 const click=a=>page.locator('[data-a="'+a+'"]').first().click()
 const profile=()=>page.evaluate(()=>JSON.parse(localStorage.profile))
 await page.goto('http://127.0.0.1:'+server.address().port)
 await page.getByText('Ke kampung',{exact:true}).click()
 for(const i of [0,2]){
  await click('tour');await click('go'+i)
  const floor=page.locator('#floor canvas').first()
  await floor.waitFor()
  for(const key of ['w','s']){
   await page.keyboard.down(key)
   await page.waitForTimeout(key==='w'?480:750)
   await page.keyboard.up(key)
  }
  await page.keyboard.press('e')
  if(i===2)await page.keyboard.press('Enter')
  await page.locator('#village').waitFor()
 }
 assert.deepEqual(errors,[])
 console.log('Keyboard exit OK')
}finally{await browser.close();server.close()}
