import {chromium} from 'playwright-core'
import {server} from './server.js'
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
let browser
try{
 browser=await chromium.launch({channel:'chrome'})
 const page=await browser.newPage({hasTouch:true,serviceWorkers:'block'})
 await page.route('**/app.js',route=>route.fulfill({contentType:'text/javascript',body:''}))
 await page.goto('http://127.0.0.1:'+server.address().port)
 await page.locator('#splash').evaluate(el=>el.remove())
 for(const [width,height] of [[320,568],[390,844],[844,390],[1366,768]]){
  await page.setViewportSize({width,height})
  for(const playing of [false,true]){
   await page.evaluate(async playing=>{
   const {paintTable}=await import('/motion.js')
   const {spectatorHTML,tableHTML}=await import('/table.js')
   const root=document.querySelector('main')
   const check=(ok,msg)=>{if(!ok)throw Error(msg)}
   const s={round:1,turn:0,deck:10,j:3,players:[{name:'Mimi',hand:7,groups:[]}],pile:Array.from({length:40},(_,i)=>i)}
   const p={name:'Belang',hand:[46,47,48],groups:[],score:0}
   if(playing){s.me=1;s.decks=2;s.players.push(p)}
   const render=playing?tableHTML:spectatorHTML
   const draw=()=>paintTable(root,render({s,p,turn:s.players[0],hand:p.hand,picks:[],emotes:[],esc:x=>x,avatar:()=>'',btn:()=>'',back:()=>''}),s.round)
   draw()
   const pile=root.querySelector('.pile'),end=()=>pile.scrollWidth-pile.clientWidth
   const jump=root.querySelector('.pileEnd')
   check(!jump.offsetWidth,'hidden at end')
   check(end()>10&&pile.scrollLeft===end(),'initial end')
   for(const offset of [end()-5,90,0]){
    pile.scrollLeft=offset
    s.deck--;draw()
    check(pile.scrollLeft===offset,'position after draw')
    s.pile.push(s.pile.length);draw()
    check(pile.isConnected&&pile.scrollLeft===offset,'position after draw and discard')
   }
   const rect=jump.getBoundingClientRect(),area=pile.getBoundingClientRect()
   check(rect.width>=36&&rect.right<=area.right+1&&rect.top>=area.top&&rect.bottom<=area.bottom,'jump placement')
   check(jump.contains(document.elementFromPoint(rect.x+20,rect.y+20)),'jump reachable')
   jump.click()
   check(pile.scrollLeft===end()&&!jump.offsetWidth,'jump to latest')
   s.pile.push(43);draw()
   check(pile.scrollLeft===end(),'resume following')
   pile.scrollLeft=60
   s.round++;draw()
   const fresh=root.querySelector('.pile')
   check(fresh.scrollLeft===fresh.scrollWidth-fresh.clientWidth,'round reset')
   if(innerWidth>1000){
    const groups=root.querySelector('.groups')
    groups.style.height='60px'
    s.players[0].groups=Array.from({length:20},()=>({ids:[1,2,3],faces:[1,2,3]}))
    draw()
    check(groups.scrollTop>35,'initial bottom')
    groups.scrollTop=23
    s.deck--;draw()
    check(groups.scrollTop===23,'vertical position')
   }
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
   fresh.scrollLeft=0
  },playing)
   const jump=page.locator('.pileEnd')
   if(width<1000)await jump.tap({timeout:3000})
   else await jump.click({timeout:3000})
   await jump.waitFor({state:'hidden',timeout:3000})
   if(!await page.locator('.pile').evaluate(el=>el.scrollLeft===el.scrollWidth-el.clientWidth))throw Error('tap missed')
  }
  console.log('Scroll passed',width)
 }
}finally{await browser?.close();server.close()}
