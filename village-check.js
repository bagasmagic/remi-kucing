import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
const url='http://localhost:4173'
const errors=[]
async function visit(profile={}){
 const page=await browser.newPage({viewport:{width:1220,height:810}})
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 page.setDefaultTimeout(14000)
 await page.goto(url)
 await page.evaluate(p=>localStorage.setItem('profile',JSON.stringify({avatar:0,name:'Mimi',rounds:0,skin:0,...p})),profile)
 await page.reload()
 await page.waitForSelector('#village canvas')
 return page
}
const click=(p,a)=>p.click('[data-a="'+a+'"]')
const go=async(p,i)=>{
 await click(p,'tour');await click(p,'go'+i);await p.waitForSelector('#floor canvas')
 await p.waitForTimeout(440)
 console.log(await p.locator('#roomTitle').textContent())
}
const snap=(p,path)=>p.screenshot({path:path+'.png'})
try{
 const p=await visit({coins:800,fruit:2})
 const tap=a=>click(p,a)
 await snap(p,'home')
 await tap('lobby');await p.waitForSelector('#floor canvas')
 assert.equal(await p.locator('dialog[open]').count(),0)
 await p.waitForTimeout(400);await snap(p,'pos')
 await tap('seat0');await tap('offline');await tap('start-offline')
 await p.waitForTimeout(1100);await snap(p,'meja')
 assert.match(await p.locator('time').innerText(),/1:1/)
 await tap('exit');await tap('leave')
 for(const i of [0,4,5,3,2]){
  await go(p,i)
  if(i===0){await tap('seat0');await tap('sellAll');assert.equal(await p.locator('[data-a=wallet]').innerText(),'● 824')}
  if(i===4||i===5){
   await tap('seat0');await tap(i===4?'purchase-outfit-3':'purchase-decor-1')
   if(i===5)for(const k of [2,3,4])await tap('purchase-decor-'+k)
   await tap('x')
  }
  if(i===3){await tap('seat1');await p.waitForSelector('.merch');await p.waitForTimeout(400);await snap(p,'backs');await tap('x')}
  if(i!==2)await tap('outside')
 }
 await tap('seat0');await tap('private');await p.selectOption('#size','2');await tap('start-private')
 const code=(await p.locator('[data-a=copy]').innerText()).split(' ')[0]
 const q=await visit({name:'Luna',avatar:4,outfit:2,skin:3})
 await q.goto(url+'/?room='+code)
 await click(q,'room'+code)
 await q.waitForSelector('#roomTools [data-a=copy]')
 await q.keyboard.down('a');await q.waitForTimeout(480);await q.keyboard.up('a')
 await p.waitForTimeout(750);await snap(p,'house')
 await tap('seat0');await click(q,'seat0');await tap('begin')
 for(const t of [p,q])await t.waitForSelector('.hand')
 assert.notEqual(await p.locator('.artBack').getAttribute('style'),await q.locator('.artBack').getAttribute('style'))
 assert.deepEqual(errors,[])
 console.log('Shared house & local skins OK')
}finally{await browser.close()}

