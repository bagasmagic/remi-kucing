import {chromium} from 'playwright-core'
import {deal} from './public/game.js'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
 page.setDefaultTimeout(14000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto('http://localhost:4173/')
 const tap=a=>page.tap('[data-a="'+a+'"]')
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.local))
 for(const extra of [false,true]){
  const s=deal([{name:'Mimi',avatar:0},{name:'Ayu',avatar:1,bot:true},{name:'Bimo',avatar:2,bot:true}])
  s.j=4;s.pile=[3,6,14,30,49,...(extra?[25]:[])];s.players[0].hand=[4,5,8,12,21,24,39]
  const d=Array.from({length:52},(_,i)=>i).filter(i=>!s.players[0].hand.includes(i)&&!s.pile.includes(i))
  s.players[1].hand=d.splice(0,7);s.players[2].hand=d.splice(0,7);s.deck=d
  await page.evaluate(s=>{localStorage.local=JSON.stringify(s);localStorage.botTempo=JSON.stringify('step')},s)
  await page.reload()
  for(const a of ['lobby','seat0','resume','pick4','pick5','take1'])await tap(a)
  assert.match(await page.innerText('dialog'),extra?/8 setelah buang/:/7 setelah buang/)
  await tap('confirm6')
  await tap('pick39');await tap('discard')
  if(extra){
   await tap('bust39')
   assert.match(await page.innerText('.result'),/Ngebom/)
   assert.equal((await read()).phase,'end')
  }else{
   assert.equal((await read()).players[0].hand.length,7)
   if((await read()).phase==='ceki')await tap('ceki')
   await tap('sort')
   await page.waitForTimeout(4200)
   assert.equal((await read()).phase,'draw')
   await tap('stepBot')
   assert.equal((await read()).phase,'discard')
  }
 }
 assert.deepEqual(errors,[])
 console.log('Touch: 8 to 7 safe, bot step mode, 9 to 8 ends round for everyone OK')
}finally{await browser.close()}
