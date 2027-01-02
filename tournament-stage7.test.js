import test from 'node:test'
import assert from 'node:assert/strict'
import {handleTournamentApi as api} from './tournament-online.js'
import {applyTournamentSettlement as settle, setShelfSlot, validateTournamentCredit} from './public/tournament-rewards.js'
import {registerFestivalDeal, festivalCalendar, festivalStatusForUser, startFestivalRun, saveFestivalRecord, settleExpiredFestivalFinal, pauseFestivalSession, resumeFestivalSession} from './public/festival.js'

function lobby(size=8, access='public'){
 const db=new Map(), sessions=[]
 let now=1700000000000
 function call(i,op,params={}){
  const response=api(db,{op:'t_'+op,playerId:'PLR-'+i,name:'Cat'+i,code:sessions[0]?.code,token:sessions[i]?.myToken,...params},now)
  if(response.myToken)sessions[i]=response
  return response
 }
 call(0,'create',{size,access})
 return {call,room:[...db.values()][0],advance:ms=>{now+=ms}}
}

test('Public seats, quick join, private visibility and last-seat race',()=>{
 const {call}=lobby()
 assert.equal(call(1,'list').list.length,1)
 call(10,'create',{size:8,access:'private'})
 assert.equal(call(1,'list').list.length,1)
 for(let i=1;i<7;i++)call(i,'join')
 const second=call(11,'create',{size:8,access:'public'})
 for(let i=12;i<16;i++)call(i,'join',{code:second.code})
 assert.equal(call(7,'quick',{size:8}).room.code,call(0,'poll').code)
 call(7,'join')
 assert.throws(()=>call(8,'join'))
 assert.equal(call(8,'quick',{size:8}).room.code,second.code)
})

test('Voting, mixed confirmation timeout, stale confirmations and host transfer',()=>{
 const {call,advance}=lobby()
 for(let i=1;i<4;i++)call(i,'join')
 for(let j=0;j<2;j++){advance(45000);for(let i=0;i<4;i++)call(i,'poll')}
 call(0,'propose',{proposal:'shrink4'})
 assert.equal(call(1,'vote',{choice:'no'}).status,'open')
 call(0,'propose',{proposal:'add_bots'})
 for(let i=1;i<4;i++)call(i,'vote',{choice:'yes'})
 assert.equal(call(0,'poll').status,'confirming')
 call(0,'ready',{confirmId:'old'})
 assert.equal(call(0,'poll').confirm.myReady,false)
 for(let i=1;i<4;i++)call(i,'ready')
 advance(30001)
 const room=call(1,'poll')
 assert.equal(room.seats.length,3)
 assert.equal(room.isHost,true)
 assert.equal(room.status,'open')
})

for(const first of ['final','hiburan'])test('Concurrent tables, '+first+' finishes first and rewards settle exactly once',()=>{
 const {call,room,advance}=lobby()
 for(let i=1;i<8;i++)call(i,'join')
 for(let i=0;i<8;i++)call(i,'ready')
 advance(4999)
 assert.ok(call(0,'poll').match.tables.every(x=>!x.game))
 advance(1)
 const original=call(0,'poll')
 const other=original.match.tables.find(x=>x.hidden)
 assert.ok(!other.game&&!other.standings&&!other.tieOrder)
 const users=Array.from({length:8},()=>({coins:0,skins:[0,1,2,3,4,5]}))
 function pay(i){
  const m=call(i,'poll').match
  const result=settle(users[i],m,{playerId:m.myId})
  for(const g of result.plan.coinGrants)assert.ok(validateTournamentCredit(g.amount,g.meta))
  return result
 }
 let side,finalists,observed=false
 for(let step=0;step<3000&&room.status!=='complete';step++){
  advance(250)
  for(let i=0;i<8;i++)call(i,'poll')
  const tables=room.match.tables
  const final=tables.find(x=>x.id==='final')
  if(final&&!finalists){
   finalists=final.seats
   side=users.findIndex((_,i)=>!finalists.includes(i))
   assert.equal(call(side,'hiburan',{join:true}).match.myHiburanChoice,'join')
   assert.equal(pay(side).coinsAdded,30)
  }
  const sideTable=tables.find(x=>x.id==='hiburan')
  if(sideTable){
   if(!sideTable.rounds.length&&!final.rounds.length)assert.equal(final.startsAt,sideTable.startsAt)
   if(!observed&&tables.find(x=>x.id===first).status==='complete'){
    observed=true
    assert.equal(call(finalists[0],'poll').match.stage,first==='final'?'complete':'final')
    for(let i=0;i<8;i++)pay(i)
   }
  }
  // Both moves were prepared before either table committed a move.
  const moves=[]
  for(const x of tables){
   if(x.status!=='playing'||x.game.players[x.game.turn].bot)continue
   if(sideTable&&x.id!==first&&tables.find(y=>y.id===first).status!=='complete')continue
   const g=x.game, id=x.seats[g.turn]
   const params={a:g.phase,c:g.drawn,tableId:x.id,revision:x.revision}
   moves.push(()=>call(id,'move',params))
  }
  for(const move of moves)move()
  if(!step)assert.throws(moves[0],/Meja berubah/)
 }
 assert.ok(observed)
 assert.equal(room.status,'complete')
 assert.equal(room.match.players.length,11)
 for(let i=0;i<8;i++){
  const {entry}=pay(i)
  assert.equal(entry.size,8)
  assert.equal(entry.coins,users[i].coins)
  assert.equal(pay(i).coinsAdded,0)
  assert.equal(users[i].tournament.history.length,1)
 }
 assert.deepEqual(users.map(u=>u.coins).sort((a,b)=>a-b),[30,30,30,45,60,85,115,160])
 const winner=users[room.match.champion]
 assert.equal(winner.coins,160)
 assert.deepEqual(winner.skins,[0,1,2,3,4,5,7])
 assert.ok(winner.tournament.titles.includes('jawara-kampung'))
 assert.ok(winner.tournament.frames.includes('emas-kucing'))
 const trophy=Object.keys(winner.tournament.trophies)[0]
 assert.ok(setShelfSlot(winner,0,trophy)&&setShelfSlot(winner,2,trophy))
 assert.deepEqual(winner.tournament.shelf,[null,null,trophy])
})

