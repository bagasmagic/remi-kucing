import test from 'node:test'
import assert from 'node:assert/strict'
import {deal,step,bot,rank,view,plan,meld,manualOption,takePlan,waiting,winningFaces,botDelay,expireTurn,value,leftoverValue,closingBonus,DEFAULT_RULES,minDecksFor,normalizeRules,wouldBust} from './public/game.js'
const fresh=(n=2,d=1)=>deal(Array.from({length:n},(_,i)=>({name:'P'+i})),d)
function check(s){
 const cards=[...s.pile,...s.deck,...s.players.flatMap(p=>[...p.hand,...p.groups.flatMap(g=>g.ids)])]
 if(s.closed!=null)cards.push(s.closed)
 assert.equal(cards.length,52*s.decks);assert.equal(new Set(cards).size,cards.length)
}
test('Semua meja dan privasi',()=>{
 for(const n of [2,3,4,5])for(const d of [1,2]){
  const s=fresh(n,d);check(s)
  assert.equal(view(s,0).players[1].hand,7);assert.equal(view(s,1).deck,52*d-7*n-1)
  assert.equal(s.j,rank(s.pile[0]));assert.notEqual(s.j,1)
  assert.throws(()=>step(s,1,'draw'));assert.throws(()=>step(s,0,'take',s.pile[0]))
 }
})
test('Seri, Joker, As dan duplikat fisik',()=>{
 assert(!meld([0,1,2],4,true))
 assert(!meld([6,3,8],4,false))
 assert.deepEqual(meld([6,3,8],4,true).faces,[6,7,8])
 assert(!meld([0,52,13],4,true))
 assert(!meld([0,13,26,39],4,true).run)
})
test('Rel dan makan tengah',()=>{
 const p={hand:[6,8,12,25],groups:[]}
 assert(!plan(p,4,[7]))
 p.hand.push(9);assert(plan(p,4,[7]))
})
test('Tutup dek dan tangkap prioritas',()=>{
 for(const draw of [true,false]){
 const s=fresh(3);s.j=4
 // Use a fixed indicator so the random pile cannot already contain the scripted discard (6).
 s.pile=[3]
 for(const p of s.players.slice(1))Object.assign(p,{set:true,hand:[4,5,25],groups:[meld([14,15,16],9,false)]})
 if(draw){s.turn=1;s.deck.push(6);step(s,1,'draw');step(s,1,'close',25)}
 else{s.phase='discard';s.players[0].hand=[6,9,10];step(s,0,'discard',6);step(s,1,'take',{card:6,picks:[]})}
 assert.equal(s.phase,'end');assert.equal(s.winner,1);assert.equal(s.players[0].fine,draw?0:100)
 }
})
test('Keruk lalu buang 8 ke 7 aman, 9 ke 8 langsung mengakhiri ronde semua pemain',()=>{
 for(const size of [2,3,5])for(const extra of [0,1]){
  const s=fresh(size);s.j=4;s.pile=[3,6,14,30,49,...(extra?[25]:[])]
  s.players[0].hand=[4,5,8,12,21,24,39]
  step(s,0,'take',{card:6,picks:[4,5]})
  const p=s.players[0]
  assert.equal(p.hand.length,8+extra)
  step(s,0,'discard',39)
  assert.equal(p.hand.length,7+extra)
  assert.equal(s.pile.at(-1),39)
  assert.equal(!!p.bust,!!extra)
  if(extra){
   assert.equal(s.phase,'end');assert.equal(s.winner,null)
   assert.ok(s.players.every(x=>Number.isFinite(x.delta)))
   assert.throws(()=>step(s,1,'draw'),/giliran/)
  }else assert.notEqual(s.phase,'end')
 }
})
test('Konservasi kartu dan urutan Seri selama 10 ronde bot',()=>{
 let s=fresh(3,2)
 for(let r=1;r<=10;r++){
  for(let k=0;k<500&&s.phase!=='end';k++){bot(s);check(s);for(const p of s.players){if(s.phase!=='end')assert.ok(p.hand.length>1);if(p.groups.length)assert.ok(p.groups[0].run)}}
  assert.equal(s.phase,'end')
  assert.equal(s.champ!=null,s.players.some(p=>Math.abs(p.score)>=s.rules.targetScore))
  s=deal(s.players,2,r+1)
 }

})
test('Ceki wajib diumumkan sendiri sebelum giliran berganti',()=>{
 const s=fresh(3);s.phase='discard';s.j=4
 Object.assign(s.players[0],{hand:[4,5,25,32],groups:[meld([14,15,16],9,false)]})
 assert.throws(()=>step(s,0,'ceki'))
 step(s,0,'discard',32)
 assert.equal(s.phase,'ceki');assert(!s.players[0].set)
 assert.throws(()=>step(s,1,'ceki'))
 step(s,0,'ceki')
 assert.equal(view(s,2).players[0].set,true);assert.equal(s.turn,1)
})
test('Pemain setelah kursi aktif berikutnya tidak bisa menyela',()=>{
 for(const skip of [false,true]){
  const s=fresh(3);s.phase='discard';s.pile=[3];s.j=rank(s.pile[0])
  // Reserve the discard and the waiting hand before assigning the rest of the deck.
  s.players[0].hand=[6,9,10,13,24,31,40,49]
  Object.assign(s.players[2],{set:true,hand:[4,5,25],groups:[meld([18,19,20,21],s.j,false)]})
  const used=new Set([...s.pile,...s.players[0].hand,...s.players[2].hand,...s.players[2].groups[0].ids])
  s.deck=Array.from({length:52},(_,i)=>i).filter(c=>!used.has(c))
  s.players[1].hand=s.deck.splice(0,7);s.players[1].bust=skip
  check(s)
  step(s,0,'discard',6)
  assert.equal(s.turn,skip?2:1)
  assert.deepEqual(s.offer,skip?{from:0,to:2,card:6}:undefined)
  if(skip)step(s,2,'take',{card:6,picks:[]})
  assert.equal(s.winner,skip?2:undefined)
  assert.equal(s.players[0].fine,skip?100:0)
  check(s)
 }
})
test('75 detik untuk seluruh giliran, bot menyelesaikan ambil, buang dan Ceki',async()=>{
 const {expireTurn,TURN_MS}=await import('./public/game.js')
 assert.equal(TURN_MS,75000)
 for(const phase of ['draw','discard','ceki']){
  const s=fresh(3)
  const until=s.deadline
  if(phase==='discard')step(s,0,'draw')
  if(phase==='ceki'){
   s.phase='ceki';s.players[0].hand=[4,5,25];s.j=4;s.pile=[3]
   const rest=Array.from({length:52},(_,i)=>i).filter(c=>![4,5,25,3].includes(c))
   s.players[1].hand=rest.splice(0,7);s.players[2].hand=rest.splice(0,7);s.deck=rest
  }
  assert.equal(s.deadline,until)
  assert.equal(expireTurn(s,until-1),false)
  s.deadline=Date.now()-1
  assert.equal(expireTurn(s),true)
  assert.equal(s.turn,1)
  assert.equal(s.phase,'draw')
  assert.equal(expireTurn(s),false)
  if(phase==='ceki')assert(s.players[0].set)
  check(s)
 }
})
test('Keruk hanya menurunkan kombinasi yang berkaitan dengan kartu sasaran',()=>{
 const s=fresh(2);s.j=13;s.pile=[12,32]
 // Hand has unrelated Seri 2C(1) 3C(2) 4C(3) plus 5H(30) 6H(31) and fillers 7S(45), JS(49).
 s.players[0].hand=[1,2,3,30,31,45,49]
 step(s,0,'take',32)
 assert.equal(s.players[0].groups.length,1)
 assert.deepEqual(s.players[0].groups[0].ids,[30,31,32])
 assert.deepEqual(s.players[0].hand,[1,2,3,45,49])
 assert.equal(s.players[0].bust,undefined)
})
test('Keruk tidak boleh menyambung seri yang sudah turun di meja',()=>{
 const s=fresh(2);s.j=13;s.pile=[12,33]
 // Existing Seri 5H(30) 6H(31) 7H(32). Hand has unrelated Seri 2C(1) 3C(2) 4C(3) + 2D(14) 9S(47).
 // Scooping 8H(33) must not extend the laid-down 5H-6H-7H.
 s.players[0].groups=[meld([30,31,32],13,false)]
 s.players[0].hand=[1,2,3,14,47]
 assert.equal(takePlan(s.players[0],13,[33]),undefined)
 assert.throws(()=>step(s,0,'take',33),/Kartu sasaran harus langsung turun/)
 assert.deepEqual(s.players[0].groups[0].ids,[30,31,32])
})
test('Keruk dengan bekal wajib pilih kartu dan larang Joker di seri pertama',()=>{
 const s=fresh(2);s.j=9;s.pile=[12,32] // Joker 9; 7H=32 on pile.
 // Player has natural 5H(30) + 6H(31) + Joker 9D(21) + unrelated 2C(1) 3C(2) 4C(3) + JS(49).
 s.players[0].hand=[1,2,3,21,30,31,49]
 // Without bekal picks, scooping for a new Seri must fail.
 assert.throws(()=>step(s,0,'take',{card:32,picks:[]}),/Kartu sasaran harus langsung turun/)
 // With Joker in bekal for first Seri, must reject with clear message.
 assert.throws(()=>step(s,0,'take',{card:32,picks:[31,21]}),/Seri pertama tidak boleh memakai Joker/)
 // With valid natural bekal [5H, 6H], only [5H, 6H, 7H] goes down; Joker 9D and 2C-3C-4C stay in hand.
 step(s,0,'take',{card:32,picks:[30,31]})
 assert.equal(s.players[0].groups.length,1)
 assert.deepEqual(s.players[0].groups[0].ids,[30,31,32])
 assert.deepEqual(s.players[0].hand,[1,2,3,21,49])
})
test('Setelah seri pertama turun, Joker dilarang jadi bekal keruk secara default (Seri & Tris), boleh bila diaktifkan',()=>{
 const s=fresh(2);s.j=9;s.pile=[12,33] // Joker 9; 8H=33 on pile.
 s.players[0].groups=[meld([1,2,3],9,false)]
 s.players[0].hand=[21,32,14,47,49] // 9D(Joker), 7H, + fillers; target 8H(33) -> 7H-8H-9D(as 9H).
 assert.throws(()=>step(s,0,'take',{card:33,picks:[21,32]}),/bekal Joker/)
 assert.equal(takePlan(s.players[0],9,[33]),undefined)
 // Tris scoop with Joker also blocked by default
 s.pile=[12,26] // A♥
 s.players[0].hand=[21,0,14,47,49] // Joker + A♣ + fillers
 assert.throws(()=>step(s,0,'take',{card:26,picks:[21,0]}),/bekal Joker/)
 // Allowed when allowJokerScoop is enabled
 const s2=deal([{name:'A'},{name:'B'}],1,1,{allowJokerScoop:true})
 s2.j=9;s2.pile=[12,33];s2.turn=0;s2.phase='draw'
 s2.players[0].groups=[meld([1,2,3],9,false)]
 s2.players[0].hand=[21,32,14,47,49]
 step(s2,0,'take',{card:33,picks:[21,32]})
 assert.equal(s2.players[0].groups.length,2)
 assert.deepEqual(s2.players[0].groups[1].faces,[32,33,34])
 // Attempting to extend existing 2C-3C-4C with 5C(4) using empty picks [] must still fail.
 s2.phase='draw';s2.pile=[12,4]
 assert.throws(()=>step(s2,0,'take',{card:4,picks:[]}),/Kartu sasaran harus langsung turun/)
 assert.deepEqual(s2.players[0].groups[0].ids,[1,2,3])
})
test('Keruk sisa lebih dari 7 boleh disusun manual sebelum buang agar tidak Ngebom',()=>{
 const s=fresh(3);s.j=13
 // Pile has KC(12 locked), 7H(32), 2C(1), 3C(2), 4C(3) -> extra has 4 cards.
 // Hand has 5H(30), 6H(31), 2D(14), 3D(15), 4D(16), 9S(47), QS(50) -> 7 cards.
 // After target meld [5H, 6H, 7H], hand has 8 cards (>7). No auto extra meld; player stays in discard phase.
 s.pile=[12,32,1,2,3]
 s.players[0].hand=[30,31,14,15,16,47,50]
 step(s,0,'take',{card:32,picks:[30,31]})
 assert.equal(s.players[0].bust,undefined)
 assert.equal(s.phase,'discard')
 assert.equal(s.players[0].groups.length,1)
 assert.deepEqual(s.players[0].groups[0].ids,[30,31,32])
 assert.equal(s.players[0].hand.length,8)
 // Player manually lays down 2C-3C-4C -> 5 cards left (<=7), discard succeeds without Ngebom.
 step(s,0,'manual',[1,2,3])
 assert.equal(s.players[0].groups.length,2)
 assert.equal(s.players[0].hand.length,5)
 step(s,0,'discard',50)
 assert.equal(s.players[0].bust,undefined)
 assert.equal(s.phase,'ceki')
 step(s,0,'ceki')
 assert.equal(s.phase,'draw')
 assert.equal(s.turn,1)
})
test('KQJ tidak boleh campur angka, As hanya dengan As (boleh Joker setelah buka Seri), 4 As bukan seri awal',()=>{
 // Number vs Court separation (clubs: 8=7, 9=8, 10=9, J=10, Q=11, K=12; Joker j=4 is card 3)
 assert(!meld([8,9,10],4,true))   // 9-10-J rejected
 assert(!meld([9,10,11],4,true))  // 10-J-Q rejected
 assert(meld([10,11,12],4,false).run) // J-Q-K valid
 assert.deepEqual(meld([10,11,3],4,true).faces,[10,11,12]) // J-Q-Joker -> J-Q-K
 assert.deepEqual(meld([8,9,3],4,true).faces,[7,8,9])     // 9-10-Joker -> 8-9-10 (never 9-10-J)
 // Ace only with Ace; Joker allowed after opening natural Seri (wild=true)
 assert(!meld([0,13,3],4,false))       // A-A-Joker rejected before opening
 assert.equal(meld([0,13,3],4,true).run,false) // A-A-Joker allowed as Tris after opening
 assert.deepEqual(meld([0,13,3],4,true).faces,[0,13,26])
 assert(!meld([0,13,26],4,false).run)  // A-A-A is Tris
 assert(!meld([0,13,26,39],4,false).run) // A-A-A-A is Tris
 // 4 Aces cannot substitute for first Seri when scooping
 const s=fresh(2);s.j=9;s.pile=[12,39] // 4th Ace = AS(39)
 s.players[0].hand=[0,13,26,14,15,47,49]
 assert.throws(()=>step(s,0,'take',{card:39,picks:[0,13,26]}),/Kartu sasaran harus langsung turun/)
})

