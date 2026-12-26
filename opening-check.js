import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {deal} from './public/game.js'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
 const s=deal([{name:'Mimi',avatar:0},{name:'Ayu',avatar:1,bot:true}])
 s.j=4;s.pile=[3];s.players[0].hand=[8,21,34,4,5,6,0,12];s.phase='discard'
 s.players[1].hand=[1,14,27,32,35,40,42]
 s.deck=Array.from({length:52},(_,i)=>i).filter(i=>i!==3&&!s.players.some(p=>p.hand.includes(i)))
 await page.addInitScript(s=>localStorage.setItem('local',JSON.stringify(s)),s)
 await page.goto('http://localhost:4173/')
 const button=a=>page.locator('[data-a="'+a+'"]')
 const tap=a=>button(a).tap()
 for(const a of ['lobby','seat0','resume'])await tap(a)
 const pick=async ids=>{for(const id of ids)await tap('pick'+id)}
 await pick([8,21,34])
 assert.ok(await button('manual').isDisabled())
 assert.match(await page.locator('.status').innerText(),/Seri/)
 await pick([8,21,34,4,5,6])
 await tap('manual')
 await pick([8,21,34])
 await tap('manual')
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.local).players[0].groups.map(g=>g.run)),[true,false])
 await page.waitForTimeout(600)
 await page.screenshot({path:'opening.png'})
 console.log('Mobile: blocked initial Tris, then accepted Seri + Tris')
}finally{await browser.close()}
