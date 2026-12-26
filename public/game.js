export const rank=c=>c%13+1, suit=c=>Math.floor(c%52/13), value=c=>rank(c)==1?15:rank(c)>=11?10:5
export const label=c=>'A23456789TJQK'[c%13].replace('T','10')+'♣♦♥♠'[suit(c)]
const sum=a=>a.reduce((x,y)=>x+y,0), hasRun=p=>p.groups.some(g=>g.run)
export function meld(ids,j,wild,decks=1,closing=false){
 const real=ids.filter(c=>rank(c)!==j), ws=ids.filter(c=>rank(c)===j)
 if(ids.length<3||real.length<2||ws.length>1||ws.length&&!wild||new Set(ids).size!==ids.length)return
 const first=real[0], r=rank(first)
 const sameRank=ids.length<=4&&real.every(c=>rank(c)===r)
 const repeated=new Set(real.map(c=>c%52)).size!==real.length
 if(repeated&&!(decks===2&&sameRank&&(ids.length===4||closing&&ids.length===3&&!ws.length)))return
 if(sameRank){
  if(r===1&&ws.length)return
  const faces=[...real]
  if(ws.length)faces.push([0,13,26,39].find(x=>!real.some(c=>suit(c)===x/13))+r-1)
  return {ids:[...real,...ws],faces,run:false}
 }
 if(real.some(c=>rank(c)===1||suit(c)!==suit(first)))return
 const court=rank(first)>=11
 if(real.some(c=>(rank(c)>=11)!==court))return
 const minR=court?11:2, maxR=court?13:10
 const start=Math.min(...real.map(rank)),end=Math.max(...real.map(rank))
 if(end-start>=ids.length||ids.length>maxR-minR+1)return
 const low=Math.max(minR,Math.min(start,maxR-ids.length+1))
 const faces=ids.map((_,i)=>13*suit(first)+low+i-1)
 return {faces,ids:faces.map(f=>real.find(c=>c%52===f)??ws[0]),run:true}
}
export function meldLabel(g,j){
 return g.faces.map((f,k)=>label(f)+(rank(g.ids[k])===j?' (Joker)':'')).join(' ')
}
function* choose(a,k,i=0,b=[]){
 if(!k){yield b;return}
 for(let n=i;n<=a.length-k;n++)yield* choose(a,k-1,n+1,[...b,a[n]])
}
function* candidates(h,n,j,required){
 if(h.length<=11){yield* choose(h,n);return}
 const uniq=[...new Map([...h, ...h.filter(x=>x===required)].map(c=>[c%52,c])).values()]
 const wild=uniq.filter(c=>rank(c)===j).sort((a,b)=>Number(b===required)-Number(a===required)).slice(0,1)
 for(let r=1;r<=13&&n<=4;r++)if(r!==j)yield* choose([...(n===4?h:uniq).filter(c=>rank(c)===r),...(r===1?[]:wild)],n)
 for(let t=0;t<4;t++){
  for(let r=2;r+n<=11;r++){
   const cards=uniq.filter(c=>suit(c)===t&&rank(c)>=r&&rank(c)<r+n&&rank(c)!==j)
   yield* choose([...cards,...wild],n)
  }
  if(n===3){
   const cards=uniq.filter(c=>suit(c)===t&&rank(c)>=11&&rank(c)<=13&&rank(c)!==j)
   yield* choose([...cards,...wild],n)
  }
 }
}
// A legal set is not necessarily a legal opening. A discard also needs
// two adjacent cards that were already in this player's hand.
function canOpen(m,original){
 return m.run&&(!original||m.ids.some((c,i)=>i>0&&original.includes(c)&&original.includes(m.ids[i-1])))
}
export const openingHint='Turunkan Seri tanpa Joker dulu. Tris boleh setelahnya.'
function options(p,j,required,original,closingCard){
 const out=[],h=p.hand,opened=hasRun(p)
 for(let n=3;n<=Math.min(h.length,9);n++){
  for(const ids of candidates(h,n,j,required)){
   if(required!=null&&!ids.includes(required))continue
   const m=meld(ids,j,opened,p.decks,ids.includes(closingCard))
   if(!m||(!opened&&!canOpen(m,required==null?null:original)))continue
   out.push({m,used:ids})
  }
 }
 return out.sort((a,b)=>Number(b.m.run)-Number(a.m.run)||b.used.length-a.used.length)
}
function apply(p,o){
 return {...p,groups:[...p.groups,o.m],hand:p.hand.filter(c=>!o.used.includes(c))}
}
// Evaluate the exact physical cards selected by the user, even when the
// bot's candidate generator collapses equivalent copies in a large hand.
export function manualOption(p,j,ids){
 const opened=hasRun(p)
 const m=meld(ids,j,opened,p.decks)
 if(m&&(opened||m.run))return {m,used:ids}
}
export function takePlan(p,j,extra,picks=null){
 if(!extra.length)return
 const start={...p,hand:[...p.hand,...extra]}
 if(picks!=null){
  if(!Array.isArray(picks)||new Set(picks).size!==picks.length||!picks.every(x=>p.hand.includes(x)))return
  const target=extra[0],used=[...picks,target],wild=hasRun(p)
  if(start.hand.length-used.length<2)return
  const m=meld(used,j,wild,p.decks)
  if(m){
   const ok=wild||canOpen(m,picks)
   if(ok)return apply(start,{m,used})
  }
  return
 }
 // Cards above the target join the hand only after the target is justified.
 const opts=options({...p,hand:[...p.hand,extra[0]]},j,extra[0],p.hand)
  .filter(o=>start.hand.length-o.used.length>=2)
 if(!opts.length)return
 return apply(start,opts[0])
}
export function plan(p,j,extra=[],win=false,deckDraw=false,trace=null,minKeep=2){
 if(win&&p.hand.length<2)return
 const start={...p,hand:[...p.hand,...extra]}
 let best, budget=win&&start.hand.length<=8?Infinity:250
 const seen=new Set()
 function search(q,first,opening){
  if(--budget<0)return
  if(!first||!extra.length){
   if(q.hand.length>=(win?1:minKeep)&&(!win||q.hand.length===1&&hasRun(q)&&!q.hand.includes(extra[0]))){
    if(!best||q.hand.length<best.hand.length||win&&closingBonus(q.hand[0],j)>closingBonus(best.hand[0],j)){
     best=q
     if(trace)trace.first=opening
    }
   }
  }
  if(!win&&q.hand.length<=minKeep||q.hand.length<=1||win&&best&&closingBonus(best.hand[0],j)===250)return
  const key=JSON.stringify([q.hand,q.groups.map(g=>g.ids)])
  if(seen.has(key))return
  seen.add(key)
  // A complete run already in hand can be laid before taking the discard.
  const openFirst=win&&first&&!deckDraw&&!hasRun(p)
  const choices=options(q,j,first&&!deckDraw&&!openFirst?extra[0]:null,deckDraw?null:p.hand,win?extra[0]:undefined)
  // Prefer complete melds over extending the newly opened run with a Joker.
  if(win)choices.sort((a,b)=>b.used.length-a.used.length)
  for(const o of choices){
   if(openFirst&&o.used.includes(extra[0])&&!canOpen(o.m,p.hand))continue
   if(budget<0||win&&best&&closingBonus(best.hand[0],j)===250)break
   // options() checks the current groups, so a natural run completed by
   // the incoming card unlocks Joker use for subsequent groups only.
   if(o.used.length<q.hand.length)search(apply(q,o),false,opening||o)
  }
 }
 search(start,true)
 return best
}
// Only public cards and the player's own hand are known. Do not inspect
// opponents' hands or deck order to determine a wait.
// Enumerate hypothetical faces, not actual hidden cards. A stock draw can
// complete a gap even when the very same discard cannot open a first run.
export function* winningFaces(p,s){
 if(p.bust||p.hand.length<2||p.hand.length>7||(!hasRun(p)&&p.hand.length<3))return
 const seen=new Uint8Array(52)
 for(const c of [...p.hand,...s.pile])seen[c%52]++
 for(const other of s.players)for(const g of other.groups)for(const c of g.ids)seen[c%52]++
 for(let i=0;i<52;i++){
  if(seen[i]>=s.decks)continue
  if(plan(p,s.j,[104+i],true,true))yield i
 }
}
export function capturePlan(p,j,card,picks=[]){
 if(!p.set||rank(card)===j)return
 const q=plan(p,j,[card],true)
 if(!q||!picks.length)return q
 const ids=q.groups.find(g=>g.ids.includes(card))?.ids||[]
 if(new Set(picks).size===picks.length&&picks.every(x=>p.hand.includes(x)&&ids.includes(x))&&
    ids.filter(x=>p.hand.includes(x)).length===picks.length)return q
}
export function waiting(p,s){
 return !winningFaces(p,s).next().done
}
function privateWaits(p,s){
 const result=[]
 let joker=false
 for(const card of winningFaces(p,s)){
  const wild=rank(card)===s.j
  if(wild&&joker)continue
  if(wild)joker=true
  const catchable=!wild&&!!plan(p,s.j,[104+card],true)
  result.push({card:wild?'Joker':label(card),catchable})
 }
 return result
}
export const wouldBust=count=>count-1>7
export const TURN_MS=75000
export const botDelay=(phase,tempo='normal')=>{
 const delay=phase==='draw'?2200:phase==='ceki'?2400:2600
 return Math.round(delay*({slow:1.55,normal:1,fast:.55}[tempo]||1))
}
export function expireTurn(s,now=Date.now()){
 if(!s||s.phase==='end'||!s.deadline||now<s.deadline)return false
 const seat=s.turn
 // Each lay removes at least one card, even after a deep scoop.
 for(let n=0;n<52*s.decks+3&&s.turn===seat&&s.phase!=='end';n++)bot(s,true)
 if(s.phase!=='end')s.note='Waktu habis · '+s.note
 return true
}
export function deal(players,decks=1,round=1){
 if(![1,2].includes(decks)||players.length<2||players.length>5)throw Error('Meja tidak valid')
 const deck=Array.from({length:52*decks},(_,i)=>i)
 for(let i=deck.length-1;i;i--){
  const k=crypto.getRandomValues(new Uint32Array(1))[0]%(i+1)
  ;[deck[i],deck[k]]=[deck[k],deck[i]]
 }
 // Deal before choosing a non-Ace indicator. Skipping Aces before dealing
 // would leave the skipped cards at the front for the first seat.
 const seats=players.map(({name,avatar,outfit=0,score=0,bot=false})=>({name,avatar,outfit,score,bot,decks,turns:0,hand:[],groups:[],fine:0}))
 for(let pass=0;pass<7;pass++)for(const seat of seats)seat.hand.push(deck.pop())
 const open=deck.splice(deck.findLastIndex(c=>rank(c)!==1),1)[0]
 return {deadline:Date.now()+TURN_MS,players:seats,deck,pile:[open],j:rank(open),round,decks,turn:(round-1)%players.length,phase:'draw',note:'Ronde dimulai'}
}
function deckClose(s){
 if(s.phase!=='discard'||s.drawn==null||!s.wasSet||s.took)return
 const p=s.players[s.turn]
 if(!p.hand.includes(s.drawn))return
 return plan({...p,hand:p.hand.filter(c=>c!==s.drawn)},s.j,[s.drawn],true,true)
}
export function view(s,i){
 const p=s.players[i]
 const waits=s.phase!=='end'&&(p.set||s.phase==='ceki'&&s.turn===i)?privateWaits(p,s):[]
 return {...s,revealedCover:s.phase==='end'?s.closed:undefined,closeCard:i===s.turn?deckClose(s)?.hand[0]:undefined,offer:s.phase==='draw'&&s.offer?.to===i?s.offer:undefined,me:i,waits,myCover:s.winner===i?s.closed:undefined,deck:s.deck.length,drawn:i===s.turn?s.drawn:undefined,closed:undefined,players:s.players.map((p,k)=>({...p,hand:k===i||s.phase==='end'?p.hand:p.hand.length}))}
}
export function spectatorView(s){
 return {...s,revealedCover:s.phase==='end'?s.closed:undefined,me:-1,waits:[],deck:s.deck.length,closed:undefined,drawn:undefined,offer:undefined,players:s.players.map(p=>({...p,hand:s.phase==='end'?p.hand:p.hand.length}))}
}
export function closingBonus(c,j){
 if(c==null)return 0
 const r=rank(c)
 return r===j?250:r===1?150:r>=11?100:50
}
export const leftoverValue=(c,j)=>rank(c)===j?25:value(c)
function finish(s,w,reason){
 s.phase='end';delete s.drawn;delete s.took;delete s.wasSet;s.note=reason;s.winner=w
 for(const p of s.players){
  const total=sum(p.groups.flatMap(g=>g.faces.map(value)))
  p.plus=hasRun(p)?total:0
  p.minus=total-p.plus+sum(p.hand.map(c=>leftoverValue(c,s.j)))
  p.bonus=p===s.players[w]?closingBonus(s.closed,s.j):0
  p.delta=p.plus+p.bonus-p.minus-p.fine;p.score=Math.max(0,p.score+p.delta)
 }
 const top=Math.max(...s.players.map(p=>p.score))
 if(top>=500&&s.players.filter(p=>p.score===top).length===1)s.champ=s.players.findIndex(p=>p.score===top)
}
function close(s,i,q,winningCard,victim){
 s.winningCard=winningCard;q.set=false
 s.closed=q.hand.pop()
 if(victim!=null)s.catchReveal={from:victim,hand:[...s.players[i].hand],cover:s.closed}
 s.players[i]=q
 if(victim!=null){const v=s.players[victim];v.fine+=closingBonus(s.closed,s.j);v.caught=true}
 finish(s,i,q.name+(victim==null?' tutup dari dek':' menangkap '+s.players[victim].name))
}
function afterDiscard(s,i,c){
 const p=s.players[i]
 if(s.deck.length&&waiting(p,s)){
  if(s.wasSet&&!s.laidAfterDraw&&c===s.drawn)p.set=true
  else{
   s.phase='ceki';delete s.drawn;delete s.took;delete s.wasSet
   return
  }
 }
 advance(s)
}
function advance(s){
 const live=s.players.filter(p=>!p.bust)
 if(live.length===1)return finish(s,s.players.indexOf(live[0]),live[0].name+' bertahan')
 if(!s.deck.length&&!s.offer)return finish(s,null,'Dek habis')
 do{s.turn=(s.turn+1)%s.players.length}while(s.players[s.turn].bust)
 s.deadline=Date.now()+TURN_MS;s.phase='draw';delete s.drawn;delete s.took;delete s.wasSet
}
export function step(s,i,a,c){
 const phase=s.phase
 perform(s,i,a,c)
 if(phase==='draw'&&a!=='manual')s.players[i].turns=(s.players[i].turns||0)+1
 if(phase==='ceki'&&s.players[i].set){
  for(const [seat,p] of s.players.entries())if(seat!==i)p.firstRivalCeki??=p.turns||0
 }
 // The latest discard is still available to the next seat, even if it is the last copy.
 if(s.phase!=='end'&&['take','manual','lay','discard'].includes(a)){
  for(const other of s.players)if(other.set&&other!==s.players[s.offer?.to]&&!waiting(other,s))other.set=false
 }
}
function perform(s,i,a,c){
 if(s.turn!==i||s.phase==='end')throw Error('Di luar giliran')
 const p=s.players[i],ps=s.players
 p.decks??=s.decks
 if(s.phase==='ceki'){
  if(a!=='ceki')throw Error('Tekan Ceki untuk mengumumkan Set')
  if(!waiting(p,s)){p.set=false;advance(s);return}
  p.set=true;s.note=p.name+' bilang Ceki!'
  advance(s);return
 }
  if(a==='manual'){
   if(!Array.isArray(c)||new Set(c).size!==c.length||!c.every(x=>p.hand.includes(x))||p.hand.length-c.length<(s.phase==='draw'?1:2))throw Error(s.phase==='draw'?'Sisakan kartu untuk dibuang':'Sisakan dua kartu sebelum buang')
   const o=manualOption(p,s.j,c)
   if(!o){
    if(!hasRun(p)&&c.some(x=>rank(x)===s.j))throw Error('Seri pertama tidak boleh memakai Joker')
    if(!hasRun(p))throw Error(openingHint)
    throw Error('Kombinasi belum sah')
   }
   if(s.phase==='draw'&&!o.m.run)throw Error('Sebelum ambil, pilih Seri')
   const laid=apply(p,o)
   if(s.offer&&!plan(laid,s.j,[s.offer.card],true))delete s.offer
   if(s.wasSet)s.laidAfterDraw=true
   ps[i]=laid;s.note=p.name+(o.m.run?' turun Seri ':' turun Tris ')+meldLabel(o.m,s.j);return
  }
 if(s.phase==='draw'){
  if(a==='draw'){
   delete s.offer
   if(!s.deck.length)return finish(s,null,'Dek habis')
   const x=s.deck.pop()
   delete s.laidAfterDraw
   delete s.took;s.wasSet=!!p.set;p.set=false;p.hand.push(x);s.drawn=x;s.phase='discard';s.note=p.name+' ambil dek';return
  }
  if(a==='take'){
   const card=typeof c==='object'&&c!==null?c.card:c
   const picks=typeof c==='object'&&c!==null&&Array.isArray(c.picks)?c.picks:null
   const k=s.pile.indexOf(card)
   if(k<0)throw Error('Kartu tidak ada di sampah')
   if(k<=s.pile.findLastIndex(x=>rank(x)===s.j))throw Error('Sampah terkunci')
   if(s.offer?.to===i&&s.offer.card===card&&k===s.pile.length-1&&p.set){
    const result=capturePlan(p,s.j,card,picks??[])
    if(result){
     const victim=s.offer.from
     delete s.offer;s.pile.pop()
     return close(s,i,result,card,victim)
    }
   }
   if(!s.deck.length)throw Error('Dek habis')
   const extra=s.pile.slice(k)
   const q=takePlan(p,s.j,extra,picks)
   if(!q){
    if(picks&&!hasRun(p)&&picks.some(x=>rank(x)===s.j))throw Error('Seri pertama tidak boleh memakai Joker')
    throw Error('Kartu sasaran harus langsung turun')
   }
   
   delete s.offer;q.set=false;s.pile.splice(k);ps[i]=q;s.phase='discard';s.took=true;s.note=p.name+' makan '+label(card)+(extra.length>1?' · keruk '+extra.length+' kartu':'')
   return
  }
 }else{
  if(a==='close'){
   const q=deckClose(s)
   if(!q||q.hand[0]!==c)throw Error('Kartu penutup tidak sah')
   return close(s,i,q,s.drawn)
  }
  if(a==='lay'){
   const q=plan(p,s.j)
   if(!q||q.hand.length===p.hand.length)throw Error(hasRun(p)?'Belum ada kombinasi':openingHint)
   delete s.wasSet;ps[i]=q;return
  }
  if(a==='discard'&&p.hand.includes(c)&&p.hand.length>1){
   const bust=s.took&&wouldBust(p.hand.length)
   p.hand.splice(p.hand.indexOf(c),1);s.pile.push(c);p.set=false
   if(bust){
    p.bust=true
    return finish(s,null,p.name+' Ngebom · tersisa '+p.hand.length+' kartu')
   }
   s.note=p.name+' buang '+label(c)
   if(rank(c)!==s.j){
    let k=(i+1)%ps.length
    while(k!==i&&ps[k].bust)k=(k+1)%ps.length
    const t=ps[k]
    if(k!==i&&t.set){
     const q=plan(t,s.j,[c],true)
     if(q)s.offer={from:i,to:k,card:c}
    }
   }
   return afterDiscard(s,i,c)
  }
 }
 throw Error('Langkah tidak tersedia')
}
// Committed calls go through this boundary only after session, revision and
// timeout checks. Previews, bot planning and selecting cards are free.
export function commit(s,i,a,c){
 const p=s.players[i]
 const live=p&&s.turn===i&&s.phase!=='end'&&!p.bust
 const take=live&&a==='take'&&s.phase==='draw'&&s.pile.includes(c?.card)&&
  Array.isArray(c.picks)&&new Set(c.picks).size===c.picks.length&&c.picks.every(x=>p.hand.includes(x))
 const discard=live&&a==='discard'&&s.phase==='discard'&&p.hand.includes(c)
 const selfClose=live&&a==='close'&&s.phase==='discard'&&p.hand.includes(c)
 if(live&&a==='take'&&!take)throw Error('Pilih kartu sasaran dan bekal yang sah')
 try{return step(s,i,a,c)}
 catch(error){
  if(!take&&!discard&&!selfClose)throw error
  const penalty=selfClose?150:50
  p.fine+=penalty
  s.note=p.name+' salah '+(selfClose?'tutup':take?'makan':'buang')+' · −'+penalty
 }
}
// Bot strategy: keep a pair and a cover after discarding. With fewer
// cards, a draw cannot complete a new meld and leave a cover.
const botKeep=4
// Evaluate only the visible pile and this player's own cards.
export function bot(s,automatic=false){
 const i=s.turn,p=s.players[i]
 if(s.phase==='end')return
 if(s.phase==='draw'&&s.offer){
  if(automatic&&!p.bot)return step(s,i,'draw')
  return step(s,i,'take',{card:s.offer.card,picks:[]})
 }
 if(s.phase==='ceki')return step(s,i,'ceki')
 if(s.phase==='draw'){
  let choice,best=0
  for(let k=s.pile.length-1;k>=0;k--){
   const card=s.pile[k]
   if(rank(card)===s.j)break
   const q=takePlan(p,s.j,s.pile.slice(k))
   if(!q||q.hand.length<botKeep||wouldBust(q.hand.length))continue
   const gain=p.hand.length-q.hand.length
   const score=gain*10
   if(score>best){choice=card;best=score}
  }
  return choice==null?step(s,i,'draw'):step(s,i,'take',choice)
 }
 const win=deckClose(s)
 if(win)return step(s,i,'close',win.hand[0])
 const trace={}
 plan(p,s.j,[],false,false,trace,botKeep)
 if(trace.first)return step(s,i,'manual',trace.first.used)
 const h=p.hand
 let next=(i+1)%s.players.length
 while(next!==i&&s.players[next].bust)next=(next+1)%s.players.length
 const rival=s.players[next]
 const cost=c=>{
  const r=rank(c)
  const support=h.filter(x=>x!==c&&rank(x)!==s.j&&(
    rank(x)===r&&suit(x)!==suit(c)||
    r>1&&rank(x)>1&&suit(x)===suit(c)&&rank(x)!==r&&
    (r>=11)===(rank(x)>=11)&&Math.abs(rank(x)-r)<=2
  )).length
  return value(c)-(r===s.j?40:0)-support*9
 }
 step(s,i,'discard',[...h].sort((a,b)=>cost(b)-cost(a))[0])
}
