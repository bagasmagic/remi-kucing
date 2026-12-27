import {openShops} from './open-shops.js'
import {server} from './server.js'
import {chromium} from 'playwright-core'
import {deal,RULE_PRESETS,meld} from './public/game.js'
import assert from 'node:assert/strict'
const sizes=[[390,844],[844,390],[320,568],[768,1024],[1366,768]]
const issues=[]
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
let browser
try{
 browser=await chromium.launch({channel:'chrome'})
 const url='http://127.0.0.1:'+server.address().port
 const p=await browser.newPage({hasTouch:true,viewport:{width:390,height:844}})
 p.setDefaultTimeout(7000)
 p.on('pageerror',e=>{console.log(e.stack);issues.push(e.message)})
 const click=a=>p.locator('[data-a="'+a+'"]').first().click()
 await openShops(p)
 await p.goto(url)
 await p.fill('#name','Belang')
 await p.fill('#pin','1307')
 await click('signup')
 await p.waitForSelector('#village canvas')
 await click('lobby');await click('seat0');await click('offline')
 assert.deepEqual(await p.locator('#rulePreset option').evaluateAll(opts=>opts.map(o=>o.value)),['standar','custom'])
 await p.selectOption('#rulePreset','custom')
 assert.ok(await p.locator('.ruleBox').evaluate(e=>e.open))
 await p.selectOption('#rTarget','300')
 for(const [key,{rules:r}] of [['standar',RULE_PRESETS.standar]]){
  await p.selectOption('#rulePreset',key)
  for(const [id,val] of Object.entries({rTarget:r.targetScore,rScoop:r.allowScoopBeforeRun,rTrisFirst:r.allowTrisFirst,rJokerFirst:r.allowJokerFirstRun,rJokerPen:r.jokerPenalty,rNoRunForfeit:r.noRunForfeit})){
   const el=p.locator('#'+id)
   assert.equal(typeof val==='boolean'?await el.isChecked():await el.inputValue(),typeof val==='boolean'?val:String(val),key+id)
  }
 }
 for(const count of [8,5,2]){
  const s=deal(Array.from({length:count},(_,i)=>({name:['Belang','Mochi','Kopi','Bintik','Luna','Cilok','Milo','Oyen'][i],avatar:i,score:i*111,bot:i>0})),3)
  s.j=9;s.players[0].hand=[1,2,5,6,10,11,12];s.pile=[8,3,18,17,25,26,27,28,29,30]
  const used=new Set([...s.pile,...s.players[0].hand])
  s.players.slice(1).forEach((q,i)=>{
   const ids=[0,1,2].map(c=>c+[31,44,14][i%3]+52*Math.floor(i/3))
   q.groups=[meld(ids,9,false)]
   ids.forEach(c=>used.add(c))
  })
  s.deck=Array.from({length:s.decks*52},(_,i)=>i).filter(c=>!used.has(c))
  for(const q of s.players.slice(1))q.hand=s.deck.splice(0,7)
  await p.evaluate(s=>{localStorage.local=JSON.stringify(s);localStorage.botTempo=JSON.stringify('step')},s)
  await p.reload()
  await click('lobby');await click('seat0');await click('resume')
  await p.waitForSelector('.table.ceki')
  await p.waitForTimeout(800)
  await click('pick1');await click('pick2')
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(200)
   const bad=await p.evaluate(()=>{
    const bad=[]
    for(const el of document.querySelectorAll('.ceki nav button,.actions button,.rivals .seat,.deck,.handRail,.turnInfo')){
     const r=el.getBoundingClientRect()
     if(!r.width||r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push(el.dataset.a||el.className)
    }
    const [sort,lay,discard]=Array.from(document.querySelectorAll('.actions button'),el=>el.getBoundingClientRect())
    if(Math.abs(lay.width-discard.width)>1||lay.height!==discard.height)bad.push('action sizes')
    if(document.querySelectorAll('.hand .chosen').length!==2)bad.push('selected')
    return bad
   })
   if(bad.length)issues.push([width,count,bad])
   if(process.env.REMI_PREVIEW)await p.screenshot({path:'table-'+count+'-'+width+'.png'})
   if(await p.locator('.openMelds').isVisible()){
    await click('melds')
    assert.equal(await p.locator('.tableDetails section').count(),count)
    await click('x')
   }
   await click('scores')
   await p.waitForSelector('dialog .standings')
   await click('x')
  }
  await click('take1')
  await click('confirm3')
  await p.waitForSelector('.myGroups .card')
  if(count===8)for(const [width,height] of sizes){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(300)
   const rect=await p.locator('.actions').boundingBox()
   if(rect.y+rect.height>height+1)issues.push(['after',width,rect])
   if(process.env.REMI_PREVIEW)await p.screenshot({path:'table-after-'+width+'.png'})
  }
 }
 const ready=deal(Array.from({length:8},(_,i)=>({name:['Belang','Mochi','Kopi','Bintik','Luna','Cilok','Milo','Oyen'][i],avatar:i,bot:i>0})),2)
 ready.phase='discard';ready.j=9;ready.pile=[8];ready.drawn=12
 ready.players[0].hand=[1,2,3,4,5,10,23,12]
 ready.deck=Array.from({length:104},(_,i)=>i).filter(i=>![8,...ready.players[0].hand].includes(i))
 for(const q of ready.players.slice(1))q.hand=ready.deck.splice(0,7)
 await p.evaluate(s=>localStorage.local=JSON.stringify(s),ready)
 await p.reload()
 await click('lobby');await click('seat0');await click('resume')
 await p.setViewportSize({width:390,height:844})
 await click('pick12')
 const discard=await p.locator('[data-a="discard"]').boundingBox()
 await click('discard')
 await p.waitForSelector('.callCeki')
 const ceki=await p.locator('.callCeki').boundingBox()
 for(const key of ['x','y','width','height'])assert.ok(Math.abs(ceki[key]-discard[key])<=1,'Ceki '+key)
 for(const [width,height] of sizes.slice(0,3)){
  await p.setViewportSize({width,height})
  await p.waitForTimeout(350)
  const bad=await p.evaluate(()=>{
   const rect=el=>el.getBoundingClientRect()
   const problems=[]
   for(const el of document.querySelectorAll('nav .icon,.joker b,.seat small')){
    const a=rect(el),b=rect(el.firstElementChild)
    if(Math.abs(a.left+a.right-b.left-b.right)>2||Math.abs(a.top+a.bottom-b.top-b.bottom)>2)problems.push(el.outerHTML.slice(0,50))
   }
   for(const el of document.querySelectorAll('.seat')){
    const face=rect(el.querySelector('.face')),badge=rect(el.querySelector('small'))
    if(badge.left>=face.right||badge.bottom<=face.top||badge.top>=face.top+face.height/2)problems.push('badge')
   }
   return problems
  })
  if(bad.length)issues.push([width,bad])
  if(process.env.REMI_PREVIEW)await p.screenshot({path:'table-ceki-'+width+'.png'})
 }
 await click('ceki')
 await p.waitForSelector('.myCeki')
 assert.deepEqual(issues,[])
 console.log('Standar & Custom, 15 layouts, scores, rotation and scoop passed')
}finally{await browser?.close();server.close()}
