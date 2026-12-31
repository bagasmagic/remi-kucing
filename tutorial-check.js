import {server} from './server.js'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',headless:true})
try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const p=await b.newPage({viewport:{width:390,height:844}})
 p.setDefaultTimeout(9000)
 p.on('pageerror',e=>console.log(e.message))
 await p.addInitScript(()=>localStorage.profile=JSON.stringify({name:'Tester',avatar:0,registered:true,rounds:0,playerId:'demo',houseCode:'123456'}))
 const click=a=>p.click('[data-a="'+a+'"]')
 await p.goto('http://127.0.0.1:'+server.address().port)

 const capture=async name=>{
  for(const [width,height,prefix] of [[1366,768,'desktop-'],[320,568,'mini-'],[390,844,'']]){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(300)
   await p.screenshot({path:'tutorial-'+prefix+name+'.png'})
   if(name==='pilihan')continue
   const n=await p.locator('.coachNote').boundingBox(),s=await p.locator('#coach .spot').boundingBox()
   if(n.y+n.height>s.y&&s.y+s.height>n.y&&n.x+n.width>s.x&&s.x+s.width>n.x)console.log('Overlap',width,name)
  }
 }
 const play=async names=>{
  for(const name of names){
   await p.waitForSelector('#coach .spot:enabled')
   console.log(await p.locator('.coachNote strong').innerText())
   await capture(name)
   const target=p.locator('[data-practice-target],.practiceQuest button')
   if(await target.count()){
    const t=await target.boundingBox(),s=await p.locator('#coach .spot').boundingBox()
    assert.ok(Math.abs(t.x-s.x-4)<2&&Math.abs(t.y-s.y-4)<2,name)
   }
   await p.click('#coach .spot')
  }
 }
 await click('continueGame')
 await play(['kampung','misi','jam'])
 await click('x')
 if(process.argv.includes('--village'))await p.close()
 else{
 await p.reload()
 for(const a of ['startRemi','seat0','offline','start-offline'])await click(a)
 await p.waitForSelector('[data-a=lesson0]')
 await capture('pilihan')
 const original=await p.evaluate(()=>localStorage.local)
 await click('lesson0')
 await play(['ambil','pilih5','pilih6','pilih7','seri','pilih2','buang','ceki','dek','tutup'])
 assert.equal(await p.evaluate(()=>localStorage.local),original)
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage['remiTutorial:demo'])),'beginner')
 await p.reload()
 for(const a of ['startRemi','seat0','resume'])await click(a)
 await p.waitForSelector('.table')
 assert.equal(await p.locator('dialog[open]').count(),0)
 await p.evaluate(()=>localStorage.removeItem('remiTutorial:demo'))
 await p.reload()
 for(const a of ['startRemi','seat0','resume','lessonSkip'])await click(a)
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage['remiTutorial:demo'])),'skip')
 await p.reload()
 for(const a of ['startRemi','seat0','resume'])await click(a)
 await p.waitForSelector('.table')
 assert.equal(await p.locator('dialog[open]').count(),0)
 }
}finally{await b.close();server.close()}
