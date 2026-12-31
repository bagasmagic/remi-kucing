import {server} from './server.js'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:390,height:844}})
 await page.goto('http://127.0.0.1:'+server.address().port)
 const results=await page.evaluate(async()=>{
  const {activities}=await import('/activities.js')
  const {createMinigames}=await import('/minigames.js')
  const {tasks}=await import('/market.js')
  const {now}=await import('/stories.js')
  localStorage.skipTime=960-now()
  const user={coins:0,cool:{},fruit:5,bag:0,trees:{},quests:{2:{start:900,before:0}}}
  let offset=0
  const orig=performance.now.bind(performance)
  performance.now=()=>orig()+offset
  const dlg=document.createElement('dialog');document.body.append(dlg)
  const noop=()=>{}
  const opt={user,dlg,tasks,msg:noop,store:noop,save:noop,refresh:noop,show:(title,body)=>{dlg.innerHTML=body;if(!dlg.open)dlg.showModal()},btn:(a,t,c)=>'<button class="'+c+'">'+t+'</button>'}
  const shop=activities(user,opt)
  shop.act('sellExtra',0)
  const sale=[user.fruit,user.coins]
  const game=createMinigames(opt)
  game.start(0)
  for(let j=0;j<7;j++){
   const ids=[...dlg.querySelectorAll('[data-snack]')].map(e=>Number(e.dataset.snack))
   if(!j){
    game.act('mgSnack'+[0,1,2,3].find(i=>!ids.includes(i)))
    if(dlg.querySelector('.packed'))throw Error('Wrong item accepted')
   }
   for(const i of ids)game.act('mgSnack'+i)
  }
  const snacks=dlg.querySelector('#mgCount').textContent
  offset+=26000
  await new Promise(r=>setTimeout(r,180))
  const snackPay=user.coins-sale[1]
  game.start(7)
  for(let j=0;j<7;j++){
   const [base,top]=dlg.querySelector('.mgOrder b').textContent.split(' + ')
   game.act('mgBase'+['Kopi','Teh','Susu','Matcha'].indexOf(base))
   game.act('mgTop'+['Es','Gula','Boba','Madu'].indexOf(top))
  }
  const drinks=dlg.querySelector('#mgCount').textContent
  const wait=ms=>new Promise(r=>setTimeout(r,ms))
  offset+=26000;await wait(180)
  const payout=user.coins-snackPay
  game.start(3)
  const known=new Map()
  for(let j=0;j<12;j+=2){
   game.act('mflip'+j);game.act('mflip'+(j+1))
   const buttons=dlg.querySelectorAll('.mgFlipGrid button')
   for(const k of [j,j+1]){
    const face=buttons[k].ariaLabel
    if(!known.has(face))known.set(face,[])
    known.get(face).push(k)
   }
   if(buttons[j].ariaLabel!==buttons[j+1].ariaLabel)await wait(680)
  }
  for(const [j,k] of known.values()){
   if(k===j+1&&j%2===0)continue
   game.act('mflip'+j);game.act('mflip'+k)
  }
  await wait(400)
  const pairs=dlg.querySelector('#mgCount').textContent
  const fresh=dlg.querySelectorAll('.mgBackCard').length
  offset+=36000;await wait(160)
  const bonus=user.coins-payout-snackPay
  const ended=[]
  for(const i of [4,5,'harvest']){
   if(i==='harvest')game.harvest(1);else game.start(i)
   if(!dlg.open||!dlg.querySelector('#mgProg'))throw Error('Timer '+i)
   offset+=40000;await wait(170);ended.push(!dlg.open)
  }
  return {snacks,snackPay,sale,drinks,payout,pairs,fresh,bonus,ended}
 })
 console.log(results)
 assert.deepEqual(results,{snacks:'7 pesanan',snackPay:23,sale:[2,24],drinks:'7 gelas',payout:50,pairs:'6 pasang',fresh:12,bonus:22,ended:[true,true,true]})
}finally{await browser.close();server.close()}
