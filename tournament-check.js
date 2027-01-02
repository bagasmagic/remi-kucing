import {server} from './server.js'
import {chromium} from 'playwright-core'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {deal,minDecksFor} from './public/game.js'

// Shorten rounds only in the intercepted browser test module.
const hooks = `
window.openPost = ()=>lobby()
window.cupTest = (op,lose=false)=>{
 clearInterval(cupTimer)
 const x=ownTable(cup)
 if(op==='start'){
  for(const table of cup.tables) if(table.startsAt)table.startsAt=Date.now()
  cupTick()
 }else if(op==='turn'){
  x.game.turn=x.seats.indexOf(0);x.game.phase='draw';x.game.offer=null;paintCup(true)
 }else if(op==='end'||op==='other'){
  const table=op==='end'?x:cup.tables.find(y=>y!==x&&y.id!=='final')
  const g=table.game
  g.phase='draw';g.deck=[];g.offer=null;g.pile=[]
  g.players.forEach((p,i)=>{p.hand=[];p.groups=[];p.fine=table.seats[i]===0?(lose?100:0):10+i})
  if(g.players[g.turn].bot)cupTick()
  else move('draw')
 }else if(op==='timeout'){
  cup.tables.at(-1).startsAt=Date.now();cupTick()
 }
 return [cup.stage,x.status,state?.phase]
}`
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 p.setDefaultTimeout(7000)
 const saved=JSON.stringify(deal(['Bagas','A','B','C'].map((name,i)=>({name,avatar:i,bot:i>0,score:0})),minDecksFor(4),3))
 await p.addInitScript(local=>{
  localStorage.local=local
  localStorage.profile=JSON.stringify({playerId:'demo',name:'Bagas',registered:true,avatar:0,rounds:4,skin:0})
  localStorage['villageTutorial:demo']='true'
 },saved)
 const source=await readFile('public/app.js','utf8')
 await p.route('**/app.js*',r=>r.fulfill({contentType:'text/javascript',body:source+hooks}))
 await p.goto('http://127.0.0.1:'+server.address().port)
 const click=a=>p.click('[data-a="'+a+'"]')
 const run=(op,lose=false)=>p.evaluate(([op,lose])=>window.cupTest(op,lose),[op,lose])
 const snap=async name=>{
  if(process.env.CUP_SCREENSHOTS)await p.waitForTimeout(name==='game'?800:270)
  assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.cupStage,.cupCard,.cupRow,.cupPanel,.cupPodium,nav')].every(el=>el.scrollWidth<=el.clientWidth+1)),name)
  if(process.env.CUP_SCREENSHOTS)await p.screenshot({path:process.env.TEMP+'/cup-'+name+'.png'})
 }
 await click('startRemi')
 for(const mode of ['side','skip','timeout','win','four']){
  const size=mode==='four'?4:8
  if(mode==='skip')await p.setViewportSize({width:320,height:640})
  if(mode==='win')await p.setViewportSize({width:390,height:844})
  if(mode==='four')await p.setViewportSize({width:1280,height:800})
  if(mode==='side')await click('seat0')
  await click('cupSetup')
  await p.click('.cupPreview summary')
  assert.equal(await p.locator('.cupSeats span').count(),16)
  await snap('preview'+size)
  await click('cup'+size)
  await run('stop')
  await snap('bracket'+size)
  if(size===8){
   await run('start');await run('turn')
   await click('draw')
   assert.equal((await run('stop'))[2],'discard')
   await snap('game')
   await click('scores');await snap('scores');await click('x')
   for(let i=0;i<2;i++){
    if(i)await run('start')
    await run('end',mode!=='win')
    await snap(i?'waiting':'break')
    await run('other')
   }
   await snap(mode)
   if(mode==='side')await click('cupJoin')
   if(mode==='skip')await click('cupResults')
   if(mode==='timeout')await run('timeout')
  }
  if(['side','win','four'].includes(mode)){
   for(let i=0;i<(mode==='side'?2:3);i++){
    await run('start');await run('end')
   }
   if(mode==='side')await click('cupResults')
  }
  await p.waitForSelector('.cupPodium')
  await snap('podium'+size)
  assert.ok((await p.innerText('.cupRewardBar')).includes('Hadiah sudah masuk'))
  await click('cupRewards');await snap('rewards'+size)
  assert.ok(!(await p.innerText('dialog')).includes('·'))
  await click('x')
  await click('cupBracket');await snap('result'+size);await click('x')
  await click('cupHome')
  assert.equal(await p.evaluate(()=>localStorage.getItem('local')),saved)
  console.log(mode,'ok')
  if(mode!=='four')await p.evaluate(()=>window.openPost())
 }
 // Verify Profil -> Riwayat turnamen -> Detail, Galeri kartu (9 skins), and Rak piala
 await click('profile')
 await click('cupHistory')
 await p.waitForSelector('.cupHistRow')
 assert.ok(!(await p.innerText('dialog')).includes('·'))
 await snap('history')
 await p.click('.cupHistRow')
 await p.waitForSelector('.cupRewardBar')
 await snap('hist-detail')
 await click('x')
 await click('collection')
 assert.equal(await p.locator('.deckZoom').count(), 9)
 await click('x')
 await p.evaluate(()=>window.openPost())
 await click('resume')
 await p.waitForSelector('.table')
 assert.match(await p.innerText('.round'),/Ronde 3/)
 assert.deepEqual(errors,[])
}finally{
 await browser.close()
 server.close()
}
