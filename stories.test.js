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
 at(1090)
 const first=windowFor(residents[3])
 assert(first.open)
 at(1490)
 assert.deepEqual(windowFor(residents[3]),first)
 assert.equal(light().dark,1)
 at(1800)
 assert(!windowFor(residents[3]).open)
 assert(windowFor(residents[0]).open)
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
 at(1940)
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
 assert.equal(routine(0,1000).inside,6)
 assert.equal(routine(0,1200).inside,1)
})
