import {chromium} from 'playwright-core'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e);console.error(e)})
 await p.route('**/*',async route=>{
  const file=new URL(route.request().url()).pathname.slice(1)||'index.html'
  if(file==='api')return route.fulfill({json:route.request().postDataJSON().op==='list'?[]:{online:1}})
  if(!/^[\w.-]+$/.test(file))return route.abort()
  if(file==='app.js')return route.fulfill({contentType:'text/javascript',body:await fs.readFile('public/app.js','utf8')+'\nwindow.test={action,visit,lobby,home,closeMenu,user,interact,offline,get local(){return local}}'})
  return route.fulfill({path:'public/'+file})
 })
 await p.addInitScript(()=>{
  localStorage.profile=JSON.stringify({name:'Tester',avatar:0,playerId:'PLR-ABCDEF',registered:true,rounds:0,quests:{},skins:[0]})
  localStorage.kampungOrigin=Date.now()-1130000
 })
 p.setDefaultTimeout(5000)
 await p.goto('http://game.test/')
 await p.waitForFunction(()=>window.test!=null)
 const click=a=>p.locator('dialog [data-a="'+a+'"]').first().click()

 await p.evaluate(()=>{test.closeMenu();test.user.rounds=5})
 const open=a=>p.evaluate(a=>test.action(a),a)
 const back=()=>click('menuBack')
 const check=async name=>{
  const d=p.locator('dialog[open]').last()
  await d.screenshot({path:process.env.TEMP+'/'+name+'.png'})
  assert.ok(await d.evaluate(el=>el.scrollWidth<=el.clientWidth+1),name)
 }
 for(const width of [320,390,1366]){
  await p.setViewportSize({width,height:width===320?568:790})
  await open('profile')
  await check('profil'+width)
  await p.fill('#name','Kucing Panjang')
  await p.click('.accountInfo summary')
  await click('openCloud');await click('authTab-login');await back()
  assert.equal(await p.inputValue('#name'),'Kucing Panjang')
  await click('x')
  await open('options')
  await click('records');await check('misi'+width)
  await p.evaluate(()=>{test.user.league={matches:5,stats:{0:{win:3,loss:1,last:'Menang',multi:1,first:1}}}})
  await click('tab1');await check('duel'+width)
  await p.click('dialog details summary');await click('duel0');await back()
  assert.ok(await p.locator('dialog details[open]').count())
  await click('tab2');await back()
  await click('leaderboard');await back()
  await click('journal');await check('jadwal'+width)
  await click('shopHours');await check('toko'+width);await back()
  await click('help');await back()
  await click('sound');await click('audioBack');await click('x')
  await open('wallet');await click('collection');await back();await click('x')
 }
 assert.deepEqual(errors,[])
 console.log('menus OK')
}finally{await browser.close()}
