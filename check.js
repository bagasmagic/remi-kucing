import {chromium} from 'playwright-core'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
const page=await browser.newPage()
page.on('pageerror',console.error)
await page.goto('http://localhost:4173')
const click=a=>page.click('[data-a="'+a+'"]',{timeout:9000})
await page.waitForSelector('#village canvas')
await click('lobby');await click('seat0');await click('offline');await page.selectOption('#size','5');await click('start-offline')
await click('draw')
for(const [width,height] of [[320,568],[390,844],[844,390],[1366,768]]){
 await page.setViewportSize({width,height})
 await page.waitForTimeout(540)
 console.log(width,await page.evaluate(()=>[...document.querySelectorAll('.table,.hand,.actions')].map(x=>[x.clientWidth,x.scrollWidth,x.clientHeight,x.scrollHeight])))
 if(width===390)await page.screenshot({path:'table.png'})
}
await page.locator('.hand button').first().click({timeout:9000})
await click('discard')
if(await page.locator('[data-a=ceki]').count())await click('ceki')
await page.waitForTimeout(6500)
console.log(await page.locator('.status').textContent())
await click('exit');await click('leave');await click('lobby');await click('seat0');await click('list');await click('public')
await page.selectOption('#size','2');await click('start-public')
await page.waitForSelector('[data-a=copy]',{timeout:6000})
const code=(await page.locator('dialog h2').textContent()).split(' ')[1]
const other=await browser.newPage()
await other.goto('http://localhost:4173/?room='+code)
await other.click('[data-a=room'+code+']',{timeout:9000})
await click('begin');await click('draw')
await page.locator('.hand button').first().click({timeout:9000});await click('discard')
await page.waitForTimeout(550)
if(await page.locator('[data-a=ceki]').count())await click('ceki')
await other.click('[data-a=draw]',{timeout:4000})
console.log('Multiplayer OK')
const visitor=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
await visitor.goto('http://localhost:4173/')
for(const i of [1,0,2,3,4,5]){
 await visitor.tap('[data-a=tour]')
 await visitor.tap('dialog [data-a=go'+i+']')
 await visitor.waitForSelector('#floor canvas',{timeout:18000})
 console.log('Arrived:',await visitor.locator('#roomTitle').textContent())
 await visitor.tap('[data-a=outside]')
}
}finally{await browser.close()}