test('Tris atau empat As tidak boleh membuka meja lewat manual, otomatis, bot, atau waktu habis',async()=>{
 const {expireTurn}=await import('./public/game.js')
 for(const opening of [[7,20,33],[0,13,26,39]]){
  const s=fresh(2);s.j=4;s.phase='discard'
  s.players[0].hand=[...opening,1,17,36,50]
  s.players[1].groups=[meld([4,5,6],4,false)]
  const before=structuredClone(s)
  assert.throws(()=>step(s,0,'manual',opening),/Seri/)
  assert.throws(()=>step(s,0,'lay'),/Seri/)
  assert.deepEqual(s,before)
  bot(s)
  assert.equal(s.players[0].groups.length,0)
  expireTurn(before,before.deadline)
  assert.equal(before.players[0].groups.length,0)
 }
})
test('Seri alami harus turun lebih dulu meskipun ada Tris di tangan yang sama',()=>{
 const s=fresh();s.phase='discard';s.j=4
 const p=s.players[0],tris=[8,21,34],seri=[4,5,6]
 p.hand=[...tris,...seri,0,12]
 assert.deepEqual(plan(p,4).groups.map(g=>g.run),[true,false])
 assert.throws(()=>step(s,0,'manual',tris),/Seri/)
 step(s,0,'manual',seri)
 step(s,0,'manual',tris)
 assert.deepEqual(s.players[0].groups.map(g=>g.run),[true,false])
})

