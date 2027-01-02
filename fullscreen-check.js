import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:1366,height:768}})
 p.setDefaultTimeout(4000)
 p.on('console',m=>{if(m.type()==='warning')console.log(m.text().slice(0,100))})
 await p.route('**/*',async route=>{
  const path=new URL(route.request().url()).pathname
  if(!/^\/[\w.-]+\.\w+$/.test(path)&&path!=='/')return route.fulfill({json:{}})
  await route.fulfill({path:'public'+(path==='/'?'/index.html':path)})
 })
 await p.goto('http://localhost')
 await p.waitForSelector('.startChoices button')
 const toggle=async(key,on)=>{
  await p.keyboard.press(key)
  await p.waitForFunction(on=>!!document.fullscreenElement===on,on)
 }
 await toggle('F11',true)
 await p.click('[data-a=help]')
 await p.waitForSelector('dialog[open]')
 await toggle('Escape',false)
 assert.equal(await p.locator('dialog[open]').count(),1)
 await p.keyboard.press('Escape')
 await p.waitForSelector('dialog[open]',{state:'hidden'})
 await toggle('F11',true)
 await toggle('F11',false)
 console.log('Desktop fullscreen passed')
}finally{await browser.close()}
