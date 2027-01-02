// Only authenticated seats in completed human matches count.
export function results(room){
 const g=room.game
 if(!g?.progressKey||g.phase!=='end'||room.scored===g.progressKey)return []
 const seats=(room.players||room.members.map(m=>m.token)).map(t=>room.members.find(m=>m.token===t))
 if(seats.length!==g.players.length||seats.some(m=>!m?.account)||new Set(seats.map(m=>m.account)).size!==seats.length)return []
 return seats.map((m,i)=>({id:m.account,name:m.accountName,round:g.progressKey,wins:Number(g.winner===i),matchWins:Number(g.champ===i)}))
}
export function top(rows){
 const totals=new Map()
 for(const x of rows){
  const p=totals.get(x.id)||{name:x.name,wins:0,matchWins:0}
  p.wins+=x.wins;p.matchWins+=x.matchWins;totals.set(x.id,p)
 }
 return [...totals.values()].sort((a,b)=>b.matchWins-a.matchWins||b.wins-a.wins||a.name.localeCompare(b.name)).slice(0,10)
}
