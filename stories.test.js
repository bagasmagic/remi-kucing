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
 handle('talk0')
 assert.match(body,/MISI PERTAMAMU/)
 handle('talk0')
 assert.doesNotMatch(body,/MISI PERTAMAMU/)
 user.playerId='kedua'
 handle('talk0')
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
  for(let m=n.start;m<n.end;m++)assert.equal(routine(i,m).inside,[0,4,3,1][i])
  for(let m=0;m<1440;m++){
   const p=routine(i,m)
   assert.deepEqual(p,routine(i,m+1440))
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
 // At 02:00 (120), only ronda resident (Boba, index 3) is active
 assert.equal(isResidentActive(0,120),false)
 assert.equal(isResidentActive(1,120),false)
 assert.equal(isResidentActive(2,120),false)
 assert.equal(isResidentActive(3,120),true)
 assert.equal(residents[3].ronda,true)
 // At 12:00 (720), Boba (ronda) rests while daytime residents are active
 assert.equal(isResidentActive(0,720),true)
 assert.equal(isResidentActive(1,720),true)
 assert.equal(isResidentActive(2,720),true)
 assert.equal(isResidentActive(3,720),false)
})

test('Obrolan kontekstual sesuai jam, reaksi pemain, dan tidak mengulang berurutan',async()=>{
 const {residentChatter,pairChatter}=await import('./public/stories.js')
 const diniBoba=residentChatter(3,10,{force:true,minute:120,slot:1})
 assert.match(diniBoba,/dini hari|ronda|kentongan|melek|jaga/i)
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

test('Misi Boba langsung memanggil onPlayBoba saat accept3 atau playBoba',()=>{
 const user={coins:0,fruit:0,rounds:0,cool:{}}
 const nop=()=>{}
 let launched=0
 const handle=stories({user,save:nop,show:nop,btn:nop,msg:nop,dlg:{close:nop},refresh:nop,onPlayBoba:()=>{launched++}})
 at(1440+1140)
 handle('accept3')
 assert.equal(launched,1)
 assert.ok(user.quests[3])
 handle('playBoba')
 assert.equal(launched,2)
})

test('Misi terjadwal berdasarkan hari dan jam serta skip menuju jadwal berikutnya',async()=>{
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
 // skip0 from Selasa 08:20 jumps to Rabu 06:00 (2*1440 + 360)
 const user={coins:0,fruit:0,rounds:0,cool:{}}
 const nop=()=>{}
 const handle=stories({user,save:nop,show:nop,btn:nop,msg:nop,world:()=>({go:nop}),dlg:{close:nop},refresh:nop})
 handle('skip0')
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
 assert.match(title,/Senin/)
 assert.match(body,/Jam buka toko/)
 assert.match(body,/Kafe/)
 assert.ok(!title.includes('·'))
 assert.ok(!body.includes('·'))
 const pubDir=path.resolve('public')
 for(const f of fs.readdirSync(pubDir)){
  if(!/\.(js|css|html)$/.test(f))continue
  const text=fs.readFileSync(path.join(pubDir,f),'utf8')
  assert.ok(!text.includes('·'),'Masih ada titik ngambang di public/'+f)
 }
})

test('Butik tutup, peringatan misi dan jam bersama kembali ke jam pribadi saat menunggu',async()=>{
 const {syncClock,isShopOpen,minute}=await import('./public/stories.js')
 at(480)
 let html='',dest
 const user={quests:{0:{start:360,done:false}},cool:{}}
 const handle=stories({user,show:(t,b)=>html=b,btn:id=>id,world:()=>({go:i=>dest=i}),dlg:{close(){}},msg:()=>{}})
 handle('wait1')
 assert.match(html,/Mochi/)
 handle('shopWait4')
 assert.match(html,/09:00/)
 assert.doesNotMatch(html,/hangus/)
 handle('shopSkip4')
 assert.equal(dest,4)
 assert.ok(isShopOpen(4))
 syncClock(480000)
 handle('confirmVillage')
 assert.equal(minute(),480)
 handle('shopSkip4')
 assert.equal(values.get('clockMode'),'personal')
 assert.equal(minute(),540)
})

test('Ajakan Cimol dan Oyen membuka aktivitas toko, obrolan tidak mengubah misi',()=>{
 for(const [i,t,shop] of [[2,960,3],[1,1440+720,4]]){
  at(t)
  const user={cool:{},rounds:0},started=[],nop=()=>{}
  let body
  const handle=stories({user,save:nop,show:(_,html)=>body=html,btn:a=>a,msg:nop,dlg:{close:nop},refresh:nop,onTask:k=>started.push(k),onPlayBoba:()=>assert.fail('Remi terbuka')})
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
