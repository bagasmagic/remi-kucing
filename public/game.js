import {rivals} from './rivals.js'
﻿export const DEFAULT_RULES={
 allowScoopBeforeRun:'seri',
 allowTrisFirst:false,
 allowFourAcesOpen:false,
 allowJokerFirstRun:false,
 allowJokerScoop:false,
 allowBust:true,
 maxHand:7,
 targetScore:500,
 valNumber:5,
 valCourt:10,
 valAce:15,
 jokerPenalty:25,
 bonusNumber:50,
 bonusCourt:100,
 bonusAce:150,
 bonusJoker:250,
 allowNegativeScore:true,
 noRunForfeit:true
}

export const RULE_PRESETS={
 standar:{label:'Standar Remi Ceki',rules:{...DEFAULT_RULES}},
 santai:{label:'Kampung Santai (Bebas Keruk)',rules:{...DEFAULT_RULES,allowScoopBeforeRun:'any',allowTrisFirst:true,allowJokerFirstRun:true,noRunForfeit:false,targetScore:300}},
 ketat:{label:'Kampung Ketat (Wajib Seri Dulu)',rules:{...DEFAULT_RULES,allowScoopBeforeRun:'none',allowNegativeScore:true,jokerPenalty:50,targetScore:500}},
 panjang:{label:'Permainan Panjang (1500 Poin)',rules:{...DEFAULT_RULES,targetScore:1500}},
 cepat:{label:'Ronde Cepat (250 Poin)',rules:{...DEFAULT_RULES,targetScore:250}}
}

const clampInt=(v,min,max,def)=>{
 const n=Number(v)
 if(!Number.isFinite(n))return def
 return Math.max(min,Math.min(max,Math.round(n)))
}

export function normalizeRules(raw){
 const r=raw&&typeof raw==='object'?raw:{}
 const scoop=['seri','any','none'].includes(r.allowScoopBeforeRun)?r.allowScoopBeforeRun:DEFAULT_RULES.allowScoopBeforeRun
 return {
  allowScoopBeforeRun:scoop,
  allowTrisFirst:typeof r.allowTrisFirst==='boolean'?r.allowTrisFirst:DEFAULT_RULES.allowTrisFirst,
  allowFourAcesOpen:typeof r.allowFourAcesOpen==='boolean'?r.allowFourAcesOpen:DEFAULT_RULES.allowFourAcesOpen,
  allowJokerFirstRun:typeof r.allowJokerFirstRun==='boolean'?r.allowJokerFirstRun:DEFAULT_RULES.allowJokerFirstRun,
  allowJokerScoop:typeof r.allowJokerScoop==='boolean'?r.allowJokerScoop:DEFAULT_RULES.allowJokerScoop,
  allowBust:typeof r.allowBust==='boolean'?r.allowBust:DEFAULT_RULES.allowBust,
  maxHand:clampInt(r.maxHand,7,15,DEFAULT_RULES.maxHand),
  targetScore:clampInt(r.targetScore,100,5000,DEFAULT_RULES.targetScore),
  valNumber:clampInt(r.valNumber,1,50,DEFAULT_RULES.valNumber),
  valCourt:clampInt(r.valCourt,1,50,DEFAULT_RULES.valCourt),
  valAce:clampInt(r.valAce,1,100,DEFAULT_RULES.valAce),
  jokerPenalty:clampInt(r.jokerPenalty,0,100,DEFAULT_RULES.jokerPenalty),
  bonusNumber:clampInt(r.bonusNumber,0,500,DEFAULT_RULES.bonusNumber),
  bonusCourt:clampInt(r.bonusCourt,0,500,DEFAULT_RULES.bonusCourt),
  bonusAce:clampInt(r.bonusAce,0,500,DEFAULT_RULES.bonusAce),
  bonusJoker:clampInt(r.bonusJoker,0,1000,DEFAULT_RULES.bonusJoker),
  allowNegativeScore:typeof r.allowNegativeScore==='boolean'?r.allowNegativeScore:DEFAULT_RULES.allowNegativeScore,
  noRunForfeit:typeof r.noRunForfeit==='boolean'?r.noRunForfeit:DEFAULT_RULES.noRunForfeit
 }
}

