import assert from 'node:assert/strict'
import test from 'node:test'
const values=new Map()
Object.defineProperty(globalThis,'localStorage',{value:{
 getItem:key=>values.get(key),setItem:(key,v)=>values.set(key,String(v))
}})
const {windowFor,residents,stories,light,now}=await import('./public/stories.js')
function at(t){
 values.set('skipTime','0')
 values.set('skipTime',String(t-now()))
}
test('Sif malam melintasi tengah malam dan selesai pukul 06.00',()=>{
 at(1440+1090)
 const first=windowFor(residents[3])
 assert(first.open)
 at(1440+1490)
 assert.deepEqual(windowFor(residents[3]),first)
 assert.equal(light().dark,1)
 at(1440+1800)
 assert(!windowFor(residents[3]).open)
 assert(windowFor(residents[0]).open)
})
test('Petunjuk misi muncul sekali per pemain saat misi tersedia',()=>{
 const user={playerId:'baru',fruit:0,cool:{}}
 let body
 const handle=stories({user,show:(_,html)=>body=html,btn:()=>''})
 at(500)
 handle('mission0')
 assert.match(body,/MISI PERTAMAMU/)
 handle('mission0')
 assert.doesNotMatch(body,/MISI PERTAMAMU/)
 user.playerId='kedua'
 handle('mission0')
 assert.match(body,/MISI PERTAMAMU/)
})
test('Hadiah satu kali per sif dan tidak bisa diklaim terlambat',()=>{
 const user={coins:0,fruit:6,rounds:0,cool:{}}
 const nop=()=>{}
 const handle=stories({user,save:nop,show:nop,btn:nop,msg:nop,dlg:{close:nop},refresh:nop})
 at(500)
 handle('accept0')
 at(721)
 handle('claim0')
 assert.equal(user.coins,0)
 at(2*1440+500)
 handle('claim0')
 assert.equal(user.coins,0)
 handle('accept0')
 handle('claim0')
 handle('claim0')
 assert.equal(user.coins,38)
 assert.equal(user.fruit,4)
})

test('Jadwal warga konsisten dengan lokasi misi dan perjalanan lintas hari',async()=>{
 const {routine}=await import('./public/stories.js')
 for(const [i,n] of residents.entries()){
  for(const d of n.days)for(let m=d*1440+n.start;m<d*1440+n.end;m++)assert.equal(routine(i,m).inside,[0,4,3,1][i])
  for(let m=0;m<1440;m++){
   const p=routine(i,m)
   assert.deepEqual(p,routine(i,m+7*1440))
   if(p.inside===null){
    assert.notEqual(p.from,p.to)
    assert.ok(p.progress>=0&&p.progress<1)
   }else assert.ok(p.indoor>=0&&p.indoor<=1)
  }
 }
 assert.equal(routine(0,348).progress,.5)
 assert.equal(routine(0,1000).inside,8)
 assert.equal(routine(0,1200).inside,1)
})

test('Jam aktif NPC: dini hari hanya ronda yang aktif, timePhase & isActiveAt tepat',async()=>{
 const {timePhase,isActiveAt,isResidentActive}=await import('./public/stories.js')
 assert.equal(timePhase(360),'pagi')
 assert.equal(timePhase(720),'siang')
 assert.equal(timePhase(960),'sore')
 assert.equal(timePhase(1200),'malam')
 assert.equal(timePhase(120),'dini_hari')
 assert.equal(timePhase(1400),'dini_hari')
 assert.equal(isActiveAt(300,1320,120),false)
 assert.equal(isActiveAt(960,390,120),true)
 at(120)
 // At 02:00 (120), only ronda resident (Oyen, index 3) is active
 assert.equal(isResidentActive(0,120),false)
 assert.equal(isResidentActive(1,120),false)
 assert.equal(isResidentActive(2,120),false)
 assert.equal(isResidentActive(3,120),true)
 assert.equal(residents[3].ronda,true)
 // At 12:00 (720), Oyen (ronda) rests while daytime residents are active
 assert.equal(isResidentActive(0,720),true)
 assert.equal(isResidentActive(1,720),true)
 assert.equal(isResidentActive(2,720),true)
 assert.equal(isResidentActive(3,720),false)
})

