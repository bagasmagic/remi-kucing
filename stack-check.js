import {chromium} from 'playwright-core'
import {deal,meld} from './public/game.js'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 page.setDefaultTimeout(10000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const s=deal([{name:'Mimi',avatar:0},{name:'Ayu',avatar:1,bot:true}],2)
 s.j=4;s.phase='discard';s.took=true
 s.pile=[3,15,22,40,31,34,27,60,28,38,48,49,50,35,26,39,24,42]
 s.players[0].groups=[meld([4,5,6],4,false),meld([9,22+52,35+52],4,true)]
 s.players[1].groups=[meld([17,18,19,20],4,false),meld([7,20+52,33],4,true)]
 s.players[0].hand=[11,12,55,8,60+13,21,8+52,13,14,23,29,30,32,36,41,44,45,46,47,51,53,54,56,57,58,59,61,62,63,64]
 s.pile=s.pile.filter(c=>!s.players[0].hand.includes(c))
 const d=Array.from({length:104},(_,i)=>i).filter(c=>!s.pile.includes(c)&&!s.players[0].hand.includes(c)&&!s.players.some(p=>p.groups.some(g=>g.ids.includes(c))))
 s.players[1].hand=d.splice(0,7);s.deck=d
 await page.addInitScript(s=>localStorage.local=JSON.stringify(s),s)
 await page.goto('http://localhost:4173/')
 const tap=a=>page.tap('[data-a="'+a+'"]')
 for(const a of ['lobby','seat0','resume'])await tap(a)
 await page.waitForTimeout(900)
 const centers=await page.evaluate(()=>{
  const center=el=>{const b=el.getBoundingClientRect();return b.x+b.width/2}
  const all=[...document.querySelectorAll('.pile .card')]
  return all.map((card,i)=>{
   if(i===all.length-1)return center(card.querySelector('.cardPrint'))-center(card)
   const mid=(card.getBoundingClientRect().left+all[i+1].getBoundingClientRect().left)/2
   return center(card.querySelector('.cardPrint'))-mid
  })
 })
 assert.ok(centers.every(n=>Math.abs(n)<.6),JSON.stringify(centers))
 const hand=page.locator('.hand')
 const measure=()=>hand.evaluate(h=>[h.clientWidth,h.scrollWidth,h.scrollLeft])
 await page.screenshot({path:'stack-phone.png'})
 console.log(await measure())
 const client=await page.context().newCDPSession(page)
 const swipe=async()=>{
  const rect=await hand.boundingBox()
  const send=(type,x)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y:rect.y+rect.height/2}]})
  await send('touchStart',260)
  for(let i=1;i<=7;i++)await send('touchMove',260-i*25)
  await send('touchEnd')
 }
 const order=()=>hand.locator('[data-card]').evaluateAll(cards=>cards.map(c=>c.dataset.card))
 const original=await order()
 await swipe();await page.waitForTimeout(300)
 assert.ok((await measure())[2]>0)
 assert.deepEqual(await order(),original)
 assert.equal(await page.locator('.chosen').count(),0)
 await page.tap('[data-scroll="1"]')
 await page.waitForTimeout(500)
 const offset=(await measure())[2];assert.ok(offset>0)
 await hand.locator('button').evaluateAll(els=>{
  const h=els[0].parentNode.getBoundingClientRect()
  els.find(e=>{const r=e.getBoundingClientRect();return r.left>h.left&&r.right<h.right}).click()
 })
 assert.equal((await measure())[2],offset)
 await page.setViewportSize({width:1280,height:800})
 await page.waitForTimeout(500)
 await page.screenshot({path:'stack-desktop.png'})
 console.log(await measure())
 await hand.evaluate(h=>h.scrollLeft=h.scrollWidth)
 await page.waitForTimeout(600)
 const selected=await page.locator('.hand .chosen').getAttribute('data-a')
 await hand.evaluate((h,a)=>h.querySelector('[data-a="'+a+'"]').click(),selected)
 for(const c of [11,12,55])await page.locator('.hand [data-a=pick'+c+']').evaluate(el=>el.click())
 await tap('manual')
 await page.waitForFunction(()=>JSON.parse(localStorage.local).players[0].groups.length===3)
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.local).players[0].groups[2].ids),[55,11,12])
 console.log('Swipe, arrow, exact Joker and selected K-Q after scrolling OK')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