test('Festival Sunday rollover, saved session, expired finalist and replay',()=>{
 const user={name:'A',avatar:1,coins:0,skins:[0]}
 const cal=festivalCalendar(Date.parse('2026-06-01'))
 const now=cal.endAt-60000
 const {cup}=startFestivalRun(user,now,{deferDeal:true})
 assert.equal(festivalStatusForUser(user,now).canStartRewarded,true)
 assert.ok(registerFestivalDeal(user,cup,now))
 const record=user.tournament.festival[cal.edition]
 assert.throws(()=>startFestivalRun(user,now))
 assert.throws(()=>startFestivalRun(user,now,{replay:true}))
 const replay=startFestivalRun({name:'A',tournament:{festival:{[cal.edition]:{...record,completed:true}}}},now,{replay:true}).cup
 assert.equal(settle(user,{...replay,stage:'complete'}).coinsAdded,0)
 const savedSession=pauseFestivalSession(cup,now)
 const later=now+120000
 assert.notEqual(cal.edition,festivalCalendar(later).edition)
 assert.ok(festivalStatusForUser(user,later,{savedSession}).canResume)
 assert.equal(resumeFestivalSession(savedSession,later).tables[0].startsAt,later+5000)
 saveFestivalRecord(user,{...record,reachedFinal:true})
 const result=settleExpiredFestivalFinal(user,cal.edition,record.expiresAt)
 assert.equal(result.entry.size,8)
 assert.equal(result.coinsAdded,30)
 assert.ok(user.tournament.album[0].framed)
 assert.equal(settleExpiredFestivalFinal(user,cal.edition,record.expiresAt+1),null)
})

test('Festival example, ten public wins and no trophy for runner-up',()=>{
 const user={name:'Bagas',avatar:1,skins:[0],coins:0}
 const players=['Kamu','Oyen','Mochi','Cimol','Nala','Boba','Ucil','Kiko'].map(name=>({name}))
 function table(id,seats,scores){
  const results=scores.map(delta=>({delta,minus:0,fine:0}))
  return {id,seats,tieOrder:seats,status:'complete',rounds:[{round:1,results,winner:seats[0]}]}
 }
 const tables=[table('A',[1,0,2,3],[210,185,120,70]),table('B',[4,5,6,7],[195,140,115,80]),table('final',[0,4,1,5],[325,270,215,145])]
 const cup={players,tables,champion:0,stage:'complete',id:'fest-2027-01',edition:'2027-01',mode:'festival'}
 const first=settle(user,cup)
 assert.equal(first.coinsAdded,120)
 assert.equal(first.entry.finalScore,325)
 assert.deepEqual(first.itemsAdded.map(g=>g.kind).sort(),['album','pin','skin','trophy'])
 assert.equal(settle(user,cup).coinsAdded,0)
 for(let i=1;i<=10;i++){
  const match={...cup,mode:'public',edition:null,id:'public-'+i}
  assert.equal(settle(user,match).coinsAdded,160)
  assert.equal(settle(user,match).coinsAdded,0)
  const trophy=user.tournament.trophies['mahkota-jawara']
  assert.equal(trophy.wins,i)
  assert.equal(trophy.shiny,i===10)
 }
 const mixed={...cup,players:players.map((p,i)=>({...p,bot:i===0})),mode:'public_mixed',id:'bot-win'}
 const second=settle({coins:0},mixed,{playerId:4})
 assert.ok(!second.itemsAdded.some(x=>x.kind==='trophy'))
})

test('A cancelled final preserves the promised consolation game and semifinal payment',()=>{
 const {room,call,advance}=lobby()
 for(let i=1;i<8;i++)call(i,'join')
 for(let i=0;i<8;i++)call(i,'ready')
 const finish=x=>{
  const g=x.game
  g.phase='draw';g.deck=[];g.offer=null;g.pile=[]
  g.players.forEach((p,i)=>{p.hand=[];p.groups=[];p.fine=i})
  call(x.seats[g.turn],'move',{tableId:x.id,revision:x.revision,a:'draw'})
 }
 for(let round=0;round<2;round++){
  advance(round?12000:5000);call(0,'poll')
  for(const x of room.match.tables.slice(0,2))finish(x)
 }
 const final=room.match.tables.at(-1)
 const side=room.match.tables[0].seats[2]
 const user={coins:0}
 const pay=()=>settle(user,call(side,'poll').match,{playerId:side})
 assert.equal(pay().coinsAdded,30)
 call(side,'hiburan',{join:true})
 for(const id of final.seats.slice(1))call(id,'leave')
 advance(20000)
 const view=call(final.seats[0],'poll').match
 assert.equal(view.champion,null)
 assert.equal(settle({coins:0},view,{playerId:view.myId}).coinsAdded,30)
 const table=room.match.tables.find(x=>x.id==='hiburan')
 for(let round=0;round<2;round++){
  if(round)advance(12000)
  call(side,'poll')
  for(let i=0;i<100&&table.status==='playing';i++){
   if(table.seats[table.game.turn]===side)finish(table)
   else call(side,'poll')
  }
 }
 assert.equal(pay().coinsAdded,15)
 assert.equal(user.coins,45)
 assert.equal(pay().coinsAdded,0)
})
