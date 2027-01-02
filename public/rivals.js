export const playerAvatars=[0,1,2,3,4,5,6,7,9,10,11,12]
import {credit} from './wallet.js'
export const oyenRounds=3
// Use completed rounds so existing saves and losses count equally.
export const milestones=[
 {rounds:0,title:'Pendatang',gift:'Mochi dan kawan-kawan'},
 {rounds:1,title:'Teman Main',gift:'Boba dan kawan-kawan'},
 {rounds:2,title:'Anak Pos',gift:'Cimol dan kawan-kawan'},
 {rounds:oyenRounds,title:'Penantang',gift:'Oyen'},
 ...[5,10,15,25,40,60].map((rounds,i)=>({
  rounds,title:['Langganan Pos','Pemain Andal','Ahli Seri','Jago Ceki','Bintang Pos','Legenda Remi'][i],
  coins:[20,30,40,60,80,120][i]
 }))
]
export function progress(user){
 const rounds=count(user.rounds)
 const index=milestones.findLastIndex(m=>m.rounds<=rounds)
 const current=milestones[index],next=milestones[index+1]
 return {level:index+1,rounds,current,next,remaining:next?next.rounds-rounds:0}
}
export const requiredLevel=id=>Math.max(1,rivals[id]?.level-1)
export const canChallenge=(user,id)=>progress(user).level>=requiredLevel(id)
export const canChallengeOyen=user=>canChallenge(user,3)
export function quickOpponents(user,size){
 return [0,3,2,1,4,5,6,11,9,...rivals.map(n=>n.id).slice(12)]
  .filter(id=>canChallenge(user,id)).slice(0,size-1)
}
// Polling and reopening a saved table can show the same result again.
export function finishLevelRound(user,s,prev){
 if(s.phase!=='end')return
 const key=s.progressKey||s.roundKey
 if(prev?.phase==='end'&&(!key||key===(prev.progressKey||prev.roundKey)))return
 if(key&&(user.league?.recentRounds?.includes(key)||user.league?.lastRound===key))return
 const before=progress(user)
 user.rounds=before.rounds+1
 if(key){
  user.league=cleanLeague(user.league)
  user.league.recentRounds=[...user.league.recentRounds,key].slice(-12)
 }
 const after=progress(user)
 return {...after,gained:after.level>before.level,bonus:claimLevels(user)}
}
export function levelBonus(user){
 const {level}=progress(user)
 return milestones.slice(count(user.league?.paidLevel),level).reduce((total,m)=>total+(m.coins||0),0)
}
export function claimLevels(user){
 const coins=levelBonus(user)
 if(coins){
  user.league??=cleanLeague()
  user.league.paidLevel=progress(user).level
  credit(user,'level',coins,'level-'+user.league.paidLevel)
 }
 return coins
}
// Stable IDs 0–3 follow the original job/quest slots, not the NPC names.
export const outings=[
 ['Ucil','Lulu',1,40,380,'warung',515,'market',625,'hilir',730],
 ['Tahu','Kumis',-1,40,405,'pos',570,'warung',825,'market',965,'hulu',1060],
 ['Pandan','Bolu',1,550,445,'cafe',605,'pos',825,'warung',1030,'market',1210],
 ['Ketan','Madu',-1,-325,365,'hulu',605,'cafe',770,'hilir',950,'pos',1140],
 ['Piko','Ceri',-1,550,395,'hilir',605,'hulu',825,'pos',915,'cafe',1090],
 ['Abu','Pita',1,-325,630,'market',825,'hulu',965,'warung',1150,'cafe',1320],
 ['Arang','Wijen',-1,550,1080,'hulu',1170,'pos',1320,'cafe',1425],
 ['Kayu','Awan',1,40,330,'market',480,'pos',560]
]
const guestStyles=['Santai','Pemberani','Teliti','Bertahan','Agresif','Adaptif']
export const rivals=[
 ['Mochi',1,1,1,'Santai',300,1320],
 ['Boba',4,3,3,'Penyusun seri',420,1360],
 ['Cimol',3,2,4,'Penahan kartu',690,1410],
 ['Oyen',8,4,5,'Jawara Remi Kampung',960,390],
 ['Cemong',0,1,3,'Adaptif',360,1260],
 ['Milo',2,3,3,'Agresif',360,1260],
 ['Poci',1,4,2,'Hati-hati',1110,330],
 ['Bubu',3,2,3,'Bertahan',1110,330],
 ['Kiko',4,1,4,'Teliti',480,1290],
 ['Neko',0,2,2,'Pemburu sampah',480,1290],
 ['Taro',2,0,4,'Pemberani',390,1230],
 ['Susu',1,3,1,'Pemula',390,1230],
 ...outings.flatMap(([a,b,,,start,...plan],j)=>[a,b].map((name,k)=>{
  const i=j*2+k
  return [name,name==="Ucil"?5:i<12?i%5:i-3,i*3%5,1+i%4,guestStyles[i%6],start,plan.at(-1)]
 }))
].map(([name,avatar,outfit,level,style,start,end],id)=>({id,name,avatar,outfit,level,style,start,end}))
export function opponent(id,challenge=true){
 const {name,avatar,outfit}=rivals[id]
 return {name,avatar,outfit,bot:true,rivalId:id,challenge}
}
export const daily=['Main bersama warga','Main bersama 3 warga berbeda','Menang melawan Mochi','Menang melawan Cimol','Menang melawan Oyen','Main malam (18.00–05.00)']
export const medals=[
 ['Kenalan Baru','Main dengan 4 warga','25 koin'],
 ['Anak Pos Ronda','Selesaikan 25 pertandingan','Pin bintang'],
 ['Penakluk Kampung','Menangi semua duel warga','Piala rumah'],
 ['Penakluk Oyen','Menangi duel Oyen','Stiker Oyen'],
 ['Rival Sejati','Menangi 10 duel Oyen','Kartu Oyen'],
 ['Jawara Kampung','Raih kelima pencapaian','Gelar dan trofi emas']
]
const count=n=>Number.isSafeInteger(n)&&n>0?n:0
const ids=arr=>Array.isArray(arr)?rivals.filter(r=>arr.includes(r.id)).map(r=>r.id):[]
export function cleanLeague(data={}){
 const d=data||{},day=d.daily||{}
 const stats={}
 for(const {id} of rivals)if(d.stats?.[id]){
  const v=d.stats[id]
  stats[id]={...Object.fromEntries(['win','loss','tie','multi','first','streak','best','lost'].map(k=>[k,count(v[k])])),last:['Menang','Kalah','Seri'].includes(v.last)?v.last:''}
 }
 return {stats,paidLevel:Math.min(count(d.paidLevel),milestones.length),
  recentRounds:Array.isArray(d.recentRounds)?d.recentRounds.filter(k=>typeof k==='string'&&k.length<=64).slice(-12):[],
  matches:count(d.matches),seen:ids(d.seen),badges:ids(d.badges).filter(i=>i<6),
  daily:{day:count(day.day),seen:ids(day.seen),done:ids(day.done).filter(i=>i<6)},
  lastRound:String(d.lastRound||'').slice(0,64)}
}
export function recordRound(user,s,t){
 const bots=s.players.slice(1)
 if(!bots.length||!bots.every(p=>p.bot&&p.challenge&&rivals[p.rivalId]?.name===p.name)||s.phase!=='end')return
 const l=user.league=cleanLeague(user.league)
 if(s.roundKey&&s.roundKey===l.lastRound)return
 l.lastRound=s.roundKey
 const day=Math.floor(t/1440),m=t%1440,won=s.winner===0
 if(l.daily.day!==day)l.daily={day,done:[],seen:[]}
 const d=l.daily,news=[]
 for(const p of bots){
  const id=p.rivalId
  if(!l.seen.includes(id))l.seen.push(id)
  if(!d.seen.includes(id))d.seen.push(id)
  if(s.champ==null)continue
  const r=l.stats[id]??={win:0,loss:0,tie:0,multi:0,first:0,streak:0,best:0,lost:0}
  if(bots.length>1){r.multi++;if(s.champ===0)r.first++;continue}
  const win=s.champ===0,tie=s.champ===-1
  r[win?'win':tie?'tie':'loss']++
  r.last=win?'Menang':tie?'Seri':'Kalah'
  r.streak=win?r.streak+1:0
  r.lost=win||tie?0:r.lost+1
  r.best=Math.max(r.best,r.streak)
 }
 if(s.champ!=null)l.matches++
 const beat=id=>won&&bots.some(p=>p.rivalId===id)
 let bonus=0
 ;[true,d.seen.length>=3,beat(0),beat(2),beat(3),m>=1080||m<300].forEach((yes,i)=>{
  if(yes&&!d.done.includes(i)){d.done.push(i);bonus+=5;news.push(daily[i])}
 })
 const wins=l.stats[3]?.win||0
 ;[l.seen.length>=4,l.matches>=25,rivals.every(r=>l.stats[r.id]?.win),wins>=1,wins>=10,true].forEach((yes,i)=>{
  if(!yes||l.badges.includes(i)||i===5&&l.badges.length<5)return
  l.badges.push(i);news.push(medals[i][0])
  if(i===0)bonus+=25
  if(i===4&&!user.skins.includes(5))user.skins.push(5)
 })
 return {bonus,news}
}
