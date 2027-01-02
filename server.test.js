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
 const reg=await call({op:'register',username:'KucingBoss',pin:'1234',avatar:2,profile:{registered:true,coins:805}})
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

 // Personal stats never qualify for online ranking
 const lb=await call({op:'leaderboard'})
 assert.ok(!lb.list.some(p=>p.name==='KucingBoss'))
})

test('Meja online: 6 pemain, 3 dek, dan aturan kampung custom tersimpan & dipakai saat deal',async()=>{
 const customRules={allowScoopBeforeRun:'none',allowTrisFirst:true,allowBust:false,targetScore:300,valNumber:10}
 const host=await call({op:'create',private:false,size:6,decks:3,rules:customRules,name:'Host6',avatar:0})
 assert.equal(host.size,6)
 assert.equal(host.decks,3)
 assert.equal(host.rules.allowScoopBeforeRun,'none')
 assert.equal(host.rules.allowTrisFirst,true)
 assert.equal(host.rules.allowBust,false)
 assert.equal(host.rules.targetScore,300)
 assert.equal(host.rules.valNumber,10)

 // Invalid 8 players with 1 deck rejected
 await assert.rejects(()=>call({op:'create',private:false,size:8,decks:1,name:'Bad'}),/tidak valid/)

 const guests=[]
 for(let i=1;i<6;i++){
  guests.push(await call({op:'join',code:host.code,name:'G'+i,avatar:i%5}))
 }
 const started=await call({op:'start',code:host.code,token:host.token})
 assert.equal(started.game.players.length,6)
 assert.equal(started.game.decks,3)
 assert.equal(started.game.deck,52*3-7*6-1)
 assert.equal(started.game.rules.allowScoopBeforeRun,'none')
 assert.equal(started.game.rules.targetScore,300)

 // Cleanup
 await call({op:'leave',code:host.code,token:host.token})
 for(const g of guests)await call({op:'leave',code:host.code,token:g.token})
})

test('Countdown pasca-ronde dan skip saat semua pemain tekan Lanjut',async()=>{
 const host=await call({op:'create',private:false,size:2,decks:1,name:'H1',avatar:0})
 const guest=await call({op:'join',code:host.code,name:'G1',avatar:1})
 let st=await call({op:'start',code:host.code,token:host.token})
 // Play turns until round ends (e.g. deck exhausted)
 let safety=0
 while(st.game.phase!=='end'&&safety++<200){
  const cur=st.game.turn===0?host:guest
  const gv=await call({op:'poll',code:host.code,token:cur.token,v:st.v})
  if(gv.game.phase==='end'){st=gv;break}
  if(gv.game.phase==='ceki'){
   st=await call({op:'move',code:host.code,token:cur.token,v:gv.v,a:'ceki'})
  }else if(gv.game.phase==='draw'){
   st=await call({op:'move',code:host.code,token:cur.token,v:gv.v,a:'draw'})
  }else{
   const h=gv.game.players[gv.game.me].hand
   st=await call({op:'move',code:host.code,token:cur.token,v:gv.v,a:'discard',c:h[0]})
  }
 }
 assert.equal(st.game.phase,'end')
 assert.ok(st.nextAt>st.now)
 assert.equal(st.readyCount,0)
 assert.equal(st.readyTotal,2)
 // First player presses Lanjut -> waits for second player
 const r1=await call({op:'next',code:host.code,token:host.token})
 assert.equal(r1.game.phase,'end')
 assert.equal(r1.readyCount,1)
 assert.equal(r1.iAmReady,true)
 // Second player presses Lanjut -> skips countdown immediately into round 2
 const r2=await call({op:'next',code:host.code,token:guest.token})
 assert.equal(r2.game.phase,'draw')
 assert.equal(r2.game.round,2)
 assert.equal(r2.nextAt,0)
 assert.equal(r2.readyCount,0)
 // Cleanup
 await call({op:'leave',code:host.code,token:host.token})
 await call({op:'leave',code:host.code,token:guest.token})
})

test('Status online menghitung pemain unik termasuk di dalam room tanpa duplikat',async()=>{
 const o1=await call({op:'online',playerId:'PLR-ONL001'})
 const o2=await call({op:'online',playerId:'PLR-ONL002'})
 assert.ok(o2.online>=o1.online+1)
 const before=o2.online
 // Same playerId creating a room must not double-count
 const room=await call({op:'create',private:false,size:2,decks:1,playerId:'PLR-ONL001',name:'Onl1',avatar:0})
 const o3=await call({op:'online',playerId:'PLR-ONL001'})
 assert.equal(o3.online,before)
 // New player joining room increments count by 1
 await call({op:'join',code:room.code,playerId:'PLR-ONL003',name:'Onl3',avatar:1})
 const o4=await call({op:'online',playerId:'PLR-ONL002'})
 assert.equal(o4.online,before+1)
 await call({op:'leave',code:room.code,token:room.token})
})

