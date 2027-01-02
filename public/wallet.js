import {reconcileTournament} from './tournament-rewards.js'

// Unacknowledged earnings travel with an offline profile until the CAS succeeds.
export function credit(user,kind,amount,key,details){
 user.coins+=amount
 if(!user.registered||!amount)return
 const id=key||Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
 ;(user._credits??=[]).push([kind,amount,String(id),details])
}

export const prices={
 outfits:[0,65,110,150,210,175,240,320,125],decor:[0,180,230,175,300,400],
 skins:[0,110,170,260,360,0,0,0,0],walls:[0,70,95,120,150],
 floors:[0,75,100,130,165],rugs:[0,65,90,125,160]
}

// Preserve paid inventory and apply only unacknowledged activity to a newer balance.
export function reconcile(local,cloud){
 const merged={...local,_rev:cloud._rev??0,_recover:true}
 if(cloud._rev==null){
  // Old clients have no receipt history. Never add two snapshots of the same wallet.
  const ahead=(local.rounds||0)>(cloud.rounds||0)||
   (local.rounds===cloud.rounds&&(local.questsDone||0)>(cloud.questsDone||0))
  const base=ahead?local:cloud
  const result={...local,...base,_rev:0,_recover:true,_credits:[]}
  for(const key of Object.keys(prices))result[key]=[...new Set([...(cloud[key]||[]),...(local[key]||[])])]
  for(const key of ['bag','rounds','wins','matchWins','cekiCatches','jokerCloses','questsDone'])
   result[key]=Math.max(local[key]||0,cloud[key]||0)
  result.houseReward=local.houseReward||cloud.houseReward
  result.league={...base.league,paidLevel:Math.max(local.league?.paidLevel||0,cloud.league?.paidLevel||0)}
  if(local.tournament||cloud.tournament)result.tournament=reconcileTournament(local.tournament,cloud.tournament)
  return result
 }
 const seenReceipts=new Set([...(cloud._receipts||[]),...((cloud.tournament?.paidKeys||[]).map(k=>'tournament:'+k))])
 const credits=(local._credits||[]).filter(([kind,,id])=>!seenReceipts.has(kind+':'+id)&&
  !(kind==='house'&&cloud.houseReward)&&!(kind==='level'&&cloud.league?.paidLevel>=local.league?.paidLevel))
 merged._credits=credits
 merged.coins=credits.reduce((sum,x)=>sum+x[1],cloud.coins)
 for(const [k,table] of Object.entries(prices)){
  const owned=new Set(cloud[k]||[])
  for(const id of local[k]||[])if(!owned.has(id)){owned.add(id);merged.coins-=table[id]||0}
  merged[k]=[...owned]
 }
 merged.bag=Math.max(local.bag||0,cloud.bag||0)
 for(let i=(cloud.bag||0)+1;i<=merged.bag;i++)merged.coins-=[0,140,280][i]
 for(const k of ['wins','matchWins','cekiCatches','jokerCloses','rounds','questsDone'])
  merged[k]=Math.max(cloud[k]||0,local[k]||0)
 merged.rounds=Math.max(merged.rounds,(cloud.rounds||0)+credits.filter(x=>x[0]==='round').length)
 merged.questsDone=Math.max(merged.questsDone,(cloud.questsDone||0)+credits.filter(x=>x[0]==='quest').length)
 merged.houseReward=local.houseReward||cloud.houseReward
 merged.league={...local.league,paidLevel:Math.max(local.league?.paidLevel||0,cloud.league?.paidLevel||0)}
 if(local.tournament||cloud.tournament)merged.tournament=reconcileTournament(local.tournament,cloud.tournament)
 return merged
}