test('Obrolan kontekstual sesuai jam, reaksi pemain, dan tidak mengulang berurutan',async()=>{
 const {residentChatter,pairChatter}=await import('./public/stories.js')
 const diniOyen=residentChatter(3,10,{force:true,minute:120,slot:1})
 assert.match(diniOyen,/dini hari|ronda|kentongan|melek|jaga/i)
 const diniMochi=residentChatter(0,10,{force:true,minute:120,slot:1})
 assert.match(diniMochi,/istirahat|dini hari|Zzz|besok/i)
 // Non-repeating across consecutive slots
 let prev=''
 for(let slot=1;slot<=6;slot++){
  const line=residentChatter(0,slot*11,{force:true,minute:480,slot})
  assert.ok(line.length>0)
  assert.notEqual(line,prev)
  prev=line
 }
 // Context reaction: player brings fruit / won recent match
 const seenFruit=new Set()
 for(let slot=1;slot<=25;slot++){
  seenFruit.add(residentChatter(0,slot*11,{force:true,minute:500,slot,user:{fruit:3,coins:300,rounds:5,wins:6,lastMatch:{won:true,round:2,at:Date.now()}}}))
 }
 assert.ok([...seenFruit].some(l=>/jeruk|menang|koin|jagoan/i.test(l)))
 // Pair chatter adapts to dini hari vs pagi
 const pDini=pairChatter('ronda',0,10,{minute:120,slot:1})
 assert.match(pDini,/sepi|dini hari|jangkrik|jaga/i)
 const pPagi=pairChatter('warung',0,10,{minute:420,slot:1})
 assert.match(pPagi,/Pagi|Burung|sarapan/i)
})

test('Misi Oyen langsung memanggil onPlayOyen saat accept3 atau playOyen',()=>{
 const user={coins:0,fruit:0,rounds:0,cool:{}}
 const nop=()=>{}
 let launched=0
 const handle=stories({user,save:nop,show:nop,btn:nop,msg:nop,dlg:{close:nop},refresh:nop,onPlayOyen:()=>{launched++}})
 at(1440+1140)
 handle('accept3')
 assert.equal(launched,1)
 assert.ok(user.quests[3])
 handle('playOyen')
 assert.equal(launched,2)
})

test('Misi terjadwal berdasarkan hari dan jam',async()=>{
 const {dayIndex,dayName}=await import('./public/stories.js')
 // Senin 08:20 -> Mochi open
 at(500)
 assert.equal(dayIndex(),0)
 assert.equal(dayName(),'Senin')
 assert.equal(windowFor(residents[0]).open,true)
 // Senin 13:00 -> Mochi closed (wrong hour)
 at(780)
 assert.equal(windowFor(residents[0]).open,false)
 // Selasa 08:20 -> Mochi closed (wrong day)
 at(1440+500)
 assert.equal(dayName(),'Selasa')
 assert.equal(windowFor(residents[0]).open,false)
 at(2*1440+360)
 assert.equal(now(),2*1440+360)
 assert.equal(dayName(),'Rabu')
 assert.equal(windowFor(residents[0]).open,true)
})

test('Jam buka toko berbeda tiap bangunan dan kafe tutup lebih malam',async()=>{
 const {isShopOpen,shopHours}=await import('./public/stories.js')
 assert.ok(shopHours[0]&&shopHours[3]&&shopHours[4]&&shopHours[5]&&shopHours[7])
 // Warung 06:00-20:00
 assert.equal(isShopOpen(0,359),false)
 assert.equal(isShopOpen(0,360),true)
 assert.equal(isShopOpen(0,1199),true)
 assert.equal(isShopOpen(0,1200),false)
 // Griya Kayu 07:30-18:00
 assert.equal(isShopOpen(5,449),false)
 assert.equal(isShopOpen(5,450),true)
 assert.equal(isShopOpen(5,1080),false)
 // Butik 09:00-19:00
 assert.equal(isShopOpen(4,539),false)
 assert.equal(isShopOpen(4,540),true)
 assert.equal(isShopOpen(4,1140),false)
 // Minimarket 08:00-22:00
 assert.equal(isShopOpen(3,479),false)
 assert.equal(isShopOpen(3,480),true)
 assert.equal(isShopOpen(3,1320),false)
 // Kafe 07:00-01:00 (tutup lebih malam, melintasi tengah malam)
 assert.equal(isShopOpen(7,419),false)
 assert.equal(isShopOpen(7,420),true)
 assert.equal(isShopOpen(7,1410),true) // 23:30
 assert.equal(isShopOpen(7,30),true)   // 00:30
 assert.equal(isShopOpen(7,60),false)  // 01:00
 assert.equal(isShopOpen(7,120),false) // 02:00
 // Non-toko selalu buka
 for(const idx of [1,2,6,8]){
  assert.equal(isShopOpen(idx,120),true)
  assert.equal(isShopOpen(idx,720),true)
 }
})

