import {prices} from './public/wallet.js'
import {validateTournamentCredit} from './public/tournament-rewards.js'
const limits={work:32,fish:480,catnip:800,house:60,quest:150,level:350,round:137,tournament:160}
export function settle(old,p,raw){
 // A legacy device may have earned coins before receipts existed.
 if(raw._recover&&old._rev==null){
  p._ledger=[['legacy',p.coins,'import']]
  return p
 }
 const invalid=()=>{throw Error('Transaksi tidak cocok. Progres tetap ada di perangkat.')}
 let balance=old.coins??25
 const log=[]
 const seen=new Set([...(old._receipts||[]),...((old.tournament?.paidKeys||[]).map(k=>'tournament:'+k))])
 for(const entry of raw._credits||[]){
  if(!Array.isArray(entry))invalid()
  const [kind,n,id,data]=entry
  if(!Object.hasOwn(limits,kind)||!Number.isSafeInteger(n)||n<1||n>limits[kind]||typeof id!=='string'||!id||id.length>100)invalid()
  const key=kind+':'+id
  if(seen.has(key))invalid()
  if(kind==='tournament'&&!validateTournamentCredit(n,data))invalid()
  if(kind==='catnip'&&(!Number.isInteger(data)||n!==data*8))invalid()
  if(kind==='fish'&&(!Array.isArray(data)||data.length>12||n!==data.reduce((sum,i)=>sum+[9,14,20,28,40][i],0)))invalid()
  if(kind==='work'){
   if(!Array.isArray(data))invalid()
   const [i,total]=data,base={0:15,3:22,4:18,5:20,7:18}[i],target=i===0||i===7?3:6
   if(!Number.isInteger(i)||!Number.isFinite(total)||total<=0||n!==Math.ceil(base*Math.min(total,target)/target)+Math.min(10,Math.max(0,total-target)*2))invalid()
  }
  if(kind==='quest'&&![19,25,26,28,30,35,38,40,42,44,45,48,50,55,75].includes(n))invalid()
  if(kind==='round'&&(n<12||(n-12)%5!==0))invalid()
  if(kind==='house'&&(old.houseReward||!p.houseReward||p.decor.length<3||n!==60))invalid()
  if(kind==='round'&&!(p.rounds>old.rounds))invalid()
  if(kind==='quest'&&!(p.questsDone>old.questsDone))invalid()
  if(kind==='level'){
   const from=old.league?.paidLevel||0,to=p.league.paidLevel
   const allowed=[0,0,0,0,20,30,40,60,80,120].slice(from,to).reduce((s,v)=>s+v,0)
   if(to<=from||n>allowed)invalid()
  }
  seen.add(key);balance+=n;log.push(entry)
 }
 for(const [k,table] of Object.entries(prices)){
  const before=new Set(old[k]||[]),after=new Set(p[k]||[])
  for(const i of before)if(!after.has(i))invalid()
  for(const i of after)if(!before.has(i)){
   if(!Number.isInteger(i)||table[i]==null)invalid()
   balance-=table[i];log.push([k,-table[i],i])
  }
 }
 if(p.bag<(old.bag||0))invalid()
 for(let i=(old.bag||0)+1;i<=p.bag;i++){balance-=[0,140,280][i];log.push(['bag',-[0,140,280][i],i])}
 if(balance!==p.coins||balance<0)invalid()
 if((raw._credits||[]).filter(x=>x[0]==='round').length>p.rounds-old.rounds)invalid()
 if((raw._credits||[]).filter(x=>x[0]==='quest').length>p.questsDone-old.questsDone)invalid()
 p._receipts=[...seen].slice(-128)
 p._ledger=[...(old._ledger||[]),...log].slice(-32)
 return p
}