test('Bot tidak boleh memakai kartu di atas sasaran sebagai bekal',()=>{
 const p={hand:[4,5,12,18,26,37],groups:[]}
 // 8C as target requires 7C from above, not in the original hand.
 assert.equal(takePlan(p,10,[7,6]),undefined)
 assert.equal(takePlan(p,10,[7,6],[4,5]),undefined)
 const q=takePlan(p,10,[6,7])
 assert.deepEqual(q.hand,[12,18,26,37])
 assert.deepEqual(q.groups[0].ids,[4,5,6,7])
 const s=fresh();s.j=10;s.pile=[9,7,6];s.players[0].hand=p.hand
 bot(s)
 assert.deepEqual(s.pile,[9,7])
})
test('Joker terakhir pada dua dek mengunci semua di bawahnya, termasuk Joker itu sendiri',()=>{
 const s=fresh(2,2);s.j=4;s.pile=[3,6,55,7]
 s.players[0].hand=[4,5,8,9,12,18,26]
 for(const c of [3,6,55])assert.throws(()=>step(s,0,'take',c),/terkunci/)
 step(s,0,'take',{card:7,picks:[8,9]})
 assert.deepEqual(s.pile,[3,6,55])
})
test('Ceki tidak menunggu kartu yang semua salinannya terlihat',()=>{
 const s=fresh();s.j=4
 const p=s.players[0];p.hand=[4,5,25];p.groups=[]
 s.pile=[3,6]
 assert.equal(waiting(p,s),false)
 s.decks=2;assert.equal(waiting(p,s),true)
 s.pile.push(58);assert.equal(waiting(p,s),false)
})
test('Tutup dek membutuhkan Ceki dan boleh memakai ambilan dalam Seri, penutup dibuka saat ronde selesai',()=>{
 for(const set of [false,true]){
  const s=fresh();s.j=4;s.deck=[1,6]
  Object.assign(s.players[0],{set,hand:[4,5,25]})
  step(s,0,'draw')
  if(!set){assert.equal(s.phase,'discard');continue}
  assert.equal(view(s,1).closeCard,undefined)
  assert.equal(view(s,0).closeCard,25)
  step(s,0,'close',25)
  assert.equal(s.closed,25);assert.equal(s.winningCard,6)
  assert.equal(s.players[0].hand.length,0)
  assert.equal(s.players[0].plus,15)
  assert.equal(s.players[0].minus,0)
  assert.equal(view(s,1).closed,undefined)
  assert.equal(view(s,1).revealedCover,25)
  assert.equal(s.players[1].fine,0)
 }
})
test('Lawan tutup: hitung Seri dan Tris di tangan tanpa menghitung kartu dua kali',()=>{
 for(const [hand,plus,minus,left] of [
  [[1,2,3,4,17,30,0],30,15,[0]],
  [[1,2,3,4,17,5],30,0,[]],
  [[4,17,30],0,15,[4,17,30]]
 ]){
  const s=fresh();s.j=6;s.deck=[18]
  Object.assign(s.players[0],{set:true,hand:[7,9,26],groups:[meld([40,41,42],6,false)]})
  s.players[1].hand=hand
  step(s,0,'draw');step(s,0,'close',26)
  const p=s.players[1]
  assert.equal(s.winner,0)
  assert.deepEqual([p.plus,p.minus,p.delta,p.score,p.hand],[plus,minus,plus-minus,plus-minus,left])
  assert.deepEqual([...p.hand,...p.groups.flatMap(g=>g.ids)].sort(),[...hand].sort())
 }
})
test('Joker bernilai sesuai posisi dan boleh menutup setelah Seri. Target tunggal 500',()=>{
 for(const points of [0,319,320]){
  const s=fresh();s.round=20;s.j=6;s.deck=[5]
  Object.assign(s.players[0],{set:true,score:points,hand:[7,9,26],groups:[meld([14,15,16],6,false)]})
  step(s,0,'draw');step(s,0,'close',26)
  assert.equal(s.winner,0)
  assert.equal(s.players[0].plus,30)
  assert.equal(s.players[0].score,points+180)
  assert.equal(s.champ,points>=320?0:undefined)
 }
})
test('Bot menampilkan ambil, turun dan buang bergantian dan tempo bisa dipilih',()=>{
 const s=fresh();s.j=4;s.pile=[3];s.deck=[12,6]
 s.players[0].hand=[4,5,8,24,36,39,49]
 bot(s);assert.equal(s.phase,'discard');assert.equal(s.players[0].groups.length,0)
 bot(s);assert.equal(s.phase,'discard');assert.equal(s.players[0].groups.length,1)
 bot(s);assert.equal(s.pile.length,2)
 assert.ok(botDelay('draw','slow')>botDelay('draw'))
 assert.ok(botDelay('discard')>botDelay('discard','fast'))
})
test('Waktu habis menyelesaikan semua kombinasi legal dan tepat satu buangan',()=>{
 const s=fresh();s.j=4;s.phase='discard';s.pile=[3]
 s.players[0].hand=[4,5,6,8,21,34,0,12,23,42];s.took=true
 expireTurn(s,s.deadline)
 assert.equal(s.players[0].groups.length,2)
 assert.equal(s.players[0].hand.length,3)
 assert.equal(s.pile.length,2);assert.equal(s.turn,1)
})
test('Ngebom tidak memberi kemenangan tutup dan semua kartu tetap ada',()=>{
 const s=fresh();s.phase='discard';s.took=true
 s.players[0].hand.push(s.deck.pop(),s.deck.pop())
 step(s,0,'discard',s.players[0].hand[0])
 assert.equal(s.phase,'end');assert.equal(s.winner,null);check(s)
 assert.equal(s.players[0].delta,-250)
})

test('Denda komit tidak mengenai pratinjau, aksi di luar giliran atau data rusak',async()=>{
 const {commit}=await import('./public/game.js')
 const s=fresh();s.j=4;s.pile=[3,7];const p=s.players[0]
 p.hand=[6,8,21,34,11,26,49]
 const pick={card:7,picks:[6,8]}
 assert.equal(takePlan(p,4,[7],pick.picks),undefined)
 assert.throws(()=>commit(s,1,'take',pick))
 assert.throws(()=>commit(s,0,'take',{card:7,picks:[6,6]}))
 assert.equal(p.fine,0)
 commit(s,0,'take',pick);assert.equal(p.fine,50)
 assert.deepEqual(s.pile,[3,7])
 commit(s,0,'draw')
 commit(s,0,'close',6);assert.equal(p.fine,200)
 p.hand=[6];commit(s,0,'discard',6);assert.equal(p.fine,250)
 assert.deepEqual(p.hand,[6])
})

test('Joker di tengah Seri dilaporkan sebagai angka yang diwakili',()=>{
 const s=fresh();s.j=10;s.phase='discard'
 const p=s.players[0];p.groups=[meld([1,2,3],10,false)]
 p.hand=[28,30,22,0,12]
 step(s,0,'manual',[28,30,22])
 assert.match(s.note,/3♥ 4♥ \(Joker\) 5♥/)
 assert.deepEqual(s.players[0].groups[1].ids,[28,22,30])
})

test('Makan tengah pembuka memerlukan 7, 9 dan 10 untuk mengambil 8',()=>{
 const p={hand:[6,8,9,21,36],groups:[]}
 assert.equal(takePlan(p,4,[7],[6,8]),undefined)
 assert.deepEqual(takePlan(p,4,[7],[6,8,9]).groups[0].ids,[6,7,8,9])
 p.groups=[meld([17,18,19],4,false)]
 assert.deepEqual(takePlan(p,4,[7],[6,8]).groups[1].ids,[6,7,8])
})
test('Joker yang dibuang terkunci meskipun bisa menutup tangan penerima Ceki',()=>{
 const s=fresh();s.j=6;s.phase='discard';s.pile=[18,7]
 s.players[0].hand=[5,12,0]
 Object.assign(s.players[1],{hand:[7+13,9+13,39],groups:[meld([1,2,3],6,false)],set:true})
 assert.ok(plan(s.players[1],6,[5],true,true))
 step(s,0,'discard',5)
 assert.equal(s.turn,1);assert.equal(s.phase,'draw')
 assert.throws(()=>step(s,1,'take',7),/terkunci/)
 assert.throws(()=>step(s,1,'take',5),/terkunci/)
 assert.equal(s.players[0].fine,0)
})
test('Ambilan dek boleh menjadi penutup, buangan lawan tetap harus masuk kombinasi',()=>{
 const p={hand:[4,5,6],groups:[]}
 assert.deepEqual(plan(p,9,[25],true,true).hand,[25])
 assert.equal(plan(p,9,[25],true,false),undefined)
})
test('Q sekop Joker dari dek menutup Seri 567 keriting dan empat 10 dua dek',()=>{
 const s=fresh(2,2);s.j=12;s.pile=[11];s.deck=[1,50]
 const p=s.players[0]
 p.hand=[4,5,6,22,35,74,48]
 assert.ok(waiting(p,s))
 p.set=true
 step(s,0,'draw')
 assert.equal(view(s,0).closeCard,50)
 step(s,0,'close',50)
 assert.equal(s.closed,50)
 assert.equal(s.players[0].bonus,250)
 assert.equal(s.players[0].score,285)
 assert.deepEqual(s.players[0].groups.map(g=>g.ids.length).sort(),[3,4])
})