export function minDecksFor(players){
 for(let d=1;d<=4;d++)if(52*d-7*players-1>=6)return d
 return 4
}

export function rulesSummary(rules){
 const r=normalizeRules(rules)
 return 'Target '+r.targetScore+(r.allowTrisFirst?', Boleh Tris Dulu':'')+(r.allowFourAcesOpen?', 4 As Pembuka':'')+(r.allowJokerFirstRun?', Boleh Joker Awal':'')+(r.allowJokerScoop?', Keruk Joker':'')+(!r.allowNegativeScore?', Skor Min 0':'')
}

export const rank=c=>c%13+1, suit=c=>Math.floor(c%52/13)
export const value=(c,rules=DEFAULT_RULES)=>rank(c)==1?rules.valAce:rank(c)>=11?rules.valCourt:rules.valNumber
export const label=c=>'A23456789TJQK'[c%13].replace('T','10')+'♣♦♥♠'[suit(c)]
const sum=a=>a.reduce((x,y)=>x+y,0), hasRun=p=>p.groups.some(g=>g.run)
const isFourAces=g=>!!g&&!g.run&&g.ids.length===4&&g.faces.every(c=>rank(c)===1)
const isBaseMeld=(g,rules=DEFAULT_RULES)=>!!g&&(g.run||(rules.allowFourAcesOpen&&isFourAces(g)))
const hasBase=(p,rules=DEFAULT_RULES)=>p.groups.some(g=>isBaseMeld(g,rules))
const isOpened=(p,rules=DEFAULT_RULES)=>rules.allowTrisFirst?p.groups.length>0:hasBase(p,rules)
const canUseWild=(p,rules=DEFAULT_RULES)=>rules.allowJokerFirstRun||isOpened(p,rules)

