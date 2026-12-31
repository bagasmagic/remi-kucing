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
 await click('authTab-register')
 await p.fill('#name','Belang')
 await p.fill('#pin','130701')
 await click('signup')
 await p.click('#coach .skip')
 await p.waitForSelector('#village canvas')
 for(const [width,height] of [...sizes,[375,812],[360,740],[980,600],[568,320]]){
  await p.setViewportSize({width,height})
  await p.waitForTimeout(250)
  const errors=await p.evaluate(()=>{
   const items=[...document.querySelectorAll('.hud button,.dock button,.brand,#near')].filter(e=>e.offsetWidth)
   const errors=[]
   const buttons=items.filter(e=>e.matches('.hud button:not(.vClock),.dock button'))
   const shadows=new Set(buttons.map(e=>getComputedStyle(e).boxShadow))
   if(shadows.size!==1)errors.push([...shadows])
   if(getComputedStyle(document.querySelector('.hud .vClock'),'::after').content.includes('Jadwal'))errors.push('Jadwal')
   for(const [i,e] of items.entries()){
    const a=e.getBoundingClientRect()
    if(a.left<0||a.right>innerWidth||a.bottom>innerHeight||e.scrollWidth>e.clientWidth+2)errors.push(e.outerHTML.slice(0,50))
    for(const f of items.slice(i+1)){
     const b=f.getBoundingClientRect()
     if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)errors.push([e.className,f.className])
    }
   }
   return errors
  })
  if(errors.length)issues.push({width,errors})
  if(process.env.LAYOUT_PREVIEW)await p.screenshot({path:'art-source/layout-'+width+'.png'})
 }
 await click('options')
 await p.click('dialog [data-a=help]')
 await p.waitForSelector('dialog h2:text("Cara main")')
 assert.deepEqual(issues,[])
}finally{await browser?.close();server.close()}