test('Tungguan tengah hanya dari dek dan tidak bocor lewat tampilan lawan',()=>{
 const s=fresh();s.j=4;s.pile=[3];s.phase='discard'
 const p=s.players[0];p.hand=[6,8,25,12]
 step(s,0,'discard',12)
 assert.equal(s.phase,'ceki')
 assert.deepEqual(view(s,0).waits,[{card:'8♣',catchable:false}])
 assert.deepEqual(view(s,1).waits,[])
 step(s,0,'ceki')
 s.players[1].hand=[7,14,26];s.phase='discard'
 step(s,1,'discard',7)
 assert.notEqual(s.phase,'end');assert.equal(p.set,false)
})
test('Ceki tetap berlaku saat kartu dek yang meleset dibuang kembali',()=>{
 const s=fresh();s.j=4;s.pile=[3];s.deck=[7,12]
 const p=s.players[0];p.hand=[4,5,25];p.set=true
 step(s,0,'draw');step(s,0,'discard',12)
 assert.equal(p.set,true);assert.equal(s.phase,'draw');assert.equal(s.turn,1)
})
test('Jangan tampilkan Ceki jika satu kartu sisa tidak bisa disambung apa pun',()=>{
 const s=fresh();s.j=4;s.pile=[3]
 const p=s.players[0];p.hand=[25];p.groups=[meld([10,11,12],4,false)]
 assert.equal(waiting(p,s),false)
 s.phase='ceki';step(s,0,'ceki')
 assert.equal(p.set,false);assert.equal(s.turn,1)
})
test('Tutup dari dek boleh menurunkan Seri alami sebelum memakai kartu baru sebagai Tris',()=>{
 const s=fresh();s.j=4;s.pile=[3];s.deck=[1,34]
 const p=s.players[0];p.hand=[4,5,6,8,21,25]
 assert.ok(waiting(p,s))
 p.set=true;step(s,0,'draw');step(s,0,'close',25)
 assert.equal(s.winner,0);assert.equal(s.closed,25)
 assert.deepEqual(s.players[0].groups.map(g=>g.run),[true,false])
})
test('Ngebom diprioritaskan di atas tangkapan di kursi berikutnya',()=>{
 const s=fresh(3);s.j=4;s.pile=[3];s.phase='discard';s.took=true
 s.players[0].hand=[1,2,6,7,8,9,10,11,12]
 Object.assign(s.players[1],{hand:[4,5,25],set:true})
 step(s,0,'discard',6)
 assert.equal(s.phase,'end');assert.equal(s.winner,null)
 assert.equal(s.players[0].bust,true);assert.equal(s.pile.at(-1),6)
 assert.equal(s.players[0].fine,250)
})

test('Pembagian tujuh putaran mendahului penentuan Joker tanpa memindahkan As ke kursi pertama',t=>{
 // Identity shuffle keeps the original Ace at the beginning of the stock.
 for(const [n,d] of [[2,1],[3,1],[5,2]]){
  let index=52*d-1
  const draw=t.mock.method(crypto,'getRandomValues',a=>{a[0]=index--;return a})
  const s=fresh(n,d)
  draw.mock.restore()
  s.players.forEach((p,i)=>assert.deepEqual(p.hand,Array.from({length:7},(_,k)=>52*d-1-i-k*n)))
  assert.notEqual(s.j,1);check(s)
 }
})

test('Hitung kesempatan pemain hingga Ceki lawan, tanpa menghitung langkah turun atau buang',()=>{
 const s=fresh(2);s.j=4;s.pile=[3]
 s.players[0].hand=[1,14,27,40,9,35,51]
 s.players[1].hand=[4,5,25];s.deck=[8,12,10]
 step(s,0,'draw');step(s,0,'discard',10)
 step(s,1,'draw');step(s,1,'discard',12);step(s,1,'ceki')
 assert.equal(s.players[0].firstRivalCeki,1)
 assert.equal(s.players[0].turns,1)
 assert.equal(s.players[1].turns,1)
})

test('Dua dek: tiga atau empat kartu sama nilai bebas kembang, satu dek tetap berbeda dan tiap ID unik',()=>{
 assert.ok(meld([8,60,21,73],4,true,2))
 assert.ok(meld([0,52,13,65],4,true,2))
 assert.equal(meld([8,60,21,73],4,true,1),undefined)
 assert.ok(meld([8,60,21],4,true,2))
 assert.equal(meld([8,60,21],4,true,1),undefined)
 assert.equal(meld([8,8,21,73],4,true,2),undefined)
 assert.equal(meld([8,60,9,10],4,true,2),undefined)
 const s=fresh(2,2);s.j=4;s.phase='discard'
 const p=s.players[0];p.groups=[meld([4,5,6],4,false)]
 p.hand=[8,60,21,73,10,11,12,14,15,16,17,18,19]
 assert.ok(takePlan({...p,hand:p.hand.filter(c=>c!==73)},4,[73],[8,60,21]))
 step(s,0,'manual',[8,60,21,73])
 assert.deepEqual(s.players[0].groups[1].ids,[8,60,21,73])
 // Scooping 4♣ (3) using 4♣ (55) and 4♥ (29) in a 2-deck game
 const s2=fresh(2,2);s2.j=10;s2.pile=[22,3];s2.phase='draw'
 const p2=s2.players[0];p2.groups=[meld([17,18,19],10,false)]
 p2.hand=[55,29,11,12,40,41,42]
 assert.ok(takePlan(p2,10,[3],[55,29]))
 step(s2,0,'take',{card:3,picks:[55,29]})
 assert.equal(s2.players[0].groups.length,2)
 assert.deepEqual(s2.players[0].groups[1].ids,[55,29,3])
})
test('K dan Q sekembang memakai Joker pilihan di tangan panjang sebagai J',()=>{
 const s=fresh(2,2);s.phase='discard';s.j=4
 const p=s.players[0];p.groups=[meld([4,5,6],4,false)]
 p.hand=[12,11,3,16,55,64,63,14,15,17,18,19,20,21]
 step(s,0,'manual',[12,11,55])
 const g=s.players[0].groups[1]
 assert.deepEqual(g.faces,[10,11,12])
 assert.deepEqual(g.ids,[55,11,12])
 assert.ok(s.players[0].hand.includes(3))
})

test('Set setelah buang: AA K 5 belum Ceki meskipun 5 dapat disambung, AAA K dan KKK 5 siap',()=>{
 for(const [cards,ready] of [[[0,13,12,4],false],[[0,13,26,12],true],[[12,25,38,4],true]]){
  const s=fresh();s.j=9;s.pile=[8];s.phase='discard'
  Object.assign(s.players[0],{hand:[...cards,50],groups:[meld([1,2,3],9,false)]})
  step(s,0,'discard',50)
  assert.equal(s.phase==='ceki',ready)
  assert.equal(!!view(s,0).waits.length,ready)
 }
})
test('Bonus hanya untuk kartu yang benar-benar dibuang tertutup, dari dek maupun tangkapan',()=>{
 for(const [cover,bonus] of [[9,50],[12,100],[0,150],[3,250]])for(const capture of [true,false]){
  const s=fresh();s.j=4;s.pile=[3+13];s.deck=[14,6]
  Object.assign(s.players[1],{set:true,hand:[4,5,cover],groups:[meld([33,34,35],4,false)]})
  if(capture){s.players[0].hand=[6,15,16];s.phase='discard';step(s,0,'discard',6);step(s,1,'take',{card:6,picks:[]})}
  else{s.turn=1;step(s,1,'draw');step(s,1,'close',cover)}
  assert.equal(s.winner,1);assert.equal(s.closed,cover)
  const q=s.players[1]
  assert.equal(q.bonus,bonus);assert.equal(q.delta,q.plus+bonus);assert.equal(s.players[0].bonus,0)
  assert.equal(s.players[0].fine,capture?bonus:0)
  assert.equal(view(s,0).revealedCover,cover)
  assert.equal(view(s,0).myCover,undefined)
  assert.equal(view(s,1).myCover,cover)
  for(const seat of [0,1]){
   assert.deepEqual(view(s,seat).catchReveal,capture?{from:0,hand:[4,5,cover],cover}:undefined)
  }
 }
})

test('9♦ 10♦ 9♠ 9♥ Joker Q♣ J♣ Ceki selama K♣ masih tersedia',()=>{
 const s=fresh(2,2),p=s.players[0]
 s.j=5;s.pile=[4];s.phase='discard'
 p.hand=[21,22,47,34,17,11,10,0]
 s.players[1].groups=[meld([27,28,29],5,false),meld([20,46,33,7],5,true,2)]
 step(s,0,'discard',0)
 assert.equal(s.phase,'ceki')
 assert.deepEqual(view(s,0).waits,[{card:'K♣',catchable:true}])
 for(const deck of [true,false]){
  assert.equal(plan(p,5,[20+52],true,deck),undefined)
  assert.deepEqual(plan(p,5,[12],true,deck).hand,[22])
 }
 s.pile.push(12)
 assert.ok(waiting(p,s))
 s.pile.push(64)
 assert.equal(waiting(p,s),false)
})

