import {bot,deal,rank} from './public/game.js'
import assert from 'node:assert/strict'
const games=Number(process.argv[2]||100),size=Number(process.argv[3]||3),decks=Number(process.argv[4]||2)
const rotate=process.argv.includes('--rotate')
const stats={ceki:[],close:[],gap:[],mine:[],end:[],empty:[]}
for(let r=0;r<games;r++){
 const s=deal(Array.from({length:size},(_,i)=>({name:'P'+i,bot:i!==0})),decks,rotate?1+r%size:1)
 let seed=7429+r
 const d=Array.from({length:52*decks},(_,i)=>i)
 for(let i=d.length-1;i>0;i--){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  const k=Math.floor(seed/4294967296*(i+1));[d[k],d[i]]=[d[i],d[k]]
 }
 s.players.forEach(p=>p.hand=[])
 for(let k=0;k<7;k++)for(const p of s.players)p.hand.push(d.pop())
 s.pile=d.splice(d.findLastIndex(x=>rank(x)!==1),1);s.j=rank(s.pile[0]);s.deck=d
 let t=0,called=false,n=0
 while(s.phase!=='end'){
  if(!s.turn&&s.phase==='draw')t++
  const i=s.turn
  bot(s)
  if(!called&&i&&s.players[i].set){stats.ceki.push(t);called=true}
  assert.ok(++n<1000)
 }
 assert.equal(s.players[0].turns,t)
 assert.equal(s.players[0].firstRivalCeki,called?stats.ceki.at(-1):undefined)
 stats.end.push(t)
 if(s.winner!=null&&s.winner!==0){
  assert.ok(called)
  stats.gap.push(t-stats.ceki.at(-1))
 }
 stats[s.winner==null?'empty':s.winner?'close':'mine'].push(t)
}
console.log({games,size,decks,rotate})
for(const [key,a] of Object.entries(stats)){
 a.sort((a,b)=>a-b)
 if(!a.length){console.log(key,0);continue}
 console.log(key,a.length,'mean',+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(2),'median',a[Math.floor(a.length/2)],'<=3',a.filter(x=>x<=3).length,'<=5',a.filter(x=>x<=5).length)
}
