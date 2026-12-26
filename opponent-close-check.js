import {chromium} from 'playwright-core'
import {deal,meld,view} from './public/game.js'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:390,height:844}})
 page.setDefaultTimeout(12000)
 const s=deal([{name:'Mimi',avatar:0},{name:'Ayu',avatar:1,bot:true}],2)
 s.j=13;s.phase='discard';s.drawn=33;s.wasSet=true;s.turn=1;s.pile=[25,1,12,48,40,39,41,42,44,45,46,47,50,51,0,13,14]
 Object.assign(s.players[0],{hand:[26,11,15,64],groups:[meld([18,19,20],13,false)]})
 Object.assign(s.players[1],{hand:[31,32,36,38,49,10,28,33],groups:[meld([2,3,4],13,false)]})
 assert.equal(view(s,0).revealedCover,undefined)
 await page.addInitScript(s=>{localStorage.local=JSON.stringify(s);localStorage.botTempo=JSON.stringify('step')},s)
 await page.goto('http://localhost:4173/')
 for(const a of ['lobby','seat0','resume','stepBot'])await page.click('[data-a="'+a+'"]')
 await page.waitForSelector('.closingScene')
 await page.waitForTimeout(810)
 await page.screenshot({path:'rival-pile.png'})
 await page.waitForTimeout(1180)
 assert.equal(await page.locator('.closingFace .card').getAttribute('data-card'),'28')
 await page.screenshot({path:'rival-flip.png'})
 await page.waitForSelector('.result .winSheet')
 await page.waitForTimeout(400)
 assert.equal(await page.locator('.winSheet .meldRow').count(),3)
 assert.equal(await page.locator('.winSheet .meldRow .card').count(),10)
 await page.screenshot({path:'rival-result.png'})
 await page.click('[data-a=inspect0]')
 assert.equal(await page.locator('.winSheet .meldRow .card').count(),3)
 assert.deepEqual(await page.locator('.lossCard b').allTextContents(),['−15','−10','−3','−20'])
 assert.match(await page.innerText('.roundMath'),/21 − 48 = -27/)
 await page.screenshot({path:'player-result.png'})
 await page.click('[data-a=inspect0]')
 assert.equal(await page.locator('.winSheet').count(),0)
 await page.click('[data-a=inspect1]')
 assert.equal(await page.locator('.winSheet .meldRow').count(),3)
 for(const width of [320,1280]){
  await page.setViewportSize({width,height:720})
  await page.click('[data-a=inspect0]')
  assert.ok(await page.locator('.result section').evaluate(el=>el.clientWidth>=el.scrollWidth-1))
  await page.click('[data-a=inspect1]')
 }
 console.log('Score details OK')
 console.log('Opponent reveal, 3 groups, 10 cards OK')
}finally{await browser.close()}