test('Buangan terakhir menunggu aksi pemain, hanya ketukan langsung yang menangkap',()=>{
 for(const action of ['draw','take','timeout','bot']){
  const s=fresh(3);s.phase='discard';s.j=4;s.pile=[3];s.deck=[8,0]
  s.players[0].hand=[6,9,10]
  Object.assign(s.players[1],{set:true,hand:[4,5,25],groups:[meld([18,19,20],4,false)],bot:action==='bot'})
  step(s,0,'discard',6)
  assert.equal(s.turn,1);assert.equal(s.phase,'draw')
  assert.equal(s.players[0].fine,0)
  assert.equal(s.pile.at(-1),6)
  assert.equal(view(s,0).offer,undefined)
  assert.equal(view(s,2).offer,undefined)
  assert.equal(view(s,1).offer.card,6)
  assert.throws(()=>step(s,2,'take',{card:6,picks:[]}))
  if(action==='timeout')expireTurn(s,s.deadline+1)
  else if(action==='bot')bot(s)
  else step(s,1,action,{card:6,picks:[]})
  const caught=action==='take'||action==='bot'
  assert.equal(s.offer,undefined)
  assert.equal(s.players[0].fine,caught?100:0)
  assert.equal(s.winner,caught?1:undefined)
  assert.equal(s.pile.includes(6),!caught)
 }
})

test('Satu kartu bukan Ceki sekalipun kartu masuk bisa menyambung Seri di meja',()=>{
 const s=fresh();s.j=11;s.pile=[10]
 const p=s.players[0];p.groups=[meld([31,32,33],11,false)];p.hand=[25]
 assert.equal(waiting(p,s),false)
 assert.equal(plan(p,11,[34],true,true),undefined)
 assert.equal(plan(p,11,[34],true),undefined)
 s.phase='ceki';step(s,0,'ceki');assert.equal(p.set,false)
})
test('Bot menyisakan bekal sesudah buang, dari keruk, turun maupun sambungan',()=>{
 for(const phase of ['draw','discard','double','extend']){
  const s=fresh();s.j=11;s.deck=[0,26];s.pile=[10,6]
  const p=s.players[0];p.bot=true
  p.hand=phase==='double'?[4,5,6,8,21,34,0,12]:phase==='draw'?[4,5,12,18]:phase==='discard'?[4,5,6,12,18]:[34,12,18]
  if(phase==='extend')p.groups=[meld([31,32,33],11,false)]
  if(phase!=='draw')s.phase='discard'
  expireTurn(s,s.deadline)
  assert.ok(s.players[0].hand.length>=2)
  assert.equal(s.players[0].groups.length,phase==='double'?1:p.groups.length)
  if(phase==='extend')assert.equal(s.players[0].groups[0].ids.length,3)
  assert.ok(s.pile.includes(6))
 }
})

test('Kombinasi yang sudah turun di meja (Seri maupun Tris) tidak boleh ditambah kartu lagi',()=>{
 // Seri dasar 5♠(43) 6♠(44) 7♠(45) on table; Joker j=10 (10♣=9) and 8♠(46) in hand.
 const s=fresh(2);s.j=10;s.phase='discard';s.pile=[9]
 const p=s.players[0]
 p.groups=[meld([43,44,45],10,false)]
 p.hand=[9,46,14,26,38]
 assert.equal(manualOption(p,10,[9]),undefined)
 assert.equal(manualOption(p,10,[46]),undefined)
 assert.throws(()=>step(s,0,'manual',[9]))
 assert.throws(()=>step(s,0,'manual',[46]))
 assert.equal(takePlan(p,10,[46],[]),undefined)
 assert.equal(takePlan(p,10,[46],null),undefined)
 const planned=plan(p,10)
 assert.equal(planned.groups[0].ids.length,3)
 bot(s)
 assert.equal(s.players[0].groups[0].ids.length,3)

 // Laid-down Tris 8♣(7) 8♦(20) 8♥(33) on table; 8♠(46) and Joker 10♣(9) in hand.
 const t=fresh(2);t.j=10;t.phase='discard';t.pile=[9]
 const q=t.players[0]
 q.groups=[meld([43,44,45],10,false),meld([7,20,33],10,false)]
 q.hand=[46,9,14,26,38]
 assert.equal(manualOption(q,10,[46]),undefined)
 assert.equal(manualOption(q,10,[9]),undefined)
 assert.throws(()=>step(t,0,'manual',[46]))
 assert.equal(takePlan(q,10,[46],[]),undefined)
 assert.equal(takePlan(q,10,[46],null),undefined)

 // Still in hand: laying down a 4-card Seri (natural or with Joker after opening) succeeds.
 const h=fresh(2);h.j=10;h.phase='discard';h.pile=[9]
 h.players[0].hand=[43,44,45,46,14,26]
 step(h,0,'manual',[43,44,45,46])
 assert.deepEqual(h.players[0].groups[0].ids,[43,44,45,46])
 h.players[0].hand=[4,5,6,9,14,26]
 step(h,0,'manual',[4,5,6,9])
 assert.equal(h.players[0].groups[1].ids.length,4)

 // Closing/Ceki cannot win by extending an existing table group.
 const c=fresh(2);c.j=10;c.pile=[9]
 c.players[0].groups=[meld([43,44,45],10,false)]
 c.players[0].hand=[46,25]
 assert.equal(plan(c.players[0],10,[47],true,true),undefined)
 assert.equal(waiting(c.players[0],c),false)
})

test('Seri 6–9 hati turun sebelum ambil, Ceki tetap tersedia untuk menangkap 3 sekop',()=>{
 for(const picks of [[],[15,2]]){
  const s=fresh(2,2);s.j=10;s.pile=[22];s.phase='discard';s.turn=1
  Object.assign(s.players[0],{hand:[31,32,33,34,15,2,51],set:true})
  s.players[1].hand=[41,0,8,49,24,39,48,28]
  assert.ok(view(s,0).waits.some(w=>w.card==='3♠'&&w.catchable))
  step(s,1,'discard',41)
  const {deadline}=s,deck=s.deck.slice()
  step(s,0,'manual',[34,32,31,33])
  assert.equal(s.phase,'draw');assert.equal(s.turn,0);assert.equal(s.players[0].turns,0)
  assert.equal(s.deadline,deadline);assert.deepEqual(s.deck,deck)
  assert.deepEqual(s.players[0].hand,[15,2,51]);assert.equal(s.players[0].set,true)
  step(s,0,'take',{card:41,picks})
  assert.equal(s.winner,0);assert.equal(s.closed,51);assert.equal(s.players[1].fine,100)
 }
})
test('Seri tiga kartu sebelum ambil juga memungkinkan makan Tris biasa tanpa Ceki',()=>{
 const s=fresh();s.j=10;s.pile=[22,41]
 s.players[0].hand=[31,32,33,15,2,51,0]
 step(s,0,'manual',[31,32,33])
 step(s,0,'take',{card:41,picks:[15,2]})
 assert.equal(s.phase,'discard');assert.equal(s.players[0].groups.length,2)
 assert.deepEqual(s.players[0].hand,[51,0]);assert.equal(s.players[0].turns,1)
})

test('Dua dek, 3♦ 3♣ 3♣ dengan penutup K♠ setelah Seri turun manual',()=>{
 for(const early of [false,true]){
  const s=fresh(2,2);s.j=10;s.pile=[22];s.deck=[8,54]
  Object.assign(s.players[0],{hand:[31,32,33,34,15,2,51],set:true})
  if(early)step(s,0,'manual',[31,32,33,34])
  step(s,0,'draw')
  if(!early)step(s,0,'manual',[31,32,33,34])
  assert.equal(s.phase,'discard')
  assert.equal(view(s,0).closeCard,51)
  assert.equal(view(s,1).closeCard,undefined)
  assert.throws(()=>step(s,0,'close',54))
  step(s,0,'close',51)
  assert.equal(s.winner,0)
  assert.deepEqual(s.players[0].groups[1].ids,[15,2,54])
  assert.equal(s.players[0].bonus,100)
 }
})

