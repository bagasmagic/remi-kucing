import test, {after, before} from 'node:test'
import assert from 'node:assert/strict'
import {server} from './server.js'

let baseUrl
before(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 baseUrl='http://127.0.0.1:'+server.address().port+'/api'
})
after(async()=>{
 await new Promise(resolve=>server.close(resolve))
})

async function call(body){
 const res=await fetch(baseUrl,{
  method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify(body)
 })
 const data=await res.json()
 if(!res.ok)throw Error(data.error||'HTTP '+res.status)
 return data
}

test('Rumah permanen: kode tetap, owner rejoin tanpa duplikat, kapasitas nongkrong > meja',async()=>{
 const host=await call({op:'create',private:true,size:2,decks:1,playerId:'PLR-AAA111',houseCode:'AABBCC',name:'Bagas',avatar:0,style:{wall:2,floor:3,rug:1}})
 assert.equal(host.code,'AABBCC')
 assert.equal(host.members.length,1)
 assert.equal(host.maxGuests,8)
 assert.deepEqual(host.style,{wall:2,floor:3,rug:1})

 // Re-entering own house with same playerId & houseCode reuses room without duplicating host.
 const hostAgain=await call({op:'create',private:true,size:2,decks:1,playerId:'PLR-AAA111',houseCode:'AABBCC',name:'Bagas',avatar:1,style:{wall:2,floor:3,rug:1}})
 assert.equal(hostAgain.code,'AABBCC')
 assert.equal(hostAgain.members.length,1)
 assert.equal(hostAgain.token,host.token)
 assert.equal(hostAgain.members[0].avatar,1)

 // Two more friends join the same house even though table size is 2 (hangout mode).
 const g1=await call({op:'join',code:'AABBCC',playerId:'PLR-BBB222',name:'Mochi',avatar:2})
 const g2=await call({op:'join',code:'AABBCC',playerId:'PLR-CCC333',name:'Oyen',avatar:3})
 assert.equal(g2.members.length,3)
 assert.equal(g2.seatedCount,0)
 assert.deepEqual(g2.style,{wall:2,floor:3,rug:1})

 // Host updates house style; guests cannot change host's house style.
 await assert.rejects(()=>call({op:'style',code:'AABBCC',token:g1.token,style:{wall:4,floor:4,rug:4}}),/tuan rumah/)
 const styled=await call({op:'style',code:'AABBCC',token:host.token,style:{wall:4,floor:1,rug:2}})
 assert.deepEqual(styled.style,{wall:4,floor:1,rug:2})

 // Quick chat / emote visible to other members.
 await call({op:'emote',code:'AABBCC',token:g1.token,text:'Gas remi!'})
 const sawEmote=await call({op:'poll',code:'AABBCC',token:host.token,v:styled.v})
 assert.equal(sawEmote.members[1].emote,'Gas remi!')

 // Host tries to start with nobody seated -> rejected.
 await assert.rejects(()=>call({op:'start',code:'AABBCC',token:host.token}),/Tunggu meja penuh/)

 // Host sits (1/2) -> still cannot start.
 const hSit=await call({op:'sit',code:'AABBCC',token:host.token})
 assert.equal(hSit.seatedCount,1)
 await assert.rejects(()=>call({op:'start',code:'AABBCC',token:host.token}),/Tunggu meja penuh/)

 // Friend 1 sits (2/2) -> table is full; Friend 2 sitting fails.
 const g1Sit=await call({op:'sit',code:'AABBCC',token:g1.token})
 assert.equal(g1Sit.seatedCount,2)
 await assert.rejects(()=>call({op:'sit',code:'AABBCC',token:g2.token}),/Meja sudah penuh/)

 // Host expands table via config to 3 players & 2 decks, then Friend 2 can sit.
 await assert.rejects(()=>call({op:'config',code:'AABBCC',token:g1.token,size:3,decks:2}),/tuan rumah/)
 const cfg=await call({op:'config',code:'AABBCC',token:host.token,size:3,decks:2})
 assert.equal(cfg.size,3)
 assert.equal(cfg.decks,2)
 const g2Sit=await call({op:'sit',code:'AABBCC',token:g2.token})
 assert.equal(g2Sit.seatedCount,3)

 // Shrink back to 2 players -> excess seated player (Friend 2) gets unseated.
 const shrink=await call({op:'config',code:'AABBCC',token:host.token,size:2,decks:1})
 assert.equal(shrink.size,2)
 assert.equal(shrink.seatedCount,2)
 assert.equal(shrink.members[2].seated,false)

 // Start 2-player game with 1 standing spectator inside the house.
 const started=await call({op:'start',code:'AABBCC',token:host.token})
 assert.equal(started.inGame,true)
 assert.ok(started.game)
 assert.equal(started.game.players.length,2)

 const spec=await call({op:'poll',code:'AABBCC',token:g2.token,v:started.v})
 assert.equal(spec.inGame,true)
 assert.equal(spec.game,undefined)
 assert.ok(spec.spectate)
 assert.equal(spec.spectate.me,-1)
 assert.equal(typeof spec.spectate.deck,'number')
 assert.ok(spec.spectate.players.every(p=>typeof p.hand==='number'))

 // Seated player can draw; spectator cannot move.
 const g1View=await call({op:'poll',code:'AABBCC',token:g1.token,v:started.v})
 assert.ok(g1View.game)
 const drawn=await call({op:'move',code:'AABBCC',token:host.token,v:started.v,a:'draw'})
 assert.equal(drawn.game.phase,'discard')
 await assert.rejects(()=>call({op:'move',code:'AABBCC',token:g2.token,v:drawn.v,a:'draw'}),/Meja berubah/)

 // Player leaves table back to house (stays inside house as spectator)
 const back1=await call({op:'backHouse',code:'AABBCC',token:host.token})
 assert.equal(back1.members.length,3)
 assert.equal(back1.game,undefined)
 assert.equal(back1.inGame,true)
 assert.ok(back1.spectate)

 // Last seated player leaves table back to house -> game ends back to hangout mode
 const back2=await call({op:'backHouse',code:'AABBCC',token:g1.token})
 assert.equal(back2.inGame,false)
 assert.equal(back2.members.length,3)

 // Cleanup room.
 for(const p of [host,g1,g2])await call({op:'leave',code:'AABBCC',token:p.token})
})

