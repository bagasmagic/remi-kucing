import {chromium} from 'playwright-core'
import {deal,meld} from './public/game.js'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:390,height:844}})
 const s=deal(['Bagas','Mimi','Ayu','Bimo','Rara'].map((name,avatar)=>({name,avatar,score:[125,240,125,320,20][avatar],bot:avatar!==0})),2,6)
 s.j=6;s.players[1].fine=50;s.players[1].groups=[meld([1,2,3],6,false)]
 await p.addInitScript(s=>localStorage.local=JSON.stringify(s),s)
 await p.goto('http://localhost:4173/')
 const click=a=>p.click('[data-a="'+a+'"]',{timeout:10000})
 for(const a of ['lobby','seat0','resume'])await click(a)
 await p.waitForTimeout(900)
 await p.locator('.hand .card').first().click()
 for(const width of [390,320,1190]){
  await p.setViewportSize({width,height:800})
  await click('scores')
  await p.waitForTimeout(400)
  assert.deepEqual(await p.locator('.standings tbody td:last-child').allTextContents(),['320','240','125','125','20'])
  assert.ok(await p.locator('dialog').evaluate(d=>d.scrollWidth<=d.clientWidth+1))
  if(width===390)await p.locator('dialog').screenshot({path:'standings.png'})
  await click('x')
  assert.equal(await p.locator('.hand .chosen').count(),1)
 }
 console.log('Scores and retained selection OK')
}finally{await b.close()}