test('6♥ 7♥ J♥ K♥ J♠ J♣ 3♥, K Joker: 5♥ atau 8♥ membuka Seri lalu JJJ+Joker',()=>{
 for(const win of [30,33])for(const source of ['deck','pile']){
  const s=fresh(2,2)
  s.phase='discard';s.j=13;s.pile=[25,0,45,11,37,23,5,43,7,41]
  s.players[0].hand=[31,32,36,38,49,10,28,95]
  step(s,0,'discard',95)
  assert.equal(s.phase,'ceki')
  assert.deepEqual(view(s,0).waits,[{card:'5♥',catchable:true},{card:'8♥',catchable:true}])
  assert.deepEqual(view(s,1).waits,[])
  assert.equal(waiting(s.players[0],{...s,pile:[...s.pile,30,82,33,85]}),false)
  step(s,0,'ceki')
  s.players[1].hand=[win,1,12];s.phase='discard'
  if(source==='pile'){
   step(s,1,'discard',win)
   assert.equal(s.phase,'draw')
   step(s,0,'take',{card:win,picks:[]})
  }else{
   step(s,1,'discard',1);s.deck=[2,win]
   step(s,0,'draw')
   assert.equal(view(s,0).closeCard,28)
   step(s,0,'close',28)
  }
  assert.equal(s.winner,0);assert.equal(s.closed,28)
  assert.equal(s.players[0].groups[0].run,true)
  assert.deepEqual(s.players[0].groups[1].ids,[36,49,10,38])
  assert.equal(s.players[0].bonus,50)
 }
})

test('Isi tangan hanya dibuka ke semua kursi sesudah ronde berakhir, termasuk Ngebom',()=>{
 for(const bust of [false,true]){
  const s=fresh(3,2)
  s.j=13;s.phase='discard';s.pile=[25]
  Object.assign(s.players[1],{hand:[26,11,15,64],groups:[meld([18,19,20],13,false)],fine:50})
  for(let i=0;i<3;i++)for(let k=0;k<3;k++)assert.equal(Array.isArray(view(s,i).players[k].hand),i===k)
  if(bust){
   s.took=true;s.players[0].hand=[2,3,4,5,6,7,8,9,10]
   step(s,0,'discard',10)
  }else{
   s.players[0].hand=[31,32,33,51];s.drawn=33;s.wasSet=true
   step(s,0,'close',51)
  }
  assert.equal(s.phase,'end')
  for(let i=0;i<3;i++){
   const result=view(s,i)
   assert.deepEqual(result.players.map(q=>q.hand),s.players.map(q=>q.hand))
   assert.equal(result.players[1].plus,15)
   assert.equal(result.players[1].minus,55)
   assert.equal(result.players[1].delta,-90)
  }
 }
})

test('Skoring: angka 2-10=5, J/Q/K=10, As=15, Joker sisa=-25, bonus tutup 50/100/150/250',()=>{
 // Ranks 2..10 (indices 1..9) are all worth 5 pts
 for(let c=1;c<=9;c++){
  assert.equal(value(c),5)
  assert.equal(leftoverValue(c,13),5)
  assert.equal(closingBonus(c,13),50)
 }
 // J, Q, K (indices 10..12) are worth 10 pts
 for(let c=10;c<=12;c++){
  assert.equal(value(c),10)
  assert.equal(leftoverValue(c,4),10)
  assert.equal(closingBonus(c,4),100)
 }
 // Ace (index 0) is worth 15 pts
 assert.equal(value(0),15)
 assert.equal(leftoverValue(0,4),15)
 assert.equal(closingBonus(0,4),150)
 // Leftover Joker (rank === j) is -25 pts; closing with Joker gives +250
 assert.equal(leftoverValue(3,4),25)
 assert.equal(leftoverValue(12,13),25)
 assert.equal(closingBonus(3,4),250)
})

test('Ceki dengan Joker pada As: J♣(Joker) A♠ A♦ A♥ 3♦ 4♦ 3♥ menunggu 2♦ atau 5♦',()=>{
 const s=fresh(2,2);s.j=11;s.pile=[36] // J♥ locked indicator
 const p=s.players[0]
 p.hand=[10,39,13,26,15,16,28] // J♣(Joker), A♠, A♦, A♥, 3♦, 4♦, 3♥
 assert.equal(waiting(p,s),true)
 s.phase='ceki'
 const waits=view(s,0).waits.map(w=>w.card)
 assert.ok(waits.includes('2♦'))
 assert.ok(waits.includes('5♦'))
 // Drawing 5♦(17) closes cleanly with 3♥(28): Seri 3♦-4♦-5♦ + 4-of-a-kind A♠-A♦-A♥-J♣(Joker)
 p.set=true;s.deck=[1,17];s.phase='draw';s.turn=0
 step(s,0,'draw')
 assert.equal(view(s,0).closeCard,28)
 step(s,0,'close',28)
 assert.equal(s.winner,0)
 assert.equal(s.closed,28)
 assert.equal(s.players[0].groups[0].run,true)
 assert.equal(s.players[0].groups[1].run,false)
 assert.equal(s.players[0].groups[1].ids.length,4)
})

test('Kapasitas diperluas: 6-8 pemain, 3-4 dek, konservasi kartu, dan winningFaces tanpa bentrok ID',()=>{
 assert.equal(minDecksFor(6),1)
 assert.equal(minDecksFor(7),2)
 assert.equal(minDecksFor(8),2)
 assert.throws(()=>deal(Array.from({length:8},(_,i)=>({name:'P'+i})),1),/Meja tidak valid/)
 for(const [n,d] of [[6,2],[6,3],[7,3],[8,4]]){
  const s=deal(Array.from({length:n},(_,i)=>({name:'P'+i})),d)
  check(s)
  assert.equal(s.players.length,n)
  assert.equal(s.decks,d)
  assert.equal(s.deck.length,52*d-7*n-1)
 }
 // 4 decks: 4-of-a-kind with repeated physical copies allowed
 assert.ok(meld([0,52,104,156],4,false,4))
 // winningFaces with 3 decks (physical IDs up to 155) must not collide with synthetic wait IDs
 const s3=deal(Array.from({length:3},(_,i)=>({name:'P'+i})),3)
 s3.j=10;s3.pile=[22]
 s3.players[0].groups=[meld([31,32,33],10,false,3)]
 s3.players[0].hand=[105,106,51] // 2♣, 3♣ (3rd deck), K♠ -> wait 4♣ (rank 3)
 const faces3=[...winningFaces(s3.players[0],s3)]
 assert.ok(faces3.includes(3))
 assert.ok(faces3.includes(0)===false)
 // 4 decks: physical IDs up to 207
 const s4=deal(Array.from({length:4},(_,i)=>({name:'P'+i})),4)
 s4.j=10;s4.pile=[22]
 s4.players[0].groups=[meld([31,32,33],10,false,4)]
 s4.players[0].hand=[157,158,51] // 2♣, 3♣ (4th deck), K♠ -> wait 4♣ (3)
 const faces4=[...winningFaces(s4.players[0],s4)]
 assert.ok(faces4.includes(3))
})

test('Aturan custom: keruk sebelum Seri, buka Tris dulu, Joker seri awal, dan matikan Ngebom',()=>{
 // allowScoopBeforeRun: 'none' blocks scooping until player has opened
 const strictRules=normalizeRules({allowScoopBeforeRun:'none'})
 const s1=deal([{name:'A'},{name:'B'}],1,1,strictRules)
 s1.j=4;s1.pile=[3,6,14]
 s1.players[0].hand=[4,5,12,21,24,39,0]
 assert.equal(takePlan(s1.players[0],4,[6,14],[4,5],strictRules),undefined)
 assert.throws(()=>step(s1,0,'take',{card:6,picks:[4,5]}),/Seri turun dulu/)
 // Once player has a Seri down, scooping works again
 s1.players[0].groups=[meld([31,32,33],4,false)]
 assert.ok(takePlan(s1.players[0],4,[6,14],[4,5],strictRules))

 // allowScoopBeforeRun: 'any' + allowTrisFirst: true allows scooping Tris & middle-eat before Seri
 const freeRules=normalizeRules({allowScoopBeforeRun:'any',allowTrisFirst:true,noRunForfeit:false})
 const s2=deal([{name:'A'},{name:'B'}],1,1,freeRules)
 s2.j=4;s2.pile=[3,7]
 s2.players[0].hand=[20,33,12,21,24,39,0] // 8♦ 8♥ + discard 8♣
 assert.ok(takePlan(s2.players[0],4,[7],[20,33],freeRules))
 step(s2,0,'take',{card:7,picks:[20,33]})
 assert.equal(s2.players[0].groups.length,1)
 assert.equal(s2.players[0].groups[0].run,false)
 // Middle-eat opening allowed under 'any'
 assert.ok(takePlan({hand:[6,8,12,25],groups:[],decks:1},4,[7],[6,8],freeRules))

 // allowJokerFirstRun: true allows Joker in first opening meld
 const jokerRules=normalizeRules({allowJokerFirstRun:true})
 const s3=deal([{name:'A'},{name:'B'}],1,1,jokerRules)
 s3.j=4;s3.phase='discard';s3.pile=[3]
 s3.players[0].hand=[4,3,6,12,21,24,39,0] // 5♣ + Joker(4♣) + 7♣
 assert.ok(manualOption(s3.players[0],4,[4,3,6],jokerRules))
 step(s3,0,'manual',[4,3,6])
 assert.equal(s3.players[0].groups.length,1)

 // allowBust: false disables Ngebom even when holding >7 cards after scoop+discard
 const noBustRules=normalizeRules({allowBust:false})
 assert.equal(wouldBust(10,noBustRules),false)
 assert.equal(wouldBust(10,DEFAULT_RULES),true)
 const s4=deal([{name:'A'},{name:'B'}],1,1,noBustRules)
 s4.j=4;s4.pile=[3,6,14,30,49,25]
 s4.players[0].hand=[4,5,8,12,21,24,39]
 step(s4,0,'take',{card:6,picks:[4,5]})
 assert.equal(s4.players[0].hand.length,9)
 step(s4,0,'discard',39)
 assert.notEqual(s4.phase,'end')
 assert.equal(!!s4.players[0].bust,false)
})

