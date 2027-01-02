import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {DEFAULT_RULES,RULE_PRESETS,normalizeRules,deal,manualOption,takePlan,winningFaces,waiting,wouldBust,view,step} from './public/game.js'
globalThis.Image=class{set src(_){}}
const {items,bagTiers,bagCap,bagUsed,bagSpaceFor,CATNIP_STACK,placedDecor}=await import('./public/market.js')

const cases={
 standar:[500,'seri',false,25],santai:[300,'any',true,25],
 ketat:[500,'none',false,50],panjang:[1500,'seri',false,25],cepat:[250,'seri',false,25]
}
for(const [key,{rules}] of Object.entries(RULE_PRESETS))test('Preset '+key+' konsisten saat buka, keruk dan hitung skor',()=>{
 const [target,scoop,free,penalty]=cases[key]
 assert.deepEqual(normalizeRules(rules),rules)
 assert.equal(rules.targetScore,target)
 assert.equal(rules.allowScoopBeforeRun,scoop)
 const p={hand:[1,2,14,27,10,11,8],groups:[],decks:2}
 assert.equal(!!manualOption(p,9,[1,14,27],rules),free)
 assert.equal(!!manualOption(p,9,[1,2,8],rules),free)
 assert.equal(!!takePlan(p,9,[3],[1,2],rules),scoop!=='none')
 assert.equal(!!takePlan(p,9,[40],[1,14],rules),free)
 const s=deal([{name:'A'},{name:'B'}],2,1,rules)
 s.phase='discard';s.deck=[];s.j=9;s.players[0].hand=[8,2]
 s.players[0].groups=[{ids:[1,14,27],faces:[1,14,27],run:false}]
 step(s,0,'discard',2)
 assert.equal(s.phase,'end')
 assert.equal(s.players[0].score,(free?15:-15)-penalty)
})

test('Tungguan delapan kartu mengikuti batas meja, bukan jumlah pembagian awal',()=>{
 const s=deal([{name:'A'},{name:'B'}],2)
 const p=s.players[0]
 p.hand=[1,2,3,4,5,10,23,0];s.j=9;s.pile=[8]
 assert.equal(waiting(p,s),false)
 for(const rules of [{maxHand:8},{allowBust:false}]){
  s.rules={...DEFAULT_RULES,...rules}
  assert.ok([...winningFaces(p,s)].includes(36))
  assert.equal(wouldBust(9,s.rules),false)
  p.set=true
  assert.ok(view(s,0).waits.length)
  assert.deepEqual(view(s,1).waits,[])
 }
})

test('UI memakai ilustrasi khusus dan lambang kartu teks',()=>{
 const targets=[
  ...readdirSync('public').filter(f=>/\.(js|css|html)$/.test(f)).map(f=>'public/'+f),
  'server.js','worker.js'
 ]
 for(const file of targets){
  const src=readFileSync(file,'utf8').replace(/[♠♣♥♦]/gu,'')
  assert.doesNotMatch(src.match(/[\p{Extended_Pictographic}\uFE0F\u20E3\p{Regional_Indicator}]/gu)?.join('')||'',/./u,file)
 }
})

test('Service Worker menyimpan semua aset runtime di public',()=>{
 const sw=readFileSync('public/sw.js','utf8')
 const match=sw.match(/addAll\(\[([^\]]+)\]/)
 assert.ok(match,'Daftar cache addAll tidak ditemukan')
 const cached=new Set([...match[1].matchAll(/'([^']+)'/g)].map(m=>m[1]))
 const core=readdirSync('public').filter(f=>/\.(js|css|svg|woff2)$/.test(f)&&f!=='sw.js'&&f!=='kampung.svg')
 const missing=core.filter(f=>!cached.has('/'+f))
 assert.deepEqual(missing,[],'Aset inti belum masuk cache sw.js: '+missing.join(', '))
 assert.match(sw,/\\\.\(webp\|png\)\$/,'Aset gambar harus di-cache on-demand di sw.js')
})

test('Tas membatasi kapasitas dan harga perabot serta kartu dinaikkan',()=>{
 assert.deepEqual(bagTiers.map(t=>t[2]),[6,12,20])
 assert.equal(CATNIP_STACK,5)
 assert.equal(bagCap({bag:0}),6)
 assert.equal(bagCap({bag:1}),12)
 assert.equal(bagCap({bag:2}),20)
 const u={bag:0,fruit:0,bagItems:[],decor:[1,3],hiddenDecor:[3],outfits:[0,2],skins:[0,1],walls:[0,2],floors:[0],rugs:[0,3]}
 assert.equal(bagUsed(u),0)
 assert.ok(bagUsed(u)<bagCap(u))
 u.fruit=5
 assert.equal(bagUsed(u),1)
 u.fruit=6
 assert.equal(bagUsed(u),2)
 u.fruit=30
 assert.equal(bagUsed(u),6)
 assert.equal(bagSpaceFor(u,'catnip'),0)
 const mixed={bag:0,fruit:5,bagItems:[{id:'big1',name:'Kotak Besar',qty:1,stackable:false},{id:'big2',name:'Guci',qty:1,stackable:false}]}
 assert.equal(bagUsed(mixed),3)
 assert.equal(bagSpaceFor(mixed,'big',1),3)
 assert.deepEqual(placedDecor(u),[1])
 assert.deepEqual(u.decor,[1,3])
 assert.deepEqual(items.decor.slice(1).map(x=>x[1]),[180,230,175,300,400])
 assert.deepEqual(items.skin.map(x=>x[1]),[0,110,170,260,360,0,0,0,0])
 assert.equal(items.outfit.length,9)
 assert.ok(items.outfit[5]&&items.outfit[6]&&items.outfit[7])
})
