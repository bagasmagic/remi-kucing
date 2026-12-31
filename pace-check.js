import {chromium} from 'playwright-core'
import {deal} from './public/game.js'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
 page.setDefaultTimeout(15000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto('http://localhost:4173/')
 const tap=a=>page.tap('[data-a="'+a+'"]')
 const start=async()=>{for(const a of ['lobby','seat0'])await tap(a)}
 await start();await tap('offline');await page.click('.postRules > summary')
 assert.equal(await page.inputValue('#decks'),'2')
 await page.selectOption('#size','5')
 assert.match(await page.innerText('#stock'),/68 kartu/)
 await page.selectOption('#decks','1')
 assert.match(await page.innerText('#stock'),/16 kartu/)
 await page.selectOption('#tempo','slow')
 await tap('start-offline')
 await tap('help')
 const before=await page.innerText('#turnClock')
 await page.waitForTimeout(1600)
 assert.equal(await page.innerText('#turnClock'),before)
 await tap('x')
 const s=deal([{name:'Kiki',avatar:0},{name:'Ayu',avatar:1,bot:true}])
 s.j=4;s.pile=[3];s.deck=[11,6]
 Object.assign(s.players[0],{hand:[4,5,25],set:true})
 await page.evaluate(s=>localStorage.local=JSON.stringify(s),s)
 await page.reload();await start();await tap('resume');await tap('draw')
 assert.match(await page.innerText('.recap'),/7♣/)
 await page.screenshot({path:'recap.png'})
 await tap('leave')
 await start();await tap('resume')
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.local).round),2)
 await tap('help')
 await page.waitForTimeout(3000)
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.local).phase),'draw')
 await tap('x')
 await page.waitForFunction(()=>JSON.parse(localStorage.local).phase==='discard')
 assert.deepEqual(errors,[])
 console.log('Tempo, pause, winning card, resume match OK')
}finally{await browser.close()}
