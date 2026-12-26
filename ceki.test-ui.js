import {chromium} from 'playwright-core'
import {deal,meld} from './public/game.js'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 page.setDefaultTimeout(5000)
 page.on('pageerror',e=>console.log(e.message))
 await page.goto('http://localhost:4173/')
 await page.waitForSelector('#village canvas')
 await page.waitForTimeout(400)
 await page.screenshot({path:'home.png'})
 for(const key of ['ArrowRight','s','ArrowLeft','w']){
  await page.keyboard.down(key);await page.waitForTimeout(550);await page.keyboard.up(key)
 }
 const click=a=>page.click('[data-a="'+a+'"]')
 await click('profile');assert.equal(await page.locator('.avatars button').count(),5)
 await page.screenshot({path:'cats.png'})
 await click('avatar4');await click('save')
 const s=deal([{name:'Bagas',avatar:4},{name:'Bimo',avatar:1,bot:true},{name:'Rara',avatar:2,bot:true}])
 s.phase='discard';s.j=4;s.pile=[3];s.deck=[33,34,35,36]
 Object.assign(s.players[0],{hand:[4,5,25,32],groups:[meld([14,15,16],9,false)]})
 Object.assign(s.players[2],{set:true,hand:[7,8,10],groups:[meld([40,41,42],9,false)]})
 await page.evaluate(s=>localStorage.setItem('local',JSON.stringify(s)),s)
 await page.reload();await click('lobby');await click('seat0');await click('resume')
 await page.waitForTimeout(950)
 await click('pick32');await click('discard')
 await page.waitForSelector('.cekiBadge')
 await page.waitForSelector('[data-a=ceki]')
 await page.waitForTimeout(500)
 await page.screenshot({path:'ceki.png'})
 assert.equal(await page.locator('.myCeki').count(),0)
 await page.evaluate(()=>localStorage.botTempo=JSON.stringify('step'))
 await click('ceki')
 await page.waitForSelector('.myCeki .cekiBadge')
 await page.waitForSelector('.rivals .active')
 await page.setViewportSize({width:390,height:844})
 await page.screenshot({path:'ceki-self.png'})
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('local')).players[0].set),true)
 console.log('Ceki OK')
}finally{await browser.close()}

