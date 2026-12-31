import test from 'node:test'
import assert from 'node:assert/strict'
import {progress,canChallenge,quickOpponents,finishLevelRound,cleanLeague,claimLevels,recordRound,opponent} from './public/rivals.js'
import {deal,view} from './public/game.js'

test('Akses warga bertahap dan meja bot selalu cukup untuk delapan pemain',()=>{
 for(const rounds of [0,1,2,3]){
  const u={rounds}
  assert.equal(progress(u).level,rounds+1)
  for(const id of [0,1,2,3])assert.equal(canChallenge(u,id),rounds>=id)
  const ids=quickOpponents(u,8)
  assert.equal(new Set(ids).size,7)
  assert.ok(ids.every(i=>canChallenge(u,i)))
 }
})
test('Ronde kalah dihitung sekali, termasuk setelah memuat ulang profil dan rekor',()=>{
 const u={rounds:4,coins:25,skins:[0]}
 for(const ranked of [true,false]){
  const game=deal([{name:'Aku'},opponent(0,ranked)])
  assert.equal(finishLevelRound(u,game),undefined)
  game.phase='end';game.winner=1
  const s=view(game,0)
  const result=finishLevelRound(u,s)
  assert.equal(result.bonus,ranked?20:0)
  recordRound(u,s,120)
  u.league=cleanLeague(JSON.parse(JSON.stringify(u.league)))
  assert.equal(finishLevelRound(u,s),undefined)
 }
 assert.equal(u.rounds,6)
 assert.equal(u.coins,45)
})
test('Profil lama dapat mengambil seluruh hadiah sekali, level maksimal tetap 10',()=>{
 const u={rounds:61,coins:0}
 assert.equal(progress(u).level,10)
 assert.equal(progress(u).remaining,0)
 assert.equal(claimLevels(u),350)
 u.league=cleanLeague(u.league)
 assert.equal(claimLevels(u),0)
 assert.equal(u.coins,350)
})
