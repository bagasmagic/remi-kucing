import {canChallenge,requiredLevel,rivals,medals,daily,cleanLeague} from './rivals.js'
import {conversation,now,minute,clock,routine,isActiveAt,isResidentActive,villageTime} from './stories.js'

export const gathering=new Map()
export function availability(i,m=minute(),t=villageTime(m)){
 const n=rivals[i]
 if(i===4||i===5){if(m>=450&&m<690)return 'Di kafe'}
 if((i===6||i===10)&&m>=870&&m<1170)return 'Di kafe'
 if((i===7||i===11)&&isActiveAt(1080,360,m))return 'Di pos'
 if(i<4?!isResidentActive(i,m,t):!isActiveAt(n.start,n.end,m))return i>=12?'Di luar kampung':'Tidur'
 if(i<4){
  const site=routine(i,t).inside
  if(site===1)return 'Di pos'
  if(site===[0,4,3,-1][i])return 'Bekerja'
 }
 return 'Senggang'
}
const busy=s=>['Bekerja','Tidur','Di luar kampung'].includes(s)
export function nextFree(i,t){
 for(let j=0;j<=1440;j++)if(!busy(availability(i,(t+j)%1440,t+j)))return t+j
}
export function challenges({user,show,btn,avatar,msg,dlg,postBack,toPost,configure,canNotify,save}){
 let chosen=[],returnToList=false,queue={},owner,tab=0,arrivalTimer
 const allowed=i=>canChallenge(user,i)
 const signature=()=>rivals.map(({id})=>gathering.has(id)?'ready':availability(id)).join('|')
 const profile=()=>cleanLeague(user.league)
 function persist(){save('ronda:'+owner,queue)}
 function tick(){
  if(owner!==user.playerId){
   owner=user.playerId;returnToList=false;chosen=[];gathering.clear()
   queue=JSON.parse(localStorage.getItem('ronda:'+owner)||'{}')||{}
  }
  const t=now(),ready=[]
  for(const key of Object.keys(queue)){
   const q=queue[key],i=Number(key)
   if(!rivals[i]||!allowed(i)||t>=q.until){delete queue[key];gathering.delete(i);persist();continue}
   if(t>=q.at&&!gathering.has(i))gathering.set(i,performance.now())
   if(t>=q.at&&!q.sent&&canNotify()){
    ready.push(rivals[i].name);q.sent=true;persist()
   }
  }
  if(ready.length)msg(ready.join(', ')+' menunggu di Pos Ronda.')
  if(dlg.open&&dlg.dataset.kind==='roster'&&signature()!==dlg.dataset.at)list(true)
 }
 setInterval(tick,1000)
 function invite(i){
  const t=now(),at=nextFree(i,t)
  queue[i]={at,until:at+120,sent:at===t}
  if(at===t)gathering.set(i,performance.now())
  persist()
 }
 function detail(i){
  const n=rivals[i],s=availability(i),r=profile().stats[i]||{},q=queue[i]
  const waiting=q&&q.at<=now()
  const line=r.win>r.loss&&i===3?'Waduh, lama-lama gelar jawara kampung pindah tangan, nih.':r.lost>=3?'Mau latihan dulu? Coba ingat kartu yang dibuang sebelum giliranmu.':r.streak>=3?'Tiga kali menang? Kamu latihan di mana, sih?':r.last==='Menang'?'Nah, sekarang giliranku balas kekalahan!':i===3?'Berani lawan jawara kampung? Duduk sini, kita main satu ronde.':'Ayo, kita ketemu di pos!'
  const later=!waiting&&busy(s)
  const at=q?.at??nextFree(i,now())
  const reply='Aku masih jaga toko. Nanti selesai kerja, ya.'
  const note='<div class="questSlip">'+n.style+' - Kesulitan '+n.level+'/5'+
   (waiting?'<br>Di pos sampai '+clock(q.until):later?(q?'<br>Undangan sudah terkirim.':'')+'<br>Bisa main pukul '+clock(at):'')+'</div>'
  const play=later?(q?'':btn('wait'+i,'Undang pukul '+clock(at),'primary')):btn('goDuel'+i,'Main di pos','primary')
  const choices=play+(q?btn('drop'+i,'Batalkan undangan'):!later?btn('wait'+i,'Tunggu aku di pos'):'')+
   (later?btn('practiceNPC'+i,'Latihan tanpa rekor'):btn('chat'+i,'Ngobrol')) +
   (returnToList?btn('roster','Kembali ke daftar'):'')
  conversation({show,avatar,user},n,later&&s!=='Bekerja'?[]:[[false,later?reply:line]],choices,
   (!waiting&&later&&s!=='Bekerja'?'<div class="away">'+n.name+' '+(s==='Tidur'?'sedang tidur.':'belum sampai di kampung.')+'</div>':'')+note)

 }
 function list(refresh=false){
  const scroll=refresh?dlg.querySelector('.rosterList')?.scrollTop||0:0
  const focus=refresh?dlg.ownerDocument.activeElement?.dataset.a:null
  const locked=rivals.filter(n=>!allowed(n.id)).sort((a,b)=>a.level-b.level)
  chosen=chosen.filter(i=>allowed(i)&&(gathering.has(i)||!busy(availability(i))))
  const entries=rivals.filter(n=>allowed(n.id)).map(n=>{
   const i=n.id,q=queue[i],status=availability(i),ready=gathering.has(i)
   const later=!ready&&busy(status)
   const label=ready?'Di pos hingga '+clock(q.until):q?'Diundang '+clock(q.at):later?'Bisa '+clock(nextFree(i,now())):'Siap'
   return {n,label,later,priority:ready?0:later?3:i===3?1:2}
  })
  entries.sort((a,b)=>a.priority-b.priority)
  const rows=entries.map(({n,label,later})=>{
   const i=n.id,picked=chosen.includes(i)
   const content=avatar(n.avatar)+'<span class="residentName">'+n.name+'</span><small>'+label+'</small>'+
    '<span aria-hidden="true" class="rosterMark">'+(later?'›':picked?'✓':'+')+'</span>'
   return btn((later?'duel':'choose')+i,content,'duelRow'+(picked?' picked':'')+(later?' later':''))
  }).join('')
  const upcoming=locked.map(n=>'<div class="duelRow lockedRival">'+avatar(n.avatar)+'<span class="residentName">'+n.name+'</span><small>Level '+requiredLevel(n.id)+'</small></div>').join('')
  const cancel=Object.keys(queue).length?btn('resetInvites','Batalkan semua undangan','cancelInvites'):''
  const submit=btn('playGroup','Ajak main ('+chosen.length+'/7)','primary',!chosen.length)
  show('Undang warga',postBack()+'<div class="rosterList">'+rows+upcoming+'</div><div class="duelFoot">'+cancel+submit+'</div>','roster')
  dlg.dataset.at=signature()
  const list=dlg.querySelector('.rosterList')
  for(const row of list.querySelectorAll('[data-a^="choose"]'))row.setAttribute('aria-pressed',row.classList.contains('picked'))
  if(focus)Array.from(dlg.querySelectorAll('button')).find(el=>el.dataset.a===focus)?.focus({preventScroll:true})
  list.scrollTop=scroll
 }
 function records(){
  const l=profile(),done=l.daily.day===Math.floor(now()/1440)?l.daily.done:[]
  const tabs='<div class="menuTabs">'+['Misi','Duel','Grup'].map((label,i)=>btn('tab'+i,label,i===tab?'primary':'')).join('')+'</div>'
  const task=(label,complete)=>'<li><span class="taskMark" aria-label="'+(complete?'Selesai':'Belum selesai')+'">'+(complete?'✓':'')+'</span><div>'+label+'</div></li>'
  let body
  if(!tab){
   body='<h3>Hari ini – '+done.length+'/'+daily.length+'</h3><small>5 koin per misi</small>'+
    '<ul class="missionRows">'+daily.map((label,i)=>task(label.replace('Menang melawan','Menang 1 ronde melawan'),done.includes(i))).join('')+'</ul>'+
    '<details><summary>Pencapaian – '+l.badges.length+'/'+medals.length+'</summary><ul class="missionRows">'+
    medals.map(([title,goal,gift],i)=>task('<b>'+title+'</b><small>'+goal+' – '+gift+'</small>'+(i===3&&l.badges.includes(i)?avatar(8):''),l.badges.includes(i))).join('')+'</ul></details>'
  }else{
   const group=tab===2
   body='<small class="recordTotal">Total duel dan grup – '+l.matches+'</small>'
   const rows=rivals.map(({id,name,avatar:pic})=>{
    const r=l.stats[id]||{},n=group?r.multi:(r.win||0)+(r.loss||0)+(r.tie||0)
    if(!n)return ''
    const result=group?(r.first||0)+' kali juara':Math.round(100*(r.win||0)/n)+'% menang'
    const info=group?'Main bersama '+n+' kali':r.win+' menang – '+r.loss+' kalah – '+r.tie+' seri<br>Menang beruntun terbanyak '+r.best+' kali<br>Duel terakhir – '+r.last
    return '<details><summary>'+avatar(pic)+'<b>'+name+'</b><small>'+result+'</small></summary><p>'+info+'</p>'+ (allowed(id)?btn('duel'+id,'Tantang '+name,'wide'):'')+'</details>'
   }).join('')
   body=rows?body+rows:'<p>Belum ada '+(group?'pertandingan grup':'duel')+' yang selesai. Undang warga di Pos Ronda untuk mulai main.</p>'
  }
  show('Rekor & misi',tabs+body,'records')
 }
 function start(ids){
  if(new Set([...Object.keys(queue).map(Number),...ids]).size>7)return msg('Pos penuh. Batalkan undangan lain dahulu.')
  if(ids.some(i=>!allowed(i))||!ids.length||ids.some(i=>!gathering.has(i)&&busy(availability(i))))return list()
  chosen=ids
  for(const i of ids)if(!queue[i])invite(i)
  dlg.close();toPost()
  const names=ids.map(i=>rivals[i].name).join(', ')
  show('Lawanmu',postBack()+'<p>'+names+'</p>'+btn('prepare','Atur meja','primary wide')+btn('roster','Ubah pilihan','wide'),'arrival')
  clearTimeout(arrivalTimer)
  arrivalTimer=setTimeout(()=>{if(dlg.open&&dlg.dataset.kind==='arrival')prepare()},3200)
 }
 function prepare(){
  if(!chosen.length||chosen.some(i=>!allowed(i)||!gathering.has(i)))return list()
  configure([...chosen])
 }
 function clear(ids){
  for(const i of ids){delete queue[i];gathering.delete(i)}
  chosen=[];persist()
 }
 function handle(a){
  if(!/^(roster|records|resetInvites|playGroup|prepare|(?:practiceNPC|tab|duel|wait|choose|drop|goDuel)\d+)$/.test(a))return false
  tick()
  const i=Number(a.match(/\d+$/)?.[0])
  if(Number.isInteger(i)&&!allowed(i)&&!a.startsWith('tab')){
   if(rivals[i])msg('Tantang '+rivals[i].name+' mulai level '+requiredLevel(i)+'.')
   return true
  }
  if(a==='roster'){
   if(!returnToList||dlg.dataset.kind!=='conversation')chosen=[...gathering.keys()].slice(0,7)
   returnToList=false;list()
  }
  else if(a==='records'){tab=0;records()}
  else if(a==='resetInvites'){clear(Object.keys(queue).map(Number));list()}
  else if(a.startsWith('practiceNPC')){dlg.close();toPost();configure([i],true)}
  else if(a==='playGroup')start([...chosen])
  else if(a==='prepare')prepare()
  else if(a.startsWith('tab')){tab=i;records()}
  else if(a.startsWith('duel')){returnToList=dlg.dataset.kind==='roster';detail(i)}
  else if(a.startsWith('drop')){clear([i]);detail(i)}
  else if(a.startsWith('wait')){
   if(Object.keys(queue).length>=7)return msg('Sudah ada tujuh undangan.')||true
   invite(i)
   if(gathering.has(i)){dlg.close();msg(rivals[i].name+' menunggu di pos sampai '+clock(queue[i].until)+'.')}
   else detail(i)
  }
  else if(a.startsWith('goDuel'))start([i])
  else if(a.startsWith('choose')){
   if(chosen.includes(i))chosen=chosen.filter(x=>x!==i)
   else if(chosen.length<7)chosen.push(i)
   else msg('Maksimal 7 lawan.')
   list(true)
  }
  return true
 }
 return {handle,clear,valid:ids=>ids.every(i=>allowed(i)&&queue[i]?.until>now()&&gathering.has(i))}
}
