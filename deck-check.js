import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {deal} from './public/game.js'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:1160,height:820}})
 const s=deal([{name:'Mimi',avatar:1},{name:'Ayu',bot:true,avatar:2}],2)
 s.players[0].hand=[39,14,31,9,49,37,12]
 s.j=6;s.pile=[5,0,1,2,22,20,21,34,47,24,8]
 await p.addInitScript(s=>localStorage.local=JSON.stringify(s),s)
 await p.goto('http://localhost:4173/')
 const click=a=>p.click('[data-a="'+a+'"]',{timeout:15000})
 await click('collection')
 await p.waitForTimeout(600)
 await p.locator('dialog').screenshot({path:'deck-shop.png'})
 for(const a of ['x','lobby','seat0','resume'])await click(a)
 await p.waitForSelector('.cardPrint')
 await p.waitForTimeout(1300)
 await p.screenshot({path:'deck-play.png'})
 await p.setViewportSize({width:390,height:844})
 await p.waitForTimeout(400)
 await p.screenshot({path:'deck-mobile.png'})
 await p.setViewportSize({width:1300,height:730})
 await p.evaluate(async()=>{
  const {back}=await import('/market.js')
  const {tableHTML}=await import('/table.js')
  const {deal,view}=await import('/game.js')
  const s=view(deal([{name:'A'},{name:'B'}]),0)
  s.j=14
  const wrap=document.createElement('div')
  wrap.innerHTML=tableHTML({s,p:s.players[0],hand:Array.from({length:52},(_,i)=>i),mine:true,draw:true,turn:s.players[0],picks:[],btn:()=>'',avatar:()=>'',back:()=>'',esc:x=>x})
  document.body.innerHTML='<main style="display:grid;grid-template-columns:repeat(13,86px);gap:10px;place-content:center;background:#43302b;--w:86px">'+wrap.querySelector('.hand').innerHTML+'<div style="grid-column:1/-1;display:flex;gap:24px;justify-content:center">'+[0,1,2,3,4].map(back).join('')+'</div></main>'
  for(const el of document.querySelectorAll('.artBack'))el.style.width='94px'
  await Promise.all(['faces.svg','indices.svg','backs.png'].map(src=>{const i=new Image();i.src=src;return i.decode()}))
 })
 assert.equal(await p.locator('.cardPrint').evaluateAll(els=>new Set(els.map(e=>e.style.backgroundPosition)).size),52)
 await p.screenshot({path:'deck-all.png'})
 console.log('52 faces and five skins OK')
}finally{await b.close()}