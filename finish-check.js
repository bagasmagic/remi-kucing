import {chromium} from 'playwright-core'
import {deal,meld,step} from './public/game.js'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 page.setDefaultTimeout(15000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const tap=a=>page.tap('[data-a="'+a+'"]')
 await page.goto('http://localhost:4173')
 async function open(hand,phase='discard',incoming=39,noRun=false){
  const s=deal([{name:'Mimi',avatar:0},{name:'Ayu',avatar:1,bot:true}],2)
  s.j=9;s.pile=[8];s.phase=phase
  Object.assign(s.players[0],{hand,groups:[meld([1,2,3],9,false)],set:phase==='draw'})
  if(noRun){s.j=noRun===true?5:noRun;s.pile=[s.j-1];s.players[0].groups=[]}
  const d=Array.from({length:104},(_,i)=>i).filter(c=>![...hand,...s.players[0].groups.flatMap(g=>g.ids),...s.pile,incoming].includes(c))
  s.players[1].hand=d.splice(0,7);s.deck=[...d,incoming]
  await page.evaluate(s=>{localStorage.local=JSON.stringify(s);localStorage.botTempo=JSON.stringify('step')},s)
  await page.reload()
  for(const a of ['lobby','seat0','resume'])await tap(a)
  await page.waitForTimeout(950)
 }
 await open([31,32,36,38,49,10,28,95],'discard',30,13)
 await tap('pick95');await tap('discard')
 await page.waitForSelector('[data-a=ceki]')
 assert.match(await page.innerText('.status'),/5♥.*8♥/)
 await page.waitForTimeout(500)
 await page.screenshot({path:'ceki-jacks.png'})
 await tap('ceki')
 assert.ok(await page.locator('.myCeki').isVisible())
 await open([21,22,47,34,17,11,10,50],'discard',12,true)
 await tap('pick50');await tap('discard')
 await page.waitForSelector('[data-a=ceki]')
 assert.match(await page.innerText('.status'),/K♣/)
 console.log('Ceki for both natural runs followed by Joker quad OK')
 for(const [hand,ready] of [[[0,13,12,4],false],[[0,13,26,12],true],[[12,25,38,4],true]]){
  await open([...hand,50]);await tap('pick50');await tap('discard')
  assert.equal(await page.locator('[data-a=ceki]').count(),Number(ready))
  console.log('Ceki',hand,ready)
 }
 for(const take of [false,true]){
  const s=deal([{name:'Mimi',avatar:0},{name:'Ayu',avatar:1,bot:true}],1)
  s.turn=1;s.phase='discard';s.j=4;s.pile=[3];s.deck=[8,0]
  Object.assign(s.players[0],{set:true,hand:[4,5,25],groups:[meld([18,19,20],4,false)]})
  s.players[1].hand=[6,9,10]
  step(s,1,'discard',6)
  await page.evaluate(s=>localStorage.local=JSON.stringify(s),s)
  await page.reload()
  for(const a of ['lobby','seat0','resume'])await tap(a)
  await page.waitForSelector('.pile .readyCard')
  assert.equal(await page.locator('dialog[open],.closingScene,[data-a=capture],[data-a=pass]').count(),0)
  await tap(take?'take1':'draw')
  await page.waitForSelector(take?'.closingScene':'.hand [data-card="0"]')
  if(take){
   await page.waitForSelector('.catchScene')
   await page.waitForTimeout(2250)
   assert.deepEqual(await page.locator('.catchScene .beforeCatch .card').evaluateAll(cards=>cards.map(c=>+c.dataset.id)),[4,5,25,6])
   assert.equal(await page.locator('.catchScene .afterCatch .incoming').getAttribute('data-id'),'6')
   await page.screenshot({path:'capture-reveal.png'})
   await page.locator('.catchScene .primary').click()
   assert.equal(await page.locator('.winSheet .coverLine .card').getAttribute('data-id'),'25')
   await page.screenshot({path:'capture-result.png'})
  }
  const saved=await page.evaluate(()=>JSON.parse(localStorage.local))
  assert.equal(saved.players[1].fine,take?50:0)
  assert.equal(saved.phase,take?'end':'discard')
  console.log('Direct top discard or deck OK',take)
 }
 await open([0,13,26,12],'draw')
 await tap('draw')
 await tap('close')
 await page.waitForSelector('.closingScene')
 await page.waitForTimeout(800)
 const distance=await page.evaluate(()=>{
  const rect=q=>document.querySelector(q).getBoundingClientRect()
  const a=rect('.closingFlip'),b=rect('.pile .card:last-child')
  return Math.hypot(a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2)
 })
 assert.ok(distance<3)
 await page.screenshot({path:'close-pile.png'})
 await page.waitForTimeout(1250)
 assert.equal(await page.locator('.closingFace .card').getAttribute('data-id'),'12')
 assert.match(await page.innerText('.award'),/100/)
 await page.screenshot({path:'close-animation.png'})
 await page.waitForSelector('.result .winSheet')
 assert.equal(await page.locator('.winSheet .meldRow').count(),2)
 await page.waitForTimeout(350)
 await page.screenshot({path:'close-score.png'})
 const result=await page.evaluate(()=>JSON.parse(localStorage.local))
 assert.equal(result.closed,12)
 assert.equal(result.players[0].bonus,100)
 assert.equal(result.players[0].score,169)
 assert.match(await page.innerText('.bonusLine'),/100/)
 assert.deepEqual(errors,[])
 console.log('AAA + K, fourth ace, cover K, bonus 100 and score 169 OK')
}finally{await browser.close()}