test('Akun Cloud: register, login, sync progres, duplicate/PIN salah ditolak, leaderboard',async()=>{
 const reg=await call({op:'register',username:'KucingBoss',pin:'1234',avatar:2})
 assert.ok(reg.authToken)
 assert.match(reg.profile.playerId,/^PLR-[A-F0-9]{6}$/)
 assert.match(reg.profile.houseCode,/^[A-F0-9]{6}$/)
 assert.equal(reg.profile.avatar,2)

 // Duplicate username rejected (case-insensitive)
 await assert.rejects(()=>call({op:'register',username:'kucingboss',pin:'9999'}),/sudah dipakai/)

 // Wrong PIN rejected
 await assert.rejects(()=>call({op:'login',username:'KucingBoss',pin:'0000'}),/salah/)

 // Save progress (coins, wins, houseStyle, decor)
 const updated={...reg.profile,coins:450,wins:7,matchWins:2,decor:[1,3],houseStyle:{wall:2,floor:1,rug:3}}
 const saved=await call({op:'profile_save',authToken:reg.authToken,profile:updated})
 assert.equal(saved.ok,true)

 // Login via Player ID from fresh device returns saved cloud progress
 const logged=await call({op:'login',username:reg.profile.playerId,pin:'1234'})
 assert.equal(logged.profile.coins,450)
 assert.equal(logged.profile.wins,7)
 assert.equal(logged.profile.matchWins,2)
 assert.deepEqual(logged.profile.decor,[1,3])
 assert.deepEqual(logged.profile.houseStyle,{wall:2,floor:1,rug:3})
 // Server-owned IDs remain immutable
 assert.equal(logged.profile.playerId,reg.profile.playerId)
 assert.equal(logged.profile.houseCode,reg.profile.houseCode)

 // profile_get returns latest
 const fetched=await call({op:'profile_get',authToken:logged.authToken})
 assert.equal(fetched.profile.coins,450)

 // leaderboard includes the user
 const lb=await call({op:'leaderboard'})
 assert.ok(lb.list.some(p=>p.name==='KucingBoss'&&p.matchWins===2))
})
