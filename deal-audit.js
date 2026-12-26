import {deal,rank} from './public/game.js'
const samples=Number(process.argv[2]||10000)
for(const decks of [1,2]){
 const chairs=Array.from({length:5},(_,i)=>({name:i?'Bot '+i:'Pemain',bot:i!==0}))
 const stats=chairs.map(()=>({runs:0,jokers:0,aces:0}))
 for(let r=0;r<samples;r++){
  const game=deal(chairs,decks,r+1)
  game.players.forEach(({hand},i)=>{
   const natural=new Set(hand.filter(c=>rank(c)!==game.j).map(c=>c%52))
   if([...natural].some(c=>(rank(c)>=2&&rank(c)<=8||rank(c)===11)&&natural.has(c+1)&&natural.has(c+2)))stats[i].runs++
   stats[i].aces+=hand.filter(c=>rank(c)===1).length
   stats[i].jokers+=hand.filter(c=>rank(c)===game.j).length
  })
 }
 console.log({samples,decks,stats})
}
