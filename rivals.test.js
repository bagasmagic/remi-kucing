import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rivals,opponent,recordRound,cleanLeague} from './public/rivals.js'
import {deal,bot} from './public/game.js'
const memory=new Map()
global.localStorage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)}
const {availability,nextFree}=await import('./public/challenges.js')
const {residents}=await import('./public/stories.js')
const human={name:'Tester',avatar:0}
test('Semua 24 lawan tersedia dalam sehari dan cocok dengan data misi',()=>{
 assert.equal(new Set(rivals.map(n=>n.name)).size,24)
 for(const {id,name,avatar} of rivals){
  if(id<4){
   assert.equal(residents[id].name,name)
   assert.equal(residents[id].avatar,avatar)
  }
  for(const t of [0,480,1080,1439]){
   const at=nextFree(id,t)
   assert.ok(at>=t&&at<t+1440)
   assert.ok(['Di pos','Di kafe','Senggang'].includes(availability(id,at%1440)))
  }
 }
 assert.equal(availability(3,120),'Di pos')
 assert.equal(availability(3,720),'Tidur')
 assert.equal(availability(1,750),'Bekerja')
 assert.equal(opponent(3).avatar,8)
})
test('Semua warga dapat bermain, disimpan dan melanjutkan ronde berikutnya',()=>{
 for(const {id} of rivals){
  const round=deal([human,opponent(id)],1,2)
  bot(round)
  const s=JSON.parse(JSON.stringify(round))
  while(s.turn===1&&s.phase!=='end')bot(s)
  const next=deal(s.players,1,3)
  assert.equal(next.players[1].rivalId,id)
  assert.equal(next.players[1].challenge,true)
  assert.notEqual(s.roundKey,next.roundKey)
 }
 const full=deal([human,...[1,3,5,7,9,11,23].map(i=>opponent(i))],2)
 assert.equal(full.players.length,8)
})
test('Pisahkan duel, ramai-ramai, misi harian, hasil seri, dan hadiah permanen',()=>{
 const u={skins:[0]}
 let count=0
 const finish=(ids,champ=0,t=1100)=>{
  const s={players:[human,...ids.map(i=>opponent(i))],champ,winner:0,phase:'end',roundKey:String(++count)}
  const result=recordRound(u,s,t)
  assert.equal(recordRound(u,s,t),undefined)
  return result
 }
 assert.equal(finish([3],null).bonus,15)
 assert.equal(finish([3],-1).bonus,0)
 assert.equal(finish([3,0]).bonus,5)
 assert.equal(u.league.stats[3].multi,1)
 assert.equal(u.league.stats[3].tie,1)
 assert.equal(u.league.stats[3].win,0)
 for(const {id} of rivals)finish([id])
 for(let n=0;n<9;n++)finish([3])
 assert.deepEqual(u.league.badges.sort(),[0,1,2,3,4,5])
 assert.equal(u.league.stats[3].best,10)
 assert.deepEqual(u.skins,[0,5])
 assert.deepEqual(cleanLeague(JSON.parse(JSON.stringify(u.league))),u.league)
 assert.equal(finish([3],0,1440+1100).bonus,15)
 assert.deepEqual(u.skins,[0,5])
 assert.equal(recordRound(u,{players:[human,opponent(3,false)],phase:'end',winner:0,champ:0},0),undefined)
})
