import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:1220,height:810},hasTouch:true})
 p.setDefaultTimeout(16000)
 p.on('pageerror',err=>console.error(err))
 const tap=a=>p.tap('[data-a="'+a+'"]')
 await p.goto('http://localhost:4173')
 await p.waitForSelector('#village canvas')
 const profile=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('profile')))
 await p.touchscreen.tap(246,196)
 await p.waitForFunction(()=>JSON.parse(localStorage.getItem('profile'))?.fruit===1)
 await p.setViewportSize({width:390,height:844})
 const go=async i=>{await tap('tour');await tap('go'+i);await p.waitForSelector('#floor canvas')}
 await go(0);await tap('seat0');await tap('sellAll')
 assert.equal((await profile()).coins,37)
 await tap('outside');await go(5)
 await tap('seat1')
 for(let i=1;i<=6;i++)await p.getByText(i+' kg',{exact:true}).tap()
 assert.equal((await profile()).coins,67)
 await tap('outside');await go(4);await tap('seat0');await tap('purchase-outfit-1');await tap('x')
 assert.equal((await profile()).coins,12)
 assert.equal((await profile()).outfit,1)
 await p.reload()
 await tap('lobby');await p.waitForSelector('#floor canvas');await p.waitForTimeout(500)
 await p.screenshot({path:'room-phone.png'})
 await tap('seat0');await tap('offline');await tap('start-offline')
 await p.waitForSelector('#turnClock')
 await p.evaluate(()=>{const t=Date.now;Date.now=()=>t()+76000})
 await p.waitForFunction(()=>JSON.parse(localStorage.getItem('local')).turn===1)
 console.log('Fruit + shop + puzzle + reload + automatic turn OK')
}finally{await browser.close()}