export function meld(ids,j,wild,decks=1,closing=false){
 const real=ids.filter(c=>rank(c)!==j), ws=ids.filter(c=>rank(c)===j)
 if(ids.length<3||real.length<2||ws.length>1||ws.length&&!wild||new Set(ids).size!==ids.length)return
 const first=real[0], r=rank(first)
 const sameRank=ids.length<=4&&real.every(c=>rank(c)===r)
 const repeated=new Set(real.map(c=>c%52)).size!==real.length
 if(repeated&&!(decks>=2&&sameRank))return
 if(sameRank){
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
 for(let r=1;r<=13&&n<=4;r++)if(r!==j)yield* choose([...h.filter(c=>rank(c)===r),...wild],n)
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
// two adjacent cards that were already in this player's hand under default rules.
function canOpen(m,original,rules=DEFAULT_RULES){
 if(original!=null){
  if(rules.allowScoopBeforeRun==='none')return false
  if(rules.allowScoopBeforeRun==='any')return true
  if(rules.allowTrisFirst&&!m.run)return true
  if(rules.allowFourAcesOpen&&isFourAces(m))return true
  return m.run&&m.ids.some((c,i)=>i>0&&original.includes(c)&&original.includes(m.ids[i-1]))
 }
 return rules.allowTrisFirst?true:isBaseMeld(m,rules)
}
export const openingHint='Turunkan Seri tanpa Joker dulu. Tris boleh setelahnya.'
function options(p,j,required,original,closingCard,rules=DEFAULT_RULES){
 const out=[],h=p.hand,opened=isOpened(p,rules),wild=canUseWild(p,rules)&&(required==null||closingCard!=null||rules.allowJokerScoop)
 for(let n=3;n<=Math.min(h.length,9);n++){
  for(const ids of candidates(h,n,j,required)){
   if(required!=null&&!ids.includes(required))continue
   const m=meld(ids,j,wild,p.decks,closingCard!=null)
   if(!m||(!opened&&!canOpen(m,required==null?null:original,rules)))continue
   out.push({m,used:ids})
  }
 }
 return out.sort((a,b)=>Number(isBaseMeld(b.m,rules))-Number(isBaseMeld(a.m,rules))||b.used.length-a.used.length)
}
function apply(p,o){
 return {...p,groups:[...p.groups,o.m],hand:p.hand.filter(c=>!o.used.includes(c))}
}
// Evaluate the exact physical cards selected by the user, even when the
// bot's candidate generator collapses equivalent copies in a large hand.
export function manualOption(p,j,ids,rules=DEFAULT_RULES){
 const opened=isOpened(p,rules),wild=canUseWild(p,rules)
 const m=meld(ids,j,wild,p.decks)
 if(m&&(opened||rules.allowTrisFirst||isBaseMeld(m,rules)))return {m,used:ids}
}
export function takePlan(p,j,extra,picks=null,rules=DEFAULT_RULES){
 if(!extra.length)return
 const opened=isOpened(p,rules),wild=rules.allowJokerScoop&&canUseWild(p,rules)
 if(!opened&&rules.allowScoopBeforeRun==='none')return
 const start={...p,hand:[...p.hand,...extra]}
 // Reserve natural triples across the unused hand and the scoop tail.
 function finish({m,used}){
  const tail=extra.slice(1)
  const counts=new Map()
  if(m.run)for(const c of start.hand){
   if(!used.includes(c))counts.set(rank(c),(counts.get(rank(c))||0)+1)
  }
  let group=m
  while(start.hand.length-group.ids.length>2){
   const before=group
   for(const c of tail){
    if(group.ids.includes(c)||rank(c)===j||counts.get(rank(c))===3)continue
    const next=meld([...group.ids,c],j,wild,p.decks)
    if(next){group=next;break}
   }
   if(group===before)break
  }
  return apply(start,{m:group,used:group.ids})
 }
 // Two Aces in hand can open if the scoop itself supplies both remaining Aces.
 function aceOpening(pair){
  if(opened||!rules.allowFourAcesOpen||rank(extra[0])!==1)return
  const aces=pair??p.hand.filter(c=>rank(c)===1).slice(0,2)
  if(aces.length!==2||!aces.every(c=>rank(c)===1))return
  const fourth=extra.slice(1).find(c=>rank(c)===1)
  if(fourth==null||start.hand.length<6)return
  const used=[...aces,extra[0],fourth],m=meld(used,j,wild,p.decks)
  if(isFourAces(m))return apply(start,{m,used})
 }
 if(picks!=null){
  if(!Array.isArray(picks)||new Set(picks).size!==picks.length||!picks.every(x=>p.hand.includes(x)))return
  const target=extra[0],used=[...picks,target]
  if(start.hand.length-used.length<2)return
  const m=meld(used,j,wild,p.decks)
  if(m){
   const ok=opened||canOpen(m,picks,rules)
   if(ok)return finish({m,used})
   return aceOpening(picks)
  }
  return
 }
 // Cards above the target join the hand only after the target is justified.
 const opts=options({...p,hand:[...p.hand,extra[0]]},j,extra[0],p.hand,undefined,rules)
  .filter(o=>start.hand.length-o.used.length>=2)
 if(!opts.length)return aceOpening(null)
 return finish(opts[0])
}
export function plan(p,j,extra=[],win=false,deckDraw=false,trace=null,minKeep=2,rules=DEFAULT_RULES){
 if(win&&p.hand.length<2)return
 const start={...p,hand:[...p.hand,...extra]}
 const maxBonus=Math.max(rules.bonusNumber,rules.bonusCourt,rules.bonusAce,rules.bonusJoker)
 let best, budget=win&&start.hand.length<=8?Infinity:250
 const seen=new Set()
 function search(q,first,opening){
  if(--budget<0)return
  if(!first||!extra.length){
   if(q.hand.length>=(win?1:minKeep)&&(!win||q.hand.length===1&&isOpened(q,rules)&&(deckDraw||!q.hand.includes(extra[0])))){
    if(!best||q.hand.length<best.hand.length||win&&closingBonus(q.hand[0],j,rules)>closingBonus(best.hand[0],j,rules)){
     best=q
     if(trace)trace.first=opening
    }
   }
  }
  if(!win&&q.hand.length<=minKeep||q.hand.length<=1||win&&best&&closingBonus(best.hand[0],j,rules)===maxBonus)return
  const key=JSON.stringify([q.hand,q.groups.map(g=>g.ids)])
  if(seen.has(key))return
  seen.add(key)
  // A complete run already in hand can be laid before taking the discard.
  const openFirst=win&&first&&!deckDraw&&!isOpened(p,rules)
  const choices=options(q,j,first&&!deckDraw&&!openFirst?extra[0]:null,deckDraw?null:p.hand,win?extra[0]:undefined,rules)
  // Prefer complete melds over extending the newly opened run with a Joker.
  if(win)choices.sort((a,b)=>b.used.length-a.used.length)
  for(const o of choices){
   // A discard must be supported without Jokers, even after opening another group.
   if(!deckDraw&&!rules.allowJokerScoop&&o.used.includes(extra[0])&&o.used.some(c=>rank(c)===j))continue
   if(openFirst&&o.used.includes(extra[0])&&!canOpen(o.m,p.hand,rules))continue
   if(budget<0||win&&best&&closingBonus(best.hand[0],j,rules)===maxBonus)break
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
// Enumerate hypothetical faces, not actual hidden cards. Use a synthetic ID
// above all physical cards in any deck count (1..4).
export function* winningFaces(p,s){
 const r=s.rules||DEFAULT_RULES
 const synth=52*Math.max(2,s.decks)
 if(p.bust||p.hand.length<2||(r.allowBust&&p.hand.length>r.maxHand)||(!isOpened(p,r)&&p.hand.length<3))return
 const seen=new Uint8Array(52)
 for(const c of [...p.hand,...s.pile])seen[c%52]++
 for(const other of s.players)for(const g of other.groups)for(const c of g.ids)seen[c%52]++
 for(let i=0;i<52;i++){
  if(seen[i]>=s.decks)continue
  if(plan(p,s.j,[synth+i],true,true,null,2,r))yield i
 }
}
export function capturePlan(p,j,card,picks=[],rules=DEFAULT_RULES){
 if(!p.set||rank(card)===j)return
 const q=plan(p,j,[card],true,false,null,2,rules)
 if(!q||!picks.length)return q
 const ids=q.groups.find(g=>g.ids.includes(card))?.ids||[]
 if(new Set(picks).size===picks.length&&picks.every(x=>p.hand.includes(x)&&ids.includes(x))&&
    ids.filter(x=>p.hand.includes(x)).length===picks.length)return q
}
export function waiting(p,s){
 return !winningFaces(p,s).next().done
}
function privateWaits(p,s){
 const r=s.rules||DEFAULT_RULES
 const synth=52*Math.max(2,s.decks)
 const result=[]
 let joker=false
 for(const card of winningFaces(p,s)){
  const wild=rank(card)===s.j
  if(wild&&joker)continue
  if(wild)joker=true
  const catchable=!wild&&!!plan(p,s.j,[synth+card],true,false,null,2,r)
  result.push({card:wild?'Joker':label(card),catchable})
 }
 return result
}
export const wouldBust=(count,rules=DEFAULT_RULES)=>rules.allowBust?count-1>rules.maxHand:false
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
 if(s.phase!=='end')s.note='Waktu habis: '+s.note
 return true
}
export function deal(players,decks=1,round=1,rules=null){
 if(!Number.isInteger(decks)||decks<1||decks>4||players.length<2||players.length>8||52*decks-7*players.length-1<6)throw Error('Meja tidak valid')
 const normRules=normalizeRules(rules)
 const deck=Array.from({length:52*decks},(_,i)=>i)
 for(let i=deck.length-1;i;i--){
  const k=crypto.getRandomValues(new Uint32Array(1))[0]%(i+1)
  ;[deck[i],deck[k]]=[deck[k],deck[i]]
 }
 // Deal before choosing a non-Ace indicator. Skipping Aces before dealing
 // would leave the skipped cards at the front for the first seat.
 const seats=players.map(({name,avatar,outfit=0,score=0,bot=false,rivalId,challenge})=>({name,avatar,outfit,score,bot,
  ...(bot&&Number.isInteger(rivalId)?{rivalId,challenge:!!challenge}:{}),decks,turns:0,hand:[],groups:[],fine:0}))
 for(let pass=0;pass<7;pass++)for(const seat of seats)seat.hand.push(deck.pop())
 const open=deck.splice(deck.findLastIndex(c=>rank(c)!==1),1)[0]
 const progressKey=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
 return {progressKey,...(seats[1].challenge?{roundKey:progressKey}:{}),deadline:Date.now()+TURN_MS,players:seats,deck,pile:[open],j:rank(open),round,decks,rules:normRules,turn:(round-1)%players.length,phase:'draw',note:'Ronde dimulai'}
}
function deckClose(s){
 if(s.phase!=='discard'||s.drawn==null||!s.wasSet||s.took)return
 const p=s.players[s.turn]
 if(!p.hand.includes(s.drawn))return
 return plan({...p,hand:p.hand.filter(c=>c!==s.drawn)},s.j,[s.drawn],true,true,null,2,s.rules||DEFAULT_RULES)
}
export function view(s,i){
 const p=s.players[i]
 const waits=s.phase!=='end'&&(p.set||s.phase==='ceki'&&s.turn===i)?privateWaits(p,s):[]
 return {...s,pile:[...s.pile],revealedCover:s.phase==='end'?s.closed:undefined,closeCard:i===s.turn?deckClose(s)?.hand[0]:undefined,offer:s.phase==='draw'&&s.offer?.to===i?s.offer:undefined,me:i,waits,myCover:s.winner===i?s.closed:undefined,deck:s.deck.length,drawn:i===s.turn?s.drawn:undefined,closed:undefined,players:s.players.map((p,k)=>({...p,hand:k===i||s.phase==='end'?p.hand:p.hand.length}))}
}
export function spectatorView(s){
 return {...s,revealedCover:s.phase==='end'?s.closed:undefined,me:-1,waits:[],deck:s.deck.length,closed:undefined,drawn:undefined,offer:undefined,players:s.players.map(p=>({...p,hand:s.phase==='end'?p.hand:p.hand.length}))}
}
export function closingBonus(c,j,rules=DEFAULT_RULES){
 if(c==null)return 0
 const r=rank(c)
 return r===j?rules.bonusJoker:r===1?rules.bonusAce:r>=11?rules.bonusCourt:rules.bonusNumber
}
export const leftoverValue=(c,j,rules=DEFAULT_RULES)=>rank(c)===j?rules.jokerPenalty:value(c,rules)
// At showdown no discard is required. Compare net points because a Joker
// left in hand can cost more than several ordinary cards.
function settleHand(player,j,r,autoLay){
 const memo=new Map()
 function search(p){
  const total=sum(p.groups.flatMap(g=>g.faces.map(c=>value(c,r))))
  const key=p.hand.join(',')+'|'+hasBase(p,r)+'|'+total
  if(memo.has(key))return memo.get(key)
  const plus=(!r.noRunForfeit||hasBase(p,r))?total:0
  const minus=total-plus+sum(p.hand.map(c=>leftoverValue(c,j,r)))
  let best={hand:p.hand,groups:p.groups,plus,minus}
  if(!autoLay||p.hand.length<3)return best
  for(const o of options(p,j,null,null,null,r)){
   const next=search(apply(p,o))
   if(next.plus-next.minus>best.plus-best.minus)best=next
  }
  memo.set(key,best)
  return best
 }
 return search(player)
}
function finish(s,w,reason){
 const r=s.rules||DEFAULT_RULES
 s.phase='end';delete s.drawn;delete s.took;delete s.wasSet;s.note=reason;s.winner=w
 for(const p of s.players){
  Object.assign(p,settleHand(p,s.j,r,s.closed!=null&&p!==s.players[w]))
  p.bonus=p===s.players[w]?closingBonus(s.closed,s.j,r):0
  if(p.bust)Object.assign(p,{plus:0,minus:0,bonus:0,fine:250})
  p.delta=p.plus+p.bonus-p.minus-p.fine
  p.score=r.allowNegativeScore?p.score+p.delta:Math.max(0,p.score+p.delta)
 }
 // Fixed-round tournaments rank the whole stage, even beyond either score limit.
 if(s.fixedRounds)return
 const top=Math.max(...s.players.map(p=>p.score))
 if(top>=r.targetScore||s.players.some(p=>p.score<=-r.targetScore)){
  // -1 ends a tied match without awarding a champion bonus.
  const leaders=s.players.filter(p=>p.score===top)
  s.champ=leaders.length===1?s.players.indexOf(leaders[0]):-1
 }
}
function close(s,i,q,winningCard,victim){
 const r=s.rules||DEFAULT_RULES
 s.winningCard=winningCard;q.set=false
 s.closed=q.hand.pop()
 if(victim!=null)s.catchReveal={from:victim,hand:[...s.players[i].hand],cover:s.closed}
 s.players[i]=q
 if(victim!=null){const v=s.players[victim];v.fine+=closingBonus(s.closed,s.j,r);v.caught=true}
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
 const r=s.rules||DEFAULT_RULES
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
   const o=manualOption(p,s.j,c,r)
   if(!o){
    if(!isOpened(p,r)&&!r.allowJokerFirstRun&&c.some(x=>rank(x)===s.j))throw Error('Seri pertama tidak boleh memakai Joker')
    if(!isOpened(p,r)&&!r.allowTrisFirst)throw Error(r.allowFourAcesOpen?'Turunkan Seri tanpa Joker atau 4 As dulu. Tris biasa boleh setelahnya.':openingHint)
    throw Error('Kombinasi belum sah')
   }
   if(s.phase==='draw'&&!isBaseMeld(o.m,r)&&!r.allowTrisFirst)throw Error(r.allowFourAcesOpen?'Sebelum ambil, pilih Seri atau 4 As':'Sebelum ambil, pilih Seri')
   const laid=apply(p,o)
   if(s.offer&&!plan(laid,s.j,[s.offer.card],true,false,null,2,r))delete s.offer
   if(s.wasSet)s.laidAfterDraw=true
   ps[i]=laid;s.note=p.name+(o.m.run?' turun Seri ':isFourAces(o.m)?' turun 4 As ':' turun Tris ')+meldLabel(o.m,s.j);return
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
    const result=capturePlan(p,s.j,card,picks??[],r)
    if(result){
     const victim=s.offer.from
     delete s.offer;s.pile.pop()
     return close(s,i,result,card,victim)
    }
   }
   if(!s.deck.length)throw Error('Dek habis')
   if(!isOpened(p,r)&&r.allowScoopBeforeRun==='none')throw Error('Harus punya Seri turun dulu sebelum boleh keruk')
   const extra=s.pile.slice(k)
   const q=takePlan(p,s.j,extra,picks,r)
   if(!q){
    if(picks&&!isOpened(p,r)&&!r.allowJokerFirstRun&&picks.some(x=>rank(x)===s.j))throw Error('Seri pertama tidak boleh memakai Joker')
    if(picks&&!r.allowJokerScoop&&picks.some(x=>rank(x)===s.j))throw Error('Tidak boleh mengeruk memakai bekal Joker')
    throw Error('Kartu sasaran harus langsung turun')
   }
   if(s.roundKey)q.publicTakes=[...(p.publicTakes||[]),card].slice(-5)
   delete s.offer;q.set=false;s.pile.splice(k);ps[i]=q;s.phase='discard';s.took=true;s.note=p.name+' makan '+label(card)+(extra.length>1?' (keruk '+extra.length+' kartu)':'')
   return
  }
 }else{
  if(a==='close'){
   const q=deckClose(s)
   if(!q||q.hand[0]!==c)throw Error('Kartu penutup tidak sah')
   return close(s,i,q,s.drawn)
  }
  if(a==='lay'){
   const q=plan(p,s.j,[],false,false,null,2,r)
   if(!q||q.hand.length===p.hand.length)throw Error(isOpened(p,r)?'Belum ada kombinasi':openingHint)
   delete s.wasSet;ps[i]=q;return
  }
  if(a==='discard'&&p.hand.includes(c)&&p.hand.length>1){
   const bust=s.took&&wouldBust(p.hand.length,r)
   p.hand.splice(p.hand.indexOf(c),1);s.pile.push(c);p.set=false
   if(bust){
    p.bust=true
    return finish(s,null,p.name+' Ngebom (tersisa '+p.hand.length+' kartu)')
   }
   s.note=p.name+' buang '+label(c)
   if(rank(c)!==s.j){
    let k=(i+1)%ps.length
    while(k!==i&&ps[k].bust)k=(k+1)%ps.length
    const t=ps[k]
    if(k!==i&&t.set){
     const q=plan(t,s.j,[c],true,false,null,2,r)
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
  s.note=p.name+' salah '+(selfClose?'tutup':take?'makan':'buang')+' (−'+penalty+')'
 }
}
// Bot strategy: keep a pair and a cover after discarding. With fewer
// cards, a draw cannot complete a new meld and leave a cover.
const botKeep=4
// Evaluate only the visible pile and this player's own cards.
export function bot(s,automatic=false){
 const r=s.rules||DEFAULT_RULES
 const i=s.turn,p=s.players[i]
 const npc=p?.bot?rivals[p.rivalId]:null
 const {level=3,style=''}=npc||{}
 const bold=['Pemberani','Agresif','Pemburu sampah'].includes(style)
 const careful=['Bertahan','Hati-hati'].includes(style)
 const adaptive=style==='Adaptif'||level===5
 if(s.phase==='end')return
 if(s.phase==='draw'&&s.offer){
  if(automatic&&!p.bot)return step(s,i,'draw')
  return step(s,i,'take',{card:s.offer.card,picks:[]})
 }
 if(s.phase==='ceki')return step(s,i,'ceki')
 if(s.phase==='draw'){
  if(npc&&level<3&&Math.random()<(level===1?.32:.09))return step(s,i,'draw')
  let choice,best=0
  for(let k=s.pile.length-1;k>=0;k--){
   const card=s.pile[k]
   if(rank(card)===s.j)break
   const q=takePlan(p,s.j,s.pile.slice(k),null,r)
   if(q){
    const after=plan(q,s.j,[],false,false,null,botKeep,r)||q
    if(after.hand.length<botKeep||wouldBust(after.hand.length,r))continue
    const laidPts=after.groups.slice(p.groups.length).reduce((n,g)=>n+g.faces.reduce((a,c)=>a+value(c,r),0),0)
    const handDelta=after.hand.length-p.hand.length
    const risk=bold?4:careful?13:adaptive?(p.hand.length>8?12:6):8
    const score=laidPts-handDelta*risk+(style==='Penyusun seri'?after.groups.slice(p.groups.length).filter(g=>g.ids.length>=4).length*5:0)
    if(score>best){choice={card};best=score}
   }
  }
  return choice==null?step(s,i,'draw'):step(s,i,'take',choice)
 }
 const win=deckClose(s)
 if(win)return step(s,i,'close',win.hand[0])
 const trace={}
 plan(p,s.j,[],false,false,trace,botKeep,r)
 if(trace.first)return step(s,i,'manual',trace.first.used)
 const h=p.hand
 let next=(i+1)%s.players.length
 while(next!==i&&s.players[next].bust)next=(next+1)%s.players.length
 const rival=s.players[next]
 const cost=c=>{
  const rk=rank(c)
  const support=h.filter(x=>x!==c&&rank(x)!==s.j&&(
    rank(x)===rk&&suit(x)!==suit(c)||
    rk>1&&rank(x)>1&&suit(x)===suit(c)&&rank(x)!==rk&&
    (rk>=11)===(rank(x)>=11)&&Math.abs(rank(x)-rk)<=2
  )).length
  if(!npc)return value(c,r)-(rk===s.j?40:0)-support*9
  // Only public melds, discards, and the next player's visible declaration.
  const recent=s.pile.slice(-level*3)
  const dead=recent.filter(x=>x%52===c%52).length
  const near=rival.groups.flatMap(g=>g.ids).some(x=>rank(x)===rk||suit(x)===suit(c)&&Math.abs(rank(x)-rk)===1)
  const reads=(rival.publicTakes||[]).slice(-Math.max(1,level-2))
  const follows=reads.some(x=>rank(x)===rk||suit(x)===suit(c)&&Math.abs(rank(x)-rk)<=2)
  const danger=level>=4&&(near||follows)?(rival.set?25:style==='Penahan kartu'?15:9):0
  return value(c,r)*(careful?1.6:1)-(rk===s.j?level*13:0)-support*(5+level*1.5)-danger+dead*level
 }
 if(npc&&level===1&&Math.random()<.2)return step(s,i,'discard',h[Math.floor(Math.random()*h.length)])
 if(level===5&&h.length<=6){
  const ready=h.filter(c=>waiting({...p,hand:h.filter(x=>x!==c)},{...s,pile:[...s.pile,c]}))
  if(ready.length)return step(s,i,'discard',ready.sort((a,b)=>cost(b)-cost(a))[0])
 }
 step(s,i,'discard',[...h].sort((a,b)=>cost(b)-cost(a))[0])
}
