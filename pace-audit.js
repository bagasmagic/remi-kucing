import {deal,bot,rank} from './public/game.js'
import assert from 'node:assert/strict'
// Same deals for every benchmark, independent of production randomness.
for(const [size,decks] of [[3,1],[3,2],[5,1],[5,2],[2,1]]){
 const turns=[],stages=[],rounds=Number(process.argv[2]||20)
 let captures=0,empty=0,first=0,sets=0,points=0
 for(let r=0;r<rounds;r++){
  const s=deal(Array.from({length:size},(_,i)=>({name:'P'+i})),decks)
  let seed=400+r
  const d=Array.from({length:52*decks},(_,i)=>i)
  for(let i=d.length-1;i>0;i--){
   seed=(1664525*seed+1013904223)>>>0
   const k=seed%(i+1);[d[k],d[i]]=[d[i],d[k]]
  }
  s.pile=d.splice(d.findIndex(x=>rank(x)!==1),1);s.j=rank(s.pile[0])
  s.players.forEach(p=>p.hand=d.splice(0,7));s.deck=d
  let t=0,k=0
  while(s.phase!=='end'){
   if(s.phase==='draw')t++
   if(s.phase==='ceki')sets++
   bot(s);assert.ok(++k<1200)
  }
  turns.push(t/size);stages.push(k/t)
  if(t<=size*3)first++
  if(s.note==='Dek habis')empty++
  if(s.players.some(p=>p.caught))captures++
  points+=Math.max(...s.players.map(p=>p.score))
 }
 const avg=a=>+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(2)
 console.log({size,decks,rounds,turns:avg(turns),actions:avg(stages),empty,captures,first,sets,points:points/rounds})
}