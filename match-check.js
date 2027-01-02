import {openShops} from './open-shops.js'
import {server} from './server.js'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

const errors=[]
const click=(p,a)=>p.locator('[data-a="'+a+'"]').first().click()
async function player(browser,name,viewport={width:390,height:844}){
 const p=await browser.newPage({viewport,hasTouch:true})
 p.on('pageerror',e=>errors.push(name+': '+e.message))
 p.setDefaultTimeout(12000)
 await openShops(p)
 await p.goto('http://127.0.0.1:'+server.address().port)
 await p.click('#start [data-a=authTab-register]')
 await p.fill('#name',name)
 await p.fill('#pin','4921')
 await click(p,'signup')
 await p.waitForFunction(()=>!!localStorage.getItem('profile'))
 await p.waitForSelector('#village canvas')
 await p.click('.coachNote .skip')
 await p.evaluate(()=>localStorage.setItem('remiTutorial:'+JSON.parse(localStorage.profile).playerId,'true'))
 return p
}

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
let browser
try{
 browser=await chromium.launch({channel:'chrome'})
 const host=await player(browser,'TuanMatch')
 const guest=await player(browser,'TamuMatch')
 const spec=await player(browser,'Penonton')

 await click(host,'tour')
 await click(host,'go2')
 await host.waitForSelector('.privateTools')
 const code=await host.evaluate(()=>JSON.parse(localStorage.profile).houseCode)

 await click(host,'tableConfig')
 await host.selectOption('#size','2')
 await host.selectOption('#decks','1')
 await host.selectOption('#rulePreset','custom')
 await host.selectOption('#rTarget','300')
 await host.selectOption('#rScoop','any')
 await host.check('#rTrisFirst')
 await host.check('#rJokerFirst')
 await host.uncheck('#rNoRunForfeit')
 await click(host,'saveConfig')

 await click(guest,'tour')
 await click(guest,'go6')
 await guest.waitForSelector('#code')
 await guest.fill('#code',code)
 await click(guest,'enter')
 await guest.waitForSelector('.privateTools')

 await Promise.all([click(host,'seat0'),click(guest,'seat0')])
 await click(host,'begin')
 for(const p of [host,guest]){
  await p.waitForSelector('.hand .card')
  assert.equal(await p.locator('.hand .card').count(),7)
 }

 // Penonton masuk di tengah ronde dan tidak boleh melihat kartu tangan privat
 await click(spec,'tour')
 await click(spec,'go6')
 await spec.waitForSelector('#code')
 await spec.fill('#code',code)
 await click(spec,'enter')
 await spec.waitForSelector('[data-a="watch"]')
 await click(spec,'watch')
 await spec.waitForSelector('.table.ceki')
 assert.match(await spec.locator('.round').innerText(),/Nonton/)
 assert.equal(await spec.locator('.hand .card').count(),0)
 await click(spec,'unwatch')
 await spec.waitForSelector('.privateTools')

 // Simulasi koneksi ulang / pemulihan sesi pada host lewat reload halaman
 await host.reload()
 await host.waitForSelector('.table.ceki')
 await host.waitForSelector('.hand .card')
 assert.equal(await host.locator('.hand .card').count(),7)

 // Mainkan giliran sampai ronde berakhir (1 dek, 2 pemain, maks ~37 tarikan)
 let ended=false,lastTurn=-1,moves=0
 for(let step=0;step<120;step++){
  if(await host.locator('.result').count()||await guest.locator('.result').count()){ended=true;break}
  const active=await host.locator('.my-turn').count()?host:await guest.locator('.my-turn').count()?guest:null
  if(!active){await host.waitForTimeout(200);continue}
  if(await active.locator('[data-a="ceki"]').count()){
   await click(active,'ceki')
   await active.waitForTimeout(200)
   continue
  }
  const drawBtn=active.locator('[data-a="draw"]')
  if(await drawBtn.isVisible().catch(()=>false)&&await drawBtn.isEnabled().catch(()=>false)){
   await drawBtn.click()
   moves++
   await active.waitForSelector('.hand .fresh,.result',{timeout:5000}).catch(()=>{})
  }
  if(await host.locator('.result').count()||await guest.locator('.result').count()){ended=true;break}
  const fresh=active.locator('.hand .fresh')
  const cardId=await fresh.count()?await fresh.first().getAttribute('data-id'):await active.locator('.hand .card').last().getAttribute('data-id')
  const discardBtn=active.locator('[data-a="discard"]')
  if(cardId&&await discardBtn.isVisible().catch(()=>false)){
   const isChosen=await active.locator('.hand .card[data-id="'+cardId+'"].chosen').count()
   if(!isChosen)await click(active,'pick'+cardId)
   if(await discardBtn.isEnabled().catch(()=>false)){
    await discardBtn.click()
    await active.waitForSelector('[data-a="ceki"],.result,.ceki:not(.my-turn)',{timeout:5000}).catch(()=>{})
   }
  }
  if(await active.locator('[data-a="ceki"]').count()){
   await click(active,'ceki')
  }
  await host.waitForTimeout(180)
 }
 assert.ok(ended,'Ronde harus mencapai fase akhir (moves='+moves+', deck='+await host.locator('.deck').innerText().catch(()=>'?')+', hostTurn='+await host.locator('.my-turn').count()+', guestTurn='+await guest.locator('.my-turn').count()+', hostPhase='+await host.locator('.status').innerText().catch(()=>'?')+')')
 for(const p of [host,guest]){
  await p.waitForSelector('.result [data-a="next"]')
 }
 await click(host,'next')
 await click(guest,'next')
 for(const p of [host,guest]){
  await p.waitForSelector('.table.ceki .round')
  await p.waitForFunction(()=>/Ronde\s*2/i.test(document.querySelector('.round')?.textContent||''))
  assert.equal(await p.locator('.hand .card').count(),7)
 }
 assert.deepEqual(errors,[])
 console.log('Lulus: penonton tengah ronde, reload pemulihan sesi, 1 ronde penuh dan ronde 2')
}finally{await browser?.close();server.close()}
