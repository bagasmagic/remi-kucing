import {openShops} from './open-shops.js'
import {server} from './server.js'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

const sizes=[[1366,768],[320,568],[390,844],[844,390]]
const errors=[]
const click=(p,id)=>p.locator('[data-a="'+id+'"]').first().click()
async function player(browser,name){
 const p=await browser.newPage({viewport:{width:320,height:568},hasTouch:true})
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(12000)
 await openShops(p)
 await p.goto('http://127.0.0.1:'+server.address().port)
 await click(p,'authTab-register')
 await p.fill('#name',name)
 await p.fill('#pin','384201')
 await click(p,'signup')
 await p.click('#coach .skip')
 await p.waitForFunction(()=>!!localStorage.getItem('profile'))
 await p.waitForSelector('#village canvas')
 return p
}
async function checkLayout(p,section){
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height})
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForTimeout(250)
  if(process.env.REMI_PREVIEW&&width===320)await p.screenshot({path:'preview-'+section+'.png'})
  const issues=await p.evaluate(()=>{
   const dlg=document.querySelector('dialog[open]')
   const root=dlg||document.querySelector('#inside')
   const bad=[]
   if(!dlg){
    const gallery=root.querySelector('.roomPlay [data-a=cards]')?.getBoundingClientRect()
    const floor=root.querySelector('#floor').getBoundingClientRect()
    if(!gallery||!gallery.width||(innerWidth>=961?gallery.left<floor.right:gallery.top<floor.bottom))bad.push('gallery')
   }
   if(dlg&&dlg.scrollTop>1)bad.push('scrollTop='+dlg.scrollTop)
   if(root.scrollWidth>root.clientWidth+1)bad.push('container')
   for(const b of root.querySelectorAll('button')){
    const r=b.getBoundingClientRect()
    if(!r.width)continue
    if(r.left< -1||r.right>innerWidth+1||b.scrollWidth>b.clientWidth+2||(!dlg&&(r.top<0||r.bottom>innerHeight+1)))bad.push(b.dataset.a)
   }
   return bad
  })
  assert.deepEqual(issues,[],section+' '+width+'x'+height+' '+issues)
 }
}
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
let browser
try{
 browser=await chromium.launch({channel:'chrome'})
 const host=await player(browser,'KucingBergaris')
 const guest=await player(browser,'SiBelang')
 await guest.evaluate(async()=>{
  const p=JSON.parse(localStorage.profile)
  p.skins=[0,1];p.outfits=[0,1,2,3,4];p.outfit=0;p.accessory=0
  localStorage.profile=JSON.stringify(p)
  const tok=JSON.parse(localStorage.authToken||'null')
  if(tok)await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'profile_save',authToken:tok,profile:p})})
 })
 await guest.reload();await click(guest,'continueGame')
 await guest.waitForSelector('#village canvas')
 await click(host,'tour')
 await click(host,'go2')
 await host.waitForSelector('.privateTools')
 const code=await host.evaluate(()=>JSON.parse(localStorage.profile).houseCode)
 await checkLayout(host,'host')
 await click(host,'homeItems')
 assert.equal(await host.locator('dialog [data-a=collection],dialog [data-a=cards]').count(),0)
 await click(host,'x')
 await click(host,'cards')
 await click(host,'previewDeck0')
 await host.click('dialog [data-a=cards]')
 await host.waitForSelector('dialog [data-a=previewDeck0]')
 await click(host,'x')
 await click(host,'wallet')
 await host.waitForSelector('dialog [data-a=collection]')
 assert.equal(await host.locator('dialog [data-a=decor],dialog [data-a=bag]').count(),0)
 await checkLayout(host,'kantong')
 await click(host,'x')
 await click(guest,'tour')
 await click(guest,'go8')
 await guest.waitForSelector('.tenants')
 await checkLayout(guest,'kos')
 await click(guest,'x')
 await click(guest,'tour')
 await click(guest,'go6')
 await guest.waitForSelector('#code')
 assert.equal(await guest.locator('#inside').count(),0)
 await guest.fill('#code',code)
 await click(guest,'enter')
 await guest.waitForSelector('.privateTools')
 await checkLayout(guest,'tamu')
 await click(guest,'cards')
 await click(guest,'purchase-skin-1')
 assert.equal(await guest.locator('dialog [data-a=purchase-skin-1]').innerText(),'Dipakai')
 const chosenBack=await guest.locator('.merch:has([data-a=purchase-skin-1]) .artBack').evaluate(el=>el.style.getPropertyValue('--motif'))
 assert.ok(chosenBack)
 await click(guest,'x')
 await click(guest,'wallet')
 assert.equal(await guest.locator('dialog [data-a=decor]').count(),0)
 await click(guest,'wardrobe')
 await checkLayout(guest,'lemari')
 async function captureAfter(trigger,outfit,accessory){
  const wait=host.waitForResponse(async response=>{
   if(!response.url().endsWith('/api')||!response.ok())return false
   const data=await response.json()
   return data.members?.some(m=>m.name==='SiBelang'&&m.outfit===outfit&&m.accessory===accessory)
  })
  const [res]=await Promise.all([wait,trigger?.()])
  const data=await res.json()
  const gm=data.members.find(m=>m.name==='SiBelang')
  await host.waitForTimeout(350)
  return host.evaluate(({gx,gy})=>{
   const c=document.querySelector('#floor canvas')
   const ctx=c.getContext('2d')
   const sx=c.width/800,sy=c.height/570
   const x0=Math.max(0,Math.floor((gx-28)*sx))
   const y0=Math.max(0,Math.floor((gy-96)*sy))
   const w=Math.min(c.width-x0,Math.ceil(56*sx))
   const h=Math.min(c.height-y0,Math.ceil(96*sy))
   const data=ctx.getImageData(x0,y0,w,h).data
   const out=[]
   for(let i=0;i<data.length;i+=4)out.push(data[i],data[i+1],data[i+2])
   return {w,h,out}
  },{gx:gm.x,gy:gm.y})
 }
 function diffPixels(a,b){
  assert.equal(a.out.length,b.out.length)
  let changed=0
  for(let i=0;i<a.out.length;i+=3){
   if(Math.abs(a.out[i]-b.out[i])+Math.abs(a.out[i+1]-b.out[i+1])+Math.abs(a.out[i+2]-b.out[i+2])>45)changed++
  }
  return changed
 }
 // Verifikasi piksel avatar jarak jauh untuk semua baju (0..4)
 const outfitSnaps=[]
 for(const outfit of [0,1,2,3,4]){
  outfitSnaps.push(await captureAfter(outfit>0?()=>click(guest,'purchase-outfit-'+outfit):null,outfit,0))
 }
 for(let i=0;i<outfitSnaps.length;i++){
  for(let j=i+1;j<outfitSnaps.length;j++){
   const changed=diffPixels(outfitSnaps[i],outfitSnaps[j])
   assert.ok(changed>40,'Baju '+i+' vs '+j+' terlalu mirip di kanvas host ('+changed+' px)')
  }
 }
 // Verifikasi piksel avatar jarak jauh untuk semua aksesori (0..3 termasuk kacamata)
 const accSnaps=[outfitSnaps[4]]
 for(const acc of [1,2,3]){
  accSnaps.push(await captureAfter(()=>click(guest,'wear'+acc),4,acc))
 }
 for(let i=0;i<accSnaps.length;i++){
  for(let j=i+1;j<accSnaps.length;j++){
   const changed=diffPixels(accSnaps[i],accSnaps[j])
   assert.ok(changed>20,'Aksesori '+i+' vs '+j+' terlalu mirip di kanvas host ('+changed+' px)')
  }
 }
 await click(guest,'x')
 await click(host,'tableConfig')
 await host.selectOption('#size','2')
 await host.selectOption('#rulePreset','custom')
 await host.selectOption('#rTarget','300')
 await host.selectOption('#rScoop','any')
 await host.check('#rTrisFirst')
 await host.check('#rJokerFirst')
 await host.uncheck('#rNoRunForfeit')
 await click(host,'saveConfig')
 await guest.waitForSelector('.capacity:text("0/2")')
 await Promise.all([click(host,'seat0'),click(guest,'seat0')])
 await Promise.all([click(host,'lessonSkip'),click(guest,'lessonSkip')])
 await click(host,'begin')
 for(const p of [host,guest]){
  await p.waitForSelector('.hand .card')
  assert.equal(await p.locator('.hand .card').count(),7)
  await p.waitForSelector('.atHome .felt canvas')
  const activeBack=await p.locator('.deck .artBack').first().evaluate(el=>el.style.getPropertyValue('--motif'))
  assert.equal(activeBack===chosenBack,p===guest)

  assert.match(await p.locator('.score').innerText(),/300/)
 }
 if(process.env.REMI_RUG_PREVIEW){
  await host.waitForTimeout(2600)
  for(const [width,height] of [[390,844],[844,390]]){
   await Promise.all([host,guest].map(async p=>{
    const name=(p===host?'rumahku':'rumah-teman')+'-'+(width<height?'portrait':'landscape')
    await p.setViewportSize({width,height})
    await p.waitForTimeout(600)
    const result=await p.locator('.atHome .felt canvas').evaluate(c=>{
     const {width:w,height:h}=c.getBoundingClientRect()
     const scale=Math.min(c.width/227,c.height/209)
     return {w,h,diamondWidth:158*scale*w/c.width,diamondHeight:144*scale*h/c.height}
    })
    console.log(name,result)
    assert.ok(Math.abs(result.diamondWidth/result.diamondHeight-158/144)<.01)
    await p.screenshot({path:'art-source/'+name+'.png'})
   }))
  }
 }
 for(const [p,other] of [[host,guest],[guest,host]]){
  await click(p,'draw')
  await p.waitForSelector('.hand .fresh')
  const card=await p.locator('.hand .fresh').getAttribute('data-id')
  await click(p,'pick'+card)
  await click(p,'discard')
  await p.waitForSelector('.ceki:not(.my-turn),[data-a=ceki]')
  if(await p.locator('[data-a=ceki]').count())await click(p,'ceki')
  await other.waitForSelector('.my-turn')
  assert.equal(await other.locator('.pile .card').last().getAttribute('data-id'),card)
 }
 assert.deepEqual(errors,[])
 console.log('Lulus: 2 akun, 4 viewport, galeri kartu, rumah, kantong, kos, lemari, piksel avatar jarak jauh (5 baju, 3 aksesori)')
}finally{await browser?.close();server.close()}
