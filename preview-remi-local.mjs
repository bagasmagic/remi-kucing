import {openShops} from './open-shops.js'
import {server} from './server.js'
import {chromium} from 'playwright-core'
import {deal,RULE_PRESETS,meld} from './public/game.js'
import assert from 'node:assert/strict'
const sizes=[[390,844],[844,390],[320,568],[768,1024],[1366,768]]
const issues=[]
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
let browser
try{
 browser=await chromium.launch({channel:'chrome'})
 const url='http://127.0.0.1:'+server.address().port
 const p=await browser.newPage({hasTouch:true,viewport:{width:390,height:844}})
 p.setDefaultTimeout(7000)
 p.on('pageerror',e=>{console.log(e.stack);issues.push(e.message)})
 const click=a=>p.locator('[data-a="'+a+'"]').first().click()
 await openShops(p)
 await p.goto(url)
 await click('authTab-register')
 await p.fill('#name','Belang')
 await p.fill('#pin','130701')
 await click('signup')
 await p.click('#coach .skip')
 await p.waitForSelector('#village canvas')
 async function capture(view){
  for(const [width,height] of [[1366,768],[390,844]]){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(650)
   await p.screenshot({path:'art-source/preview-'+view+'-'+width+'.png'})
  }
 }
 await click('lobby')
 await p.waitForSelector('[data-a=seat0]')
 await p.waitForTimeout(1200)
 await capture('pos')
 await click('seat0');await click('offline')
 await p.selectOption('#size','5')
 await p.selectOption('#tempo','step')
 await click('start-offline')
 await p.waitForSelector('.table.ceki')
 await p.waitForTimeout(1800)
 if(await p.locator('[data-a=lessonSkip]').isVisible())await click('lessonSkip')
 await p.waitForTimeout(2800)
 await capture('meja')
}finally{await browser?.close();server.close()}
