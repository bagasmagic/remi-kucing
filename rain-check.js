import fs from 'node:fs'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:960,height:844},hasTouch:true,serviceWorkers:"block"})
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
 await page.route('**/*',route=>{
  const file=new URL(route.request().url()).pathname.slice(1)||'index.html'
  if(!/^[\w.-]+$/.test(file)||!fs.existsSync('public/'+file))return route.fulfill({status:404})
  if(file==='weather.js')return route.fulfill({contentType:'text/javascript',body:fs.readFileSync('public/weather.js','utf8').replace('const slot=', 'return window.wet??1;const slot=')})
  return route.fulfill({path:'public/'+file})
 })
 await page.addInitScript(()=>{
  window.rainSources=[]
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.buffer.duration===11){
    rainSources.push(this)
    this.onended=()=>window.rainEnded=true
   }
   return start.apply(this,args)
  }
 })
 await page.goto('http://localhost/')
 await page.getByText('Ke kampung',{exact:true}).click()
 await page.waitForTimeout(1200)
 await page.waitForSelector('#village canvas')
 await page.setViewportSize({width:390,height:844})
 await click('lobby')
 await click('seat0')
 
 await click('offline')
 await click('start-offline')
 await page.waitForTimeout(1100)
 assert.equal(await page.evaluate(()=>!!window.rainEnded),false)
 assert.equal(await page.evaluate(()=>rainSources.length),1)
 await page.evaluate(async()=>{
  const {environment}=await import('/audio.js')
  environment('siang',1,'play')
  window.wet=0
  environment('siang',1,'play')
 })
 await page.waitForFunction(()=>window.rainEnded)
 assert.deepEqual(errors,[])
}finally{await browser.close();}