test('Skoring custom: nilai kartu, penalti Joker, bonus tutup, tanpa forfeit Tris, skor minus, target poin',()=>{
 const r=normalizeRules({
  valNumber:10,valCourt:20,valAce:30,jokerPenalty:50,
  bonusNumber:100,bonusCourt:200,bonusAce:300,bonusJoker:500,
  noRunForfeit:false,allowNegativeScore:true,targetScore:250
 })
 assert.equal(value(2,r),10)
 assert.equal(value(10,r),20)
 assert.equal(value(0,r),30)
 assert.equal(leftoverValue(3,4,r),50)
 assert.equal(closingBonus(2,4,r),100)
 assert.equal(closingBonus(10,4,r),200)
 assert.equal(closingBonus(0,4,r),300)
 assert.equal(closingBonus(3,4,r),500)

 // Close round with custom rules & check scoring (P0 wins, P1 has only Tris + leftover Joker -> positive Tris + negative score allowed)
 const s=deal([{name:'A'},{name:'B'}],1,1,r)
 s.j=4;s.pile=[3];s.deck=[1,6];s.turn=0;s.phase='draw'
 s.players[0].set=true;s.players[0].hand=[4,5,2];s.players[0].groups=[meld([17,18,19],4,false)]
 s.players[1].hand=[3,12];s.players[1].groups=[meld([7,20,33],4,false)] // Tris 8 = 3*10 = 30+, leftover Joker(50) + K(20) = 70-
 step(s,0,'draw')
 step(s,0,'close',2)
 assert.equal(s.phase,'end')
 assert.equal(s.players[0].plus,60)
 assert.equal(s.players[0].bonus,100)
 assert.equal(s.players[0].score,160)
 // P1 keeps Tris as plus (30) minus leftover (70) = -40 (negative allowed)
 assert.equal(s.players[1].plus,30)
 assert.equal(s.players[1].minus,70)
 assert.equal(s.players[1].delta,-40)
 assert.equal(s.players[1].score,-40)
 // Winner reaches 250 target check if score starts at 150
 const s2=deal([{name:'A',score:150},{name:'B',score:0}],1,1,r)
 s2.j=4;s2.pile=[3];s2.deck=[1,6];s2.turn=0;s2.phase='draw'
 s2.players[0].set=true;s2.players[0].hand=[4,5,2];s2.players[0].groups=[meld([17,18,19],4,false)]
 step(s2,0,'draw');step(s2,0,'close',2)
 assert.equal(s2.champ,0)
})

test('Bot mensimulasikan turunan lanjutan setelah keruk dalam agar aman dari Ngebom',()=>{
 const s=deal([{name:'Bot',bot:true},{name:'P1'}],1,1)
 s.j=4;s.pile=[3,4,15,28,41,0] // target 4(5♣) -> scoops 5 cards total
 s.players[0].hand=[5,6,2,19,25,39,12] // 6♣ 7♣ 3♣ 7♦ K♦ A♠ K♣
 // First bot step: deep scoop 4(5♣), temporarily holding 9 cards (would bust without follow-up meld)
 bot(s)
 assert.equal(s.phase,'discard')
 assert.equal(s.took,true)
 assert.equal(s.players[0].hand.length,9)
 assert.equal(s.players[0].groups.length,1)
 assert.equal(s.players[0].groups[0].run,true)
 // Second bot step: lays follow-up 4-of-a-kind 3♣ 3♦ 3♥ 3♠, dropping hand to 5 cards
 bot(s)
 assert.equal(s.phase,'discard')
 assert.equal(s.players[0].groups.length,2)
 assert.equal(s.players[0].hand.length,5)
 // Third bot step: discards safely without Ngebom
 bot(s)
 assert.notEqual(s.phase,'end')
 assert.equal(!!s.players[0].bust,false)
 assert.equal(s.players[0].hand.length,4)
})

test('Ceki dua dek: 9♣ 9♣ 9♠ + 3♠ 5♠ 6♠ + 3♥ menunggu 4♠ dan tutup dengan 3♥',()=>{
 // clubs: 9=8 (copy2=60); hearts: 3=28; spades: 3=41, 4=42, 5=43, 6=44, 9=47; Joker j=10 (T)
 const s=deal([{name:'A'},{name:'B'}],2,1)
 s.j=10;s.pile=[22];s.deck=[1,42]
 s.players[0].hand=[8,60,47,28,41,43,44]
 s.players[0].groups=[]
 assert.equal(waiting(s.players[0],s),true)
 const faces=[...winningFaces(s.players[0],s)]
 assert.ok(faces.includes(42))
 // Mark Ceki, draw 4♠ (42), close with 3♥ (28)
 s.players[0].set=true;s.phase='draw';s.turn=0
 step(s,0,'draw')
 assert.equal(view(s,0).closeCard,28)
 step(s,0,'close',28)
 assert.equal(s.phase,'end')
 assert.equal(s.winner,0)
})

test('Aturan custom 4 As pembuka dan limit skor panjang (1500/3000)',()=>{
 assert.equal(normalizeRules({targetScore:1500}).targetScore,1500)
 assert.equal(normalizeRules({targetScore:3000}).targetScore,3000)
 const r4=normalizeRules({allowFourAcesOpen:true,noRunForfeit:true})
 // 4 Aces valid to open manually
 const s1=deal([{name:'A'},{name:'B'}],1,1,r4)
 s1.j=4;s1.phase='discard';s1.pile=[3]
 s1.players[0].hand=[0,13,26,39,7,20,33,12]
 assert.ok(manualOption(s1.players[0],4,[0,13,26,39],r4))
 assert.equal(manualOption(s1.players[0],4,[0,13,26],r4),undefined)
 step(s1,0,'manual',[0,13,26,39])
 assert.equal(s1.players[0].groups.length,1)
 // 3 Aces still rejected even before opening
 assert.throws(()=>step(deal([{name:'A'},{name:'B'}],1,1,r4),0,'manual',[0,13,26]))
 // 4 Aces via scooping works when allowFourAcesOpen is true
 const s2=deal([{name:'A'},{name:'B'}],1,1,r4)
 s2.j=4;s2.pile=[3,39]
 s2.players[0].hand=[0,13,26,12,21,24,19]
 assert.ok(takePlan(s2.players[0],4,[39],[0,13,26],r4))
 step(s2,0,'take',{card:39,picks:[0,13,26]})
 assert.equal(s2.players[0].groups.length,1)
 // Under default rules (allowFourAcesOpen: false), 4 Aces still cannot open
 const s3=deal([{name:'A'},{name:'B'}],1,1)
 s3.j=4;s3.phase='discard';s3.pile=[3]
 s3.players[0].hand=[0,13,26,39,7,20,33,12]
 assert.equal(manualOption(s3.players[0],4,[0,13,26,39]),undefined)
 assert.throws(()=>step(s3,0,'manual',[0,13,26,39]),/Seri/)
 // Under allowFourAcesOpen, 4 Aces preserves Tris points under noRunForfeit at end of round
 const s4=deal([{name:'A'},{name:'B'}],1,1,r4)
 s4.j=4;s4.pile=[3];s4.deck=[];s4.turn=0;s4.phase='discard'
 s4.players[0].groups=[meld([0,13,26,39],4,false),meld([7,20,33],4,false)]
 s4.players[0].hand=[12,25]
 step(s4,0,'discard',25)
 assert.equal(s4.phase,'end')
 assert.equal(s4.players[0].plus,4*15+3*5)
})