test('Journal tidak menampilkan kalimat lama, memuat hari dan jam toko, dan public bebas titik ngambang',async()=>{
 const fs=await import('node:fs')
 const path=await import('node:path')
 let title='',body=''
 const user={coins:0,fruit:0,rounds:0,cool:{}}
 const nop=()=>{}
 const handle=stories({user,save:nop,show:(t,b)=>{title=t;body=b},btn:(a,t)=>'<button>'+t+'</button>',msg:nop,dlg:{close:nop},refresh:nop})
 at(500)
 handle('journal')
 assert.doesNotMatch(body,/Satu menit kampung = satu detik/i)
 assert.equal(title,'Jadwal kampung')
 assert.match(body,/Senin/)
 assert.match(body,/Misi warga/)
 handle('shopHours')
 assert.match(body,/Jam buka/)
 assert.match(body,/Kafe/)
 const floatingDot=/[·•⋅‧●∙◦‣⁃]|&(?:bull|bullet|middot|sdot|#183|#8226|#9679|#8901|#x(?:b7|2022|25cf|22c5));|\\u(?:00b7|2022|25cf|22c5)/i
 assert.doesNotMatch(title,floatingDot)
 assert.doesNotMatch(body,floatingDot)
 const pubDir=path.resolve('public')
 for(const f of fs.readdirSync(pubDir,{recursive:true})){
  if(!/\.(js|css|html|svg|json|webmanifest)$/.test(f))continue
  const text=fs.readFileSync(path.join(pubDir,f),'utf8')
  assert.doesNotMatch(text,floatingDot,'Masih ada titik ngambang di public/'+f)
 }
})

test('Jadwal warga dan butik tidak bisa mempercepat waktu',async()=>{
 const {isShopOpen,minute}=await import('./public/stories.js')
 at(480)
 let html='',dest
 const user={quests:{0:{start:360,done:false}},cool:{}}
 const handle=stories({user,show:(t,b)=>html=b,btn:id=>id,world:()=>({go:i=>dest=i}),dlg:{close(){}},msg:()=>{}})
 handle('journal')
 assert.doesNotMatch(html,/wait[0-3]|skip[0-3]|Tunggu/)
 assert.match(html,/meet0/)
 assert.equal(handle('wait1'),false)
 assert.match(html,/Mochi/)
 handle('shopWait4')
 assert.match(html,/09:00/)
 assert.doesNotMatch(html,/shopSkip4/)
 assert.doesNotMatch(html,/Tunggu sampai buka/)
 assert.equal(handle('shopSkip4'),false)
 assert.equal(isShopOpen(4),false)
 assert.equal(minute(),480)
 assert.equal(dest,undefined)
 assert.equal(handle('skip1'),false)
 assert.equal(minute(),480)
})

test('Jadwal memakai jam pribadi dan menampilkan Kos Sore saat berjalan maupun tiba',()=>{
 let html
 const handle=stories({user:{},show:(t,b)=>html=t+b,btn:id=>id})
 values.set('clockMode','shared')
 try{
  for(const [t,location] of [[980,'Menuju Kos Sore'],[1000,'Kos Sore']]){
   at(t)
   assert.equal(now(),t)
   handle('journal')
   assert.ok(html.includes(location+' – Aktif'))
   assert.doesNotMatch(html,/undefined|jam bersama|syncVillage/i)
  }
  assert.equal(handle('syncVillage'),false)
  assert.equal(handle('confirmVillage'),false)
 }finally{values.delete('clockMode')}
})

test('Ajakan Cimol dan Boba membuka aktivitas toko, obrolan tidak mengubah misi',()=>{
 for(const [i,t,shop] of [[2,960,3],[1,1440+720,4]]){
  at(t)
  const user={cool:{},rounds:0},started=[],nop=()=>{}
  let body
  const handle=stories({user,save:nop,show:(_,html)=>body=html,btn:a=>a,msg:nop,dlg:{close:nop},refresh:nop,onTask:k=>started.push(k),onPlayOyen:()=>assert.fail('Remi terbuka')})
  handle('chat'+i)
  assert.ok(body.includes('reply'+i+'1')&&body.includes('reply'+i+'2'))
  handle('reply'+i+'1')
  const first=body
  handle('reply'+i+'2')
  assert.notEqual(body,first)
  assert.deepEqual(user.quests,{})
  handle('accept'+i)
  assert.deepEqual(started,[shop])
  user.cool[shop]=Date.now()+90000
  handle('accept'+i)
  assert.ok(body.includes('claim'+i))
  assert.deepEqual(started,[shop])
 }
})

test('Tantangan minimarket hanya dari Cimol saat bertugas dan belum diklaim',async()=>{
 const {stationMission,residentMission}=await import('./public/stories.js')
 const user={quests:{},cool:{}}
 for(const [time,ok] of [[899,false],[900,true],[1259,true],[1260,false],[1440+960,false],[3*1440+960,true],[6*1440+960,true]]){
  at(time)
  assert.equal(stationMission(3,user),false)
  assert.equal(residentMission(2,3,user,time),ok)
  assert.equal(residentMission(2,5,user,time),false)
 }
 user.quests[2]={start:900,done:true}
 assert.equal(residentMission(2,3,user,960),false)
 assert.equal(residentMission(2,3,user,3*1440+960),true)
})

test('Semua warga bisa disapa sejak awal dan menu duel mengikuti level',async()=>{
 const {rivals,canChallenge}=await import('./public/rivals.js')
 const user={playerId:'test',rounds:0,cool:{}}
 let body
 const handle=stories({user,rivals,show:(_,html)=>body=html,btn:a=>'['+a+']'})
 for(const {id,name} of rivals){
  handle('talk'+id)
  const first=body
  assert.ok(first.includes('[reply'+id+'1]')&&first.includes('[reply'+id+'2]'),name)
  assert.equal(first.includes('[duel'+id+']'),canChallenge(user,id),name)
  assert.doesNotMatch(first,/Lagi mikirin apa|Ayo, kita ketemu|Main remi satu ronde|goDuel|playOyen/)
  handle('reply'+id+'1')
  assert.ok(body.includes('Kamu'))
  handle('talk'+id)
  assert.notEqual(body,first,name)
 }
 assert.deepEqual(user.quests,{})
})
test('Dialog tetap nyambung saat tempat berubah dan ajakan misi terpisah',()=>{
 at(1440+1100)
 let body,site=4
 const user={rounds:3,cool:{}}
 const handle=stories({user,location:()=>site,show:(_,html)=>body=html,btn:a=>'['+a+']'})
 handle('talk1')
 assert.match(body,/kupajang/)
 site=-1
 handle('reply11')
 assert.match(body,/kerahnya/)
 handle('talk3')
 assert.match(body,/mission3/)
 assert.doesNotMatch(body,/accept3|Temani satu ronde/)
 handle('mission3')
 assert.match(body,/accept3/)
 assert.deepEqual(user.quests,{})
})

test('Oyen ingat saran pemain pada pertemuan berikutnya',()=>{
 at(1100)
 for(const pick of [1,2]){
  let body
  const handle=stories({rain:()=>0,user:{rounds:0},show:(_,html)=>body=html,btn:a=>a})
  handle('talk3')
  if(!body.includes('ngantuk'))handle('talk3')
  assert.match(body,/ngantuk/)
  handle('reply3'+pick)
  handle('talk3')
  assert.match(body,pick===1?/jalan keliling/:/nyanyi pelan/)
 }
})

test('Dua cabang tiap warga bisa dilanjutkan sampai lima balon dialog',async()=>{
 const {rivals}=await import('./public/rivals.js')
 at(1080)
 for(const {id,name} of rivals)for(const pick of [1,2]){
  let body
  const handle=stories({rivals,rain:()=>0,user:{rounds:0},show:(_,html)=>body=html,btn:a=>'['+a+']'})
  handle('talk'+id)
  handle('reply'+id+pick)
  if(!body.includes('[continueChat')){
   handle('nextTopic'+id)
   handle('reply'+id+pick)
  }
  const action='continueChat'+id+pick
  assert.ok(body.includes('['+action+']'),name)
  handle(action)
  assert.equal(body.match(/class="bubbleRow/g)?.length,5,name)
  assert.doesNotMatch(body,/undefined|continueChat/)
  handle('nextTopic'+id)
  assert.ok(body.includes('[reply'+id+'1]'),name)
  if(id===3){
   assert.doesNotMatch(body,/Aku coba jalan keliling|Aku coba nyanyi pelan/)
   handle('talk3')
   assert.match(body,pick===1?/Aku coba jalan keliling/:/Aku coba nyanyi pelan/)
  }
 }
})
test('Hujan bisa reda di tengah obrolan Oyen tanpa mengubah jawaban',()=>{
 at(1080)
 let body,wet=1
 const handle=stories({rain:()=>wet,user:{rounds:0},show:(_,html)=>body=html,btn:a=>a})
 handle('talk3')
 assert.match(body,/deres lagi/)
 wet=0
 handle('reply32')
 assert.match(body,/cipratan/)
 handle('nextTopic3')
 assert.doesNotMatch(body,/deres lagi/)
})

test('Jurnal membedakan upah butik dari bonus misi Boba',()=>{
 at(1440+720)
 const user={quests:{},cool:{4:100}}
 let body
 const handle=stories({user,show:(_,html)=>body=html,btn:id=>id})
 handle('journal')
 assert.match(body,/Ikon koin menandai pekerjaan berupah/)
 assert.doesNotMatch(body,/Temui Boba untuk mengambil hadiah/)
 user.quests[1]={start:windowFor(residents[1]).start,before:100}
 handle('journal')
 assert.match(body,/Boba<\/b><small>Pilah minimal 1 kain/)
 user.cool[4]=101
 handle('journal')
 assert.match(body,/Temui Boba untuk mengambil hadiah/)
 user.quests[1].done=true
 handle('journal')
 assert.doesNotMatch(body,/Temui Boba untuk mengambil hadiah/)
})

test('Rotasi misi satu hari unik, konsisten setelah muat ulang, mencakup semua warga',async()=>{
 const {offer,guestIds,dayIndex}=await import('./public/stories.js')
 const found=new Set(),guests=new Set()
 for(let seed=0;seed<12;seed++){
  const user={playerId:'PLR-'+seed,quests:{}}
  for(let day=0;day<21;day++){
   const t=day*1440
   const ids=guestIds(user,t)
   ids.forEach(id=>guests.add(id))
   const current=new Set()
   for(const i of [0,1,2,3,...ids]){
    if(i<4&&!residents[i].days.includes(dayIndex(t)))continue
    const n=offer(user,i,t)
    assert.ok(n.name&&n.title&&n.goal)
    assert.equal(n.title,offer(structuredClone(user),i,t+1).title)
    assert.ok(!current.has(n.title),n.title)
    current.add(n.title)
    found.add(n.title)
   }
  }
 }
 assert.equal(guests.size,24)
 assert.equal(found.size,16)
})

test('Balas kekalahan hanya menghitung kemenangan baru dan hadiah dibayar sekali',async()=>{
 const {offer}=await import('./public/stories.js')
 at(960)
 const user={coins:0,wins:4,quests:{},cool:{}}
 for(let j=0;j<100;j++){
  user.playerId='PLR-'+j
  if(offer(user,2).kind==='revenge')break
 }
 const nop=()=>{}
 const h=stories({user,save:nop,show:nop,btn:nop,refresh:nop})
 h('accept2')
 h('claim2')
 assert.equal(user.coins,0)
 user.wins++
 h('claim2')
 h('claim2')
 assert.equal(user.coins,55)
 assert.equal(user.questsDone,1)
})

test('Dua warga tidak bisa menerima ikan yang sama dan titipan kedaluwarsa',async()=>{
 const {guestIds}=await import('./public/stories.js')
 at(960)
 const user={playerId:'PLR-guest',coins:0,fish:[3],quests:{}}
 const ids=guestIds(user)
 const nop=()=>{}
 const h=stories({user,save:nop,show:nop,btn:nop,refresh:nop})
 for(const id of ids){
  user.quests[id]={start:0,kind:'fish'}
  h('claim'+id)
 }
 assert.equal(user.coins,28)
 assert.deepEqual(user.fish,[])
 user.fish.push(2)
 at(1441)
 h('claim'+ids[1])
 assert.equal(user.coins,28)
 assert.deepEqual(user.fish,[2])
})

test('Petugas ronda berganti setiap malam dan tetap di pos setelah tengah malam',async()=>{
 const {routine,watchId}=await import('./public/stories.js')
 const {availability}=await import('./public/challenges.js')
 for(const [d,id] of [1,3,2,0,3,1,3].entries()){
  for(let t=d*1440+1320;t<d*1440+(id===0?1776:1800);t++){
   assert.equal(watchId(t),id)
   assert.equal(routine(id,t).inside,1)
   assert.equal(availability(id,t%1440,t),'Di pos')
   if(id!==3)assert.equal(routine(3,t).inside,8)
  }
 }
})
