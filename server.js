import {playerAvatars} from './public/rivals.js'
import {settle} from './economy.js'
import {sanitizeTournament,TROPHIES} from './public/tournament-rewards.js'
import {festivalCalendar} from './public/festival.js'
import {handleTournamentApi,tickAllTournaments,getPublicPromo} from './tournament-online.js'
const cleanShelfPayload=raw=>{
 const shelf=[null,null,null],details={},seen=new Set()
 if(Array.isArray(raw?.shelf))for(let i=0;i<3;i++){
  const id=raw.shelf[i]
  if(typeof id==='string'&&Object.hasOwn(TROPHIES,id)&&!seen.has(id)){
   shelf[i]=id;seen.add(id)
   const d=raw.details?.[id]
   if(d&&typeof d==='object')details[id]={id,name:TROPHIES[id].name,wins:Math.max(1,Math.floor(Number(d.wins)||1)),lastAt:Math.max(0,Math.floor(Number(d.lastAt)||0)),lastScore:Math.trunc(Number(d.lastScore)||0),lastWinner:String(d.lastWinner||'').slice(0,24),lastSize:d.lastSize===8?8:4,shiny:!!d.shiny}
  }
 }
 return {shelf,details}
}
import {results,top} from './ranking.js'
const scores=new Map()
import {cleanLeague} from './public/rivals.js'
﻿import {networkInterfaces} from 'node:os'
import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {randomBytes,pbkdf2 as pbkdf2Cb} from 'node:crypto'
import {promisify} from 'node:util'
import {deal,commit,view,spectatorView,bot,expireTurn,normalizeRules,minDecksFor} from './public/game.js'
const pbkdf2Async=promisify(pbkdf2Cb)
const rooms=new Map(),tournaments=new Map(),users=new Map(),presence=new Map(),invites=new Map()
const ACCOUNT_OPS=new Set(['register','login','logout','profile_get','profile_save','leaderboard'])
const MAX_HOUSE_GUESTS=8
const ONLINE_TTL_MS=45000
const INVITE_TTL_MS=60000
const isPlayerId=x=>typeof x==='string'&&/^PLR-[A-F0-9]{6}$/.test(x)
const cleanName=n=>String(n||'Tamu').replace(/[^\p{L}\d _-]/gu,'').slice(0,14)||'Tamu'
const cleanInvites=(targetId,now)=>{
 if(!targetId)return []
 const list=(invites.get(targetId)||[]).filter(inv=>{
  if(now-inv.at>INVITE_TTL_MS)return false
  if(inv.isTournament)return [...tournaments.values()].some(t=>t.code===inv.code&&t.status==='open')
  const rm=rooms.get(inv.code)
  return !!rm&&!rm.game
 })
 if(list.length)invites.set(targetId,list)
 else invites.delete(targetId)
 return list
}
const activeOnlineMap=now=>{
 for(const [id,info] of presence)if(now-info.last>ONLINE_TTL_MS)presence.delete(id)
 const active=new Map()
 for(const [id,info] of presence)active.set(id,{playerId:id,name:info.name,avatar:info.avatar})
 for(const r of rooms.values()){
  for(const m of r.members){
   if(now-m.last<60000){
    const key=m.playerId||m.token
    active.set(key,{playerId:m.playerId||key,name:m.name,avatar:m.avatar})
   }
  }
 }
 for(const t of tournaments.values()){
  const list=t.match?t.match.players:t.seats
  for(const s of list||[]){
   if(s.role==='human'&&now-(s.lastSeen||0)<60000){
    const key=s.playerId||s.token
    active.set(key,{playerId:s.playerId||key,name:s.name,avatar:s.avatar})
   }
  }
 }
 return active
}
const countOnline=now=>activeOnlineMap(now).size
const ROUND_REVIEW_MS=25000
const activeSeatedTokens=(r,now)=>{
 const tokens=r.players||r.members.map(x=>x.token)
 return tokens.filter(t=>{
  if(!t)return false
  const mem=r.members.find(x=>x.token===t)
  return mem&&now-mem.last<60000
 })
}
const startNextRound=r=>{
 const rules=normalizeRules(r.rules)
 r.game=r.game.champ==null?deal(r.game.players,r.decks,r.game.round+1,rules):deal(r.game.players.map(p=>({...p,score:0})),r.decks,1,rules)
 r.ready=[];r.nextAt=0;r.v++
}
const checkEndCountdown=(r,now)=>{
 if(!r.game||r.game.phase!=='end')return false
 if(!r.nextAt){r.nextAt=now+ROUND_REVIEW_MS;r.ready=[];r.v++;return true}
 const active=activeSeatedTokens(r,now)
 if(now>=r.nextAt||(active.length>0&&active.every(t=>(r.ready||[]).includes(t)))){
  startNextRound(r);return true
 }
 return false
}
const cleanTank=(decor,fish)=>decor.includes(5)&&Array.isArray(fish)?fish.filter(id=>Number.isInteger(id)&&id>=0&&id<5).slice(0,2):[]
const cleanStyle=st=>({
 wall:Number.isInteger(st?.wall)&&st.wall>=0&&st.wall<=4?st.wall:0,
 floor:Number.isInteger(st?.floor)&&st.floor>=0&&st.floor<=4?st.floor:0,
 rug:Number.isInteger(st?.rug)&&st.rug>=0&&st.rug<=4?st.rug:0
})
const fail=m=>{throw Error(m)}
async function hashPin(pin){
 const salt=randomBytes(16)
 const h=await pbkdf2Async(pin,salt,100000,32,'sha256')
 return salt.toString('hex')+':'+h.toString('hex')
}
async function verifyPin(pin,stored){
 const [saltHex,expected]=String(stored||'').split(':')
 if(!saltHex||!expected)return false
 const h=await pbkdf2Async(pin,Buffer.from(saltHex,'hex'),100000,32,'sha256')
 return h.toString('hex')===expected
}
function sanitizeProfile(raw,base){
 const num=(v,d=0)=>(Number.isFinite(Number(v))&&Number(v)>=0?Math.floor(Number(v)):d)
 const arr=(v,def=[])=>(Array.isArray(v)?v.filter(x=>Number.isInteger(x)).slice(0,20):def)
 const decor=arr(raw?.decor,[])
 const hiddenDecor=arr(raw?.hiddenDecor,[]).filter(k=>decor.includes(k))
 const bagItems=Array.isArray(raw?.bagItems)?raw.bagItems.filter(it=>it&&typeof it==='object').slice(0,20).map(it=>({
  id:String(it.id||'item').slice(0,32),
  name:String(it.name||'Barang').slice(0,32),
  qty:Math.max(1,num(it.qty,1)),
  stackable:!!it.stackable,
  ...(Number.isInteger(it.maxStack)&&it.maxStack>0?{maxStack:it.maxStack}:{})
 })):[]
 return {
  name:base.username,username:base.username,playerId:base.playerId,houseCode:base.houseCode,registered:true,
  accessory:raw?.accessory===5&&!(cleanLeague(raw?.league)?.stats?.[3]?.win>0)?0:[1,2,3,4,5].includes(raw?.accessory)?raw.accessory:0,avatar:playerAvatars.includes(raw?.avatar)?raw.avatar:0,
  outfit:Number.isInteger(raw?.outfit)&&raw.outfit>=0&&raw.outfit<=8?raw.outfit:0,
  metOyen:!!raw?.metOyen,league:cleanLeague(raw?.league), skin:[0,1,2,3,4,5,6,7,8].includes(raw?.skin)?raw.skin:0,
  tournament:sanitizeTournament(raw?.tournament),
  coins:num(raw?.coins,25),fruit:num(raw?.fruit,0),
    fish: arr(raw?.fish).filter(i=>i>=0&&i<5).slice(0,12),
    tank: cleanTank(decor,raw?.tank),
    bag:[0,1,2].includes(raw?.bag)?raw.bag:0,bagItems,rounds:num(raw?.rounds,0),
  wins:num(raw?.wins,0),matchWins:num(raw?.matchWins,0),cekiCatches:num(raw?.cekiCatches,0),
  jokerCloses:num(raw?.jokerCloses,0),questsDone:num(raw?.questsDone,0),
  houseReward:!!raw?.houseReward,
  houseSize:Number.isInteger(raw?.houseSize)&&raw.houseSize>=2&&raw.houseSize<=8?raw.houseSize:3,
  houseDecks:Number.isInteger(raw?.houseDecks)&&raw.houseDecks>=1&&raw.houseDecks<=4?raw.houseDecks:2,
  houseRules:normalizeRules(raw?.houseRules),
  decor,hiddenDecor,outfits:arr(raw?.outfits,[]),skins:arr(raw?.skins,[0]),
  walls:arr(raw?.walls,[0]),floors:arr(raw?.floors,[0]),rugs:arr(raw?.rugs,[0]),
  houseStyle:cleanStyle(raw?.houseStyle),
  friends:Array.isArray(raw?.friends)?[...new Set(raw.friends.filter(isPlayerId))].slice(0,50):[],
  trees:raw?.trees&&typeof raw.trees==='object'?raw.trees:{},
  cool:raw?.cool&&typeof raw.cool==='object'?raw.cool:{},
  quests:raw?.quests&&typeof raw.quests==='object'?raw.quests:{}
 }
}
const attempts=new Map()
async function handleAccount(b){
 if(b.op==='login'){
  const key=String(b.username).trim().toLowerCase()
  const times=(attempts.get(key)||[]).filter(t=>Date.now()-t<300000)
  if(times.length>=12)fail('Terlalu banyak percobaan. Coba lagi dalam 5 menit.')
  attempts.set(key,[...times,Date.now()])
 }
 if(b.op==='logout'){
  const row=users.get(b.authToken)
  if(row){users.delete(b.authToken);row.authToken='closed-'+randomBytes(24).toString('hex');users.set(row.authToken,row)}
  return {ok:true}
 }
 if(['profile_get','profile_save'].includes(b.op)&&!(users.get(b.authToken)?.expires>Date.now()))fail('Sesi akun tidak valid')
 const now=Date.now()
 if(b.op==='register'){
  const username=String(b.username||'').trim().replace(/\s+/g,' ')
  const pin=String(b.pin||'')
  if(username.length<3||username.length>14||!/^[a-zA-Z0-9_ -]+$/.test(username))fail('Username 3–14 karakter (huruf, angka, _, -)')
  if(pin.length<4||pin.length>32)fail('PIN/Password minimal 4 karakter')
  const lower=username.toLowerCase()
  if([...users.values()].some(u=>u.usernameLower===lower))fail('Username sudah dipakai')
  const playerId='PLR-'+randomBytes(3).toString('hex').toUpperCase()
  const houseCode=randomBytes(3).toString('hex').toUpperCase()
  const authToken=randomBytes(24).toString('hex')
  const pinHash=await hashPin(pin)
  const profile=sanitizeProfile({...(b.profile?.registered===true?b.profile:{}),avatar:b.avatar??b.profile?.avatar},{username,playerId,houseCode})
  profile._rev=0
  users.set(authToken,{playerId,username,usernameLower:lower,pinHash,houseCode,profile,authToken,expires:now+2592000000,updatedAt:now})
  return {authToken,profile}
 }
 if(b.op==='login'){
  const key=String(b.username||'').trim().toLowerCase(),pin=String(b.pin||'')
  if(!key||!pin)fail('Masukkan username/ID dan PIN')
  const row=[...users.values()].find(u=>u.usernameLower===key||u.playerId.toLowerCase()===key)
  if(!row||!(await verifyPin(pin,row.pinHash)))fail('Username/ID atau PIN salah')
  users.delete(row.authToken)
  row.authToken=randomBytes(24).toString('hex')
  row.expires=now+2592000000
  users.set(row.authToken,row)
  return {authToken:row.authToken,profile:row.profile}
 }
 if(b.op==='profile_get'){
  const row=users.get(String(b.authToken||''))
  if(!row)fail('Sesi akun tidak valid')
  return {profile:row.profile}
 }
 if(b.op==='profile_save'){
  const row=users.get(String(b.authToken||''))
  if(!row)fail('Sesi akun tidak valid')
  if(b.writeId&&row.profile._write===b.writeId)return {ok:true,rev:row.profile._rev}
  if((b.profile?._rev??0)!==(row.profile._rev??0)||b.profile?.playerId!==row.playerId)return {conflict:true,profile:row.profile}
  const next={...row.profile,...sanitizeProfile(b.profile||{},{username:row.username,playerId:row.playerId,houseCode:row.houseCode}),_rev:(row.profile._rev||0)+1,_write:String(b.writeId||"").slice(0,64)}
  row.profile=settle(row.profile,next,b.profile)
  row.updatedAt=now
  return {ok:true,rev:row.profile._rev,updatedAt:now}
 }
 if(b.op==='leaderboard'){
  return {list:top(scores.values())}
 }
}
function api(b){
 const now=Date.now()
 const playerId=typeof b.playerId==='string'?b.playerId.replace(/[^A-Z0-9-]/g,'').slice(0,16):''
 const senderName=cleanName(b.name),senderAvatar=playerAvatars.includes(b.avatar)?b.avatar:0
 if(playerId)presence.set(playerId,{last:now,name:senderName,avatar:senderAvatar})
 if(b.op==='online')return {serverTime:now,online:countOnline(now),invites:cleanInvites(playerId,now),promo:getPublicPromo(tournaments,now),festival:festivalCalendar(now)}
 if(b.op==='friend_find'){
  const q=String(b.query||'').trim().toLowerCase()
  if(!q)fail('Masukkan username atau ID Pemain')
  const active=activeOnlineMap(now)
  const reg=[...users.values()].find(u=>u.usernameLower===q||u.playerId.toLowerCase()===q)
  let found=reg?{playerId:reg.playerId,name:reg.profile.name,avatar:reg.profile.avatar||0,online:active.has(reg.playerId)}:null
  if(!found){
   for(const [id,info] of active){
    if(isPlayerId(id)&&(id.toLowerCase()===q||info.name.toLowerCase()===q)){
     found={playerId:id,name:info.name,avatar:info.avatar||0,online:true};break
    }
   }
  }
  if(!found)fail('Pemain tidak ditemukan')
  if(found.playerId===playerId)fail('Tidak bisa menambahkan diri sendiri')
  return found
 }
 if(b.op==='friends_list'){
  const ids=Array.isArray(b.ids)?[...new Set(b.ids.filter(isPlayerId))].slice(0,50):[]
  const active=activeOnlineMap(now)
  const byId=new Map([...users.values()].map(u=>[u.playerId,u.profile]))
  const list=ids.map(id=>{
   const prof=byId.get(id),act=active.get(id)
   return {playerId:id,name:act?.name||prof?.name||id,avatar:act?.avatar??prof?.avatar??0,online:!!act}
  }).sort((a,b)=>Number(b.online)-Number(a.online)||a.name.localeCompare(b.name))
  return {list}
 }
 if(b.op==='invite_send'){
  const toId=String(b.toPlayerId||'').trim().toUpperCase()
  if(!isPlayerId(playerId)||!isPlayerId(toId))fail('ID Pemain tidak valid')
  if(toId===playerId)fail('Tidak bisa mengundang diri sendiri')
  const rm=rooms.get(String(b.code||'').trim().toUpperCase())
  if(!rm||rm.game)fail('Meja tidak tersedia atau sudah bermain')
  const cur=cleanInvites(toId,now).filter(inv=>!(inv.fromId===playerId&&inv.code===rm.code))
  cur.unshift({id:randomBytes(6).toString('hex'),fromId:playerId,fromName:senderName,fromAvatar:senderAvatar,code:rm.code,isPrivate:!!rm.private,at:now})
  invites.set(toId,cur.slice(0,5))
  return {ok:true}
 }
 if(b.op==='invite_dismiss'){
  const invId=String(b.inviteId||'')
  if(playerId&&invId){
   const cur=cleanInvites(playerId,now).filter(inv=>inv.id!==invId)
   if(cur.length)invites.set(playerId,cur)
   else invites.delete(playerId)
  }
  return {ok:true}
 }
 if(b.op==='list')return [...rooms.values()].filter(r=>!r.private&&!r.game&&r.members.length<r.size).map(r=>({code:r.code,name:r.members[0].name,size:r.size,n:r.members.length}))
 const account=users.get(b.authToken)
 const verified=account?.expires>now?account:null
 if(typeof b.op==='string'&&b.op.startsWith('t_')){
  return handleTournamentApi(tournaments,b,now,{verified,regularRooms:rooms,invites})
 }
 const member={account:verified?.playerId,accountName:verified?.username,playerId,outfit:Number.isInteger(b.outfit)&&b.outfit>=0&&b.outfit<=8?b.outfit:0,x:400,y:481,dir:-1.57,seated:false,name:String(b.name||'Tamu').replace(/[^\p{L}\d _-]/gu,'').slice(0,14)||'Tamu',accessory:[1,2,3,4,5].includes(b.accessory)?b.accessory:0,avatar:playerAvatars.includes(b.avatar)?b.avatar:0,token:randomBytes(24).toString('hex'),last:now}
 let r=rooms.get(b.code),token=b.token,rejoined=false
 if(b.op==='create'){
  if(!Number.isInteger(b.size)||b.size<2||b.size>8||!Number.isInteger(b.decks)||b.decks<1||b.decks>4||b.decks<minDecksFor(b.size))fail('Pengaturan tidak valid')
  const rules=normalizeRules(b.rules)
  const decor=[1,2,3,4,5].filter(k=>Array.isArray(b.decor)&&b.decor.includes(k))
  const style=cleanStyle(b.style)
  const shelf=cleanShelfPayload(b.shelf)
  const desired=b.private&&typeof b.houseCode==='string'&&/^[A-F0-9]{6}$/.test(b.houseCode)?b.houseCode:null
  if(desired&&rooms.has(desired)){
   const existing=rooms.get(desired)
   const ownerAccount=existing.ownerToken?existing.ownerAccount:existing.members[0]?.account
   if(existing.private&&existing.ownerId&&existing.ownerId===playerId&&(!ownerAccount||ownerAccount===verified?.playerId)){
    r=existing;r.tank=cleanTank(decor,b.tank);r.decor=decor;r.style=style;r.shelf=shelf
    if(!r.game){r.size=b.size;r.decks=b.decks;if(b.rules)r.rules=rules}
    const prev=r.members.find(x=>x.playerId&&x.playerId===playerId)
    if(prev){
     prev.name=member.name;prev.accessory=member.accessory;prev.avatar=member.avatar;prev.outfit=member.outfit;prev.last=now
     token=prev.token;rejoined=true
    }
    r.v++
   }
  }
  if(!r){
   let code=desired&&!rooms.has(desired)?desired:null
   while(!code||rooms.has(code))code=randomBytes(3).toString('hex').toUpperCase()
   r={code,size:b.size,decks:b.decks,rules,private:!!b.private,ownerId:b.private?playerId:null,decor,tank:cleanTank(decor,b.tank),style,shelf,members:[],players:null,v:0}
   rooms.set(code,r)
  }
 }
 if(!r)fail('Meja tidak ditemukan')
 const m=r.members
 if(['join','create'].includes(b.op)&&!rejoined){
  if(r.private){
   if(m.length>=MAX_HOUSE_GUESTS)fail('Rumah penuh')
  }else if(r.game||m.length>=r.size){
   fail('Meja penuh atau sudah bermain')
  }
  if(verified&&m.some(x=>x.account===verified.playerId))fail('Akun sudah di meja ini')
  member.x=220+(m.length%6)*70;m.push(member);token=member.token;r.v++
 }
 const i=m.findIndex(x=>x.token===token)
 if(i<0)fail('Sesi berakhir')
 m[i].last=now
 if(b.op==='poll'&&r.private){
  if(Number.isInteger(b.outfit)&&b.outfit>=0&&b.outfit<=8)m[i].outfit=b.outfit
  if([0,1,2,3,4,5].includes(b.accessory))m[i].accessory=b.accessory
 }
 if(expireTurn(r.game,now))r.v++
 checkEndCountdown(r,now)
 if(r.private&&(b.op==='create'||!r.ownerToken)){
  const owner=b.op==='create'?m[i]:m[0]
  r.ownerToken=owner.token
  r.ownerName=owner.name
  r.ownerAccount=owner.account||null
 }
 const hostIdx=r.private?m.findIndex(x=>x.token===r.ownerToken&&now-x.last<60000):m.findIndex(x=>now-x.last<60000)
 if(!r.game&&r.private){
  if(!m[i].seated&&(b.op==='poll'||b.op==='sit')&&[b.x,b.y,b.dir].every(Number.isFinite)){
   m[i].x=Math.max(75,Math.min(725,b.x));m[i].y=Math.max(200,Math.min(520,b.y));m[i].dir=b.dir
  }
  if(b.op==='sit'){
   if(!m[i].seated&&m.filter(x=>x.seated).length>=r.size)fail('Meja sudah penuh ('+r.size+'/'+r.size+')')
   m[i].seated=true;r.v++
  }
  if(b.op==='stand'){m[i].seated=false;r.v++}
  if(b.op==='config'){
   if(i!==hostIdx)fail('Hanya tuan rumah yang mengatur meja')
   if(!Number.isInteger(b.size)||b.size<2||b.size>8||!Number.isInteger(b.decks)||b.decks<1||b.decks>4||b.decks<minDecksFor(b.size))fail('Pengaturan tidak valid')
   r.size=b.size;r.decks=b.decks
   if(b.rules)r.rules=normalizeRules(b.rules)
   let seatedCount=m.filter(x=>x.seated).length
   for(let k=m.length-1;k>=0&&seatedCount>r.size;k--){
    if(m[k].seated){m[k].seated=false;seatedCount--}
   }
   r.v++
  }
 }
 if(r.private&&b.op==='style'){
  if(i!==hostIdx)fail('Hanya tuan rumah yang mengatur rumah')
  r.style=cleanStyle(b.style)
  if(Array.isArray(b.decor))r.tank=cleanTank(b.decor,b.tank)
  if(Array.isArray(b.decor))r.decor=[1,2,3,4,5].filter(k=>b.decor.includes(k))
  if(b.shelf)r.shelf=cleanShelfPayload(b.shelf)
  r.v++
 }
 if(b.op==='emote'){
  const text=String(b.text||'').trim().slice(0,24)
  if(text){m[i].emote={text,at:now};r.v++}
 }
 if(r.private&&b.op==='backHouse'){
  if(r.game){
   if(r.game.phase==='end'){
    r.game=null;r.players=null;r.ready=[];r.nextAt=0;m.forEach(x=>x.seated=false)
   }else{
    m[i].seated=false
    if(r.players){
     const k=r.players.indexOf(token)
     if(k>=0)r.players[k]=null
     if(r.players.every(t=>!t)){r.game=null;r.players=null;r.ready=[];r.nextAt=0}
    }
   }
   r.v++
  }
 }
 if(b.op==='leave'){
  if(!r.game)m.splice(i,1)
  else m[i].last=0
  if(!m.some(x=>x.last))rooms.delete(r.code)
  r.v++;return {}
 }
 if(b.op==='start'){
  if(i!==hostIdx||r.game)fail('Tunggu semua pemain')
  const rules=normalizeRules(r.rules)
  if(r.private){
   const seated=m.filter(x=>x.seated)
   if(seated.length!==r.size)fail('Tunggu meja penuh ('+seated.length+'/'+r.size+' duduk)')
   r.players=seated.map(x=>x.token)
   r.game=deal(seated,r.decks,1,rules)
  }else{
   if(m.length!==r.size)fail('Tunggu semua pemain')
   r.players=m.map(x=>x.token)
   r.game=deal(m,r.decks,1,rules)
  }
  r.ready=[];r.nextAt=0;r.v++
 }
 const gi=r.players?r.players.indexOf(token):i
 if(b.op==='next'){
  if(!r.game||r.game.phase!=='end'||gi<0)fail('Tunggu semua pemain')
  if(!Array.isArray(r.ready))r.ready=[]
  if(!r.ready.includes(token))r.ready.push(token)
  r.v++
  checkEndCountdown(r,now)
 }
 if(b.op==='move'){
  if(!r.game||gi<0||b.v!==r.v)fail('Meja berubah')
  commit(r.game,gi,b.a,b.c);r.v++
  checkEndCountdown(r,now)
 }
 for(const p of results(r))scores.set(p.round+':'+p.id,p)
 const active=r.game?.phase==='end'?activeSeatedTokens(r,now):[]
 return {now:Date.now(),private:r.private,tank:r.private?r.tank:[],decor:r.private?r.decor:[],style:r.private?r.style:undefined,shelf:r.private?r.shelf:undefined,host:hostIdx,othersPresent:m.some((x,k)=>k!==i&&now-x.last<60000),ownerName:r.ownerName??m[0]?.name,code:r.code,token,me:i,size:r.size,decks:r.decks,rules:normalizeRules(r.rules),v:r.v,inGame:!!r.game,seatedCount:m.filter(x=>x.seated).length,maxGuests:r.private?MAX_HOUSE_GUESTS:r.size,nextAt:r.game?.phase==='end'?(r.nextAt||0):0,readyCount:r.game?.phase==='end'?active.filter(t=>(r.ready||[]).includes(t)).length:0,readyTotal:r.game?.phase==='end'?active.length:0,iAmReady:r.game?.phase==='end'?(r.ready||[]).includes(token):false,members:m.map(x=>({name:x.name,accessory:x.accessory,avatar:x.avatar,outfit:x.outfit,x:x.x,y:x.y,dir:x.dir,seated:x.seated,emote:x.emote&&now-x.emote.at<5000?x.emote.text:''})),game:r.game&&gi>=0?view(r.game,gi):undefined,spectate:r.game&&gi<0?spectatorView(r.game):undefined}
}
setInterval(()=>{
 for(const [code,r] of rooms){
  const idle=x=>Date.now()-x.last>60000
  if(r.game&&r.members.every(idle)&&r.members.some(x=>Date.now()-x.last<300000))continue
  if(r.members.every(idle)){rooms.delete(code);continue}
  if(!r.game){r.members=r.members.filter(x=>!idle(x));continue}
  if(expireTurn(r.game))r.v++
  else if(r.game.phase==='end')checkEndCountdown(r,Date.now())
  else if(r.game.phase!=='end'){
   const seatToken=r.players?r.players[r.game.turn]:r.members[r.game.turn]?.token
   const seatMember=seatToken?r.members.find(x=>x.token===seatToken):null
   if(seatToken===null||(seatMember&&idle(seatMember))){bot(r.game,true);r.v++}
  }
 }
 tickAllTournaments(tournaments,Date.now())
},1200).unref()
export const server=http.createServer(async(req,res)=>{
 try{
  if(req.url==='/api'&&req.method==='POST'){
   if(req.headers['content-type']!=='application/json')fail('Format salah')
   let raw=''
   for await(const chunk of req){raw+=chunk;if(raw.length>65536)fail('Terlalu besar')}
   res.setHeader('Content-Type','application/json')
   const parsed=JSON.parse(raw)
   const result=ACCOUNT_OPS.has(parsed?.op)?await handleAccount(parsed):api(parsed)
   if(/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host)){
    const addr=Object.values(networkInterfaces()).flat().find(x=>x.family==='IPv4'&&!x.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.address))
    if(addr)result.invite='http://'+addr.address+':'+server.address().port
   }
   res.end(JSON.stringify(result));return
  }
  const path=req.url.split('?')[0],file=path==='/'?'index.html':path.slice(1)
  if(!/^[\w-]+\.(html|css|js|svg|png|webp|webmanifest|woff2|mp3)$/.test(file)){res.writeHead(404).end();return}
  const data=await readFile(new URL('./public/'+file,import.meta.url))
  const ext=file.split('.')[1]
  res.setHeader('Content-Type',({html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml',webmanifest:'application/manifest+json',png:'image/png',webp:'image/webp',mp3:'audio/mpeg',woff2:'font/woff2'})[ext]+'; charset=utf-8')
  if(['html','css','js'].includes(ext))res.setHeader('Cache-Control','no-cache')
  res.end(data)
 }catch(e){res.writeHead(400).end(JSON.stringify({error:e.message}))}
})
if(process.argv[1]?.endsWith('server.js'))server.listen(process.env.PORT||4173,()=>console.log('Remi Kucing http://localhost:'+(process.env.PORT||4173)))