test('Skor minus default terbawa ke ronde berikutnya',()=>{
 assert.equal(DEFAULT_RULES.allowNegativeScore,true)
 const s=deal([{name:'A'},{name:'B'}],1,1)
 s.j=4;s.pile=[3];s.deck=[];s.turn=0;s.phase='discard'
 s.players[0].hand=[12,25] // K♣ (10), K♦ (10) -> discard K♦, leftover K♣ = -10
 s.players[1].hand=[3,0]   // Joker (25), A♠ (15) -> -40
 step(s,0,'discard',25)
 assert.equal(s.phase,'end')
 assert.equal(s.players[0].score,-10)
 assert.equal(s.players[1].score,-40)
 // Carry negative score into round 2
 const s2=deal(s.players,1,2)
 s2.j=4;s2.pile=[3];s2.deck=[1,6];s2.turn=0;s2.phase='draw'
 s2.players[0].set=true;s2.players[0].hand=[4,5,2];s2.players[0].groups=[meld([17,18,19],4,false)]
 step(s2,0,'draw');step(s2,0,'close',2)
 assert.equal(s2.players[0].plus,30)
 assert.equal(s2.players[0].bonus,50)
 assert.equal(s2.players[0].score,-10+80)
})

test('Proyeksi poin Kartumu mengenali Tris siap dengan Joker di tangan (7 7 Joker + 8 -> sisa -5)',()=>{
 // spades: 7=45, 8=46, 9=47, 10=48(Joker j=10); diamonds: 7=19, 8=20; clubs: 7=6
 const p={groups:[meld([45,46,47],10,false)],hand:[48,19,6,20],decks:2}
 const proj=plan(p,10,[],false,false,null,1,DEFAULT_RULES)
 assert.ok(proj)
 assert.equal(proj.groups.length,2)
 assert.equal(proj.hand.length,1)
 assert.equal(leftoverValue(proj.hand[0],10,DEFAULT_RULES),5) // only 1 number card left -> -5
 // Also confirm pure Tris projection without Seri alternative (replace 8♦ with 3♦=15)
 const projTris=plan({...p,hand:[48,19,6,15]},10,[],false,false,null,1,DEFAULT_RULES)
 assert.equal(projTris.groups.length,2)
 assert.deepEqual(projTris.hand,[15])
 assert.equal(leftoverValue(projTris.hand[0],10,DEFAULT_RULES),5)
})
test('Empat As pembuka bisa dikeruk dengan dua As di tangan dan dua di sampah',()=>{
 const r=normalizeRules({allowFourAcesOpen:true})
 const s=deal([{name:'A'},{name:'B'}],1,1,r)
 s.j=4;s.pile=[3,26,8,0]
 const p=s.players[0],pair=[13,39]
 p.hand=[...pair,9,10]
 const extra=s.pile.slice(1)
 for(const picks of [pair,null]){
  assert.equal(takePlan(p,4,extra,picks),undefined)
  assert.equal(takePlan(p,4,extra,picks,{...r,allowScoopBeforeRun:'none'}),undefined)
  assert.equal(takePlan(p,4,[26,8],picks,r),undefined)
  assert.equal(takePlan({...p,hand:[...pair,9]},4,[26,0],picks,r),undefined)
  assert.deepEqual(takePlan(p,4,extra,picks,r).groups[0].ids,[13,39,26,0])
 }
 assert.equal(takePlan(p,4,extra,[13],r),undefined)
 step(s,0,'take',{card:26,picks:pair})
 assert.deepEqual(s.players[0].hand,[9,10,8])
 assert.deepEqual(s.pile,[3])
 assert.equal(s.phase,'discard')
})
test('Keruk AS mengikutkan AS keempat dari buntut',()=>{
 const p={hand:[0,13,9,10],groups:[meld([1,2,3],13,false)]}
 for(const picks of [[0,13],null]){
  const q=takePlan(p,13,[26,8,39],picks)
  assert.deepEqual(q.groups.at(-1).ids,[0,13,26,39])
  assert.deepEqual(q.hand,[9,10,8])
 }
})
test('Keruk Seri menyambung buntut acak tanpa memecah Tris',()=>{
 const p={hand:[3,4,10,11],groups:[]}
 for(const [tail,ids] of [
  [[6,5],[2,3,4,5,6]],
  [[6,5,18,31],[2,3,4]],
  [[6,5,19,32],[2,3,4,5]],
  [[6,18],[2,3,4]]
 ]){
  const q=takePlan(p,13,[2,...tail],[3,4])
  assert.deepEqual(q.groups[0].ids,ids)
  assert.deepEqual(q.hand,[10,11,...tail.filter(c=>!ids.includes(c))])
 }
})
test('Keruk Seri menjaga Tris dari gabungan tangan dan buntut',()=>{
 for(const picks of [[3,4],null]){
  for(const [hand,tail] of [[[18,31],[6,5]],[[18],[5,6,31]]]){
   const p={hand:[3,4,10,11,...hand],groups:[]}
   const q=takePlan(p,13,[2,...tail],picks)
   assert.deepEqual(q.groups[0].ids,[2,3,4])
   assert.deepEqual(q.hand,[10,11,...hand,...tail])
   assert.ok(manualOption(q,13,[5,18,31]))
  }
 }
})
test('Keruk bisa menyambung Seri jika tiga kartu senilai masih tersisa',()=>{
 const p={hand:[3,4,18,31,44],groups:[]}
 const q=takePlan(p,13,[2,5],[3,4])
 assert.deepEqual(q.groups[0].ids,[2,3,4,5])
 assert.deepEqual(q.hand,[18,31,44])
})

test('Keruk langsung menyambung Seri dan menyisakan Tris untuk dimainkan sendiri',()=>{
 const s=fresh();s.j=13;s.pile=[12,2,5,6]
 s.players[0].hand=[3,4,18,31,44,10,11]
 step(s,0,'take',{card:2,picks:[3,4]})
 const q=s.players[0]
 assert.deepEqual(q.groups.map(g=>g.ids),[[2,3,4,5,6]])
 assert.deepEqual(q.hand,[18,31,44,10,11])
 assert.deepEqual(s.pile,[12])
 assert.ok(manualOption(q,13,[18,31,44]))
})
test('Keruk menjaga Tris di kedua ujung Seri',()=>{
 const p={hand:[4,5,15,28,19,32,11],groups:[]}
 assert.deepEqual(takePlan(p,13,[3,2,6],[4,5]).groups[0].ids,[3,4,5])
})

test('Batas pertandingan mengikuti target dan total setelah ronde',()=>{
 function end(scores,targetScore,allowNegativeScore=true){
  const s=deal(scores.map((score,i)=>({name:'P'+i,score})),1,2,{targetScore,allowNegativeScore})
  s.deck=[];s.phase='draw';s.turn=0
  for(const p of s.players)p.hand=[]
  s.players[0].fine=10
  step(s,0,'draw')
  assert.equal(s.phase,'end')
  return s.champ
 }
 for(const t of [250,300,500,750,1000,1500,2000,3000,1235]){
  assert.equal(end([10-t,0],t),1)
  assert.equal(end([5-t,20,30],t),2)
  assert.equal(end([15-t,t-5],t),undefined)
  assert.equal(end([10-t,0],t,false),undefined)
  assert.equal(end([0,t],t),1)
  assert.equal(end([10-t,20,20],t),-1)
 }
})

test('Hasil pertandingan memisahkan juara dari pemenang ronde dan mencantumkan semua yang kalah',async()=>{
 const {matchResult}=await import('./public/table.js')
 const s={rules:{targetScore:750},champ:1,winner:0,players:[
  {name:'A',score:-750},{name:'B',score:180},{name:'C',score:-805},{name:'D',score:-745}
 ]}
 const html=matchResult(s,String)
 assert.ok(html.includes('Menang — B (180)'))
 assert.ok(html.includes('Kalah</b> — A (-750)'))
 assert.ok(html.includes('A (-750), C (-805)'))
 assert.ok(!html.includes('D (-745)'))
 s.players[3].score=180
 s.champ=-1
 assert.ok(matchResult(s,String).includes('Seri — B (180), D (180)'))
})

test('Ceki Milo: 4 sekop dan Joker hanya bisa menerima 3 atau 5 sekop dari dek',()=>{
 const s=fresh(),p=s.players[0]
 s.j=2;s.pile=[];s.phase='ceki'
 p.groups=[meld([18,19,20],2,false)]
 p.hand=[42,1,14,51,49,12];p.set=true
 for(const c of [41,43]){
  assert.equal(plan(p,2,[c],true,false),undefined)
  assert.ok(plan(p,2,[c],true,true))
  assert.ok(view(s,0).waits.some(w=>w.card===rank(c)+"♠"&&!w.catchable))
 }
 p.hand=[42,43,14,51,49,12]
 assert.ok(plan(p,2,[41],true,false))
})
