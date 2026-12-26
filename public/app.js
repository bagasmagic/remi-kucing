import {routine,residents,stories,clock,minute,windowFor} from './stories.js'
import {room,places as names} from './interior.js'
import {activities} from './activities.js'
import {back as cardArt,motif} from './market.js'
import {TURN_MS,expireTurn,botDelay,wouldBust,waiting} from './game.js'
let place=-1,offset=0,going=false
import {mountWorld,sites as mapSites} from './world.js'
import {portrait as avatar} from './actor.js'
import {tableHTML,spectatorHTML,captureRecap,standings,roundTable,roundCards,paper} from './table.js'
import {animateClose,capture,transition,ordered,toggleSound,silent,sound} from './motion.js'
import {icon,coin,logo} from './hud.js'
let world,quickSort=false
import {capturePlan,openingHint,meldLabel,label,rank,suit,view,plan,takePlan,commit,bot,deal} from './game.js'
const $=q=>document.querySelector(q),root=$('main'),dlg=$('dialog'),toast=$('aside')
const read=k=>JSON.parse(localStorage.getItem(k)||'null')
const getCookie=n=>{const m=document.cookie.match(new RegExp('(?:^|; )'+n+'=([^;]*)'));return m?decodeURIComponent(m[1]):null}
const setCookie=(n,v,days=30)=>{document.cookie=n+'='+encodeURIComponent(v)+'; path=/; max-age='+(v?days*86400:0)+'; samesite=lax'}
let authToken=read('authToken')||getCookie('remi_auth'),cloudTimer=null
function save(k,v){
 localStorage.setItem(k,JSON.stringify(v))
 if(k==='authToken')setCookie('remi_auth',v||'')
 if(k==='profile'&&authToken){
  clearTimeout(cloudTimer)
  cloudTimer=setTimeout(()=>{
   api('profile_save',{authToken,profile:v}).catch(()=>{})
  },600)
 }
}
const hex=bytes=>Array.from(crypto.getRandomValues(new Uint8Array(bytes)),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase()
let picks=[],pendingInvite=null,watching=false,localEmote=null
const savedProfile=read('profile')
let user=savedProfile?{...savedProfile}:{name:'',avatar:0,rounds:0,skin:0,registered:false}
const needsId=!user.playerId||!user.houseCode||(savedProfile&&savedProfile.registered===undefined)
user.playerId=user.playerId||'PLR-'+hex(3)
user.houseCode=user.houseCode||hex(3)
if(savedProfile)user.registered=savedProfile.registered??true
let local=read('local'),online,state,selected=null,timer,msgTimer,poll,busy=false
if(local){
 // Older offline saves deleted wasSet on manual lay. Reconstruct the
 // pre-draw hand only if the last action identifies the exact run.
 const current=local.players[local.turn],last=current?.groups.at(-1)
 if(local.phase==='discard'&&local.wasSet===undefined&&local.drawn!=null&&
    current.hand.includes(local.drawn)&&last?.run&&
    local.note===current.name+' turun Seri '+meldLabel(last,local.j)){
  const prior={...current,groups:current.groups.slice(0,-1),hand:[...current.hand.filter(c=>c!==local.drawn),...last.ids]}
  if(waiting(prior,{...local,players:local.players.map(p=>p===current?prior:p)})){
   local.wasSet=true;local.laidAfterDraw=true
  }
 }
 // A saved draw from earlier versions may predate the capture offer.
 if(local.phase==='draw'&&!local.offer&&local.pile.length){
  const to=local.turn,from=(to+local.players.length-1)%local.players.length,card=local.pile.at(-1)
  const name=local.players[from].name
  if([name+' buang '+label(card),name+' bilang Ceki!'].includes(local.note)&&capturePlan(local.players[to],local.j,card))
   local.offer={to,from,card}
 }
 const catRename={Ayu:'Mochi',Bimo:'Oyen',Rara:'Cimol',Joko:'Boba',Mira:'Mochi',Miko:'Cimol',Wira:'Boba'}
 let renamed=false
 for(const p of local.players){
  if(p.bot&&catRename[p.name]){p.name=catRename[p.name];renamed=true}
  p.decks=local.decks
  delete p.dual
  if(p.set&&local.players[local.offer?.to]!==p&&!waiting(p,local))p.set=false
 }
 if(renamed)save('local',local)
 if(local.phase==='ceki'&&!waiting(local.players[local.turn],local))commit(local,local.turn,'ceki')
}
user={coins:25,fruit:0,trees:{},cool:{},outfit:0,decor:[],outfits:[],wins:0,matchWins:0,cekiCatches:0,jokerCloses:0,questsDone:0,houseStyle:{wall:0,floor:0,rug:0},walls:[0],floors:[0],rugs:[0],skins:[0,...(user.rounds>=1?[1]:[]),...(user.rounds>=3?[2]:[])],...user}
user.houseStyle={wall:0,floor:0,rug:0,...(user.houseStyle||{})}
user.walls=user.walls||[0];user.floors=user.floors||[0];user.rugs=user.rugs||[0]
if(savedProfile&&needsId)save('profile',user)
function openSignup(tab='register'){
 const tabs='<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0 12px">'+btn('authTab-register','Daftar Baru',tab==='register'?'primary':'')+btn('authTab-login','Masuk Akun',tab==='login'?'primary':'')+'</div>'
 if(tab==='login'){
  dlg.innerHTML='<h2>Masuk Akun Cloud</h2><p>Lanjutkan progres, koin, rumah, dan ID Pemainmu dari perangkat mana saja.</p>'+tabs+'<label>Username atau ID Pemain<input id="loginId" maxlength="16" placeholder="Contoh: Bagas atau PLR-1A2B3C"></label><label>PIN / Password<input id="loginPin" type="password" maxlength="32" placeholder="Minimal 4 karakter"></label>'+btn('login','Masuk','primary wide')
 }else{
  dlg.innerHTML='<h2>Selamat datang di Remi Kucing</h2><p>Buat akun cloud agar progres, koin, dan Kode Rumah tersimpan permanen.</p>'+tabs+'<div class="avatars">'+[0,1,2,3,4].map(i=>btn('avatar'+i,avatar(i),i===user.avatar?'primary':'')).join('')+'</div><label>Username (3–14 karakter)<input id="name" maxlength="14" placeholder="Nama panggilanmu" value="'+esc(user.name)+'"></label><label>PIN / Password<input id="pin" type="password" maxlength="32" placeholder="Minimal 4 karakter"></label>'+btn('signup','Buat Akun Cloud','primary wide')
 }
 if(!dlg.open)dlg.showModal()
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const btn=(a,t,cls='',disabled=false)=>'<button data-a="'+a+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+t+'</button>'
function show(t,body){dlg.innerHTML='<button class="x" data-a="x" aria-label="Tutup"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'+'<h2>'+t+'</h2>'+body;if(!dlg.open)dlg.showModal()}
function msg(t){toast.textContent=t;toast.hidden=false;clearTimeout(msgTimer);msgTimer=setTimeout(()=>toast.hidden=true,3000);if(dlg.open)dlg.append(toast);else document.body.append(toast)}
function hasMissionAt(siteIdx){
 const hasRes=residents.some((n,i)=>{
  if(routine(i).inside!==siteIdx)return false
  const w=windowFor(n),q=user.quests?.[i]
  return w.open&&!(q?.start===w.start&&q?.done)
 })
 const hasMini=[0,3,4,5,7].includes(siteIdx)&&!(user.cool?.[siteIdx]>Date.now())
 return hasRes||hasMini
}
function home(){
 pausedAt=null
 place=-1;going=false
 clearTimeout(timer);clearInterval(poll);state=null;online=null;dlg.close()
 world?.()
 root.innerHTML='<button id="near"></button><div id="village" class="kampung"></div><div class="hud"><div class="brand">'+logo+'</div>'+btn('journal',clock(minute()),'vClock')+'<div class="profileBar">'+btn('wallet',coin+user.coins)+btn('profile',avatar(user.avatar)+'<span>'+esc(user.name)+'</span>'+icon('edit'),'playerTab')+'</div></div><div class="dock">'+btn('help',icon('help'),'round help')+btn('collection',icon('cards')+'<span>Koleksi</span>','library')+btn('lobby',icon('play')+'Main remi','play')+btn('tour',icon('map'),'round tour')+btn('sound',icon(silent()?'silent':'sound'),'round speaker')+'</div>'
 for(const [k,v] of Object.entries({tour:'Peta tujuan',help:'Cara main',sound:'Suara',profile:'Edit karakter',collection:'Koleksi'}))$('[data-a='+k+']').setAttribute('aria-label',v)
 world=mountWorld($('#village'),{avatar:user.avatar,outfit:user.outfit,fruitReady:k=>!(user.trees[k]>Date.now()),enter:visit,hasMission:hasMissionAt})
}
const story=stories({user,save,show,btn,msg,world:()=>{if(place>=0&&!online)home();return world},dlg,refresh:refreshWallet})
setInterval(()=>{const c=$('.vClock');if(c)c.textContent=clock(minute())},500)
const economy=activities(user,{save,btn,show,msg,dlg,refresh:refreshWallet,onStyleChange:()=>{if(online?.private&&online.me===online.host)sync('style',{style:user.houseStyle})}})
function refreshWallet(){
 const el=$('[data-a=wallet]')
 if(el)el.innerHTML=coin+user.coins
}
function visit(i){
 if(dlg.open||state)return
 sound('deal')
 if(i>=20){const roomId=routine(i-20).inside;if(roomId!=null)visit(roomId);return story('talk'+(i-20))}
 if(i>=10){economy.harvest(i-10);return}
 world?.();place=i;going=false
 root.innerHTML='<div id="inside"><div class="roomTop">'+btn('outside',icon('arrow')+'Keluar')+'<b id="roomTitle">'+names[i]+'</b><div style="display:flex;gap:6px;align-items:center">'+(!online?btn('tour',icon('map'),'icon'):'')+btn('wallet',coin+user.coins)+'</div></div><div id="floor"></div><div id="roomTools"></div></div>'
 world=room($('#floor'),i,user,interact,()=>online,hasMissionAt)
 roomTools()
 if(i===2&&!online&&user.registered){
  sync('create',{size:user.houseSize||3,decks:user.houseDecks||2,private:true,houseCode:user.houseCode},true)
 }else if(i===6&&!online){
  action('join')
 }
}
function roomTools(){
 if(!$('#roomTools'))return
 if(online?.private){
  const r=online,me=r.members[r.me],host=r.me===r.host
  const seatedCount=r.members.filter(m=>m.seated).length,ready=seatedCount===r.size
  $('#roomTitle').textContent='Rumah '+r.members[0].name
  const seatBtn=r.inGame&&!r.game?btn('watch','Nonton meja','primary'):btn(me.seated?'stand':'seat0',me.seated?'Berdiri':seatedCount>=r.size?'Meja penuh':'Duduk','primary',!me.seated&&seatedCount>=r.size)
  const next=btn('copy',r.code+' · Salin')+'<b>'+r.members.length+' di rumah · Meja '+seatedCount+'/'+r.size+'</b>'+btn('emoteMenu',icon('chat'),'icon')+seatBtn+(host?btn('tableConfig','Atur meja ('+r.size+'p · '+r.decks+'d)')+btn('begin',ready?'Mulai':'Tunggu '+seatedCount+'/'+r.size,'primary',!ready):'')
  if($('#roomTools').innerHTML!==next)$('#roomTools').innerHTML=next
  $('[data-a=wallet]').disabled=true
 }else{
  const labels=[['Jual jeruk','Bantu warung'],['Duduk & main','Galeri kartu'],['Duduk di karpet','Isi rumah'],['Tantang Cimol','Galeri kartu'],['Lihat baju','Pilah kain'],['Perabot','Susun peti'],['Kode undangan','Kembali'],['Racik kopi','Santai']][place]
  $('#roomTools').innerHTML=labels.map((t,i)=>btn('seat'+i,t,i?'':'primary')).join('')
 }
}
function interact(a){
 if(a.startsWith('talk'))return story(a)
 sound('tap')
 if(a==='join')return action('join')
 if(a==='stand')return sync('stand')
 if(a==='outside')return action('outside')
 if(a==='sit'){
  if(online?.private)return sync('sit')
  return lobby(place===2)
 }
 if(a==='sitCafe'){msg('Nikmati kopi hangat sambil ngobrol di Kafe!');return}
 if(online?.private&&a==='decor'){
  if(online.me===online.host)return economy.act('decor',place)
  show('Koleksi tuan rumah','<p>'+online.decor.length+' perabot terpasang</p>');return
 }
 economy.act(a,place)
}
let pausedAt=null
function pauseOffline(){
 if(!state||online||state.phase==='end')return
 if(document.hidden||dlg.open){
  pausedAt??=Date.now()
  clearTimeout(timer)
 }else if(pausedAt!=null){
  local.deadline+=Date.now()-pausedAt
  state.deadline=local.deadline
  pausedAt=null
  scheduleBot()
 }
}
document.addEventListener('visibilitychange',pauseOffline)
new MutationObserver(pauseOffline).observe(dlg,{attributes:true,attributeFilter:['open']})
function countdown(){
 const el=$('#turnClock')
 if(!state||state.phase==='end'||!el||pausedAt!=null)return
 if(!online&&state.turn!==0&&read('botTempo')==='step'){el.textContent='Jeda';el.classList.remove('urgent');return}
 const left=Math.max(0,Math.ceil((state.deadline-Date.now()-(online?offset:0))/1000))
 el.textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
 el.classList.toggle('urgent',left<=15)
 const clock=$('#scoreClock');if(clock)clock.textContent=el.textContent
 if(!online&&left===0&&expireTurn(local)){
  dlg.close();offline();msg('Waktu habis · Giliran diselesaikan otomatis')
 }
}
setInterval(countdown,250)
function lobby(priv=false){
 const option=(a,title,art)=>btn(a,icon(art)+'<span>'+title+'</span>'+icon('arrow'),'option')
 show(priv?'Rumahku':'Pos Ronda','<div class="stack">'+(!priv?(local?option('resume',local.phase==='end'?'Lanjut pertandingan':'Lanjut ronde '+local.round,'play'):'')+option('offline','Lawan bot','bot')+option('list','Cari meja publik','people'):'')+option(priv?'private':'public',priv?'Buat meja privat':'Buat meja publik','plus')+(!priv?option('join','Masukkan kode','key'):'')+(read('room')?option('return','Kembali ke meja','arrow'):'')+'</div>')
}
function setup(mode){
 show(mode==='offline'?'Lawan bot':'Buat meja '+(mode==='private'?'privat':'publik'),'<label>Pemain termasuk kamu<select id="size"><option>2</option><option selected>3</option><option>4</option><option>5</option></select></label><label>Jumlah dek<select id="decks"><option>1</option><option selected>2</option></select></label><small id="stock"></small>'+(mode==='offline'?'<label>Tempo bot<select id="tempo"><option value="step">Per langkah</option><option value="slow">Santai</option><option value="normal">Normal</option><option value="fast">Cepat</option></select></label>':'')+btn('start-'+mode,mode==='offline'?'Mulai ronde':'Buat meja','primary wide'))
 const size=$('#size'),decks=$('#decks')
 let chosen=false
 function stock(){
  const left=52*Number(decks.value)-7*Number(size.value)-1
  $('#stock').textContent=left+' kartu tersisa di dek'+(left<25?' · Ronde pendek':'')
 }
 size.onchange=()=>{if(!chosen)decks.value=size.value==='2'?'1':'2';stock()}
 decks.onchange=()=>{chosen=true;stock()}
 if($('#tempo'))$('#tempo').value=read('botTempo')||'slow'
 stock()
}
async function api(op,extra={}){
 const session=online||read('room')
 const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,token:session?.token,code:session?.code,v:session?.v,playerId:user.playerId,name:user.name,avatar:user.avatar,outfit:user.outfit,...(op==="create"&&extra.private?{decor:user.decor,style:user.houseStyle}:{}),...(op==="poll"&&online?.private&&!state?world?.pos?.():{}),...extra})})
 const data=await r.json();if(data.error)throw Error(data.error);return data
}
async function sync(op,extra,silent=false){
 if(busy){if(op!=="poll")setTimeout(()=>sync(op,extra,silent),100);return}
 busy=true
 try{
  const r=await api(op,extra)
  if(op==='leave'){save('room',null);home();return}
  offset=r.now-Date.now()
  if((r.game||!r.private)&&op==='poll'&&online?.v===r.v&&online.host===r.host&&online.members.length===r.members.length)return
  online=r;save('room',{token:r.token,code:r.code})
  clearInterval(poll);poll=setInterval(()=>sync('poll'),r.private&&!r.game?140:900)
  if(r.game){watching=false;if(op!=='poll'||!state||state.phase==='end'||state.turn!==r.game.turn)dlg.close();render(r.game)}
  else if(r.private){
   if(r.spectate&&watching){renderSpectator(r.spectate);return}
   const endedWhileWatching=!r.inGame&&watching
   if(!r.inGame){state=null;watching=false}
   if(r.inGame&&op==='join'){
    msg('Permainan sedang berlangsung · Klik Nonton meja untuk melihat')
   }
   if(endedWhileWatching||place!==2||!$('#floor')||op==='join'||op==='resume'||op==='backHouse'){
    dlg.close();visit(2)
   }else roomTools()
  }
  else{
   show('Meja '+r.code,'<p>'+r.members.length+' / '+r.size+' pemain · '+r.decks+' dek</p>'+(r.invite?'<small>Wi-Fi · '+r.invite+'</small>':'')+r.members.map(m=>'<p>'+avatar(m.avatar)+' '+esc(m.name)+'</p>').join('')+'<div class="stack">'+btn('copy','Salin undangan')+(!r.me?btn('begin','Mulai main','primary',r.members.length!==r.size):'Menunggu tuan rumah')+btn('leave','Keluar')+'</div>')
  }
 }catch(e){if(silent)return;if(op!=='poll')msg(e.message);else if(e.message.includes('Sesi')||e.message.includes('ditemukan')){home();msg(e.message)}else msg('Menyambung ulang…')}
 finally{busy=false}
}
function offline(){
 if(!local.deadline)local.deadline=Date.now()+TURN_MS
 save('local',local);render(view(local,0))
 scheduleBot()
}
function scheduleBot(){
 clearTimeout(timer)
 if(!state||online||pausedAt!=null||local.phase==='end'||local.turn===0)return
 if(read('botTempo')==='step')return
 timer=setTimeout(()=>{
  if(document.hidden||dlg.open){pauseOffline();return}
  bot(local);offline()
 },botDelay(local.phase,read('botTempo')||'slow'))
}
function move(a,c,confirmed=false){
 if(!confirmed&&a==='discard'&&state.took&&wouldBust(state.players[state.me].hand.length)){
  show('Tetap buang?', '<p>Setelah buang, tersisa '+(state.players[state.me].hand.length-1)+' kartu. Kamu Ngebom dan ronde langsung selesai untuk semua pemain.</p>'+btn('x','Susun lagi','primary wide')+btn('bust'+c,'Tetap buang','wide'))
  return
 }
 if(online){selected=null;picks=[];return sync('move',{a,c})}
 if(!expireTurn(local))commit(local,0,a,c)
 selected=null;picks=[]
 offline()
}
function card(c,act='',extra=''){
 return btn(act,label(c).slice(0,-1)+'<span>'+label(c).slice(-1)+'</span>'+(rank(c)===state.j?'<small>★</small>':''),'card '+([1,2].includes(suit(c))?'red ':'')+extra,!act)
}
const back=()=>cardArt(user.skin)
function renderSpectator(s){
 world?.();world=null;state=null
 root.innerHTML=spectatorHTML({s,avatar,esc,btn})
}
const quickEmotes=['Halo! 👋','Gas remi! 🃏','Tunggu bentar ⏳','Ceki nih! 🔥','Waduh! 😅','GG! 👏']
function render(s){
 world?.();world=null
 const before=capture(),prev=state;state=s
 const p=s.players[s.me],mine=s.turn===s.me,draw=s.phase==='draw',end=s.phase==='end',turn=s.players[s.turn]
 if(!mine||s.phase==='ceki'||prev?.phase!==s.phase||prev?.turn!==s.turn){selected=null;picks=[]}
 if(end){
  let reward=s.winner===s.me?32:12
  if(prev&&prev.phase!=='end'){
   sound("win");user.rounds++
   if(s.winner===s.me){
    user.wins=(user.wins||0)+1
    if(s.catchReveal)user.cekiCatches=(user.cekiCatches||0)+1
    if(s.revealedCover!=null&&rank(s.revealedCover)===s.j)user.jokerCloses=(user.jokerCloses||0)+1
   }
   if(s.champ===s.me){user.matchWins=(user.matchWins||0)+1;reward+=50}
   user.coins+=reward;save('profile',user)
  }else if(s.champ===s.me)reward+=50
  dlg.close()
  document.querySelectorAll('.flyingBack').forEach(el=>el.remove())
  const cover=s.revealedCover
  const proof=s.catchReveal?captureRecap(s,esc):''
  const scores='<div class="result"><section><small>RONDE '+s.round+' · +'+reward+' koin</small><h2>'+esc(s.champ!=null?s.players[s.champ].name+' menang pertandingan!':s.note)+'</h2>'+(p.turns!=null?'<p class="turnSummary">'+p.turns+' giliranmu'+(p.firstRivalCeki!=null?' · Ceki lawan pertama setelah '+p.firstRivalCeki+' giliranmu':' · Lawan belum Ceki')+'</p>':'')+roundTable(s,esc)+'<p>Target 500 poin · Skor minimal 0</p><div class="stack">'+(!online||online.host===s.me?btn('next',s.champ!=null?'Main lagi':'Ronde berikutnya','primary'):'Menunggu tuan rumah')+(online?.private?btn('backHouse','Kembali ke rumah')+btn('leave','Keluar dari rumah'):btn('leave','Kembali ke kampung'))+'</div></section></div>'
  if(cover!=null&&prev&&prev.phase!=='end'&&$('.table')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   animateClose(root,s,paper(s,cover),back(),esc(s.note),proof,scores)
  }else root.innerHTML=scores
  return
 }
 const hand=ordered(p.hand,s,(online?.code||'local')+'-'+s.round+'-'+s.pile[0],quickSort)
 quickSort=false
 const emotes=online?(online.private?online.members.filter(m=>m.seated):online.members).map(m=>m.emote||''):s.players.map((_,k)=>k===0&&localEmote&&Date.now()<localEmote.until?localEmote.text:'')
 root.innerHTML=tableHTML({s,p,mine,manualBot:!online&&!mine&&read('botTempo')==='step',draw,turn,selected,picks,btn,avatar,back,esc,card,hand,emotes})
 $('.table').classList.toggle('atHome',!!online?.private)
 $('.table').dataset.phase=mine?s.phase:'waiting'
 document.documentElement.style.setProperty('--motif',motif(user.skin))
 countdown()
 transition(before,prev,s)
 if(prev&&s.players.some((q,i)=>q.set&&!prev.players[i]?.set))sound('win')
}
async function action(a){
 if(a.startsWith('inspect')&&state?.phase==='end'){
  const button=$('[data-a="'+a+'"]'),panel=$('#roundCards')
  if(!button||!panel)return
  const open=button.getAttribute('aria-expanded')!=='true'
  for(const el of root.querySelectorAll('.inspectSeat'))el.setAttribute('aria-expanded',String(el===button&&open))
  panel.innerHTML=open?roundCards(state,Number(a.slice(7)),esc):''
  if(open&&panel.offsetHeight<$('.result section').clientHeight)panel.scrollIntoView({block:'nearest'})
  return
 }
 if(a==='watch'&&online?.spectate){watching=true;renderSpectator(online.spectate);return}
 if(a==='unwatch'){watching=false;visit(2);return}
 if(a==='emoteMenu'){show('Sapa cepat','<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">'+quickEmotes.map((t,i)=>btn('sendEmote'+i,t)).join('')+'</div>');return}
 if(a.startsWith('sendEmote')){
  dlg.close();const t=quickEmotes[+a.slice(9)]
  if(!t)return
  if(online)await sync('emote',{text:t})
  else if(state&&state.phase!=='end'){
   localEmote={text:t,until:Date.now()+3500};render(state)
   setTimeout(()=>{if(!online&&state&&state.phase!=='end'&&localEmote&&Date.now()>=localEmote.until)render(state)},3600)
  }
  return
 }
 if(story(a)||economy.act(a,place))return
 if(a==='outside'){
  if(online)return show('Keluar dari rumah?',btn('leave','Tinggalkan undangan','primary'))
  return home()
 }
 if(a.startsWith('seat')){world?.go(+a.slice(4));return}
 if(a==='stand')return sync('stand')

 if(a==='x'){if(online&&!state&&!online.private)return sync('leave');dlg.close();return}
 if(a==='stepBot'){
  if(!online&&local&&local.turn!==0&&local.phase!=='end'&&read('botTempo')==='step'){
   bot(local);offline()
  }
  return
 }
 if(a.startsWith('bust')){
  dlg.close()
  if(state?.turn===state?.me&&state?.phase==='discard'&&state.took&&wouldBust(state.players[state.me].hand.length))await move('discard',+a.slice(4),true)
  return
 }
 if(a==='scores'&&state&&state.phase!=='end'){show('Tabel skor',standings(state,esc,avatar,!!online));countdown();return}
 if(a==='sort'){quickSort=true;render(state)}
 else if(a==='sound'){toggleSound();$('.speaker').innerHTML=icon(silent()?'silent':'sound');msg(silent()?'Suara mati':'Suara aktif')}
 else if(a==='tour'){
  const mx=x=>(x+1150)/2300*320,my=y=>(y+650)/1350*210
  const curPos=place>=0&&mapSites[place]?{x:mapSites[place].x,y:mapSites[place].y+28}:world?.pos?.()||{x:0,y:41}
  const dots=mapSites.map((s,i)=>{
   const px=mx(s.x),py=my(s.y)
   return '<g class="mmPin" data-a="go'+i+'" style="cursor:pointer"><circle cx="'+px+'" cy="'+py+'" r="11" fill="'+(place===i?'#ffbf4e':'#fff6dc')+'" stroke="#4a302a" stroke-width="2"/><text x="'+px+'" y="'+(py+4)+'" text-anchor="middle" font-size="10" font-weight="900" fill="#4a302a">'+(i+1)+'</text><text x="'+px+'" y="'+(py+21)+'" text-anchor="middle" font-size="8.5" font-weight="800" fill="#3a241b">'+s.title+'</text></g>'
  }).join('')
  const npcs=residents.map((n,i)=>{
   const rt=routine(i),sa=mapSites[rt.from],sb=mapSites[rt.to]
   const nx=rt.inside!=null?sa.x:sa.x+(sb.x-sa.x)*rt.progress
   const ny=rt.inside!=null?sa.y+26:sa.y+(sb.y-sa.y)*rt.progress
   return '<circle cx="'+mx(nx)+'" cy="'+my(ny)+'" r="4.5" fill="#4f997f" stroke="#fff" stroke-width="1.4" pointer-events="none"><title>'+n.name+'</title></circle>'
  }).join('')
  const svg='<svg viewBox="0 0 320 210" style="width:100%;border-radius:14px;border:2px solid #4a302a;background:#c5d896;display:block;margin-bottom:8px"><path d="M185 0 C175 70, 200 130, 175 210" stroke="#70b7be" stroke-width="22" fill="none"/><path d="M40 105 L280 105 M160 25 L160 185" stroke="#edd2a1" stroke-width="14" stroke-linecap="round"/><path d="M40 105 L280 105 M160 25 L160 185" stroke="#d9b57e" stroke-width="2" stroke-dasharray="6 6"/>'+dots+npcs+'<circle cx="'+mx(curPos.x)+'" cy="'+my(curPos.y)+'" r="6.5" fill="#df4c55" stroke="#fff" stroke-width="2" pointer-events="none"/><rect x="'+(mx(curPos.x)-19)+'" y="'+(my(curPos.y)-25)+'" width="38" height="15" rx="7.5" fill="#c6343e" stroke="#fff" stroke-width="1.4" pointer-events="none"/><text x="'+mx(curPos.x)+'" y="'+(my(curPos.y)-14.5)+'" text-anchor="middle" font-size="8.5" font-weight="900" fill="#fff" pointer-events="none">Kamu</text></svg>'
  show('Mini Map Kampung',svg+'<small style="display:block;margin-bottom:6px">● <b style="color:#df4c55">Merah</b>: Kamu · ● <b style="color:#4f997f">Hijau</b>: Warga · Ketuk tujuan:</small><div class="stack">'+names.map((n,i)=>btn('go'+i,icon('map')+'<span>'+(i+1)+'. '+n+'</span>'+icon('arrow'),'option')).join('')+'</div>')
 }
 else if(a.startsWith('go')){const dest=+a.slice(2);dlg.close();if(place>=0&&!online){home();setTimeout(()=>world?.go(dest),60)}else world?.go(dest)}
 else if(a==='profile')show('Karakter','<div class="avatars">'+[0,1,2,3,4].map(i=>btn('avatar'+i,avatar(i),i===user.avatar?'primary':'')).join('')+'</div><label>Nama<input id="name" maxlength="14" value="'+esc(user.name)+'"></label><div style="background:#fff9eb;border:1px solid #d5b47c;border-radius:12px;padding:10px 12px;margin:10px 0"><small style="display:block">'+(authToken?'☁️ <b>Akun Cloud aktif</b>':'⚠️ Belum terhubung ke Cloud')+'</small><small style="display:block">ID Pemain: <b>'+esc(user.playerId)+'</b></small><small style="display:block">Kode Rumah: <b>'+esc(user.houseCode)+'</b></small></div>'+btn('copyHouse','Salin kode rumah','wide')+btn('save','Simpan','primary wide')+(authToken?btn('logout','Keluar Akun','wide'):btn('openCloud','Simpan ke Akun Cloud','wide'))+btn('leaderboard','Papan Peringkat','wide'))
 else if(a==='openCloud')openSignup('register')
 else if(a==='authTab-register')openSignup('register')
 else if(a==='authTab-login')openSignup('login')
 else if(a==='logout'){
  authToken=null;setCookie('remi_auth','',0);localStorage.removeItem('authToken');localStorage.removeItem('profile');localStorage.removeItem('room')
  user={name:'',avatar:0,rounds:0,skin:0,registered:false,playerId:'PLR-'+hex(3),houseCode:hex(3),coins:25,fruit:0,trees:{},cool:{},outfit:0,decor:[],outfits:[],wins:0,matchWins:0,cekiCatches:0,jokerCloses:0,questsDone:0,houseStyle:{wall:0,floor:0,rug:0},walls:[0],floors:[0],rugs:[0],skins:[0]}
  home();openSignup('login')
 }
 else if(a==='leaderboard'){
  const data=await api('leaderboard')
  const rows=(data.list||[]).map((p,i)=>'<div class="merch"><b>'+(i+1)+'. '+esc(p.name)+'</b><small>🏆 '+p.matchWins+' · Menang '+p.wins+' · '+coin+p.coins+'</small></div>').join('')||'<p>Belum ada data pemain.</p>'
  show('Papan Peringkat Kampung',rows)
 }
 else if(a.startsWith('avatar')){$('.avatars .primary').classList.remove('primary');$('[data-a='+a+']').classList.add('primary')}
 else if(a==='signup'){
  const username=$('#name').value.trim(),pin=$('#pin')?.value||''
  if(!username)return msg('Masukkan username dulu')
  if(pin.length<4)return msg('PIN/Password minimal 4 karakter')
  const av=+$('.avatars .primary').dataset.a.at(-1)
  const data=await api('register',{username,pin,avatar:av,profile:{...user,avatar:av}})
  authToken=data.authToken;save('authToken',authToken)
  user={...user,...data.profile}
  localStorage.setItem('profile',JSON.stringify(user))
  home();msg('Akun Cloud siap! Progres tersimpan otomatis')
  if(pendingInvite){const c=pendingInvite;pendingInvite=null;visit(6);show('Undangan '+c,btn('room'+c,'Gabung meja','primary'))}
 }
 else if(a==='login'){
  const username=$('#loginId').value.trim(),pin=$('#loginPin').value
  if(!username||!pin)return msg('Isi username/ID dan PIN dulu')
  const data=await api('login',{username,pin})
  authToken=data.authToken;save('authToken',authToken)
  user={...user,...data.profile}
  localStorage.setItem('profile',JSON.stringify(user))
  home();msg('Selamat datang kembali, '+user.name+'!')
  if(pendingInvite){const c=pendingInvite;pendingInvite=null;visit(6);show('Undangan '+c,btn('room'+c,'Gabung meja','primary'))}
 }
 else if(a==='copyHouse'){try{await navigator.clipboard.writeText(location.origin+'/?room='+user.houseCode);msg('Kode rumah '+user.houseCode+' tersalin')}catch{msg('Kode rumah '+user.houseCode)}}
 else if(a==='save'){user.avatar=+$('.avatars .primary').dataset.a.at(-1);user.name=$('#name').value.trim()||'Tamu';save('profile',user);home()}
 else if(a==='tableConfig'&&online?.private&&online.me===online.host){
  show('Atur meja','<label>Pemain di meja<select id="size">'+[2,3,4,5].map(n=>'<option value="'+n+'"'+(online.size===n?' selected':'')+'>'+n+'</option>').join('')+'</select></label><label>Jumlah dek<select id="decks">'+[1,2].map(n=>'<option value="'+n+'"'+(online.decks===n?' selected':'')+'>'+n+'</option>').join('')+'</select></label>'+btn('saveConfig','Simpan meja','primary wide'))
 }
 else if(a==='saveConfig'){
  const size=+$('#size').value,decks=+$('#decks').value
  user.houseSize=size;user.houseDecks=decks;save('profile',user)
  dlg.close();await sync('config',{size,decks})
 }
 else if(a==='lobby'){world?.go(1)}
 else if(a==='help')show('Cara main','<p>'+(matchMedia('(pointer:fine)').matches?'WASD atau panah untuk berjalan. Tekan E untuk berinteraksi.':'Seret layar untuk analog berjalan dan ketuk objek untuk berinteraksi.')+' Klik jam untuk jadwal misi. Masuk Pos Ronda dan duduk untuk main. Setiap giliran 75 detik. Setelah itu bot menyelesaikannya.</p><p>Saat tangan penuh, usap ke samping untuk menggulir atau tahan sebentar lalu geser untuk mengatur urutan. Ketuk satu kartu untuk membuang atau beberapa untuk turun manual.</p><p>Seri lengkap di tangan boleh diturunkan sebelum ambil. Ambil satu kartu dari dek, atau pilih dulu kartu bekal di tangan lalu ketuk sampah untuk mengeruk. Hanya kombinasi sasaran yang turun. Setelah keruk, kamu boleh menurunkan kombinasi tambahan. Batas 7 kartu dihitung setelah buang. Dari 8 kartu, buang 1 aman. Jika sisanya 8 atau lebih, kamu Ngebom dan ronde selesai untuk semua pemain. Setelah ambil dek, penurunan kartu selalu manual.</p><p><b>Seri</b> · Angka 2–10 hanya dengan angka (contoh 5♥ 6♥ 7♥), dan J-Q-K hanya dengan J-Q-K (tidak boleh dicampur angka). Turunkan Seri tanpa Joker terlebih dahulu. Setelah itu kamu boleh menurunkan Tris dan memakai Joker, termasuk pada giliran yang sama. Kombinasi yang sudah turun di meja tidak boleh ditambah kartu lagi.</p><p><b>Tris</b> · 8♣ 8♦ 8♥. Pada dua dek, empat kartu senilai boleh mengulang kembang. As hanya dengan As (boleh dibantu Joker setelah Seri pertama). Empat As tidak dapat menggantikan Seri awal.</p><p><b>★ Joker</b> bisa menjadi J untuk Q dan K sekembang setelah Seri pertama. Joker tidak boleh dipakai untuk Seri pertama. Dibuang berarti mengunci semua kartu sebelumnya.</p><p>Buang satu kartu. Saat Set, tekan Ceki setelah membuang kartu. Kartu tunggu bertanda * hanya bisa menutup dari dek. Jika kamu membuang kembali kartu yang baru diambil tanpa mengubah tangan, Ceki tetap berlaku. Hanya pemain aktif berikutnya yang bisa menangkap. Ketuk langsung buangan terakhir tanpa memilih bekal untuk menangkap, atau ambil dari dek untuk melanjutkan. Tekan Tutup setelah mendapat kartu penentu dari dek. Pada dua dek, Tris penutup boleh memakai dua salinan kartu yang sama. Poin kartu: 2–10 bernilai 5, J/Q/K 10, As 15, Joker sisa −25. Bonus kartu penutup: angka +50, gambar +100, As +150, Joker +250. Pemain yang tertangkap kena minus sebesar bonus kartu penutup (−50/−100/−150/−250). Salah makan atau buang −50, salah tutup −150. Memilih kartu tidak didenda. Skor minimal 0. Pemimpin tunggal dengan 500 poin atau lebih menang.</p>')
 else if(['offline','public','private'].includes(a))setup(a)
 else if(a.startsWith('start-')){
  const size=+$('#size').value,decks=+$('#decks').value
  if(a==='start-offline'){
   save('botTempo',$('#tempo').value)
   local=deal(Array.from({length:size},(_,i)=>i?{name:['','Mochi','Oyen','Cimol','Boba'][i],avatar:(i+user.avatar)%5,bot:true}:user),decks)
   dlg.close();offline()
  }else await sync('create',{size,decks,private:a==='start-private',...(a==='start-private'?{houseCode:user.houseCode}:{})})
 }else if(a==='resume'){dlg.close();if(local.phase==='end'&&local.champ==null)local=deal(local.players,local.decks,local.round+1);local.deadline=Date.now()+TURN_MS;local.players[0].outfit=user.outfit;offline()}
 else if(a==='join')show('Masuk Rumah Teman','<input id="code" maxlength="6" placeholder="Kode rumah (6 karakter)">'+btn('enter','Masuk','primary wide'))
 else if(a==='enter')await sync('join',{code:$('#code').value.trim().toUpperCase()})
 else if(a==='list'){const data=await api('list');show('Meja publik','<div class="stack">'+(data.map(r=>btn('room'+r.code,esc(r.name)+' · '+r.n+'/'+r.size)).join('')||'<p>Belum ada meja terbuka.</p>')+btn('public','Buat meja publik','primary')+'</div>')}
 else if(a.startsWith('room'))await sync('join',{code:a.slice(4)})
 else if(a==='return')await sync('resume')
 else if(a==='copy'){try{await navigator.clipboard.writeText((location.protocol==='https:'?location.origin:online.invite||location.origin)+'/?room='+online.code);msg('Undangan tersalin')}catch{msg('Kode meja '+online.code)}}
 else if(a==='begin')await sync('start')
 else if(a==='next'){if(online)await sync('next');else{local=deal(local.players.map(p=>({...p,score:local.champ!=null?0:p.score})),local.decks,local.champ!=null?1:local.round+1);offline()}}
 else if(a==='exit'){
  if(online?.private)show('Keluar dari meja?',btn('backHouse','Kembali ke rumah','primary wide')+btn('leave','Keluar dari rumah','wide'))
  else show('Kembali ke kampung?',btn('leave',online?'Tinggalkan meja':'Simpan dan keluar','primary'))
 }
 else if(a==='backHouse'){
  dlg.close();state=null;watching=false
  if(online)await sync('backHouse')
 }
 else if(a==='leave'){if(online)await sync('leave');else{if(local?.phase==='end'&&local.champ!=null){local=null;save('local',null)}home()}}
 else if(a.startsWith('pick')){if(state.turn!==state.me||!['draw','discard'].includes(state.phase))return;const x=+a.slice(4);picks=picks.includes(x)?picks.filter(y=>y!==x):[...picks,x];selected=state.phase==='discard'&&picks.length===1?picks[0]:null;render(state)}
 else if(a.startsWith('take')){
  const extra=state.pile.slice(+a.slice(4)),me=state.players[state.me]
  if(state.offer&&extra[0]===state.offer.card&&capturePlan(me,state.j,extra[0],picks))return move('take',{card:extra[0],picks:[...picks]})
  const q=takePlan(me,state.j,extra,picks)
  if(!q){
   if(!me.groups.some(g=>g.run)&&picks.some(x=>rank(x)===state.j))return msg('Seri pertama tidak boleh memakai Joker')
   if(!me.groups.some(g=>g.run)&&picks.length===2&&picks.every(x=>suit(x)===suit(extra[0])&&Math.abs(rank(x)-rank(extra[0]))===1))return msg('Belum boleh makan tengah. Siapkan dua kartu berurutan dulu.')
   if(!picks.length)return msg('Pilih dulu kartu bekal di tangan untuk mengeruk kartu ini')
   if(!me.groups.some(g=>g.run)&&picks.every(x=>rank(x)===rank(extra[0])))return msg(openingHint)
   return msg('Kartu bekal belum cocok dengan kartu ini')
  }
  const laid=q.groups.filter((g,i)=>!me.groups[i]||g.ids.length!==me.groups[i].ids.length)
  const rest=q.hand.length+' kartu di tangan · '+(q.hand.length-1)+' setelah buang'+(wouldBust(q.hand.length)?'. Turunkan lagi agar tidak Ngebom.':'')
  show('Keruk '+extra.length+' kartu?','<p>Ambil: '+extra.map(label).join(' ')+'</p>'+(laid.length?'<p>Turun: '+laid.map(g=>meldLabel(g,state.j)).join(' · ')+'</p>':'')+'<p>'+rest+'</p>'+btn('confirm'+extra[0],'Ambil dan turun','primary'))
 }else if(a.startsWith('confirm')){dlg.close();await move('take',{card:+a.slice(7),picks:[...picks]})}
 else await move(a,a==='close'?state.closeCard:a==='manual'?picks:selected)
}
document.addEventListener('carddrop',e=>{
 if(state?.phase==='discard'&&state.turn===state.me&&state.players[state.me].hand.includes(e.detail))
  Promise.resolve().then(()=>move('discard',e.detail)).catch(err=>msg(err.message))
})
document.onclick=e=>{
 const b=e.target.closest('[data-a]')
 if(b?.dataset.a){if(b.dataset.a!=='sound')sound('tap');action(b.dataset.a).catch(e=>msg(e.message))}
}
document.addEventListener('keydown',e=>{
 if(!dlg.open)return
 if(e.key==='Enter'&&e.target.id==='code')action('enter')
 if(e.key==='Enter'&&(e.target.id==='name'||e.target.id==='pin')&&!user.registered)action('signup')
 if(e.key==='Enter'&&(e.target.id==='loginId'||e.target.id==='loginPin'))action('login')
})
dlg.oncancel=e=>{if(!user.registered||online&&!state&&!online.private)e.preventDefault()}
home()
const code=new URLSearchParams(location.search).get('room')
if(authToken){
 setCookie('remi_auth',authToken)
 localStorage.setItem('authToken',JSON.stringify(authToken))
 api('profile_get',{authToken}).then(d=>{
  if(d?.profile){
   const changed=!user.registered||user.name!==d.profile.name||user.avatar!==d.profile.avatar
   user={...user,...d.profile}
   localStorage.setItem('profile',JSON.stringify(user))
   if(changed&&!state&&place<0)home()
   else{refreshWallet();const nm=$('.playerTab span');if(nm)nm.textContent=user.name}
   if(code&&/^[A-F0-9]{6}$/.test(code)){
    history.replaceState(null,'','/')
    visit(6);show('Undangan '+code,btn('room'+code,'Gabung meja','primary'))
   }else if(read('room')&&!online){
    sync('poll',{},true)
   }
  }
 }).catch(e=>{
  if(e.message.includes('tidak valid')){
   authToken=null;setCookie('remi_auth','',0);localStorage.removeItem('authToken')
   if(!user.registered)openSignup('login')
  }
 })
}else if(code&&/^[A-F0-9]{6}$/.test(code)){
 history.replaceState(null,'','/')
 if(!user.registered){pendingInvite=code;openSignup()}
 else{visit(6);show('Undangan '+code,btn('room'+code,'Gabung meja','primary'))}
}else if(!user.registered){
 openSignup()
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js')