test('Fitur teman: cari, daftar status online, simpan profil, dan undangan langsung',async()=>{
 const a=await call({op:'register',username:'SobatA',pin:'1234',avatar:1})
 const b=await call({op:'register',username:'SobatB',pin:'1234',avatar:2})
 // Ping B so B is online, A stays offline for lookup test initially
 await call({op:'online',playerId:b.profile.playerId,name:b.profile.name,avatar:b.profile.avatar})
 // Find by username and by playerId
 const f1=await call({op:'friend_find',query:'sobatb',playerId:a.profile.playerId,name:a.profile.name})
 assert.equal(f1.playerId,b.profile.playerId)
 assert.equal(f1.online,true)
 const f2=await call({op:'friend_find',query:a.profile.playerId,playerId:b.profile.playerId,name:b.profile.name})
 assert.equal(f2.playerId,a.profile.playerId)
 // Self / unknown rejected
 await assert.rejects(()=>call({op:'friend_find',query:'SobatA',playerId:a.profile.playerId}),/diri sendiri/)
 await assert.rejects(()=>call({op:'friend_find',query:'TidakAda99',playerId:a.profile.playerId}),/tidak ditemukan/)
 // Persist friends in profile_save / profile_get
 await call({op:'profile_save',authToken:a.authToken,profile:{...a.profile,friends:[b.profile.playerId]}})
 const fetched=await call({op:'profile_get',authToken:a.authToken})
 assert.deepEqual(fetched.profile.friends,[b.profile.playerId])
 // friends_list returns online status sorted online first
 const fl=await call({op:'friends_list',ids:[a.profile.playerId,b.profile.playerId],playerId:b.profile.playerId,name:b.profile.name})
 assert.equal(fl.list.length,2)
 assert.equal(fl.list[0].online,true)
 // Direct invite flow: A creates room, invites B -> B receives invite in op:'online' -> dismiss clears it
 const rm=await call({op:'create',private:false,size:2,decks:1,playerId:a.profile.playerId,name:a.profile.name,avatar:a.profile.avatar})
 await call({op:'invite_send',toPlayerId:b.profile.playerId,code:rm.code,playerId:a.profile.playerId,name:a.profile.name,avatar:a.profile.avatar})
 const inbox=await call({op:'online',playerId:b.profile.playerId,name:b.profile.name,avatar:b.profile.avatar})
 assert.equal(inbox.invites.length,1)
 assert.equal(inbox.invites[0].code,rm.code)
 assert.equal(inbox.invites[0].fromId,a.profile.playerId)
 await call({op:'invite_dismiss',inviteId:inbox.invites[0].id,playerId:b.profile.playerId})
 const inboxAfter=await call({op:'online',playerId:b.profile.playerId,name:b.profile.name,avatar:b.profile.avatar})
 assert.equal(inboxAfter.invites.length,0)
 await call({op:'leave',code:rm.code,token:rm.token})
})

test('Lemari menyimpan avatar dan aksesori, perubahan tamu terlihat tanpa mengubah rumah',async()=>{
 const reg=await call({op:'register',username:'KumisTujuh',pin:'2580',avatar:7,profile:{registered:true,coins:175}})
 await call({op:'profile_save',authToken:reg.authToken,profile:{...reg.profile,accessory:2,outfit:3,outfits:[3],coins:25}})
 const {profile}=await call({op:'login',username:'KumisTujuh',pin:'2580'})
 assert.deepEqual([profile.avatar,profile.accessory,profile.outfit],[7,2,3])
 const host=await call({op:'create',private:true,size:2,decks:1,name:'Pemilik',playerId:'PLR-CAC123',houseCode:'CAC123',decor:[1,4]})
 const {code}=host
 const guest=await call({op:'join',code,name:profile.name,playerId:profile.playerId,avatar:profile.avatar,outfit:3,accessory:2})
 const token=guest.token
 await call({op:'poll',code,token,outfit:0,accessory:1})
 await assert.rejects(()=>call({op:'style',code,token,decor:[2]}),/tuan rumah/)
 const view=await call({op:'poll',code,token:host.token})
 const other=view.members[guest.me]
 assert.deepEqual([other.avatar,other.outfit,other.accessory],[7,0,1])
 assert.deepEqual(view.decor,[1,4])
})
