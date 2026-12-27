import {villageLesson,remiLesson} from './tutorial.js'
import {routine,residents,stories,clock,minute,windowFor,dayShort,dayIndex,syncClock,isShopOpen} from './stories.js'
import {room,places as names} from './interior.js'
import {activities} from './activities.js'
import {back as cardArt,motif,bagCap,bagUsed,bagSpaceFor,placedDecor} from './market.js'
import {DEFAULT_RULES,normalizeRules,minDecksFor,rulesSummary,TURN_MS,expireTurn,botDelay,wouldBust,waiting} from './game.js'
let place=-1,offset=0,going=false
import {mountWorld,sites as mapSites,worldPlots,worldStream,worldRoads,worldBridges} from './world.js'
import {portrait as avatar} from './actor.js'
import {tableDetails,tableHTML,spectatorHTML,captureRecap,standings,roundTable,roundCards,paper} from './table.js'
import {animateClose,capture,transition,ordered} from './motion.js'
import {sound,silent,audioSettings,environment} from './audio.js'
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
user={coins:25,fruit:0,bag:0,bagItems:[],trees:{},cool:{},outfit:0,decor:[],hiddenDecor:[],outfits:[],friends:[],wins:0,matchWins:0,cekiCatches:0,jokerCloses:0,questsDone:0,houseStyle:{wall:0,floor:0,rug:0},walls:[0],floors:[0],rugs:[0],skins:[0,...(user.rounds>=1?[1]:[]),...(user.rounds>=3?[2]:[])],...user}
user.fruit=Math.max(0,Math.floor(Number(user.fruit)||0))
user.hiddenDecor=Array.isArray(user.hiddenDecor)?user.hiddenDecor:[]
user.bagItems=Array.isArray(user.bagItems)?user.bagItems:[]
user.friends=Array.isArray(user.friends)?user.friends:[]
user.houseStyle={wall:0,floor:0,rug:0,...(user.houseStyle||{})}
user.walls=user.walls||[0];user.floors=user.floors||[0];user.rugs=user.rugs||[0]
if(savedProfile&&needsId)save('profile',user)
function openSignup(tab='register'){
 const tabs='<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0 12px">'+btn('authTab-register','Daftar',tab==='register'?'primary':'')+btn('authTab-login','Masuk',tab==='login'?'primary':'')+'</div>'
 if(tab==='login'){
  dlg.innerHTML='<h2>Masuk</h2><p>Lanjutkan permainanmu.</p>'+tabs+'<label>Username atau ID Pemain<input id="loginId" maxlength="16" placeholder="Contoh: Bagas atau PLR-1A2B3C"></label><label>PIN<input id="loginPin" type="password" maxlength="32" placeholder="Minimal 4 karakter"></label>'+btn('login','Masuk','primary wide')
 }else{
  dlg.innerHTML='<h2>Pilih kucingmu</h2><p>Simpan progres dan dapatkan kode rumah.</p>'+tabs+'<div class="avatars">'+[0,1,2,3,4,5,6,7].map(i=>btn('avatar'+i,avatar(i),i===user.avatar?'primary':'')).join('')+'</div><label>Username (3–14 karakter)<input id="name" maxlength="14" placeholder="Nama panggilanmu" value="'+esc(user.name)+'"></label><label>PIN<input id="pin" type="password" maxlength="32" placeholder="Minimal 4 karakter"></label>'+btn('signup','Daftar','primary wide')
 }
 if(!$('#start').hidden)dlg.insertAdjacentHTML('afterbegin','<button class="x" data-a="x" aria-label="Tutup">×</button>')
 if(!dlg.open)dlg.showModal()
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const btn=(a,t,cls='',disabled=false)=>'<button data-a="'+a+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+t+'</button>'
function show(t,body,kind=''){dlg.dataset.kind=kind;dlg.innerHTML='<button class="x" data-a="x" aria-label="Tutup"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'+'<h2>'+t+'</h2>'+body;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function msg(t){toast.textContent=t;toast.hidden=false;clearTimeout(msgTimer);msgTimer=setTimeout(()=>toast.hidden=true,3000);if(dlg.open)dlg.append(toast);else document.body.append(toast)}
function hasMissionAt(siteIdx){
 if(!isShopOpen(siteIdx))return false
 const hasRes=residents.some((n,i)=>{
  if(routine(i).inside!==siteIdx)return false
  const w=windowFor(n),q=user.quests?.[i]
  return w.open&&!(q?.start===w.start&&q?.done)
 })
 const hasMini=[0,3,4,5,7].includes(siteIdx)&&!(user.cool?.[siteIdx]>Date.now())
 return hasRes||hasMini
}
let onlinePlayers=0,incomingInvites=[]
function renderOnline(){
 const el=$('#onlineCount')
 if(el&&onlinePlayers>0)el.innerHTML='<i class="onlineDot"></i>'+onlinePlayers+' online'
}
function renderInviteBar(){
 let bar=$('#inviteBar')
 if(state||!incomingInvites.length){bar?.remove();return}
 const inv=incomingInvites[0]
 if(!bar){
  bar=document.createElement('div')
  bar.id='inviteBar'
  document.body.append(bar)
 }
 bar.innerHTML=avatar(inv.fromAvatar)+'<div class="inviteText"><b>'+esc(inv.fromName)+'</b><small>Mengajak main: '+(inv.isPrivate?'Rumah ':'Meja ')+esc(inv.code)+'</small></div><div class="inviteBtns">'+btn('acceptInv:'+inv.id+':'+inv.code,'Gabung','primary')+btn('dismissInv:'+inv.id,'Tutup')+'</div>'
}
async function openFriends(){
 let list=[]
 try{
  const d=await api('friends_list',{ids:user.friends||[]})
  list=d.list||[]
 }catch(e){msg(e.message)}
 const rows=list.length?list.map(f=>'<div class="friendRow">'+avatar(f.avatar)+'<div class="friendMeta"><b>'+esc(f.name)+'</b><small class="'+(f.online?'friendOnline':'friendOffline')+'">'+(f.online?'● Online':'Offline')+', '+esc(f.playerId)+'</small></div><div class="friendBtns">'+(online&&!state?btn('inviteFriend:'+f.playerId,'Undang',f.online?'primary':''):'')+btn('delFriend:'+f.playerId,'Hapus')+'</div></div>').join(''):'<p style="text-align:center;opacity:.8;margin:10px 0">Belum ada teman. Tambahkan pakai Username atau ID Pemain.</p>'
 show('Teman','<div class="friendIdBox"><small>ID Pemainmu: <b>'+esc(user.playerId)+'</b></small>'+btn('copyId','Salin ID')+'</div><div class="friendAdd"><input id="friendQuery" maxlength="16" placeholder="Username atau ID (PLR-...)"><button data-a="addFriend" class="primary">Tambah</button></div><div class="friendList">'+rows+'</div>')
}
async function pingOnline(){
 try{
  const d=await api('online')
  syncClock(d?.serverTime)
  if(Number.isFinite(d?.online)){onlinePlayers=d.online;renderOnline()}
  incomingInvites=Array.isArray(d?.invites)?d.invites:[]
  renderInviteBar()
 }catch{}
}
setInterval(()=>{if(!document.hidden&&!online)pingOnline()},15000)
function stopTv(){
 user.tvOn=false;user.tvVideo=null
 delete document.body.dataset.keepTv
 document.querySelector('#tvPlayer')?.remove()
}
const bagLabel=()=>icon('bag',18)+'<span>Tas</span><b>'+bagUsed(user)+'/'+bagCap(user)+'</b>'
function updateSpeakers(){
 for(const b of document.querySelectorAll('[data-a="sound"]')){
  b.innerHTML=icon(silent()?'silent':'sound')
  b.dataset.muted=String(silent())
  b.setAttribute('aria-haspopup','dialog')
  b.title=silent()?'Pengaturan suara (dibisukan)':'Pengaturan suara'
  b.setAttribute('aria-label',b.title)
 }
}
const speakerButton=()=>'<button class="icon speaker" data-a="sound" aria-label="Pengaturan suara">'+icon(silent()?'silent':'sound')+'</button>'
const startMenu=$('#start')
function closeMenu(){
 startMenu.hidden=true
 startMenu.replaceChildren()
 root.inert=false
}
function showMenu(){
 root.inert=true
 startMenu.hidden=false
 const choices=user.registered
  ? btn('continueGame',icon('play')+'Ke kampung','primary')+btn('startRemi',icon('cards')+'Main remi')
  : btn('authTab-register',icon('play')+'Daftar','primary')+btn('authTab-login','Masuk')
 startMenu.innerHTML='<div class="startContent">'+logo+
  (user.registered?'<div class="welcome">'+avatar(user.avatar)+esc(user.name)+'</div>':'')+
  '<div class="startChoices">'+choices+'</div><div class="startTools">'+btn('help',icon('help')+'Cara main')+
  btn('sound',icon(silent()?'silent':'sound'),'speaker')+'</div></div>'
 updateSpeakers()
}
function home(){
 closeMenu()
 stopTv()
 pausedAt=null
 place=-1;going=false
 clearTimeout(timer);clearInterval(poll);state=null;online=null;dlg.close()
 world?.()
 root.innerHTML='<button id="near"></button><div id="village" class="kampung"></div><div class="hud"><div class="brand">'+logo+'</div>'+btn('journal',dayShort[dayIndex()]+' '+clock(minute()),'vClock')+'<div class="profileBar">'+btn('bag',bagLabel(),'bagBtn'+(bagSpaceFor(user,'catnip')<=0?' full':''))+btn('wallet',coin+user.coins)+btn('profile',avatar(user.avatar)+'<span>'+esc(user.name)+'</span>'+icon('edit'),'playerTab')+'</div></div><div id="onlineCount" class="onlineStatus" aria-live="polite"></div><div class="dock">'+btn('help',icon('help'),'round help')+btn('friends',icon('people'),'round friends')+btn('collection',icon('cards')+'<span>Koleksi</span>','library')+btn('lobby',icon('play')+'Main remi','play')+btn('tour',icon('map'),'round tour')+btn('sound',icon(silent()?'silent':'sound'),'round speaker')+'</div>'
 for(const [k,v] of Object.entries({tour:'Peta tujuan',help:'Cara main',friends:'Teman',sound:'Suara',profile:'Edit karakter',collection:'Koleksi',bag:'Tas'}))$('[data-a='+k+']').setAttribute('aria-label',v)
 updateSpeakers()
 renderOnline();renderInviteBar();pingOnline()
 world=mountWorld($('#village'),{avatar:user.avatar,outfit:user.outfit,accessory:user.accessory,fruitReady:k=>!(user.trees[k]>Date.now()),enter:visit,hasMission:hasMissionAt,user})
}
const story=stories({user,save,show,btn,msg,world:()=>{if(place>=0&&!online)home();return world},dlg,refresh:refreshWallet,onTask:destination=>{
 if(place!==destination)visit(destination)
 if(place===destination&&!dlg.open)economy.act('task',destination)
},onPlayBoba:()=>{
 const rules=read('customRules')||DEFAULT_RULES
 local=deal([user,{name:'Boba',avatar:4,bot:true},{name:'Mochi',avatar:1,bot:true}],2,1,rules)
 dlg.close();offline()
}})
environment(minute())
setInterval(()=>{environment(minute());const c=$('.vClock');if(c)c.textContent=dayShort[dayIndex()]+' '+clock(minute())},500)
const economy=activities(user,{save,btn,show,msg,dlg,canDecorate:()=>!online?.private||online.me===online.host,refresh:refreshWallet,onStyleChange:()=>{if(online?.private&&online.me===online.host)sync('style',{style:user.houseStyle,decor:placedDecor(user)})}})
function refreshWallet(){
 if(!online&&place===2)roomTools()
 const el=$('[data-a=wallet]')
 if(el)el.innerHTML=coin+user.coins
 const b=$('[data-a=bag]')
 if(b){b.innerHTML=bagLabel();b.classList.toggle('full',bagSpaceFor(user,'catnip')<=0)}
}
function directory(){
 const list=residents.map((n,i)=>{
  const p=routine(i),loc=p.inside===8?'Di kamar':p.inside==null?'Menuju '+names[p.to]:names[p.inside]
  return btn('roomOf'+i,avatar(n.avatar)+'<span>'+n.name+'<small>'+loc+'</small></span>'+icon('arrow'),'option')
 }).join('')
 show('Kos Sore','<div class="stack tenants">'+list+'</div>')
}
function visit(i,tenant=null){
 if(dlg.open||state)return
 sound('tap')
 if(i>=20){const roomId=routine(i-20).inside;if(roomId!=null&&isShopOpen(roomId))visit(roomId,roomId===8?i-20:null);return story('talk'+(i-20))}
 if(i>=10){economy.harvest(i-10);return}
 if(!isShopOpen(i))return story('shopWait'+i)
 if(i===6){action('join');return}
 if(i!==2)stopTv()
 world?.();place=i;going=false
 root.innerHTML='<div id="inside"><div class="roomTop">'+btn('outside',icon('arrow')+'Keluar')+'<b id="roomTitle">'+names[i]+'</b><div style="display:flex;gap:6px;align-items:center">'+speakerButton()+(!online?btn('tour',icon('map'),'icon'):'')+btn('bag',bagLabel(),'bagBtn'+(bagSpaceFor(user,'catnip')<=0?' full':''))+btn('wallet',coin+user.coins)+'</div></div><div id="floor">'+btn('journal',dayShort[dayIndex()]+' '+clock(minute()),'vClock')+'</div><div id="roomTools"></div></div>'
 $('[data-a=bag]')?.setAttribute('aria-label','Tas')
 world=room($('#floor'),i,user,interact,()=>online,hasMissionAt,tenant)
 roomTools()
 if(i===2&&!online&&user.registered){
  sync('create',{size:user.houseSize||3,decks:user.houseDecks||2,private:true,houseCode:user.houseCode},true)
 }else if(i===8&&!online){
  if(tenant==null)directory()
  else{
   $('#roomTitle').textContent='Kamar '+residents[tenant].name
   $('#roomTools').innerHTML=btn('resident'+tenant,'Temui '+residents[tenant].name,'primary')+btn('directory','Kamar lain')
  }
 }
}
function roomTools(){
 if(!$('#roomTools'))return
 if(online?.private){
  const r=online,me=r.members[r.me],host=r.me===r.host
  const seatedCount=r.members.filter(m=>m.seated).length,ready=seatedCount===r.size
  $('#roomTitle').textContent=r.me===0?'Rumahku':'Rumah '+r.members[0].name
  $('#inside [data-a=tour]')?.remove()
  const seatBtn=r.inGame&&!r.game?btn('watch','Nonton','primary'):btn(me.seated?'stand':'seat0',me.seated?'Berdiri':seatedCount>=r.size?'Meja penuh':'Duduk','primary',!me.seated&&seatedCount>=r.size)
  const next=btn('copy',r.code+'<span> (Salin)</span>')+ '<b class="capacity">Meja '+seatedCount+'/'+r.size+'</b>'+btn('friends',icon('people'),'icon')+btn('emoteMenu',icon('chat'),'icon')+seatBtn+(host?btn('homeItems','Rumah')+btn('tableConfig','Meja')+btn('begin',ready?'Mulai':'Tunggu','primary',!ready):'')
  const tools=$('#roomTools')
  if(tools.lastMarkup!==next){
   tools.className='privateTools'
   tools.innerHTML=next
   tools.lastMarkup=next
   tools.querySelector('[data-a=copy]').setAttribute('aria-label','Salin undangan '+r.code)
   tools.querySelector('[data-a=friends]').setAttribute('aria-label','Undang teman')
   tools.querySelector('[data-a=emoteMenu]').setAttribute('aria-label','Sapa')
  }
 }else{
  const labels=[['Jual catnip','Bantu warung'],['Duduk & main','Galeri kartu'],['Main remi','Isi rumah'],['Tantang Cimol','Galeri kartu'],['Lihat baju','Pilah kain'],['Perabot','Susun peti'],['Kode teman','Kembali'],['Racik kopi','Duduk'],['Daftar kamar','Kembali']][place]
  $('#roomTools').className=''
  $('#roomTools').lastMarkup=null
  $('#roomTools').innerHTML=place===8?btn('directory','Daftar kamar','primary')+btn('outside','Kembali'):((place===2?btn('wardrobe','Lemari')+(placedDecor(user).includes(1)?btn('tv','TV'):''):'')+labels.map((t,i)=>btn('seat'+i,t,i?'':'primary')).join(''))
 }
}
function interact(a){
 if(a==='directory'||a.startsWith('resident'))return action(a)
 if(a.startsWith('talk'))return story(a)
 sound('tap')
 if(a==='join')return action('join')
 if(a==='stand')return sync('stand')
 if(a==='outside')return action('outside')
 if(a==='sit'){
  if(online?.private)return introduceRemi(()=>sync('sit'))
  return lobby(place===2)
 }
 if(online?.private&&a==='decor'){
  if(online.me===online.host)return economy.act('decor',place)
  show('Koleksi tuan rumah','<p>'+online.decor.length+' perabot terpasang</p>');return
 }
 economy.act(a,place)
}
let pausedAt=null,localNextAt=0,localNextPausedAt=null,pendingScores=''
let practicing=false
const shouldPauseOffline=()=>!!state&&!online&&state.phase!=='end'&&(practicing||document.hidden||(dlg.open&&(dlg.dataset.kind!=='keep'||local.turn===0)))
function pauseOffline(){
 if(!state||online)return
 if(state.phase==='end'){
  if(document.hidden){localNextPausedAt??=Date.now()}
  else if(localNextPausedAt!=null){if(localNextAt>0)localNextAt+=Date.now()-localNextPausedAt;localNextPausedAt=null}
  return
 }
 if(shouldPauseOffline()){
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
 if(state?.phase==='end'){
  const nc=$('#nextClock')
  if(!online){
   if(document.hidden||!localNextAt)return
   const left=Math.max(0,Math.ceil((localNextAt-Date.now())/1000))
   if(nc)nc.textContent=left+'d'
   if(left===0){localNextAt=0;action('next')}
  }else if(online.nextAt){
   const left=Math.max(0,Math.ceil((online.nextAt-Date.now()-offset)/1000))
   if(nc)nc.textContent=left+'d'
   if(left===0&&!busy)sync('poll',{},true)
  }
  return
 }
 const el=$('#turnClock')
 if(!state||!el||pausedAt!=null)return
 if(!online&&state.turn!==0&&read('botTempo')==='step'){el.textContent='Jeda';el.classList.remove('urgent');return}
 const left=Math.max(0,Math.ceil((state.deadline-Date.now()-(online?offset:0))/1000))
 el.textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
 el.classList.toggle('urgent',left<=15)
 const clock=$('#scoreClock');if(clock)clock.textContent=el.textContent
 if(!online&&left===0&&expireTurn(local)){
  if(dlg.dataset.kind!=='keep')dlg.close()
  offline();msg('Waktu habis, giliran diselesaikan otomatis')
 }
}
setInterval(countdown,250)
function lobby(priv=false){
 const option=(a,title,art)=>btn(a,icon(art)+'<span>'+title+'</span>'+icon('arrow'),'option')
 show(priv?'Rumahku':'Pos Ronda','<div class="stack">'+(!priv?(local?option('resume',local.phase==='end'?'Lanjut pertandingan':'Lanjut ronde '+local.round,'play'):'')+option('offline','Lawan bot','bot')+option('list','Cari meja publik','people'):'')+option(priv?'private':'public',priv?'Buat meja privat':'Buat meja publik','plus')+(!priv?option('join','Masukkan kode','key'):'')+(read('room')?option('return','Kembali ke meja','arrow'):'')+'</div>')
}
function guide(rules){
 const r=normalizeRules(rules)
 const section=(name,body)=>'<details class="guide"><summary>'+name+'</summary><p>'+body+'</p></details>'
 const opening=[ 'Seri',...(r.allowTrisFirst?['Tris']:r.allowFourAcesOpen?['empat As']:[]) ].join(' atau ')
 const scoop={none:'Buka dulu sebelum mengeruk.',any:'Boleh keruk untuk membuka dengan kombinasi sah.',seri:'Untuk membuka Seri dari sampah, siapkan dua kartu berurutan di tangan.'}
 return '<p><b>'+r.targetScore+' poin</b>, '+TURN_MS/1000+' detik per giliran</p><p>Buka dengan '+opening+(r.allowJokerFirstRun?'.':' tanpa Joker.')+' Ambil dari dek atau keruk sampah. Turunkan kombinasi, lalu buang satu kartu.</p>'+
 section('Seri, Tris & Joker','Seri sekembang minimal tiga kartu, misalnya 5♥ 6♥ 7♥. J Q K terpisah dari angka. Tris berisi tiga atau empat kartu senilai. As hanya dengan As. Maksimal satu Joker per kombinasi.')+
 section('Keruk & batas kartu','Pilih bekal di tangan lalu ketuk kartu sampah. '+scoop[r.allowScoopBeforeRun]+(r.allowJokerScoop?'':' Joker tidak boleh jadi bekal.')+(r.allowBust?' Lebih dari '+r.maxHand+' kartu setelah buang berarti Ngebom.':' Tidak ada batas Ngebom.'))+
 section('Ceki & tutup','Saat Set, tekan Ceki setelah buang. Ketuk buangan terakhir tanpa bekal untuk menangkap. Tanda * berarti hanya bisa tutup dari dek. Tekan Tutup saat kartu penentu didapat.')+
 section('Skor','Angka '+r.valNumber+', J/Q/K '+r.valCourt+', As '+r.valAce+', Sisa Joker −'+r.jokerPenalty+'. Bonus tutup berturut-turut +'+r.bonusNumber+', +'+r.bonusCourt+', +'+r.bonusAce+', +'+r.bonusJoker+'. Pemimpin tunggal yang mencapai target menang.'+(r.noRunForfeit?' Tanpa kombinasi dasar, nilai kartu turun menjadi pengurang.':''))+
 section('Di kampung','Ketuk tujuan atau gunakan tombol arah. Ketuk kursi kosong untuk duduk. Ketuk lagi atau bergerak untuk berdiri. Buka jam untuk jadwal warga.')
}
function detectPreset(rules){
 const n=normalizeRules(rules)
 return JSON.stringify(normalizeRules(DEFAULT_RULES))===JSON.stringify(n)?'standar':'custom'
}
function rulesFormHTML(current){
 const r=normalizeRules(current),preset=detectPreset(r)
 const isCustom=preset==='custom'
 const targets=[...new Set([250,300,500,750,1000,1500,2000,3000,r.targetScore])].sort((a,b)=>a-b)
 return '<label class="rulePreset"><span>Preset aturan</span><select id="rulePreset">'+
  '<option value="standar"'+(isCustom?'':' selected')+'>Standar Remi Ceki</option>'+
  '<option value="custom"'+(isCustom?' selected':'')+'>Custom</option></select></label>'+
  '<label>Target poin<select id="rTarget">'+targets.map(v=>'<option value="'+v+'"'+(r.targetScore===v?' selected':'')+'>'+v+' poin</option>').join('')+'</select></label>'+
  '<details class="ruleBox'+(isCustom?'':' locked')+'"'+(isCustom?' open':' aria-disabled="true"')+'><summary>Aturan khusus</summary>'+
  '<label>Keruk sebelum Seri<select id="rScoop">'+
  '<option value="seri"'+(r.allowScoopBeforeRun==='seri'?' selected':'')+'>Hanya untuk buka Seri (Standar)</option>'+
  '<option value="any"'+(r.allowScoopBeforeRun==='any'?' selected':'')+'>Bebas (boleh Tris & makan tengah)</option>'+
  '<option value="none"'+(r.allowScoopBeforeRun==='none'?' selected':'')+'>Dilarang sampai punya Seri</option></select></label>'+
  '<label class="ruleCheck"><input type="checkbox" id="rTrisFirst"'+(r.allowTrisFirst?' checked':'')+'>Boleh buka Tris dulu sebelum Seri</label>'+
  '<label class="ruleCheck"><input type="checkbox" id="rFourAces"'+(r.allowFourAcesOpen?' checked':'')+'>4 As boleh menggantikan Seri pertama (harus 4 As)</label>'+
  '<label class="ruleCheck"><input type="checkbox" id="rJokerFirst"'+(r.allowJokerFirstRun?' checked':'')+'>Seri pertama boleh pakai Joker</label>'+
  '<label class="ruleCheck"><input type="checkbox" id="rJokerScoop"'+(r.allowJokerScoop?' checked':'')+'>Boleh keruk sampah pakai bekal Joker</label>'+
  '<label class="ruleCheck"><input type="checkbox" id="rNoRunForfeit"'+(r.noRunForfeit?' checked':'')+'>Tanpa Seri, Tris dihitung minus</label>'+
  '<label class="ruleCheck"><input type="checkbox" id="rNegScore"'+(r.allowNegativeScore?' checked':'')+'>Skor boleh minus (di bawah 0)</label>'+
  '<label class="ruleCheck"><input type="checkbox" id="rAllowBust"'+(r.allowBust?' checked':'')+'>Aturan Ngebom aktif</label>'+
  '<div class="ruleGrid">'+
  '<label>Batas tangan (Ngebom)<input id="rMaxHand" type="number" min="7" max="15" value="'+r.maxHand+'"></label>'+
  '</div><div class="ruleSub">Nilai Kartu</div><div class="ruleGrid">'+
  '<label>Angka (2–10)<input id="rValNum" type="number" min="1" max="50" value="'+r.valNumber+'"></label>'+
  '<label>Gambar (J/Q/K)<input id="rValCourt" type="number" min="1" max="50" value="'+r.valCourt+'"></label>'+
  '<label>As<input id="rValAce" type="number" min="1" max="100" value="'+r.valAce+'"></label>'+
  '<label>Joker sisa (−)<input id="rJokerPen" type="number" min="0" max="100" value="'+r.jokerPenalty+'"></label>'+
  '</div><div class="ruleSub">Bonus Kartu Penutup</div><div class="ruleGrid">'+
  '<label>Angka (2–10)<input id="rBonNum" type="number" min="0" max="500" value="'+r.bonusNumber+'"></label>'+
  '<label>Gambar (J/Q/K)<input id="rBonCourt" type="number" min="0" max="500" value="'+r.bonusCourt+'"></label>'+
  '<label>As<input id="rBonAce" type="number" min="0" max="500" value="'+r.bonusAce+'"></label>'+
  '<label>Joker<input id="rBonJoker" type="number" min="0" max="1000" value="'+r.bonusJoker+'"></label>'+
  '</div></details>'
}
function applyRulesToForm(r){
 const n=normalizeRules(r)
 if($('#rScoop'))$('#rScoop').value=n.allowScoopBeforeRun
 if($('#rTrisFirst'))$('#rTrisFirst').checked=n.allowTrisFirst
 if($('#rFourAces'))$('#rFourAces').checked=n.allowFourAcesOpen
 if($('#rJokerFirst'))$('#rJokerFirst').checked=n.allowJokerFirstRun
 if($('#rJokerScoop'))$('#rJokerScoop').checked=n.allowJokerScoop
 if($('#rNoRunForfeit'))$('#rNoRunForfeit').checked=n.noRunForfeit
 if($('#rNegScore'))$('#rNegScore').checked=n.allowNegativeScore
 if($('#rAllowBust'))$('#rAllowBust').checked=n.allowBust
 if($('#rMaxHand')){$('#rMaxHand').value=n.maxHand;$('#rMaxHand').disabled=!n.allowBust}
 if($('#rTarget'))$('#rTarget').value=n.targetScore
 if($('#rValNum'))$('#rValNum').value=n.valNumber
 if($('#rValCourt'))$('#rValCourt').value=n.valCourt
 if($('#rValAce'))$('#rValAce').value=n.valAce
 if($('#rJokerPen'))$('#rJokerPen').value=n.jokerPenalty
 if($('#rBonNum'))$('#rBonNum').value=n.bonusNumber
 if($('#rBonCourt'))$('#rBonCourt').value=n.bonusCourt
 if($('#rBonAce'))$('#rBonAce').value=n.bonusAce
 if($('#rBonJoker'))$('#rBonJoker').value=n.bonusJoker
}
function readRulesFromForm(){
 if(!$('#rScoop'))return normalizeRules(DEFAULT_RULES)
 return normalizeRules({
  allowScoopBeforeRun:$('#rScoop').value,
  allowTrisFirst:$('#rTrisFirst').checked,
  allowFourAcesOpen:!!$('#rFourAces')?.checked,
  allowJokerFirstRun:$('#rJokerFirst').checked,
  allowJokerScoop:!!$('#rJokerScoop')?.checked,
  noRunForfeit:$('#rNoRunForfeit').checked,
  allowNegativeScore:$('#rNegScore').checked,
  allowBust:$('#rAllowBust').checked,
  maxHand:+$('#rMaxHand').value,
  targetScore:+$('#rTarget').value,
  valNumber:+$('#rValNum').value,
  valCourt:+$('#rValCourt').value,
  valAce:+$('#rValAce').value,
  jokerPenalty:+$('#rJokerPen').value,
  bonusNumber:+$('#rBonNum').value,
  bonusCourt:+$('#rBonCourt').value,
  bonusAce:+$('#rBonAce').value,
  bonusJoker:+$('#rBonJoker').value
 })
}
function bindRulesForm(){
 const preset=$('#rulePreset'),box=$('.ruleBox'),summary=box?.querySelector('summary')
 if(!preset)return
 function syncCustomLock(isCustom){
  if(!box)return
  box.classList.toggle('locked',!isCustom)
  if(isCustom){
   box.removeAttribute('aria-disabled')
   for(const el of box.querySelectorAll('input,select'))el.disabled=false
   if($('#rMaxHand')&&$('#rAllowBust'))$('#rMaxHand').disabled=!$('#rAllowBust').checked
  }else{
   box.open=false
   box.setAttribute('aria-disabled','true')
   for(const el of box.querySelectorAll('input,select'))el.disabled=true
  }
 }
 if(summary)summary.onclick=e=>{if(preset.value!=='custom')e.preventDefault()}
 syncCustomLock(preset.value==='custom')
 preset.onchange=()=>{
  if(preset.value==='standar'){
   applyRulesToForm(DEFAULT_RULES)
   syncCustomLock(false)
  }else{
   syncCustomLock(true)
   box.open=true
  }
 }
 const ids=['#rScoop','#rTrisFirst','#rFourAces','#rJokerFirst','#rJokerScoop','#rNoRunForfeit','#rNegScore','#rAllowBust','#rMaxHand','#rTarget','#rValNum','#rValCourt','#rValAce','#rJokerPen','#rBonNum','#rBonCourt','#rBonAce','#rBonJoker']
 for(const sel of ids){
  const el=$(sel)
  if(!el)continue
  el.oninput=el.onchange=()=>{
   if(el.id==='rAllowBust'&&$('#rMaxHand'))$('#rMaxHand').disabled=!el.checked
   const cur=readRulesFromForm()
   if(detectPreset(cur)==='custom'&&preset.value!=='custom'){
    preset.value='custom'
    syncCustomLock(true)
   }
  }
 }
}
function bindDeckSize(){
 const size=$('#size'),decks=$('#decks')
 if(!size||!decks)return
 let chosen=false
 function syncDeckOptions(){
  const n=Number(size.value),min=minDecksFor(n)
  for(const opt of decks.options){
   const v=Number(opt.value)
   opt.disabled=v<min
  }
  if(Number(decks.value)<min)decks.value=String(min)
  const left=52*Number(decks.value)-7*n-1
  if($('#stock'))$('#stock').textContent=left+' kartu tersisa di dek'+(left<25?' (Ronde pendek)':'')+(min>1?' (Min '+min+' dek)':'')
 }
 size.onchange=()=>{
  const n=Number(size.value)
  if(!chosen)decks.value=String(Math.max(minDecksFor(n),n<=2?1:n<=5?2:3))
  syncDeckOptions()
 }
 decks.onchange=()=>{chosen=true;syncDeckOptions()}
 syncDeckOptions()
}
function setup(mode){
 const savedRules=mode==='private'?(user.houseRules||DEFAULT_RULES):(read('customRules')||DEFAULT_RULES)
 show(mode==='offline'?'Lawan bot':'Buat meja '+(mode==='private'?'privat':'publik'),'<label>Pemain termasuk kamu<select id="size">'+[2,3,4,5,6,7,8].map(n=>'<option value="'+n+'"'+(n===3?' selected':'')+'>'+n+'</option>').join('')+'</select></label><label>Jumlah dek<select id="decks">'+[1,2,3,4].map(d=>'<option value="'+d+'"'+(d===2?' selected':'')+'>'+d+'</option>').join('')+'</select></label><small id="stock"></small>'+(mode==='offline'?'<label>Tempo bot<select id="tempo"><option value="step">Per langkah</option><option value="slow">Santai</option><option value="normal">Normal</option><option value="fast">Cepat</option></select></label>':'')+rulesFormHTML(savedRules)+btn('start-'+mode,mode==='offline'?'Mulai ronde':'Buat meja','primary wide'))
 bindDeckSize();bindRulesForm()
 if($('#tempo'))$('#tempo').value=read('botTempo')||'slow'
}
async function api(op,extra={}){
 const session=online||read('room')
 const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,token:session?.token,code:session?.code,v:session?.v,playerId:user.playerId,name:user.name,avatar:user.avatar,outfit:user.outfit,accessory:user.accessory||0,...(op==="create"&&extra.private?{decor:placedDecor(user),style:user.houseStyle}:{}),...(op==="poll"&&online?.private&&!state?world?.pos?.():{}),...extra})})
 const data=await r.json();if(data.error)throw Error(data.error);return data
}
async function sync(op,extra,silent=false){
 if(busy){if(op!=="poll")setTimeout(()=>sync(op,extra,silent),100);return}
 busy=true
 try{
  const r=await api(op,extra)
  if(op==='leave'){save('room',null);home();return}
  offset=r.now-Date.now()
  if((r.game||!r.private||watching)&&op==='poll'&&online?.v===r.v&&online.host===r.host&&online.members.length===r.members.length)return
  online=r;save('room',{token:r.token,code:r.code})
  clearInterval(poll);poll=setInterval(()=>sync('poll'),r.private&&!r.game&&!watching?140:900)
  if(r.game){
   watching=false
   const keepOpen=dlg.open&&dlg.dataset.kind==='keep'&&r.game.phase!=='end'
   if(!keepOpen&&(op!=='poll'||!state||state.phase==='end'||state.turn!==r.game.turn))dlg.close()
   render(r.game)
  }
  else if(r.private){
   if(r.spectate&&watching){renderSpectator(r.spectate);return}
   const endedWhileWatching=!r.inGame&&watching
   if(!r.inGame){state=null;watching=false}
   if(r.inGame&&op==='join'){
    msg('Permainan sedang berlangsung, klik Nonton meja untuk melihat')
   }
   if(endedWhileWatching||place!==2||!$('#floor')||op==='join'||op==='resume'||op==='backHouse'){
    dlg.close();visit(2)
   }else roomTools()
  }
  else{
   show('Meja '+r.code,'<p>'+r.members.length+' / '+r.size+' pemain, '+r.decks+' dek</p>'+(r.invite?'<small>Wi-Fi: '+r.invite+'</small>':'')+r.members.map(m=>'<p>'+avatar(m.avatar)+' '+esc(m.name)+'</p>').join('')+'<div class="stack">'+btn('copy','Salin undangan')+btn('friends','Undang teman')+(!r.me?btn('begin','Mulai main','primary',r.members.length!==r.size):'Menunggu tuan rumah')+btn('leave','Keluar')+'</div>')
  }
 }catch(e){if(silent)return;if(op!=='poll')msg(e.message);else if(e.message.includes('Sesi')||e.message.includes('ditemukan')){home();msg(e.message)}else msg('Menyambung ulang…')}
 finally{busy=false}
}
function offline(){
 const stateBeforeLesson=state
 if(!local.deadline)local.deadline=Date.now()+TURN_MS
 save('local',local);render(view(local,0))
 if(local.phase!=='end'&&!dlg.open&&!stateBeforeLesson)introduceRemi(()=>{})
 scheduleBot()
}
function scheduleBot(){
 clearTimeout(timer)
 if(!state||online||pausedAt!=null||local.phase==='end'||local.turn===0)return
 if(read('botTempo')==='step')return
 timer=setTimeout(()=>{
  if(shouldPauseOffline()){pauseOffline();return}
  bot(local);offline()
 },botDelay(local.phase,read('botTempo')||'slow'))
}
function move(a,c,confirmed=false){
 if(!confirmed&&a==='discard'&&state.took&&wouldBust(state.players[state.me].hand.length,state.rules||DEFAULT_RULES)){
  show('Tetap buang?', '<p>Setelah buang, tersisa '+(state.players[state.me].hand.length-1)+' kartu. Kamu Ngebom dan ronde langsung selesai untuk semua pemain.</p>'+btn('x','Susun lagi','primary wide')+btn('bust'+c,'Tetap buang','wide'))
  return
 }
 if(online){selected=null;picks=[];return sync('move',{a,c})}
 if(!expireTurn(local))commit(local,0,a,c)
 selected=null;picks=[]
 offline()
}
function card(c,act='',extra=''){
 return btn(act,label(c).slice(0,-1)+'<span>'+label(c).slice(-1)+'</span>'+(rank(c)===state.j?'<small>Jkr</small>':''),'card '+([1,2].includes(suit(c))?'red ':'')+extra,!act)
}
const back=()=>cardArt(user.skin)
function renderSpectator(s){
 world?.();world=null;state=null
 root.innerHTML=spectatorHTML({s,avatar,esc,btn})
}
const quickEmotes=['Halo!','Tunggu bentar','Cepetan!','Ceki nih!','Dikit lagi!','Kacau kartunya','Hoki banget!','Waduh!','Mantap!','GG!']
function render(s){
 const keepTv=!!(user.tvOn&&user.tvVideo&&(place===2||online?.private))
 if(keepTv){
  document.body.dataset.keepTv='1'
  document.querySelector('#tvPlayer')?.classList.add('audioOnly')
 }else{
  stopTv()
 }
 world?.();world=null
 const before=capture(),prev=state;state=s
 const p=s.players[s.me],mine=s.turn===s.me,draw=s.phase==='draw',end=s.phase==='end',turn=s.players[s.turn]
 if(!mine||s.phase==='ceki'||prev?.phase!==s.phase||prev?.turn!==s.turn){selected=null;picks=[]}
 if(end){
  const r=s.rules||DEFAULT_RULES
  let reward=s.winner===s.me?32:12
  const enteringEnd=!prev||prev.phase!=='end'
  if(enteringEnd){
   sound(s.winner===s.me?'win':'end');user.rounds++
   user.lastMatch={won:s.winner===s.me,champ:s.champ===s.me,bust:!!p.bust,caught:!!p.caught,round:s.round,at:Date.now()}
   if(s.winner===s.me){
    user.wins=(user.wins||0)+1
    if(s.catchReveal)user.cekiCatches=(user.cekiCatches||0)+1
    if(s.revealedCover!=null&&rank(s.revealedCover)===s.j)user.jokerCloses=(user.jokerCloses||0)+1
   }
   if(s.champ===s.me){user.matchWins=(user.matchWins||0)+1;reward+=50}
   user.coins+=reward;save('profile',user)
   if(!online)localNextAt=Date.now()+25000
  }else if(s.champ===s.me)reward+=50
  const nextLabel=online?.iAmReady?'Menunggu pemain lain ('+online.readyCount+'/'+online.readyTotal+')':(s.champ!=null?'Lanjut (Main lagi)':'Lanjut')
  const initSec=online?(online.nextAt?Math.max(0,Math.ceil((online.nextAt-Date.now()-offset)/1000))+'d':'…'):(localNextAt?Math.max(0,Math.ceil((localNextAt-Date.now())/1000))+'d':'25d')
  const metaHTML='Lanjut otomatis dalam <b id="nextClock">'+initSec+'</b>'+(online?' (Siap '+online.readyCount+'/'+online.readyTotal+')':'')
  if(!enteringEnd&&$('.result')){
   const nm=$('#nextMeta');if(nm)nm.innerHTML=metaHTML
   const nb=$('[data-a="next"]')
   if(nb){nb.textContent=nextLabel;nb.disabled=!!online?.iAmReady}
   countdown();return
  }
  const cover=s.revealedCover
  const proof=s.catchReveal?captureRecap(s,esc):''
  const scores='<div class="result"><section><small>RONDE '+s.round+' (+'+reward+' koin)</small><h2>'+esc(s.champ!=null?s.players[s.champ].name+' menang pertandingan!':s.note)+'</h2>'+(p.turns!=null?'<p class="turnSummary">'+p.turns+' giliranmu'+(p.firstRivalCeki!=null?' (Ceki lawan pertama setelah '+p.firstRivalCeki+' giliranmu)':' (Lawan belum Ceki)')+'</p>':'')+roundTable(s,esc)+'<p>Target '+r.targetScore+' poin, '+(r.allowNegativeScore?'skor boleh minus':'skor minimal 0')+'</p><p class="nextCountdown" id="nextMeta">'+metaHTML+'</p><div class="stack">'+btn('next',nextLabel,'primary',!!online?.iAmReady)+(online?.private?btn('backHouse','Kembali ke rumah')+btn('leave','Keluar dari rumah'):btn('leave','Kembali ke kampung'))+'</div></section></div>'
  pendingScores=scores
  if(!enteringEnd&&$('.closingScene'))return
  dlg.close()
  document.querySelectorAll('.flyingBack').forEach(el=>el.remove())
  if(cover!=null&&enteringEnd&&$('.table')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   animateClose(root,s,paper(s,cover),back(),esc(s.note),proof,()=>pendingScores,countdown)
  }else root.innerHTML=scores
  countdown()
  return
 }
 const hand=ordered(p.hand,s,(online?.code||'local')+'-'+s.round+'-'+s.pile[0],quickSort)
 quickSort=false
 const emotes=online?(online.private?online.members.filter(m=>m.seated):online.members).map(m=>m.emote||''):s.players.map((_,k)=>k===0&&localEmote&&Date.now()<localEmote.until?localEmote.text:'')
 root.innerHTML=tableHTML({s,p,mine,manualBot:!online&&!mine&&read('botTempo')==='step',draw,turn,selected,picks,btn,avatar,back,esc,card,hand,emotes})
 $('.table .navRight').insertAdjacentHTML('afterbegin',speakerButton())
 $('.table').classList.toggle('atHome',!!online?.private)
 $('.table').dataset.phase=mine?s.phase:'waiting'
 document.documentElement.style.setProperty('--motif',motif(user.skin))
 if(dlg.open&&dlg.dataset.kind==='keep'){
  const details=dlg.querySelector('.tableDetails')
  if(details)details.outerHTML=tableDetails(s,esc,avatar)
  const st=dlg.querySelector('.standings')
  if(st)st.outerHTML=standings(s,esc,avatar,!!online)
 }
 countdown()
 transition(before,prev,s)
}
const lessonKey=()=>'remiTutorial:'+user.playerId
let afterLesson=null
function introduceRemi(proceed){
 if(user.rounds||read(lessonKey()))return proceed()
 afterLesson=proceed
 show('Sudah biasa main remi?', '<p>Latihan bersama Mochi dari ambil kartu sampai tutup ronde. Skor pertandinganmu tetap aman.</p><div class="stack">'+
  btn('lesson0','Aku pemula, ajari aku','primary')+btn('lessonSkip','Aku sudah jago, lewati')+'</div>','lesson')
}
function teachVillage(force=false){
 const key='villageTutorial:'+user.playerId
 if(!world?.guideCat||dlg.open||(!force&&(user.questsDone||user.rounds||read(key))))return
 root.inert=true
 villageLesson(world,skip=>{
  root.inert=false
  save(key,true)
  if(!skip){story('journal');msg('Misi Mochi selesai! Di sini kamu bisa melihat jadwal warga.')}
 })
}
async function action(a){
 if(a==='villageLesson'){dlg.close();closeMenu();return teachVillage(true)}
 if(a==='lesson0'||a==='lessonSkip'){
  const proceed=afterLesson
  afterLesson=null
  practicing=a==='lesson0'
  pauseOffline()
  dlg.close()
  const finish=skip=>{
   practicing=false
   root.inert=!startMenu.hidden
   startMenu.inert=false
   if(proceed)save(lessonKey(),skip?'skip':'beginner')
   pauseOffline()
   if(!skip)msg('Latihan selesai! Kamu berhasil menutup ronde.')
   return proceed?.()
  }
  if(!practicing)return finish(true)
  root.inert=startMenu.inert=true
  return remiLesson(user,{btn,avatar,back,esc,card},finish)
 }
 if(['public','private','list'].includes(a)&&!user.rounds&&!read(lessonKey()))return introduceRemi(()=>action(a))
 if(a==='continueGame'||a==='startRemi'){
  closeMenu()
  if(a==='startRemi')world?.go(1)
  else teachVillage()
  return
 }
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
 if(a==='emoteMenu'){show('Sapa cepat','<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">'+quickEmotes.map((t,i)=>btn('sendEmote'+i,t)).join('')+'</div>',state&&state.phase!=='end'?'keep':'');return}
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
 if(a==='directory')return directory()
 if(/^roomOf[0-3]$/.test(a)){dlg.close();visit(8,+a.at(-1));return}
 if(/^resident[0-3]$/.test(a)){
  const i=+a.at(-1),p=routine(i),n=residents[i]
  if(p.inside===8)return story('talk'+i)
  return show(n.name,'<p>'+(p.inside==null?'Dalam perjalanan ke '+names[p.to]:'Sedang di '+names[p.inside])+'.</p>'+btn('meet'+i,'Susul '+n.name,'primary wide'))
 }
 if(a==='homeItems')return show('Rumah','<div class="stack">'+btn('decor','Perabot')+btn('wardrobe','Lemari')+(placedDecor(user).includes(1)?btn('tv','Televisi'):'')+'</div>')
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
  if(state?.turn===state?.me&&state?.phase==='discard'&&state.took&&wouldBust(state.players[state.me].hand.length,state.rules||DEFAULT_RULES))await move('discard',+a.slice(4),true)
  return
 }
 if(a==='melds'&&state&&state.phase!=='end'){show('Kartu turun',tableDetails(state,esc,avatar),'keep');return}
 if(a==='scores'&&state&&state.phase!=='end'){show('Tabel skor',standings(state,esc,avatar,!!online),'keep');countdown();return}
 if(a==='sort'){sound('fan');quickSort=true;render(state)}
 else if(a==='sound')audioSettings(updateSpeakers)
 else if(a==='tour'){
  const mx=x=>((x+1280)/2560)*360,my=y=>((y+780)/1560)*230
  const curPos=place>=0&&mapSites[place]?{x:mapSites[place].x,y:mapSites[place].y+28}:world?.pos?.()||{x:0,y:41}
  const plotSvg=worldPlots.map(([px,py])=>{
   const rx=mx(px),ry=my(py),rw=197/2560*360,rh=135/1560*230
   return '<rect x="'+rx.toFixed(1)+'" y="'+ry.toFixed(1)+'" width="'+rw.toFixed(1)+'" height="'+rh.toFixed(1)+'" rx="3" fill="#97bf68" stroke="#8a6944" stroke-width="1.4"/><line x1="'+(rx+2.5).toFixed(1)+'" y1="'+(ry+rh/3).toFixed(1)+'" x2="'+(rx+rw-2.5).toFixed(1)+'" y2="'+(ry+rh/3).toFixed(1)+'" stroke="#719b48" stroke-width="1"/><line x1="'+(rx+2.5).toFixed(1)+'" y1="'+(ry+rh*2/3).toFixed(1)+'" x2="'+(rx+rw-2.5).toFixed(1)+'" y2="'+(ry+rh*2/3).toFixed(1)+'" stroke="#719b48" stroke-width="1"/>'
  }).join('')
  const roadPts=worldRoads.map(r=>{
   const pts=[]
   for(let j=0;j<r.length;j+=2)pts.push(mx(r[j]).toFixed(1)+','+my(r[j+1]).toFixed(1))
   return pts.join(' ')
  })
  const roadLayer=(stroke,width)=>roadPts.map(p=>'<polyline points="'+p+'" fill="none" stroke="'+stroke+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round"/>').join('')+'<ellipse cx="'+mx(0).toFixed(1)+'" cy="'+my(0).toFixed(1)+'" rx="21" ry="10" fill="'+stroke+'"/>'
  const streamPts=[]
  for(let y=-5;y<=785;y+=20)streamPts.push(mx(worldStream(y)).toFixed(1)+','+my(y).toFixed(1))
  const streamPoly=streamPts.join(' ')
  const streamLayer='<polyline points="'+streamPoly+'" fill="none" stroke="#8e6847" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><polyline points="'+streamPoly+'" fill="none" stroke="#4a8f83" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><polyline points="'+streamPoly+'" fill="none" stroke="#70bfb3" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/>'
  const bridgesSvg=worldBridges.map(by=>{
   const bx=mx(worldStream(by)),byp=my(by)
   return '<rect x="'+(bx-12).toFixed(1)+'" y="'+(byp-5).toFixed(1)+'" width="24" height="10" rx="2" fill="#d9975c" stroke="#4a302a" stroke-width="1.4"/><line x1="'+(bx-6).toFixed(1)+'" y1="'+(byp-4.5).toFixed(1)+'" x2="'+(bx-6).toFixed(1)+'" y2="'+(byp+4.5).toFixed(1)+'" stroke="#8a522a" stroke-width="1"/><line x1="'+bx.toFixed(1)+'" y1="'+(byp-4.5).toFixed(1)+'" x2="'+bx.toFixed(1)+'" y2="'+(byp+4.5).toFixed(1)+'" stroke="#8a522a" stroke-width="1"/><line x1="'+(bx+6).toFixed(1)+'" y1="'+(byp-4.5).toFixed(1)+'" x2="'+(bx+6).toFixed(1)+'" y2="'+(byp+4.5).toFixed(1)+'" stroke="#8a522a" stroke-width="1"/>'
  }).join('')
  const dots=mapSites.map((s,i)=>{
   const px=mx(s.x),py=my(s.y),open=isShopOpen(i)
   const fill=place===i?'#ffbf4e':open?'#fff6dc':'#dfd3c0'
   const dash=open?'':' stroke-dasharray="2.5 2"'
   const ly=py>205?py-14:py+19
   return '<g class="mmPin" data-a="go'+i+'" style="cursor:pointer"><circle cx="'+px.toFixed(1)+'" cy="'+py.toFixed(1)+'" r="10" fill="'+fill+'" stroke="#4a302a" stroke-width="2"'+dash+'/><text x="'+px.toFixed(1)+'" y="'+(py+3.5).toFixed(1)+'" text-anchor="middle" font-size="9.5" font-weight="900" fill="#4a302a">'+(i+1)+'</text><text x="'+px.toFixed(1)+'" y="'+ly.toFixed(1)+'" text-anchor="middle" font-size="8.5" font-weight="900" fill="#3a241b" stroke="#fff7e2" stroke-width="3" stroke-linejoin="round" paint-order="stroke">'+s.title+'</text></g>'
  }).join('')
  const npcs=residents.map((n,i)=>{
   const rt=routine(i),sa=mapSites[rt.from],sb=mapSites[rt.to]
   const nx=rt.inside!=null?sa.x+62:sa.x+(sb.x-sa.x)*rt.progress
   const ny=rt.inside!=null?sa.y-42:sa.y+(sb.y-sa.y)*rt.progress
   return '<circle cx="'+mx(nx).toFixed(1)+'" cy="'+my(ny).toFixed(1)+'" r="4.2" fill="#4f997f" stroke="#fff" stroke-width="1.3" pointer-events="none"><title>'+n.name+'</title></circle>'
  }).join('')
  const ux=mx(curPos.x),uy=my(curPos.y)
  const lx=Math.max(22,Math.min(338,ux))
  const nearPinAbove=mapSites.some(s=>Math.abs(mx(s.x)-ux)<28&&uy-my(s.y)>0&&uy-my(s.y)<40)
  const lRectY=uy<30||nearPinAbove?uy+10:uy-24
  const lTextY=lRectY+10.2
  const svg='<svg viewBox="0 0 360 230" style="width:100%;border-radius:14px;border:2px solid #4a302a;background:#c5d896;display:block;margin-bottom:8px">'+plotSvg+roadLayer('#b9935d',11)+roadLayer('#edd2a1',8.5)+streamLayer+bridgesSvg+dots+npcs+'<circle cx="'+ux.toFixed(1)+'" cy="'+uy.toFixed(1)+'" r="6" fill="#df4c55" stroke="#fff" stroke-width="2" pointer-events="none"/><rect x="'+(lx-19).toFixed(1)+'" y="'+lRectY.toFixed(1)+'" width="38" height="14.5" rx="7.2" fill="#c6343e" stroke="#fff" stroke-width="1.3" pointer-events="none"/><text x="'+lx.toFixed(1)+'" y="'+lTextY.toFixed(1)+'" text-anchor="middle" font-size="8.5" font-weight="900" fill="#fff" pointer-events="none">Kamu</text></svg>'
  show('Peta Kampung Kucing',svg+'<small style="display:block;margin-bottom:6px">● <b style="color:#df4c55">Merah</b>: Kamu, ● <b style="color:#4f997f">Hijau</b>: Warga. Ketuk tujuan:</small><div class="stack">'+names.map((n,i)=>btn('go'+i,icon('map')+'<span>'+(i+1)+'. '+n+(isShopOpen(i)?'':' (Tutup)')+'</span>'+icon('arrow'),'option')).join('')+'</div>')
 }
 else if(a.startsWith('go')){const dest=+a.slice(2);dlg.close();if(place>=0&&!online){home();setTimeout(()=>world?.go(dest),60)}else world?.go(dest)}
 else if(a==='profile'){
  const stats=[['Ronde',user.rounds],['Menang',user.wins],['Juara',user.matchWins],['Ceki',user.cekiCatches],['Misi',user.questsDone]]
  const record='<dl class="pocketStats">'+stats.map(([label,n])=>'<div><dt>'+label+'</dt><dd>'+(Number(n)||0)+'</dd></div>').join('')+'</dl>'
  show('Karakter','<div class="avatars">'+[0,1,2,3,4,5,6,7].map(i=>btn('avatar'+i,avatar(i),i===user.avatar?'primary':'')).join('')+'</div><label>Nama<input id="name" maxlength="14" value="'+esc(user.name)+'"></label>'+record+'<div style="background:#fff9eb;border:1px solid #d5b47c;border-radius:12px;padding:10px 12px;margin:10px 0"><small style="display:block">'+(authToken?icon('cloud',14)+' <b>Akun Cloud aktif</b>':icon('alert',14)+' Belum terhubung ke Cloud')+'</small><small style="display:block">ID Pemain: <b>'+esc(user.playerId)+'</b></small><small style="display:block">Kode Rumah: <b>'+esc(user.houseCode)+'</b></small></div>'+btn('copyHouse','Salin kode rumah','wide')+btn('save','Simpan','primary wide')+(authToken?btn('logout','Keluar Akun','wide'):btn('openCloud','Simpan ke Akun Cloud','wide'))+btn('friends','Daftar Teman','wide')+btn('decor','Isi rumah','wide')+btn('leaderboard','Papan Peringkat','wide'))
 }
 else if(a==='friends')await openFriends()
 else if(a==='copyId'){try{await navigator.clipboard.writeText(user.playerId);msg('ID '+user.playerId+' tersalin')}catch{msg('ID '+user.playerId)}}
 else if(a==='addFriend'){
  const query=($('#friendQuery')?.value||'').trim()
  if(!query)return msg('Masukkan username atau ID Pemain')
  const f=await api('friend_find',{query})
  if(!Array.isArray(user.friends))user.friends=[]
  if(user.friends.includes(f.playerId))return msg(f.name+' sudah ada di daftar teman')
  user.friends=[...user.friends,f.playerId].slice(0,50)
  save('profile',user)
  msg('Berhasil menambah teman: '+f.name)
  await openFriends()
 }
 else if(a.startsWith('delFriend:')){
  const id=a.slice(10)
  user.friends=(user.friends||[]).filter(x=>x!==id)
  save('profile',user)
  await openFriends()
 }
 else if(a.startsWith('inviteFriend:')){
  const toPlayerId=a.slice(13)
  if(!online?.code)return msg('Buat atau masuk meja dulu untuk mengundang')
  await api('invite_send',{toPlayerId,code:online.code})
  msg('Undangan terkirim!')
 }
 else if(a.startsWith('acceptInv:')){
  const [,invId,code]=a.split(':')
  incomingInvites=incomingInvites.filter(x=>x.id!==invId)
  renderInviteBar()
  api('invite_dismiss',{inviteId:invId}).catch(()=>{})
  dlg.close()
  await sync('join',{code})
 }
 else if(a.startsWith('dismissInv:')){
  const invId=a.slice(11)
  incomingInvites=incomingInvites.filter(x=>x.id!==invId)
  renderInviteBar()
  api('invite_dismiss',{inviteId:invId}).catch(()=>{})
 }
 else if(a==='openCloud')openSignup('register')
 else if(a==='authTab-register')openSignup('register')
 else if(a==='authTab-login')openSignup('login')
 else if(a==='logout'){
  stopTv()
  authToken=null;setCookie('remi_auth','',0);localStorage.removeItem('authToken');localStorage.removeItem('profile');localStorage.removeItem('room')
  clearTimeout(cloudTimer)
  for(const key of Object.keys(user))delete user[key]
  Object.assign(user,{quests:{}},{name:'',avatar:0,rounds:0,skin:0,registered:false,playerId:'PLR-'+hex(3),houseCode:hex(3),coins:25,fruit:0,bag:0,bagItems:[],trees:{},cool:{},outfit:0,decor:[],hiddenDecor:[],outfits:[],friends:[],wins:0,matchWins:0,cekiCatches:0,jokerCloses:0,questsDone:0,houseStyle:{wall:0,floor:0,rug:0},walls:[0],floors:[0],rugs:[0],skins:[0]})
  home();showMenu()
 }
 else if(a==='leaderboard'){
  const data=await api('leaderboard')
  const rows=(data.list||[]).map((p,i)=>'<div class="merch"><b>'+(i+1)+'. '+esc(p.name)+'</b><small>'+icon('trophy',14)+' '+p.matchWins+', Menang '+p.wins+', '+coin+p.coins+'</small></div>').join('')||'<p>Belum ada data pemain.</p>'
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
  Object.assign(user,data.profile)
  localStorage.setItem('profile',JSON.stringify(user))
  home();if(!pendingInvite)teachVillage()
  if(pendingInvite){const c=pendingInvite;pendingInvite=null;show('Undangan '+c,btn('room'+c,'Gabung meja','primary'))}
 }
 else if(a==='login'){
  const username=$('#loginId').value.trim(),pin=$('#loginPin').value
  if(!username||!pin)return msg('Isi username/ID dan PIN dulu')
  const data=await api('login',{username,pin})
  authToken=data.authToken;save('authToken',authToken)
  Object.assign(user,data.profile)
  localStorage.setItem('profile',JSON.stringify(user))
  home();if(!pendingInvite)teachVillage()
  if(pendingInvite){const c=pendingInvite;pendingInvite=null;show('Undangan '+c,btn('room'+c,'Gabung meja','primary'))}
 }
 else if(a==='copyHouse'){try{await navigator.clipboard.writeText(location.origin+'/?room='+user.houseCode);msg('Kode rumah '+user.houseCode+' tersalin')}catch{msg('Kode rumah '+user.houseCode)}}
 else if(a==='save'){user.avatar=+$('.avatars .primary').dataset.a.at(-1);user.name=$('#name').value.trim()||'Tamu';save('profile',user);home()}
 else if(a==='tableConfig'&&online?.private&&online.me===online.host){
  show('Atur meja','<label>Pemain di meja<select id="size">'+[2,3,4,5,6,7,8].map(n=>'<option value="'+n+'"'+(online.size===n?' selected':'')+'>'+n+'</option>').join('')+'</select></label><label>Jumlah dek<select id="decks">'+[1,2,3,4].map(n=>'<option value="'+n+'"'+(online.decks===n?' selected':'')+'>'+n+'</option>').join('')+'</select></label><small id="stock"></small>'+rulesFormHTML(online.rules||user.houseRules||DEFAULT_RULES)+btn('saveConfig','Simpan meja','primary wide'))
  bindDeckSize();bindRulesForm()
 }
 else if(a==='saveConfig'){
  const size=+$('#size').value,decks=+$('#decks').value,rules=readRulesFromForm()
  user.houseSize=size;user.houseDecks=decks;user.houseRules=rules;save('profile',user)
  dlg.close();await sync('config',{size,decks,rules})
 }
 else if(a==='lobby'){world?.go(1)}
 else if(a==='help'){
  afterLesson=null
  show('Cara main',(user.registered&&world?.guideCat?btn('villageLesson','Latihan di kampung','wide'):'')+(!online?btn('lesson0','Belajar remi bersama Mochi','primary wide'):'')+guide(state?.rules||online?.rules||DEFAULT_RULES),state&&state.phase!=='end'?'keep':'')
 }
 else if(['offline','public','private'].includes(a))setup(a)
 else if(a.startsWith('start-')){
  const size=+$('#size').value,decks=+$('#decks').value,rules=readRulesFromForm()
  if(a==='start-offline'){
   save('botTempo',$('#tempo').value)
   save('customRules',rules)
   const botNames=['','Mochi','Oyen','Cimol','Boba','Cemong','Milo','Poci']
   local=deal(Array.from({length:size},(_,i)=>i?{name:botNames[i],avatar:(i+user.avatar)%8,bot:true}:user),decks,1,rules)
   dlg.close();offline()
  }else{
   if(a==='start-private'){user.houseSize=size;user.houseDecks=decks;user.houseRules=rules;save('profile',user)}
   else save('customRules',rules)
   await sync('create',{size,decks,rules,private:a==='start-private',...(a==='start-private'?{houseCode:user.houseCode}:{})})
  }
 }else if(a==='resume'){dlg.close();if(local.phase==='end'&&local.champ==null)local=deal(local.players,local.decks,local.round+1,local.rules||DEFAULT_RULES);local.deadline=Date.now()+TURN_MS;local.players[0].outfit=user.outfit;offline()}
 else if(a==='join')show('Masuk Rumah Teman','<p>Rumah teman hanya bisa dimasuki dengan kode atau link undangan.</p><input id="code" maxlength="120" placeholder="Kode (6 karakter) atau link undangan">'+btn('enter','Masuk','primary wide'))
 else if(a==='enter'){
  const raw=($('#code')?.value||'').trim()
  const m=raw.match(/[?&]room=([a-f0-9]{6})\b/i)
  const code=(m?m[1]:raw).toUpperCase()
  if(!code)return msg('Masukkan kode rumah atau link undangan dulu')
  if(!/^[A-F0-9]{6}$/.test(code))return msg('Kode harus 6 karakter atau link undangan yang valid')
  await sync('join',{code})
 }
 else if(a==='list'){const data=await api('list');show('Meja publik','<div class="stack">'+(data.map(r=>btn('room'+r.code,esc(r.name)+' ('+r.n+'/'+r.size+')')).join('')||'<p>Belum ada meja terbuka.</p>')+btn('public','Buat meja publik','primary')+'</div>')}
 else if(a.startsWith('room'))await sync('join',{code:a.slice(4)})
 else if(a==='return')await sync('resume')
 else if(a==='copy'){try{await navigator.clipboard.writeText((location.protocol==='https:'?location.origin:online.invite||location.origin)+'/?room='+online.code);msg('Undangan tersalin')}catch{msg('Kode meja '+online.code)}}
 else if(a==='begin')await sync('start')
 else if(a==='next'){if(online)await sync('next');else{localNextAt=0;localNextPausedAt=null;local=deal(local.players.map(p=>({...p,score:local.champ!=null?0:p.score})),local.decks,local.champ!=null?1:local.round+1,local.rules||DEFAULT_RULES);offline()}}
 else if(a==='exit'){
  if(online?.private)show('Keluar dari meja?',btn('backHouse','Kembali ke rumah','primary wide')+btn('leave','Keluar dari rumah','wide'),state&&state.phase!=='end'?'keep':'')
  else show('Kembali ke kampung?',btn('leave',online?'Tinggalkan meja':'Simpan dan keluar','primary'),state&&state.phase!=='end'?'keep':'')
 }
 else if(a==='backHouse'){
  dlg.close();state=null;watching=false
  if(online)await sync('backHouse')
 }
 else if(a==='leave'){if(online)await sync('leave');else{if(local?.phase==='end'&&local.champ!=null){local=null;save('local',null)}home()}}
 else if(a.startsWith('pick')){if(state.turn!==state.me||!['draw','discard'].includes(state.phase))return;const x=+a.slice(4);sound(picks.includes(x)?'move':'take');picks=picks.includes(x)?picks.filter(y=>y!==x):[...picks,x];selected=state.phase==='discard'&&picks.length===1?picks[0]:null;render(state)}
 else if(a.startsWith('take')){
  const r=state.rules||DEFAULT_RULES
  const extra=state.pile.slice(+a.slice(4)),me=state.players[state.me]
  const opened=r.allowTrisFirst?me.groups.length>0:me.groups.some(g=>g.run||(r.allowFourAcesOpen&&!g.run&&g.ids.length===4&&g.faces.every(c=>rank(c)===1)))
  if(state.offer&&extra[0]===state.offer.card&&capturePlan(me,state.j,extra[0],picks,r))return move('take',{card:extra[0],picks:[...picks]})
  if(!opened&&r.allowScoopBeforeRun==='none')return msg('Harus punya Seri turun dulu sebelum boleh keruk')
  const q=takePlan(me,state.j,extra,picks,r)
  if(!q){
   if(!opened&&!r.allowJokerFirstRun&&picks.some(x=>rank(x)===state.j))return msg('Seri pertama tidak boleh memakai Joker')
   if(!r.allowJokerScoop&&picks.some(x=>rank(x)===state.j))return msg('Tidak boleh mengeruk memakai bekal Joker')
   if(!opened&&r.allowScoopBeforeRun==='seri'&&picks.length===2&&picks.every(x=>suit(x)===suit(extra[0])&&Math.abs(rank(x)-rank(extra[0]))===1))return msg('Belum boleh makan tengah. Siapkan dua kartu berurutan dulu.')
   if(!picks.length)return msg('Pilih dulu kartu bekal di tangan untuk mengeruk kartu ini')
   if(!opened&&!r.allowTrisFirst&&picks.every(x=>rank(x)===rank(extra[0])))return msg(openingHint)
   return msg('Kartu bekal belum cocok dengan kartu ini')
  }
  const laid=q.groups.filter((g,i)=>!me.groups[i]||g.ids.length!==me.groups[i].ids.length)
  const rest=q.hand.length+' kartu di tangan, '+(q.hand.length-1)+' setelah buang'+(wouldBust(q.hand.length,r)?'. Turunkan lagi agar tidak Ngebom.':'')
  show('Keruk '+extra.length+' kartu?','<p>Ambil: '+extra.map(label).join(' ')+'</p>'+(laid.length?'<p>Turun: '+laid.map(g=>meldLabel(g,state.j)).join(', ')+'</p>':'')+'<p>'+rest+'</p>'+btn('confirm'+extra[0],'Ambil dan turun','primary'))
 }else if(a.startsWith('confirm')){dlg.close();await move('take',{card:+a.slice(7),picks:[...picks]})}
 else await move(a,a==='close'?state.closeCard:a==='manual'?picks:selected)
}
document.addEventListener('carddrop',e=>{
 if(state?.phase==='discard'&&state.turn===state.me&&state.players[state.me].hand.includes(e.detail))
  Promise.resolve().then(()=>move('discard',e.detail)).catch(err=>msg(err.message))
})
document.onclick=e=>{
 const b=e.target.closest('[data-a]')
 if(b?.dataset.a){if(!/^(sound|sort|draw|discard|take|close|card|pick|ceki|confirm)/.test(b.dataset.a))sound('tap');action(b.dataset.a).catch(e=>msg(e.message))}
}
document.addEventListener('keydown',e=>{
 if(!dlg.open)return
 if(e.key==='Enter'&&e.target.id==='code')action('enter')
 if(e.key==='Enter'&&e.target.id==='friendQuery')action('addFriend')
 if(e.key==='Enter'&&(e.target.id==='name'||e.target.id==='pin')&&!user.registered)action('signup')
 if(e.key==='Enter'&&(e.target.id==='loginId'||e.target.id==='loginPin'))action('login')
})
dlg.oncancel=e=>{if((!user.registered&&startMenu.hidden)||online&&!state&&!online.private)e.preventDefault()}
home()
const code=(new URLSearchParams(location.search).get('room')||'').trim().toUpperCase()
const invited=/^[A-F0-9]{6}$/.test(code)
if(!invited&&!read('room'))showMenu()
setTimeout(()=>$('#splash')?.remove(),Math.max(0,1250-performance.now()))
if(authToken){
 setCookie('remi_auth',authToken)
 localStorage.setItem('authToken',JSON.stringify(authToken))
 api('profile_get',{authToken}).then(d=>{
  if(d?.profile){
   const changed=!user.registered||user.name!==d.profile.name||user.avatar!==d.profile.avatar
   Object.assign(user,d.profile)
   localStorage.setItem('profile',JSON.stringify(user))
   if(changed&&!state&&place<0){
    const atMenu=!startMenu.hidden
    home()
    if(atMenu)showMenu()
   }
   else{refreshWallet();const nm=$('.playerTab span');if(nm)nm.textContent=user.name}
   if(code&&/^[A-F0-9]{6}$/.test(code)){
    history.replaceState(null,'','/')
    show('Undangan '+code,btn('room'+code,'Gabung meja','primary'))
   }else if(read('room')&&!online){
    sync('poll',{},true)
   }
  }
 }).catch(e=>{
  if(e.message.includes('tidak valid')){
   authToken=null;setCookie('remi_auth','',0);localStorage.removeItem('authToken')
   if(!user.registered&&startMenu.hidden)openSignup('login')
  }
 })
}else if(code&&/^[A-F0-9]{6}$/.test(code)){
 history.replaceState(null,'','/')
 if(!user.registered){pendingInvite=code;openSignup()}
 else{show('Undangan '+code,btn('room'+code,'Gabung meja','primary'))}
}else if(startMenu.hidden){
 showMenu()
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js')
const isMobileDevice=matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
if(isMobileDevice&&!matchMedia('(display-mode: fullscreen),(display-mode: standalone)').matches){
 const tryFullscreen=()=>{
  document.removeEventListener('click',tryFullscreen,true)
  document.removeEventListener('touchend',tryFullscreen,true)
  const el=document.documentElement
  if(document.fullscreenElement||document.webkitFullscreenElement)return
  if(el.requestFullscreen){
   el.requestFullscreen({navigationUI:'hide'}).catch(()=>el.requestFullscreen().catch(()=>{}))
  }else if(el.webkitRequestFullscreen){
   try{el.webkitRequestFullscreen()}catch{}
  }
 }
 document.addEventListener('click',tryFullscreen,true)
 document.addEventListener('touchend',tryFullscreen,true)
}









