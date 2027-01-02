import {openShops} from './open-shops.js'
import {server} from './server.js'
import {chromium} from 'playwright-core'
import {deal,RULE_PRESETS,meld} from './public/game.js'
import assert from 'node:assert/strict'
const sizes=[[390,844],[844,390],[320,568],[768,1024],[1366,768],[568,320],[1024,600]]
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
 // Tap the exposed index. The center is covered by the next card.
 const takeVisibleCard=()=>p.locator('[data-a="take1"]').click({position:{x:12,y:14}})
 await openShops(p)
 await p.goto(url)
 await click('authTab-register')
 await p.fill('#name','Belang')
 await p.fill('#pin','130701')
 await click('signup')
 await p.click('#coach .skip')
 await p.waitForSelector('#village canvas')
 if(process.env.REMI_RUG_PREVIEW)await p.screenshot({path:'art-source/check-ground.png'})
 await click('lobby');await click('seat0');assert.equal(await p.locator('dialog [data-a=join]').count(),0);await click('offline');await p.click('.postRules > summary')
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
 for(const count of process.env.SCOOP_ONLY?[]:[8,5,2]){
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
  await p.reload();await click('continueGame')
  await click('lobby');await click('seat0');await click('resume')
  await p.waitForSelector('.table.ceki')
  await p.waitForTimeout(800)
  if(await p.locator('[data-a=lessonSkip]').isVisible())await click('lessonSkip')
  await click('pick1');await click('pick2')
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(200)
   const bad=await p.evaluate(()=>{
    const bad=[]
    const last=document.querySelector('.hand .card:last-child').getBoundingClientRect()
    const sortButton=document.querySelector('.actions [data-a=sort]').getBoundingClientRect()
    if(last.right>sortButton.left && last.bottom>sortButton.top && last.top<sortButton.bottom)bad.push('hand covers sort')
    for(const el of document.querySelectorAll('.ceki nav button,.actions button,.rivals .seat,.deck,.handRail,.turnInfo')){
     const r=el.getBoundingClientRect()
     if(el.matches('nav .icon')&&Math.abs(r.width-r.height)>.1)bad.push(el.dataset.a+' oval')
     if(!r.width||r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push(el.dataset.a||el.className)
    }
    const [sort,lay,discard]=Array.from(document.querySelectorAll('.actions button'),el=>el.getBoundingClientRect())
    if(Math.abs(lay.width-discard.width)>1||lay.height!==discard.height)bad.push('action sizes')
    if(document.querySelectorAll('.hand .chosen').length!==2)bad.push('selected')
    return bad
   })
   if(bad.length)issues.push([width,count,bad])
   if(count===8&&width===390&&process.env.REMI_RUG_PREVIEW)await p.screenshot({path:'art-source/check-game.png'})
   if(width<760||height<=560){
    assert.equal(await p.locator('.myPoints').isVisible(),false)
    if(process.env.REMI_PREVIEW)await p.screenshot({path:'table-'+count+'-'+width+'.png'})
    await click('togglePoints')
    for(const sign of ['.ptPlus','.ptMinus'])assert.ok(await p.locator('.myPoints '+sign).isVisible())
    const points=await p.locator('.myPoints').boundingBox()
    const first=await p.locator('.hand .card').first().boundingBox()
    assert.ok(points.x+points.width<=first.x||points.y>=first.y+first.height,'points cover hand at '+width)
    if(process.env.REMI_PREVIEW)await p.screenshot({path:'table-'+count+'-'+width+'-open.png'})
    await click('togglePoints')
    assert.equal(await p.locator('.myPoints').isVisible(),false)
   }else{
    for(const sign of ['.ptPlus','.ptMinus'])assert.ok(await p.locator('.myPoints '+sign).isVisible())
    if(process.env.REMI_PREVIEW)await p.screenshot({path:'table-'+count+'-'+width+'.png'})
   }
   if(await p.locator('.openMelds').isVisible()){
    await click('melds')
    assert.equal(await p.locator('.tableDetails section').count(),count)
    await click('x')
   }
   await click('scores')
   await p.waitForSelector('dialog .standings')
   await click('x')
  }
  await takeVisibleCard()
  await click('confirm3')
  await p.waitForSelector('.myGroups .card')
  if(count===8)for(const [width,height] of sizes){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(300)
   const rect=await p.locator('.actions').boundingBox()
   if(rect.y+rect.height>height+1)issues.push(['after',width,rect])
   const prompt=await p.locator('.turnInfo .status').boundingBox()
   for(const label of ['.deck b','.trash b']){
    const box=await p.locator(label).boundingBox()
    if(box.y+box.height>prompt.y+1)issues.push(['label covers prompt',width,label])
   }
   if(process.env.REMI_PREVIEW)await p.screenshot({path:'table-after-'+width+'.png'})
  }
 }
 const scoop=deal([{name:'Belang',avatar:0},{name:'Mochi',avatar:1,bot:true}],1)
 scoop.j=13;scoop.pile=[12,2,5,6]
 scoop.players[0].hand=[3,4,18,31,44,10,11]
 scoop.deck=Array.from({length:52},(_,i)=>i).filter(i=>![...scoop.pile,...scoop.players[0].hand].includes(i))
 scoop.players[1].hand=scoop.deck.splice(0,7)
 await p.setViewportSize({width:320,height:568})
 await p.evaluate(s=>{localStorage.local=JSON.stringify(s);localStorage.botTempo=JSON.stringify('step')},scoop)
 await p.reload();await click('continueGame')
 await click('lobby');await click('seat0');await click('resume')
 await p.waitForSelector('.table.ceki')
 if(await p.locator('[data-a=lessonSkip]').isVisible())await click('lessonSkip')
 await click('pick3');await click('pick4');await takeVisibleCard()
 await p.waitForSelector('dialog [data-a=confirm2]')
 assert.equal(await p.locator('dialog .cardPreview .card').count(),3)
 assert.doesNotMatch(await p.innerText('dialog'),/Pilih susunan|Seri|Tris|Turun/i)
 assert.ok(await p.locator('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 await click('confirm2')
 await p.waitForSelector('.myGroups .card')
 assert.equal(await p.locator('.myGroups .card').count(),5)
 const ready=deal(Array.from({length:8},(_,i)=>({name:['Belang','Mochi','Kopi','Bintik','Luna','Cilok','Milo','Oyen'][i],avatar:i,bot:i>0})),2)
 ready.phase='discard';ready.j=9;ready.pile=[8];ready.drawn=12
 ready.players[0].hand=[1,2,3,4,5,10,23,12]
 ready.deck=Array.from({length:104},(_,i)=>i).filter(i=>![8,...ready.players[0].hand].includes(i))
 for(const q of ready.players.slice(1))q.hand=ready.deck.splice(0,7)
 await p.evaluate(s=>localStorage.local=JSON.stringify(s),ready)
 await p.reload();await click('continueGame')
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
 console.log(process.env.SCOOP_ONLY?'Scoop and Ceki passed':`Standar & Custom, ${sizes.length*3} layouts, scores, rotation and scoop passed`)
}finally{await browser?.close();server.close()}
