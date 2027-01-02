import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {server} from './server.js'
import {readFile} from 'node:fs/promises'
import {handleTournamentApi as api} from './tournament-online.js'

// One Chrome participant with seven scripted sessions on the same tournament clock.
const browser=await chromium.launch({channel:'chrome',headless:true})
const sessions=[],db=new Map(),errors=[]
let now=Date.now(),room
const request=b=>api(db,b,now)
const peer=(i,op,extra={})=>request({op:'t_'+op,name:'WargaKampung'+i,playerId:'PLR-'+i,code:room.code,token:sessions[i],...extra})
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const p=await browser.newPage({viewport:{width:320,height:640},serviceWorkers:'block',reducedMotion:'reduce'})
 p.setDefaultTimeout(9000)
 p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 await p.addInitScript(()=>{
  localStorage.profile=JSON.stringify({playerId:'PLR-0',name:'Bagas',registered:true,rounds:3,skin:0,avatar:1})
  localStorage['villageTutorial:PLR-0']='true'
  localStorage.botTempo=JSON.stringify('step')
 })
 const app=await readFile('public/app.js','utf8')
 await p.route('**/app.js*',r=>r.fulfill({contentType:'text/javascript',body:app+`
 window.testCup={poll:pollCupNet,action,profile:()=>user,festival:()=>getFestivalStatus(),
  startDeal:()=>{for(const tb of cup.tables)tb.startsAt=Date.now();cupTick()},
  pausePoll:()=>clearInterval(cupNetPoll)}
 `}))
 await p.route('**/api',r=>{
  const b=r.request().postDataJSON()
  if(!b?.op?.startsWith('t_'))return r.continue()
  try{return r.fulfill({json:request(b)})}
  catch(e){errors.push(e.message);return r.fulfill({json:{error:e.message}})}
 })
 await p.goto('http://127.0.0.1:'+server.address().port)
 const click=a=>p.click('[data-a="'+a+'"]')
 const poll=()=>p.evaluate(()=>testCup.poll())
 const act=a=>p.evaluate(a=>testCup.action(a),a)
 async function layout(label){
  const overflow=await p.evaluate(()=>[...document.querySelectorAll('dialog[open],.cupStage,.cupPanel,.cupSeatCard,.cupRow,.cupActions,.cupTwoCol')].filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.scrollWidth,el.clientWidth]))
  if(overflow.length)errors.push(label+' overflow '+overflow)
  if(process.env.CUP_SCREENSHOTS)await p.screenshot({path:process.env.TEMP+'/online-'+label+'.png'})
 }
 await click('startRemi');await click('seat0')
 await p.waitForSelector('[data-a=cupSetup]');await layout('post')
 await click('cupSetup');await p.waitForSelector('[data-a=cupPub8]')
 await layout('setup')
 await click('cupPub8');await p.waitForSelector('.cupSeatCard')
 await p.evaluate(()=>testCup.pausePoll())
 room=[...db.values()][0]
 for(let i=1;i<4;i++)sessions[i]=peer(i,'join').myToken
 await poll();await layout('lobby')
 await click('cupRoam')
 for(let i=4;i<8;i++)sessions[i]=peer(i,'join').myToken
 await poll();await layout('ready')
 for(let i=1;i<8;i++)peer(i,'ready')
 await click('cupReady')
 await p.waitForSelector('.cupLobbySeats')
 await layout('locked')
 now+=5100
 await poll()
 await click('scores');await layout('bracket');await click('x')
 // Ensure the Chrome player finishes outside the top two.
 function finish(table){
  const g=table.game
  g.phase='draw';g.deck=[];g.offer=null;g.pile=[]
  g.players.forEach((player,i)=>{player.hand=[];player.groups=[];player.fine=table.seats[i]===0?100:i})
  const id=table.seats[g.turn]
  request({op:'t_move',code:room.code,token:room.match.players[id].token,a:'draw',tableId:table.id,revision:table.revision})
 }
 for(let round=0;round<2;round++){
  for(const table of room.match.tables.slice(0,2))finish(table)
  await poll()
  if(!round){now+=12001;await poll()}
 }
 await layout('eliminated')
 assert.match(await p.innerText('[data-a=cupGoHome]'),/1[89]|20/)
 await click('cupJoin')
 await p.waitForSelector('h2:text("Kamu ikut meja hiburan")')
 assert.equal(room.match.players[0].hiburanChoice,'join')
 await click('cupGoHome')
 await p.waitForSelector('#village')
 assert.equal((await p.evaluate(()=>testCup.profile())).tournament.history[0].coins,30)
 await p.setViewportSize({width:844,height:390})
 await act('cupHistory');await layout('history');await click('x')
 await act('trophyShelf');await layout('shelf');await click('x')
 await p.evaluate(()=>{window.__festivalOverride={edition:'2027-01',startAt:Date.now()-60000,endAt:Date.now()+60000}})
 await act('festHub');await click('festStoryOk');await layout('festival')
 await click('festStart')
 assert.equal(await p.evaluate(()=>testCup.festival().record.attemptUsed),false)
 await click('festStoryOk')
 await p.evaluate(()=>testCup.startDeal())
 await act('festSaveExit')
 assert.equal(await p.evaluate(()=>testCup.festival().canResume),true)
 await act('festResume');await p.waitForSelector('.table')
 assert.deepEqual(errors,[])
 console.log('Lobby, roaming, confirmation, bracket, consolation, history, shelf and festival resume OK')
}finally{await browser.close();server.close()}
