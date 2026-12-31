import {test,before,after} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {DatabaseSync} from 'node:sqlite'
import {server} from './server.js'
import {RULE_PRESETS,rank} from './public/game.js'

// Only replace Cloudflare's base class. Exercise the real LobbyDO and its SQL.
const hook=registerHooks({resolve(id,context,next){
 if(id!=='cloudflare:workers')return next(id,context)
 return {shortCircuit:true,url:'data:text/javascript,export class DurableObject { constructor(ctx){this.ctx=ctx} }'}
}})
const {LobbyDO,default:worker}=await import('./worker.js')
hook.deregister()
before(()=>new Promise(resolve=>server.listen(0,'127.0.0.1',resolve)))
after(()=>new Promise(resolve=>server.close(resolve)))
async function local(b){
 const res=await fetch('http://127.0.0.1:'+server.address().port+'/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)})
 const data=await res.json()
 if(!res.ok)throw Error(data.error)
 return data
}
function durable(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const ctx={blockConcurrencyWhile:fn=>fn(),storage:{
  sql:{exec(sql,...params){
   const rows=db.prepare(sql).all(...params)
   return {toArray:()=>rows}
  }},
  getAlarm:async()=>1,setAlarm:async()=>{}
 }}
 let lobby=new LobbyDO(ctx,{})
 return {
  call:b=>lobby.handleApi(b),
  alarm:()=>lobby.alarm(),
  room:code=>lobby.rooms.get(code),
  save:()=>lobby.save(),
  restart:()=>{lobby=new LobbyDO(ctx,{})}
 }
}
function makeD1(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec(readFileSync('schema.sql','utf8'))
 return {
  prepare(sql){
   const make=(args=[])=>({
    bind:(...next)=>make(next),
    first:async()=>db.prepare(sql).get(...args)??null,
    all:async()=>({results:db.prepare(sql).all(...args)}),
    run:async()=>db.prepare(sql).run(...args)
   })
   return make()
  }
 }
}
for(const backend of ['Node','LobbyDO'])for(const [id,{rules}] of Object.entries(RULE_PRESETS)){
 test(backend+' · '+id+' · semua kursi mendapat giliran dan tangan tetap privat',async t=>{
  const {call,restart}=backend==='Node'?{call:local}:durable(t)
  const size={standar:8,santai:5,ketat:2,panjang:5,cepat:8}[id]
  const priv=id==='ketat'||id==='panjang'
  const player=i=>({name:'Kucing'+i,avatar:i,playerId:'PLR-'+String(i+100001)})
  const host=await call({op:'create',private:priv,size,decks:2,rules,...player(0)})
  const code=host.code,tokens=[host.token]
  const send=(i,op,extra={})=>call({...player(i),op,code,token:tokens[i],...extra})
  for(let i=1;i<size+Number(priv);i++)tokens.push((await send(i,'join')).token)
  if(priv)for(let i=0;i<size;i++)await send(i,'sit')
  const start=await send(0,'start')
  assert.deepEqual(start.game.rules,rules)
  if(priv){
   const guest=await send(size,'poll')
   assert.equal(guest.game,undefined)
   assert.ok(guest.spectate.players.every(p=>typeof p.hand==='number'))
  }
  for(let i=0;i<size;i++){
   const s=await send(i,'poll')
   assert.equal(s.game.turn,i)
   assert.equal(s.game.me,i)
   assert.equal(s.game.players[i].hand.length,7)
   assert.equal(s.game.players.filter(p=>Array.isArray(p.hand)).length,1)
   const drawn=await send(i,'move',{v:s.v,a:'draw'})
   await assert.rejects(()=>send(i,'move',{v:s.v,a:'draw'}),/Meja berubah/)
   if(i===0)restart?.()
   const restored=await send(i,'poll')
   assert.deepEqual(restored.game.players[i].hand,drawn.game.players[i].hand)
   const other=await send((i+1)%size,'poll')
   assert.equal(other.game.drawn,undefined)
   assert.equal(other.game.players[i].hand,8)
   const done=await send(i,'move',{v:restored.v,a:'discard',c:drawn.game.drawn})
   if(done.game.phase==='ceki')await send(i,'move',{v:done.v,a:'ceki'})
  }
  assert.equal((await send(0,'poll')).game.turn,0)
 })
}

test('Worker fetch + D1 memori: akun, sinkronisasi profil, teman, leaderboard dan fallback aset',async t=>{
 const DB=makeD1(t)
 const lobby=durable(t)
 const assetsCalled=[]
 const env={
  DB,
  LOBBY:{getByName:()=>({handleApi:b=>lobby.call(b)})},
  ASSETS:{fetch:async req=>{assetsCalled.push(new URL(req.url).pathname);return new Response('asset-ok',{status:200})}}
 }
 const post=async body=>{
  const res=await worker.fetch(new Request('https://test.local/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),env)
  return {status:res.status,data:await res.json()}
 }
 const assetRes=await worker.fetch(new Request('https://test.local/index.html'),env)
 assert.equal(assetRes.status,200)
 assert.equal(await assetRes.text(),'asset-ok')
 assert.deepEqual(assetsCalled,['/index.html'])

 const badCt=await worker.fetch(new Request('https://test.local/api',{method:'POST',headers:{'Content-Type':'text/plain'},body:'{}'}),env)
 assert.equal(badCt.status,400)

 const a=await post({op:'register',username:'AwanSatu',pin:'2468',avatar:3})
 assert.equal(a.status,200)
 const b=await post({op:'register',username:'BolaDua',pin:'1357',avatar:6})
 assert.equal(b.status,200)

 const saved=await post({op:'profile_save',authToken:a.data.authToken,profile:{...a.data.profile,outfit:4,accessory:2,outfits:[4],houseStyle:{wall:2,floor:3,rug:1},coins:777,decor:[5],tank:[1,4,3],fish:[0,2,-1,8],wins:5,matchWins:2}})
 assert.equal(saved.status,200)
 const got=await post({op:'profile_get',authToken:a.data.authToken})
 assert.equal(got.data.profile.outfit,4)
 assert.equal(got.data.profile.accessory,2)
 assert.equal(got.data.profile.coins,777)
 assert.deepEqual(got.data.profile.fish,[0,2])
 assert.deepEqual(got.data.profile.tank,[1,4])
 assert.deepEqual(got.data.profile.houseStyle,{wall:2,floor:3,rug:1})

 const relog=await post({op:'login',username:'awansatu',pin:'2468'})
 assert.equal(relog.status,200)
 assert.equal(relog.data.profile.playerId,a.data.profile.playerId)
 assert.equal(relog.data.profile.coins,777)

 const lb=await post({op:'leaderboard'})
 assert.equal(lb.data.list[0].name,'AwanSatu')

 const found=await post({op:'friend_find',query:'BolaDua',playerId:a.data.profile.playerId,name:'AwanSatu',avatar:3})
 assert.equal(found.status,200)
 assert.equal(found.data.playerId,b.data.profile.playerId)

 const fl=await post({op:'friends_list',ids:[b.data.profile.playerId,a.data.profile.playerId],playerId:a.data.profile.playerId,name:'AwanSatu',avatar:3})
 assert.equal(fl.status,200)
 assert.equal(fl.data.list.length,2)
 assert.ok(fl.data.list.some(x=>x.playerId===b.data.profile.playerId))
})

for(const backend of ['Node','LobbyDO']){
 test(backend+' · penonton masuk di tengah ronde tanpa membocorkan kartu tangan',async t=>{
  const {call}=backend==='Node'?{call:local}:durable(t)
  const h=await call({op:'create',private:true,size:2,decks:1,playerId:'PLR-SP0001',name:'Tuan',avatar:0})
  const g=await call({op:'join',code:h.code,playerId:'PLR-SP0002',name:'Tamu',avatar:1})
  await call({op:'sit',code:h.code,token:h.token,x:335,y:260,dir:1.5})
  const view=await call({op:'sit',code:h.code,token:g.token})
  assert.equal(view.members[h.me].x,335)
  assert.equal(view.members[h.me].y,260)
  await call({op:'start',code:h.code,token:h.token})
  const spec=await call({op:'join',code:h.code,playerId:'PLR-SP0003',name:'Penonton',avatar:2})
  assert.equal(spec.inGame,true)
  assert.equal(spec.game,undefined)
  assert.ok(spec.spectate)
  assert.equal(spec.spectate.players.length,2)
  assert.ok(spec.spectate.players.every(p=>typeof p.hand==='number'))
  assert.equal(spec.members.length,3)
 })
}

test('LobbyDO · pemulihan penampilan, giliran habis, bot saat terputus, dan ronde berikutnya',async t=>{
 const d=durable(t)
 const h=await d.call({op:'create',private:true,size:2,decks:1,playerId:'PLR-DO0001',name:'HostDO',avatar:0,outfit:0,accessory:0})
 const g=await d.call({op:'join',code:h.code,playerId:'PLR-DO0002',name:'TamuDO',avatar:1,outfit:0,accessory:0})
 await d.call({op:'poll',code:h.code,token:g.token,outfit:3,accessory:2})
 d.restart()
 const afterLook=await d.call({op:'poll',code:h.code,token:h.token})
 assert.equal(afterLook.members[g.me].outfit,3)
 assert.equal(afterLook.members[g.me].accessory,2)

 await d.call({op:'sit',code:h.code,token:h.token})
 await d.call({op:'sit',code:h.code,token:g.token})
 await d.call({op:'start',code:h.code,token:h.token})

 // Giliran habis -> alarm advances turn and persists across restart
 const r1=d.room(h.code)
 assert.equal(r1.game.turn,0)
 // A legal one-deck deal where the guest can lay J-Q-K of hearts and call Ceki.
 // The host draws 8 first, then the disconnected guest draws 14.
 const game=r1.game
 game.pile=[30];game.j=rank(game.pile[0])
 game.players[0].hand=[0,18,28,23,13,24,5]
 game.players[1].hand=[3,16,37,21,38,36,29]
 const draws=[14,8]
 const reserved=new Set([...game.pile,...game.players.flatMap(p=>p.hand),...draws])
 game.deck=Array.from({length:52},(_,i)=>i).filter(c=>!reserved.has(c)).concat(draws)
 assert.equal(game.deck.length,37)
 r1.game.deadline=Date.now()-1000
 d.save()
 await d.alarm()
 d.restart()
 const afterTimeout=await d.call({op:'poll',code:h.code,token:h.token})
 assert.equal(afterTimeout.game.turn,1)

 // Koneksi terputus / idle > 60s -> bot mengambil alih giliran dan bertahan setelah restart
 const r2=d.room(h.code)
 const guestMember=r2.members.find(x=>x.token===g.token)
 guestMember.last=Date.now()-65000
 d.save()
 // Each alarm performs one bot action. Inspect persisted state before polling,
 // because handleApi also sweeps idle seats and can mask a missed alarm.
 for(const [turn,phase,groups] of [[1,'discard',0],[1,'discard',1],[1,'ceki',1],[0,'draw',1]]){
  await d.alarm()
  d.restart()
  const saved=d.room(h.code).game
  assert.equal(saved.turn,turn)
  assert.equal(saved.phase,phase)
  assert.equal(saved.players[1].groups.length,groups)
 }
 const afterBot=await d.call({op:'poll',code:h.code,token:h.token})
 assert.equal(afterBot.game.turn,0)
 assert.equal(afterBot.game.players[1].set,true)

 // Akhir ronde -> tamu menyambung kembali, countdown mulai, skip lewat 'next' memulai ronde 2
 const r3=d.room(h.code)
 r3.members.find(x=>x.token===g.token).last=Date.now()
 r3.game.phase='end'
 r3.game.winner=0
 r3.game.note='Tes selesai'
 d.save()
 await d.alarm()
 const endView=await d.call({op:'poll',code:h.code,token:h.token})
 assert.ok(endView.nextAt>0)
 await d.call({op:'next',code:h.code,token:h.token})
 const round2=await d.call({op:'next',code:h.code,token:g.token})
 assert.equal(round2.game.round,2)
 assert.equal(round2.game.phase,'draw')
 d.restart()
 const round2Restored=await d.call({op:'poll',code:h.code,token:h.token})
 assert.equal(round2Restored.game.round,2)

 // Akhir ronde -> alarm setelah nextAt juga memulai ronde 3
 const r4=d.room(h.code)
 r4.game.phase='end'
 r4.nextAt=Date.now()-1000
 d.save()
 await d.alarm()
 d.restart()
 const round3=await d.call({op:'poll',code:h.code,token:h.token})
 assert.equal(round3.game.round,3)
})

for(const backend of ['Node','LobbyDO']){
 test(backend+' · tamu melihat isi akuarium setelah tuan rumah memindahkan ikan',async t=>{
  const {call}=backend==='Node'?{call:local}:durable(t)
  const h=await call({op:'create',private:true,size:2,decks:1,playerId:'PLR-FI0001',name:'Tuan',avatar:0,decor:[5],tank:[1]})
  const g=await call({op:'join',code:h.code,playerId:'PLR-FI0002',name:'Tamu',avatar:1})
  assert.deepEqual(g.tank,[1])
  await call({op:'style',code:h.code,token:h.token,decor:[5],tank:[2,4,0]})
  assert.deepEqual((await call({op:'poll',code:h.code,token:g.token})).tank,[2,4])
 })
}
