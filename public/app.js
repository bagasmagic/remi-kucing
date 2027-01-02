import {playerAvatars} from './rivals.js'
import {credit,reconcile} from './wallet.js'
import {buildingSticker} from './stickers.js'
import {opponent,rivals,recordRound,canChallengeOyen,canChallenge,progress,quickOpponents,milestones,finishLevelRound,levelBonus,claimLevels} from './rivals.js'
import {challenges} from './challenges.js'
import {now} from './stories.js'
import {collectReward} from './rewards.js'
import {texture} from './materials.js'
import {houseRug} from './furnish.js'
import {villageLesson,remiLesson} from './tutorial.js'
import {isResidentActive,routine,residents,stories,clock,minute,timePhase,residentMission,stationMission,dayShort,dayIndex,isShopOpen} from './stories.js'
import {room,minimarketStations,workbenchOnLeft,places as names} from './interior.js'
import {activities} from './activities.js'
import {back as cardArt,motif,bagCap,bagUsed,bagSpaceFor,placedDecor,houseStyles} from './market.js'
import {DEFAULT_RULES,normalizeRules,minDecksFor,rulesSummary,TURN_MS,expireTurn,botDelay,wouldBust,waiting} from './game.js'
let place=-1,offset=0,going=false
import {mountWorld,sites as mapSites,worldPlots,worldStream,worldRoads,worldBridges,bridgeHalf} from './world.js'
import {portrait as avatar} from './actor.js'
import {cardPreview,tableDetails,tableHTML,spectatorHTML,captureRecap,standings,celebrateMatch,matchResult,roundTable,roundCards,paper} from './table.js'
import {animateClose,capture,paintTable,transition,ordered} from './motion.js'
import {sound,effect,silent,audioSettings,environment} from './audio.js'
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
 if(k==='authToken')setCookie('remi_auth','',0)
 if(k==='profile'&&(authToken||user._rev!=null))queueProfile()
}
let sending=false,delaySave=1000
const pendingKey=()=> 'pending:'+user.playerId
function queueProfile(){
 localStorage.setItem(pendingKey(),JSON.stringify({id:hex(16),profile:user}))
 clearTimeout(cloudTimer)
 cloudTimer=setTimeout(flushProfile,600)
}
function syncChanges(remote,rejected=false){
 if(remote.playerId!==user.playerId)return
 const key=pendingKey()
 // Keep a recovery copy before replacing either branch, without prompting the player.
 for(const [side,p] of [['device',user],['cloud',remote]]){
  const id='recovery:'+p.playerId+':'+side+':'+(p._rev==null?'legacy':'last')
  if(p._rev!=null||!localStorage.getItem(id))localStorage.setItem(id,JSON.stringify(p))
 }
 const merged=reconcile(user,remote)
 if(rejected||!Number.isSafeInteger(merged.coins)||merged.coins<0){
  localStorage.setItem('recovery:pending:'+user.playerId,JSON.stringify(read(key)))
  localStorage.removeItem(key)
  Object.assign(user,remote,{_rev:remote._rev??0,_credits:[],_recover:false})
  localStorage.setItem('profile',JSON.stringify(user))
  msg('Sebagian perubahan belum bisa diterapkan. Cadangan tersimpan di perangkat.')
 }else{
  Object.assign(user,merged)
  save('profile',user)
 }
 refreshWallet()
}
async function flushProfile(){
 if(!authToken||sending)return false
 const key=pendingKey(),job=read(key),session=authToken
 if(!job)return true
 sending=true
 try{
  const result=await api('profile_save',{authToken,profile:{...job.profile,_ledger:undefined,_receipts:undefined},writeId:job.id})
  if(session!==authToken||key!==pendingKey())return false
  if(result.conflict){if(result.profile.playerId!==user.playerId)throw Error('Sesi akun tidak valid');syncChanges(result.profile);return false}
  if(!result.ok)throw Error()
  const latest=read(key)
  if(!latest)return true
  const paid=new Set((job.profile._credits||[]).map(x=>x[2]))
  const unpaid=p=>(p._credits||[]).filter(x=>!paid.has(x[2]))
  delete user._recover
  user._credits=unpaid(user)
  user._rev=result.rev
  user._write=job.id
  if(latest.id===job.id)localStorage.removeItem(key)
  else if(latest.profile._rev===job.profile._rev){
   delete latest.profile._recover
   latest.profile._credits=unpaid(latest.profile)
   latest.profile._rev=result.rev
   localStorage.setItem(key,JSON.stringify(latest))
  }
  localStorage.setItem('profile',JSON.stringify(user))
  if(user.tournament?.history?.length&&!(user._credits||[]).some(x=>x[0]==='tournament')){
   let updated=false
   for(const h of user.tournament.history)if(!h.confirmed){h.confirmed=true;updated=true}
   if(updated){
    localStorage.setItem('profile',JSON.stringify(user))
    if(cup&&cup.stage==='complete')paintCup(true)
    if(cupNet?.room.match?.stage==='complete')paintCupNet(true)
    if(dlg.open&&dlg.dataset.kind==='cupRewards'&&cupLastEntry)show('Hadiah turnamen',cupRewardsDialog(cupLastEntry,false,btn,esc),'cupRewards')
   }
  }
  delaySave=1000
  return !read(key)
 }catch(e){
  if(e.message.includes('Sesi akun tidak valid')){
   authToken=null;localStorage.removeItem('authToken');setCookie('remi_auth','',0)
   msg('Progres tersimpan di perangkat. Masuk lagi untuk menyinkronkan.')
   return false
  }
  if(e.rejected){
   delaySave=Math.min(60000,delaySave*2)
   const data=await api('profile_get',{authToken}).catch(()=>null)
   if(data?.profile&&session===authToken&&key===pendingKey()&&read(key)?.id===job.id){
    const invalid=e.message.includes('Transaksi tidak cocok')&&(data.profile._rev??0)===(job.profile._rev??0)
    if(invalid)syncChanges(data.profile,true)
    else if((data.profile._rev??0)!==(job.profile._rev??0))syncChanges(data.profile)
   }
   return false
  }
  if(delaySave===1000)msg('Progres tersimpan di perangkat. Sinkronisasi akan dicoba lagi.')
  delaySave=Math.min(60000,delaySave*2)
  return false
 }finally{
  sending=false
  if(authToken&&read(pendingKey())){clearTimeout(cloudTimer);cloudTimer=setTimeout(flushProfile,delaySave)}
 }
}
function acceptProfile(remote){
 if(user.playerId!==remote.playerId){
  if(user.registered)localStorage.setItem('recovery:'+user.playerId,JSON.stringify(user))
  if(local)localStorage.setItem('local:'+user.playerId,JSON.stringify(local))
  for(const k of Object.keys(user))delete user[k]
  localStorage.removeItem('room')
  localStorage.removeItem('local')
  local=read('local:'+remote.playerId)
  localStorage.removeItem('local:'+remote.playerId)
  if(local)save('local',local)
 }
 const job=read('pending:'+remote.playerId)
 if(!job&&user.playerId===remote.playerId&&user._rev==null&&remote._rev==null&&
    ['rounds','wins','matchWins','coins','outfits','decor','skins','questsDone','bag','walls','floors','rugs'].some(k=>user[k]!=null&&JSON.stringify(user[k])!==JSON.stringify(remote[k]))){
  syncChanges(remote)
  return
 }
 if(job&&job.id!==remote._write){
  Object.assign(user,job.profile)
  if(job.review||(user._rev==null&&remote._rev==null)||(user._rev||0)!==(remote._rev||0))syncChanges(remote)
  else void flushProfile()
 }else{
  if(job)localStorage.removeItem('pending:'+remote.playerId)
  if(user.playerId===remote.playerId&&user.registered)localStorage.setItem('recovery:last:'+user.playerId,JSON.stringify(user))
  Object.assign(user,remote,{_recover:false,_credits:[],_rev:remote._rev||0})
 }
 localStorage.setItem('profile',JSON.stringify(user))
}
window.addEventListener('online',flushProfile)
window.addEventListener('pagehide',flushProfile)
const hex=bytes=>Array.from(crypto.getRandomValues(new Uint8Array(bytes)),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase()
let picks=[],pendingInvite=null,watching=false,localEmote=null
const savedProfile=read('profile')
let user=savedProfile?{...savedProfile}:{name:'',avatar:0,rounds:0,skin:0,registered:false}
const needsId=!user.playerId||!user.houseCode||(savedProfile&&savedProfile.registered===undefined)
user.playerId=user.playerId||'PLR-'+hex(3)
user.houseCode=user.houseCode||hex(3)
if(savedProfile)user.registered=savedProfile.registered??true
import {startBotTournament,tickTournament,playTournament,tournamentView,joinConsolation,finishBotFinal} from './tournament.js'
import {applyTournamentSettlement,sanitizeTournament,setShelfSlot,hostShelfPayload,TITLES,SHELF_SLOTS,TROPHIES} from './tournament-rewards.js'
import {registerFestivalDeal,FESTIVAL_STORY,festivalCalendar,festivalClosingQuote,festivalStatusForUser,getFestivalRecord,saveFestivalRecord,unlockFestivalChapter,pauseFestivalSession,resumeFestivalSession,startFestivalRun,settleExpiredFestivalFinal} from './festival.js'
import {cupUI,cupSetup,ownTable,drawPodium,cupRewardsDialog,cupHistoryList,cupHistoryDetail,trophyShelfDialog,trophySlotPickerDialog,trophyGuestInspectDialog,profileTournamentSection,cupOnlineLobby,cupConfirmModal,cupLobbyRibbonHtml,publicRoomsDialog,cupSuggestDialog,cupQuickDialog,cupPromoBannerHtml,festivalHubDialog,festivalStoryDialog,festivalMemoriesBoardDialog,cupAlbumDialog} from './tournament-ui.js'
let cup=null,cupTimer,cupScreen='',cupPodium=false,cupLastEntry=null
let cupNet=null,cupNetPoll=null,cupActiveCache=null,cupNetScreen=''
let pubFilter='all',pubCache={regular:[],tournaments:[]},cupPromo=null
let festCal=festivalCalendar(),festStoryAfter=null,festServerClock=null
const festivalNow=()=>festServerClock?Math.floor(festServerClock.now+performance.now()-festServerClock.at):Date.now()
if(typeof window!=='undefined')window.__festivalPhase=festCal.phase
const seenPromoIds=new Set()
let local=read('local'),online,state,selected=null,timer,msgTimer,poll,busy=false,epoch=0,failures=0,queued=null,reconnecting=false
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
  const npc=p.bot&&rivals.find(n=>n.name===p.name)
  if(npc&&p.rivalId==null){Object.assign(p,opponent(npc.id,false));renamed=true}
  p.decks=local.decks
  delete p.dual
  if(p.set&&local.players[local.offer?.to]!==p&&!waiting(p,local))p.set=false
 }
 if(renamed)save('local',local)
 if(local.phase==='ceki'&&!waiting(local.players[local.turn],local))commit(local,local.turn,'ceki')
}
user={coins:25,fruit:0,fish:[],tank:[],bag:0,bagItems:[],trees:{},cool:{},outfit:0,decor:[],hiddenDecor:[],outfits:[],friends:[],wins:0,matchWins:0,cekiCatches:0,jokerCloses:0,questsDone:0,houseStyle:{wall:0,floor:0,rug:0},walls:[0],floors:[0],rugs:[0],skins:[0,...(user.rounds>=1?[1]:[]),...(user.rounds>=3?[2]:[])],...user}
user.fruit=Math.max(0,Math.floor(Number(user.fruit)||0))
user.hiddenDecor=Array.isArray(user.hiddenDecor)?user.hiddenDecor:[]
user.bagItems=Array.isArray(user.bagItems)?user.bagItems:[]
user.friends=Array.isArray(user.friends)?user.friends:[]
user.houseStyle={wall:0,floor:0,rug:0,...(user.houseStyle||{})}
user.walls=user.walls||[0];user.floors=user.floors||[0];user.rugs=user.rugs||[0]
user.tournament=sanitizeTournament(user.tournament)
if(savedProfile&&needsId)save('profile',user)
function openSignup(tab='register'){
 const tabs='<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0 12px">'+btn('authTab-register','Daftar',tab==='register'?'primary':'')+btn('authTab-login','Masuk',tab==='login'?'primary':'')+'</div>'
 if(tab==='login'){
  show('Masuk',tabs+'<label>Username atau ID Pemain<input id="loginId" maxlength="16" placeholder="Contoh: Bagas atau PLR-1A2B3C"></label><label>PIN<input id="loginPin" type="password" maxlength="32" placeholder="Minimal 4 karakter"></label>'+btn('login','Masuk','primary wide'),'auth')
 }else{
  show('Pilih kucingmu',tabs+'<div class="avatars">'+playerAvatars.map(i=>btn('avatar'+i,avatar(i),i===user.avatar?'primary':'')).join('')+'</div><label>Username (3–14 karakter)<input id="name" maxlength="14" placeholder="Nama panggilanmu" value="'+esc(user.name)+'"></label><label>PIN<input id="pin" type="password" maxlength="32" placeholder="Minimal 4 karakter"></label>'+btn('signup','Daftar','primary wide'),'auth')
 }

}
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const btn=(a,t,cls='',disabled=false)=>'<button data-a="'+a+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+t+'</button>'
const menuHistory=[]
dlg.addEventListener('close',()=>{if(!dlg.open)menuHistory.length=0})
function menuBack(){
 return btn('menuBack',icon('arrow',16)+'Kembali','postBack')
}
function show(t,body,kind=''){
 if(!dlg.open)menuHistory.length=0
 dlg.dataset.kind=kind
 if(!startMenu.hidden&&(kind==='auth'||kind==='guide')){
  body=btn('x',icon('arrow',16)+'Kembali','postBack')+body
 }else if(menuHistory.length&&kind!=='deckPreview'){
  if(kind==='conversation')body=body.replace(/<\/div>$/,menuBack()+'</div>')
  else body=menuBack()+body
 }
 dlg.innerHTML='<button class="x" data-a="x" aria-label="Tutup"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'+'<h2>'+t+'</h2>'+body
 for(const tab of dlg.querySelectorAll('.menuTabs button'))tab.setAttribute('aria-pressed',tab.classList.contains('primary'))
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
}
function msg(t){toast.textContent=t;toast.hidden=false;clearTimeout(msgTimer);msgTimer=setTimeout(()=>toast.hidden=true,3000);if(dlg.open)dlg.append(toast);else document.body.append(toast)}
function hasMissionAt(siteIdx){
 if(!isShopOpen(siteIdx))return false
 return residents.some((_,i)=>residentMission(i,siteIdx,user))
}
let onlinePlayers=0,incomingInvites=[]
function renderOnline(){
 const el=$('#onlineCount')
 if(el&&onlinePlayers>0)el.textContent=onlinePlayers+' online'
}
function renderInviteBar(){
 let bar=$('#inviteBar')
 if(cup||(cupNet&&!cupNet.roaming)||state||!incomingInvites.length){bar?.remove();return}
 const inv=incomingInvites[0]
 if(!bar){
  bar=document.createElement('div')
  bar.id='inviteBar'
  document.body.append(bar)
 }
 if(inv.isTournament){
  bar.innerHTML=avatar(inv.fromAvatar)+'<div class="inviteText"><b>'+esc(inv.fromName)+'</b><small>Mengajak turnamen: '+esc(inv.roomName||inv.code)+'</small></div><div class="inviteBtns">'+btn('acceptCupInv:'+inv.id+':'+inv.code,'Gabung','primary')+btn('dismissInv:'+inv.id,'Tutup')+'</div>'
  return
 }
 bar.innerHTML=avatar(inv.fromAvatar)+'<div class="inviteText"><b>'+esc(inv.fromName)+'</b><small>Mengajak main: '+(inv.isPrivate?'Rumah ':'Meja ')+esc(inv.code)+'</small></div><div class="inviteBtns">'+btn('acceptInv:'+inv.id+':'+inv.code,'Gabung','primary')+btn('dismissInv:'+inv.id,'Tutup')+'</div>'
}
function renderCupLobbyRibbon(){
 let bar=$('#cupLobbyRibbon')
 if(!cupNet||!cupNet.roaming||!cupNet.room||cupNet.room.match){bar?.remove();return}
 if(!bar){
  bar=document.createElement('div')
  bar.id='cupLobbyRibbon'
  bar.className='cupLobbyRibbon'
  document.body.append(bar)
 }
 bar.innerHTML=cupLobbyRibbonHtml(cupNet.room,esc)
}
async function openFriends(forCup=false){
 let list=[]
 try{
  const d=await api('friends_list',{ids:user.friends||[]})
  list=d.list||[]
 }catch(e){msg(e.message)}
 const cupInviteMode=forCup&&cupNet?.code&&!cupNet.room?.match
 const rows=list.length?list.map(f=>'<div class="friendRow">'+avatar(f.avatar)+'<div class="friendMeta"><b>'+esc(f.name)+'</b><small class="'+(f.online?'friendOnline':'friendOffline')+'">'+(f.online?'Online':'Offline')+', '+esc(f.playerId)+'</small></div><div class="friendBtns">'+(cupInviteMode?btn('inviteCupFriend:'+f.playerId,'Undang',f.online?'primary':''):online&&!state?btn('inviteFriend:'+f.playerId,'Undang',f.online?'primary':''):'')+btn('delFriend:'+f.playerId,'Hapus')+'</div></div>').join(''):'<p style="text-align:center;opacity:.8;margin:10px 0">Belum ada teman.</p>'
 const invite=cupInviteMode
  ?'<div class="friendIdBox"><b>Kode turnamen '+esc(cupNet.code)+'</b>'+btn('cupCopyLink',icon('copy',17)+'Salin tautan')+'</div>'
  :online?.private&&!state?'<div class="friendIdBox"><b>Kode rumah '+online.code+'</b>'+btn('copy',icon('copy',17)+'Salin undangan')+'</div>':''
 show(invite?'Undang teman':'Teman',invite+'<div class="friendIdBox"><small>ID Pemainmu: <b>'+esc(user.playerId)+'</b></small>'+btn('copyId','Salin ID')+'</div><div class="friendAdd"><input id="friendQuery" maxlength="16" placeholder="Nama pemain atau ID"><button data-a="addFriend" class="primary">Tambah</button></div><div class="friendList">'+rows+'</div>')
}
function renderCupPromoBanner(){
 let bar=$('#cupPromoBanner')
 if(cup||cupNet||state||online||user.cupPromoOff||!startMenu.hidden||!cupPromo||seenPromoIds.has(cupPromo.id)){bar?.remove();return}
 const showNow=cupPromo.urgent||(cupPromo.sharedAt&&Date.now()-cupPromo.sharedAt<120000)
 if(!showNow){bar?.remove();return}
 if(!bar){
  bar=document.createElement('div')
  bar.id='cupPromoBanner'
  bar.className='cupPromoBanner'
  document.body.append(bar)
 }
 bar.innerHTML=cupPromoBannerHtml(cupPromo,esc)
}
async function pingOnline(){
 try{
  const d=await api('online')
  if(Number.isFinite(d?.online)){onlinePlayers=d.online;renderOnline()}
  incomingInvites=Array.isArray(d?.invites)?d.invites:[]
  cupPromo=d?.promo||null
  if(d?.festival){
   festCal=d.festival
   if(Number.isFinite(d.festival.now))festServerClock={now:d.festival.now,at:performance.now()}
   if(typeof window!=='undefined')window.__festivalPhase=d.festival.phase
  }
  renderInviteBar()
  renderCupPromoBanner()
 }catch{}
}
setInterval(()=>{if(!document.hidden&&!online)pingOnline()},15000)
function stopTv(){
 user.tvOn=false;user.tvVideo=null
 delete document.body.dataset.keepTv
 document.querySelector('#tvPlayer')?.remove()
}
const bagLabel=()=>icon('bag',18)+'<b>'+bagUsed(user)+'/'+bagCap(user)+'</b>'
function villageControls(){
 const item=(action,key,label,cls='round')=>btn(action,icon(key,25)+'<span>'+label+'</span>',cls)
 return item('journal','mission','Misi','mission')+
  item('friends','people','Teman','round friends')+
  item('collection','album','Koleksi','library')+
  item('lobby','deal','Main remi','play')+
  item('tour','map','Peta','round tour')+
  item('options','options','Menu','round options')+
  item('help','help','Panduan','round help')+speakerButton()
}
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
  ? btn('continueGame',icon('village',25)+'Ke kampung','primary')+btn('startRemi',icon('deal',25)+'Main remi')
  : btn('authTab-register',icon('register',25)+'Daftar','primary')+btn('authTab-login',icon('enter',25)+'Masuk')
 startMenu.innerHTML='<div class="startContent">'+logo+
  (user.registered?'<div class="welcome">'+avatar(user.avatar)+esc(user.name)+'</div>':'')+
  '<div class="startChoices">'+choices+'</div><div class="startTools">'+btn('help',icon('help')+'Cara main')+
  btn('sound',icon(silent()?'silent':'sound'),'speaker')+'</div></div>'
 updateSpeakers()
}
function levelCard(){
 const {level,current,rounds,next,remaining}=progress(user)
 const prize=m=>m.coins?m.coins+' koin':m.gift
 const hint=next?remaining+' ronde lagi untuk '+(next.coins?'dapat ':'menantang ')+prize(next):'Level tertinggi'
 const meter=next?'<progress aria-label="Progres ke level berikutnya" value="'+(rounds-current.rounds)+'" max="'+(next.rounds-current.rounds)+'"></progress>':''
 const rows=milestones.map((m,i)=>'<li class="'+(i+1===level?'current':'')+'"><b>Lv. '+(i+1)+'</b><span>'+prize(m)+'</span><small>'+(m.rounds?m.rounds+' ronde':'Awal')+'</small></li>').join('')
 const pending=levelBonus(user)
 return '<div class="levelCard"><b>Level '+level+' - '+current.title+'</b>'+meter+'<small>'+hint+'</small>'+
  (pending?btn('claimLevels','Ambil '+pending+' koin','primary wide'):'')+
  '<details><summary>Hadiah tiap level</summary><p>Setiap ronde selesai dihitung, menang atau kalah. Koin masuk otomatis saat naik level.</p><ol>'+rows+'</ol></details></div>'
}
function home(){
 clearInterval(cupTimer);cup=null
 if(place>=0&&place!==1&&!state)effect('shut',{group:'door'})
 closeMenu()
 stopTv()
 pausedAt=null
 place=-1;going=false
 epoch++;queued=null;failures=0;reconnecting=false;clearTimeout(timer);clearTimeout(poll);state=null;online=null;dlg.close()
 syncAudio()
 world?.()
 const activeCupTitle=user.tournament?.activeTitle&&TITLES[user.tournament.activeTitle]?.name
 const playerTitle=activeCupTitle?' — '+activeCupTitle:user.league?.badges?.includes(5)?' — Jawara Kampung':''
 const frameCls=user.tournament?.activeFrame==='emas-kucing'?'playerTab goldFrame':'playerTab'
 root.innerHTML='<button id="near"></button><div id="village" class="kampung"></div><div class="hud"><div class="brand">'+logo+'</div>'+btn('journal',dayShort[dayIndex()]+' '+clock(minute()),'vClock')+'<div class="profileBar">'+btn('bag',bagLabel(),'bagBtn'+(bagSpaceFor(user,'catnip')<=0?' full':''))+btn('wallet',coin+user.coins)+btn('profile',avatar(user.avatar)+'<b class="levelPin">Lv. '+progress(user).level+'</b><span>'+(user.league?.badges?.includes(1)?'★ ':'')+esc(user.name)+playerTitle+'</span>'+icon('edit'),frameCls)+'</div></div><div id="onlineCount" class="onlineStatus" aria-live="polite"></div><div class="dock">'+villageControls()+'</div>'
 for(const [k,v] of Object.entries({options:'Menu kampung',tour:'Peta tujuan',help:'Cara main',friends:'Teman',sound:'Suara',profile:'Edit karakter, level '+progress(user).level,collection:'Koleksi',bag:'Tas'}))$('[data-a='+k+']').setAttribute('aria-label',v)
 updateSpeakers()
 renderOnline();renderInviteBar();renderCupLobbyRibbon();renderCupPromoBanner();pingOnline()
 world=mountWorld($('#village'),{avatar:user.avatar,outfit:user.outfit,accessory:user.accessory,fruitReady:k=>!(user.trees[k]>Date.now()),enter:visit,hasMission:hasMissionAt,user})
}
const story=stories({location:()=>place,avatar,rivals,effect,user,save,show,btn,msg,world:()=>{if(place>=0&&!online)home();return world},dlg,refresh:refreshWallet,onTask:destination=>{
 if(place!==destination)visit(destination)
 if(place===destination&&!dlg.open)economy.act('task',destination)
},onPlayOyen:()=>canChallengeOyen(user)?challenge.handle('goDuel3'):setup('offline')})
const challenge=challenges({user,show,btn,avatar,msg,dlg,save,postBack,
 canNotify:()=>!!user.registered&&!cup&&!state&&!online&&!document.hidden&&startMenu.hidden,
 toPost:()=>{if(place!==1)visit(1)},
 configure:(ids,practice)=>setup('offline',ids,practice)
})
function syncAudio(){
 const phase=practicing?'practice':state?.phase||(watching&&online?.spectate?.phase)
 environment(timePhase(),place,phase)
}
setInterval(()=>{syncAudio();const c=$('.vClock');if(c)c.textContent=dayShort[dayIndex()]+' '+clock(minute())},500)
const economy=activities(user,{feed:()=>world?.feed?.(),save,btn,show,msg,dlg,canDecorate:()=>!online?.private||online.me===online.host,refresh:refreshWallet,onStyleChange:()=>{if(online?.private&&online.me===online.host)sync('style',{style:user.houseStyle,tank:user.tank,decor:placedDecor(user),shelf:hostShelfPayload(user)})}})
function refreshWallet(reward){
 if(reward?.amount>0)collectReward(user,reward)
 if(!online&&place===2)roomTools()
 const el=$('[data-a=wallet]')
 if(el)el.innerHTML=coin+user.coins
 const b=$('[data-a=bag]')
 if(b){b.innerHTML=bagLabel();b.classList.toggle('full',bagSpaceFor(user,'catnip')<=0)}
}
function directory(){
 const list=residents.map((n,i)=>{
  const p=routine(i),loc=p.inside===8?(isResidentActive(i)?'Di kamar':'Tidur'):p.inside==null?'Menuju '+names[p.to]:names[p.inside]
  return btn('roomOf'+i,avatar(n.avatar)+'<span>'+n.name+'<small>'+loc+'</small></span>'+icon('arrow'),'option')
 }).join('')
 show('Kos Sore','<div class="stack tenants">'+list+'</div>','directory')
}
function visit(i,tenant=null){
 if(dlg.open||state)return
 if(i>=24)return story('talk'+(i-20))
 if(i>=20){const roomId=routine(i-20).inside;if(roomId!=null&&isShopOpen(roomId))visit(roomId,roomId===8?i-20:null);return story('talk'+(i-20))}
 if(i>=16)return economy.cast()
 if(i>=10){economy.harvest(i-10);return}
 if(!isShopOpen(i))return story('shopWait'+i)
 if(i===6){action('join');return}
 if(i!==2)stopTv()
 if(i!==place||i===8){
  if([0,3,4,5,7].includes(i))effect('bell',{group:'door',volume:.82})
  else if(i!==1)effect('open',{group:'door'})
 }
 world?.();place=i;going=false
 syncAudio()
 const clockButton=btn('journal',dayShort[dayIndex()]+' '+clock(minute()),'vClock')
 const bag=btn('bag',bagLabel(),'bagBtn'+(bagSpaceFor(user,'catnip')<=0?' full':''))
 root.innerHTML='<div id="inside"><div class="roomTop">'+
  '<b id="roomTitle">'+names[i]+'</b><div class="roomNav">'+speakerButton()+'</div>'+
  clockButton+'<div class="roomStock">'+bag+btn('wallet',coin+user.coins)+'</div>'+
  '</div><div id="floor"></div><div id="roomTools" role="group" aria-label="Menu ruangan"></div></div>'
 $('[data-a=bag]')?.setAttribute('aria-label','Tas')
 world=room($('#floor'),i,user,interact,()=>online,stationMission,tenant)
 roomTools()
 if(i===2&&!online&&user.registered){
  sync('create',{size:user.houseSize||3,decks:user.houseDecks||2,private:true,houseCode:user.houseCode},true)
 }else if(i===8&&!online){
  if(tenant==null)directory()
  else{
   $('#roomTitle').textContent='Kamar '+residents[tenant].name
   $('#roomTools .roomPlay').innerHTML=roomHeading('key','Kamar')+btn('resident'+tenant,icon('people')+'Temui '+residents[tenant].name,'primary')+btn('directory',icon('key')+'Kamar lain')
  }
 }
}
const stationIcons=[['citrus','snack'],['deal','album'],['deal','chair'],['album'],['shirt','fabric'],['chair','blocks'],['key'],['boba','coffee'],['key']]
const roomLabel=(label,short)=>short?'<span class="wideLabel">'+label+'</span><span class="shortLabel">'+short+'</span>':label
const roomHeading=(symbol,title)=>'<strong>'+icon(symbol)+title+'</strong>'
function roomTools(){
 if(!$('#roomTools'))return
 const gallery=btn('cards',icon('album',21)+roomLabel('Galeri kartu','Galeri'))
 if(online?.private){
  const r=online,me=r.members[r.me],host=r.me===r.host
  const seatedCount=r.members.filter(m=>m.seated).length,ready=seatedCount===r.size
  $('#roomTitle').textContent=host?'Rumahku':'Rumah '+r.ownerName

  const full=seatedCount>=r.size
  const tool=(action,symbol,label,style='',disabled=false)=>btn(action,icon(symbol,21)+'<span>'+label+'</span>',style,disabled)
  const seatAction=r.inGame&&!r.game?tool('watch','eye','Nonton','primary'):
   me.seated?tool('stand','enter','Berdiri'):tool('seat0','chair',full?'Meja penuh':'Duduk','primary',full)
  const seatBtn='<div class="seatAction"><b class="capacity">'+icon('cards')+'<span>Meja </span>'+seatedCount+'/'+r.size+'</b>'+seatAction+'</div>'
  const next='<div class="roomSocial"><strong>'+icon('home')+'Kode rumah</strong>'+
   btn('copy',r.code+icon('copy',17))+tool('friends','people','Undang')+tool('emoteMenu','chat','Sapa')+
   (host?tool('homeItems','home','Rumah'):'')+'</div>'+
   '<div class="roomPlay">'+gallery+
   (host?tool('tableConfig','tune','<span class="wideLabel">Atur </span>Meja'):'')+seatBtn+
   (host?tool('begin','play','Mulai',ready?'primary':'',!ready):'')+'</div>'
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
  const labels=[['Jual hasil','Siapkan jajanan'],['Main remi','Galeri kartu'],['Main remi','Perabot'],minimarketStations.map(([label])=>label),['Lihat baju','Pilah kain'],['Belanja','Susun balok'],['Kode teman'],['Racik minuman','Duduk'],['Daftar kamar']][place]
  const short=[['Jual','Jajanan'],['Main remi','Galeri'],['Remi'],['Galeri'],['Baju','Pilah kain'],['Belanja','Balok'],[],['Racik','Duduk']][place]
  const order=workbenchOnLeft(place)?[1,0]:labels.map((_,i)=>i)
  $('#roomTools').className=''
  $('#roomTools').lastMarkup=null
  const navigation=btn('tour',icon('map')+'Peta')+(user.registered?btn('friends',icon('people')+'Teman'):'')+
   (place===1?btn('records',icon('trophy')+roomLabel('Rekor & misi','Rekor')):'')
  const actions=place===8?btn('directory',icon('key')+'Daftar kamar','primary'):((place===2?gallery+btn('wardrobe',icon('shirt')+'Lemari')+(placedDecor(user).includes(1)?btn('tv',icon('tv')+'TV'):''):'')+order.map(i=>btn('seat'+i,icon(stationIcons[place][i],21)+roomLabel(labels[i],short?.[i]),i?'':'primary')).join(''))
  $('#roomTools').innerHTML='<div class="roomSocial">'+roomHeading('village','Kampung')+navigation+'</div>'+
   '<div class="roomPlay">'+roomHeading('sparkles','Aktivitas')+actions+'</div>'
 }
}
function interact(a){
 if(a==='trophyShelf')return action('trophyShelf')
 if(a==='sofa')return show('Sofa madu','<div class="stack">'+btn('sofaSit','Duduk','primary')+btn('sofaSleep','Tidur')+'</div>')
 if(a==='occupied')return msg('Sudah ada yang istirahat di sini.')
 if(a==='fishList'&&online?.private&&online.me!==online.host)return show('Akuarium tuan rumah','<p>'+(online.tank?.length||0)+' dari 2 ikan</p>')
 if(a==='directory'||a.startsWith('resident'))return action(a)
 if(a.startsWith('talk'))return story(a)
 if(a==='join')return action('join')
 if(a==='stand')return sync('stand')
 if(a==='outside')return action('outside')
 if(a==='sit'){
  effect('sit')
  if(online?.private){
   const position=world.pos()
   return introduceRemi(()=>sync('sit',position))
  }
  return lobby(place===2)
 }
 if(online?.private&&a==='decor'){
  if(online.me===online.host)return economy.act('decor',place)
  show('Koleksi tuan rumah','<p>'+online.decor.length+' perabot terpasang</p>');return
 }
 economy.act(a,place)
}
let pausedAt=null,localNextAt=0,localNextPausedAt=null,pendingScores=''
let practicing=false,showPoints=false
const shouldPauseOffline=()=>!cup&&!cupNet&&!!state&&!online&&state.phase!=='end'&&(practicing||document.hidden||(dlg.open&&(dlg.dataset.kind!=='keep'||local.turn===0)))
function pauseOffline(){
 if(cup||cupNet)return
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
 cupClock()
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
   if(left===0&&!busy&&!failures)sync('poll',{},true)
  }
  return
 }
 const el=$('#turnClock')
 if(!state||!el||pausedAt!=null)return
 if(!cup&&!cupNet&&!online&&state.turn!==0&&read('botTempo')==='step'){el.textContent='Jeda';el.classList.remove('urgent');return}
 const left=Math.max(0,Math.ceil((state.deadline-cupNow()-(online?offset:0))/1000))
 el.textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
 el.classList.toggle('urgent',left<=15)
 const clock=$('#scoreClock');if(clock)clock.textContent=el.textContent
 if(!cup&&!cupNet&&!online&&left===0&&expireTurn(local)){
  if(dlg.dataset.kind!=='keep')dlg.close()
  offline();msg('Waktu habis, giliran diselesaikan otomatis')
 }
}
setInterval(countdown,250)
function lobby(priv=false){
 const option=(a,title,art)=>btn(a,icon(art)+'<span>'+title+'</span>'+icon('arrow'),'option')
 const back=read('room')?option('return','Kembali ke meja','enter'):''
 if(priv)return show('Rumahku','<div class="stack">'+option('private','Buat meja privat','plus')+option('cupSetup','Turnamen undangan','trophy')+back+'</div>','houseLobby')
 const resume=local&&local.champ==null?option('resume',local.phase==='end'?'Lanjut pertandingan':'Lanjut ronde '+local.round,'play'):''
 const festSt=getFestivalStatus()
 const festTitle=festSt.canResume?'Lanjutkan festival':'Malam Kentongan'
 show('Pos Ronda','<div class="stack">'+
  btn('offline',icon('bot')+'<span>Lawan bot</span>'+icon('arrow'),'primary option')+
  option('festHub',festTitle,'trophy')+
  option('cupSetup','Turnamen','trophy')+option('list','Ruang publik','people')+option('public','Buat meja publik','plus')+
  resume+back+'</div><div class="postLinks">'+btn('roster',icon('people',18)+'Undang warga')+
  btn('lesson0',icon('help',18)+'Belajar remi')+'</div>','post')
}
function postBack(){
 return btn('post',icon('arrow',16)+'Pos Ronda','postBack')
}
async function publicTables(filter=pubFilter){
 pubFilter=filter
 show('Ruang publik',postBack()+'<p>Mencari ruang…</p>','publicList')
 const pending=dlg.querySelector('.postBack')
 let body
 try{
  const [reg,cupRes]=await Promise.all([api('list'),cupNetRequest('t_list')])
  pubCache={regular:Array.isArray(reg)?reg:[],tournaments:Array.isArray(cupRes?.list)?cupRes.list:[]}
  body=publicRoomsDialog({regular:pubCache.regular,tournaments:pubCache.tournaments,filter:pubFilter,btn,esc})
 }catch{
  body='<p>Daftar ruang gagal dimuat.</p>'+btn('list','Coba lagi','primary')
 }
 if(dlg.open&&pending.isConnected)show('Ruang publik',postBack()+body,'publicList')
}
function guide(rules){
 const r=normalizeRules(rules)
 const section=(name,body)=>'<details class="guide"><summary>'+name+'</summary><p>'+body+'</p></details>'
 const opening=[ 'Seri',...(r.allowTrisFirst?['Tris']:r.allowFourAcesOpen?['empat As']:[]) ].join(' atau ')
 const scoop={none:'Buka dulu sebelum mengeruk.',any:'Boleh keruk untuk membuka dengan kombinasi sah.',seri:'Untuk membuka Seri dari sampah, siapkan dua kartu berurutan di tangan.'}
 return '<p><b>'+r.targetScore+(r.allowNegativeScore?' atau -'+r.targetScore:'')+' poin</b>, '+TURN_MS/1000+' detik per giliran</p><p>Buka dengan '+opening+(r.allowJokerFirstRun?'.':' tanpa Joker.')+' Ambil dari dek atau keruk sampah. Turunkan kombinasi, lalu buang satu kartu.</p>'+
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
 return '<label class="rulePreset"><span>Aturan</span><select id="rulePreset">'+
  '<option value="standar"'+(isCustom?'':' selected')+'>Standar Remi Ceki</option>'+
  '<option value="custom"'+(isCustom?' selected':'')+'>Atur sendiri</option></select></label>'+
  '<label>Target poin<select id="rTarget">'+targets.map(v=>'<option value="'+v+'"'+(r.targetScore===v?' selected':'')+'>'+v+' poin</option>').join('')+'</select></label>'+
  '<details class="ruleBox'+(isCustom?'':' locked')+'"'+(isCustom?' open':' aria-disabled="true"')+'><summary>Aturan khusus</summary>'+
  '<label>Keruk sebelum Seri<select id="rScoop">'+
  '<option value="seri"'+(r.allowScoopBeforeRun==='seri'?' selected':'')+'>Hanya untuk buka Seri (Standar)</option>'+
  '<option value="any"'+(r.allowScoopBeforeRun==='any'?' selected':'')+'>Bebas (boleh Tris & makan tengah)</option>'+
  '<option value="none"'+(r.allowScoopBeforeRun==='none'?' selected':'')+'>Dilarang sampai punya Seri</option></select></label>'+
  '<label class="ruleCheck"><input type="checkbox" id="rTrisFirst"'+(r.allowTrisFirst?' checked':'')+'>Boleh buka dengan Tris</label>'+
  '<label class="ruleCheck"><input type="checkbox" id="rFourAces"'+(r.allowFourAcesOpen?' checked':'')+'>4 As boleh menggantikan Seri pertama (harus 4 As)</label>'+
  '<label class="ruleCheck"><input type="checkbox" id="rJokerFirst"'+(r.allowJokerFirstRun?' checked':'')+'>Seri pertama boleh pakai Joker</label>'+
  '<label class="ruleCheck"><input type="checkbox" id="rJokerScoop"'+(r.allowJokerScoop?' checked':'')+'>Boleh keruk dengan Joker</label>'+
  '<label class="ruleCheck"><input type="checkbox" id="rNoRunForfeit"'+(r.noRunForfeit?' checked':'')+'>Tanpa Seri, Tris dihitung minus</label>'+
  '<label class="ruleCheck"><input type="checkbox" id="rNegScore"'+(r.allowNegativeScore?' checked':'')+'>Skor boleh minus</label>'+
  '<label class="ruleCheck"><input type="checkbox" id="rAllowBust"'+(r.allowBust?' checked':'')+'>Aktifkan Ngebom</label>'+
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
function setup(mode,ids=[],practice=false){
 const fromList=dlg.open&&dlg.dataset.kind==='publicList'
 const savedRules=mode==='private'?(user.houseRules||DEFAULT_RULES):(read('customRules')||DEFAULT_RULES)
 show(practice?'Main cepat tanpa rekor':ids.length?'Main bersama warga':mode==='offline'?'Lawan bot':'Buat meja '+(mode==='private'?'privat':'publik'),'<label>Jumlah pemain<select id="size">'+[2,3,4,5,6,7,8].map(n=>'<option value="'+n+'"'+(n===3?' selected':'')+'>'+n+'</option>').join('')+'</select></label><label>Jumlah dek<select id="decks">'+[1,2,3,4].map(d=>'<option value="'+d+'"'+(d===2?' selected':'')+'>'+d+'</option>').join('')+'</select></label><small id="stock"></small>'+(mode==='offline'?'<label>Kecepatan bot<select id="tempo"><option value="step">Per langkah</option><option value="slow">Santai</option><option value="normal">Normal</option><option value="fast">Cepat</option></select></label>':'')+rulesFormHTML(savedRules)+btn('start-'+mode,mode==='offline'?'Mulai ronde':'Buat meja','primary wide'))
 if(ids.length){
  const size=$('#size')
  size.value=ids.length+1;size.disabled=true;size.closest('label').hidden=true;size.dataset.ids=ids.join(',');size.dataset.practice=practice?'1':'0'
  size.closest('label').insertAdjacentHTML('beforebegin','<p class="matchNames">Melawan '+ids.map(i=>rivals[i].name).join(', ')+'</p>')
 }
 if(mode==='offline'&&local&&local.champ==null)$('#size').closest('label').insertAdjacentHTML('beforebegin','<small>Ronde baru menggantikan pertandingan yang tersimpan di perangkat ini.</small>')
 bindDeckSize();bindRulesForm()
 if($('#tempo'))$('#tempo').value=read('botTempo')||'slow'
 if(mode==='private'&&!menuHistory.length){
  dlg.querySelector('h2').insertAdjacentHTML('afterend',btn('houseLobby',icon('arrow',16)+'Rumahku','postBack'))
 }
 if(mode!=='private'){
  dlg.dataset.kind='postSetup'
  dlg.querySelector('h2').insertAdjacentHTML('afterend',fromList?btn('list',icon('arrow',16)+'Meja publik','postBack'):postBack())
  const options=document.createElement('details')
  options.className='postRules'
  options.innerHTML='<summary>Pengaturan meja</summary>'
  const summary=options.querySelector('summary')
  const describe=()=>{summary.textContent='Atur meja ('+$('#decks').value+' dek, '+$('#rTarget').value+' poin)'}
  dlg.querySelector('#size').addEventListener('change',describe)
  options.addEventListener('change',describe)
  describe()
  const first=$('#decks').closest('label')
  first.before(options)
  const start=dlg.querySelector('[data-a="start-'+mode+'"]')
  while(options.nextElementSibling&&options.nextElementSibling!==start)options.append(options.nextElementSibling)
 }
}
async function api(op,extra={}){
 const session=online||read('room')
 const r=await fetch('/api',{method:'POST',keepalive:op==='profile_save',signal:AbortSignal.timeout(op==='poll'?6000:12000),headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...(['join','create'].includes(op)?{authToken}:{}),token:session?.token,code:session?.code,v:session?.v,playerId:user.playerId,name:user.name,avatar:user.avatar,outfit:user.outfit,accessory:user.accessory||0,...(op==="create"&&extra.private?{tank:user.tank,decor:placedDecor(user),style:user.houseStyle,shelf:hostShelfPayload(user)}:{}),...(op==="poll"&&online?.private&&!state?world?.pos?.():{}),...extra})})
 const data=await r.json();if(data.error)throw Object.assign(Error(data.error),{rejected:true});return data
}
function nextPoll(ms){
 clearTimeout(poll)
 poll=setTimeout(()=>sync('poll'),ms)
}
function wakeRoom(){
 if(document.hidden||busy||(!online&&!reconnecting))return
 nextPoll(0)
}
window.addEventListener('online',wakeRoom)
document.addEventListener('visibilitychange',wakeRoom)
async function sync(op,extra,silent=false){
 if(busy){
  if(op!=='poll'&&busy==='poll'&&!queued)queued={op,extra,silent,v:online?.v}
  return
 }
 busy=op
 const generation=epoch
 clearTimeout(poll)
 try{
  const r=await api(op,extra)
  if(generation!==epoch)return
  if(failures&&!silent)msg('Terhubung lagi.')
  failures=0;reconnecting=false
  if(op==='leave'){save('room',null);home();return}
  offset=r.now-Date.now()
  if((r.game||!r.private||watching)&&op==='poll'&&online?.v===r.v&&online.host===r.host&&online.members.length===r.members.length)return
  online=r;save('room',{token:r.token,code:r.code})
  // Schedule only after this response has rendered.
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
    msg('Ronde berlangsung. Pilih Nonton.')
   }
   if(endedWhileWatching||place!==2||!$('#floor')||op==='join'||op==='resume'||op==='backHouse'){
    dlg.close();visit(2)
   }else roomTools()
  }
  else{
   show('Meja '+r.code,'<p>'+r.members.length+' / '+r.size+' pemain, '+r.decks+' dek</p>'+(r.invite?'<small>Wi-Fi: '+r.invite+'</small>':'')+r.members.map(m=>'<p>'+avatar(m.avatar)+' '+esc(m.name)+'</p>').join('')+'<div class="stack">'+btn('copy','Salin undangan')+btn('friends','Undang teman')+(!r.me?btn('begin','Mulai main','primary',r.members.length!==r.size):'Menunggu tuan rumah')+btn('leave','Keluar')+'</div>')
  }
 }catch(e){
  if(generation!==epoch)return
  queued=null
  if(['poll','resume','leave','move'].includes(op)&&/Sesi berakhir|Meja tidak ditemukan|Meja tidak ada/.test(e.message)){
   save('room',null);home();showMenu();msg('Meja sudah ditutup.');return
  }
  if(!e.rejected&&(online||read('room'))){
   reconnecting=true
   if(!failures++)msg('Koneksi terputus. Mencoba menyambung lagi.')
  }else if(!silent)msg(e.message)
 }finally{
  busy=false
  if(generation===epoch){
   const q=queued;queued=null
   if(q&&(q.op!=='move'||q.v===online?.v))void sync(q.op,q.extra,q.silent)
   else if(online||reconnecting)nextPoll(failures?Math.min(15000,750*2**Math.min(5,failures)):document.hidden?5000:online?.private&&!online.game&&!watching?250:900)
  }
 }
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
 if(cup||cupNet||!state||online||pausedAt!=null||local.phase==='end'||local.turn===0)return
 if(read('botTempo')==='step')return
 timer=setTimeout(()=>{
  if(shouldPauseOffline()){pauseOffline();return}
  bot(local);offline()
 },botDelay(local.phase,read('botTempo')||'slow'))
}
function move(a,c,confirmed=false){
 if(!confirmed&&a==='discard'&&state.took&&wouldBust(state.players[state.me].hand.length,state.rules||DEFAULT_RULES)){
  show('Tetap buang?', '<p>Setelah buang, tersisa '+(state.players[state.me].hand.length-1)+' kartu. Kamu Ngebom (−250 poin) dan ronde langsung selesai untuk semua pemain.</p>'+btn('x','Susun lagi','primary wide')+btn('bust'+c,'Tetap buang','wide'))
  return
 }
 if(cup){
  try{playTournament(cup,a,c)}
  finally{selected=null;picks=[];paintCup(true)}
  return
 }
 if(cupNet?.room?.match){
  selected=null;picks=[]
  const session=cupNet,table=ownTable(session.room.match)
  cupNetRequest('t_move',{code:session.code,token:session.token,a,c,tableId:table.id,revision:table.revision}).then(d=>{
   if(cupNet!==session||d.v<session.room.v)return
   cupNet.room=d
   paintCupNet(true)
  }).catch(e=>msg(e.message))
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
// Reuse the same textile as the room, seen from directly overhead.
const gameRug=document.createElement('canvas')
let rugColor=null
const rugResize=new ResizeObserver(([{contentRect:{width,height}}])=>{
 if(!width||!height)return
 const ratio=Math.min(devicePixelRatio,2)
 gameRug.width=Math.round(width*ratio)
 gameRug.height=Math.round(height*ratio)
 const ctx=gameRug.getContext('2d')
 houseRug(ctx,rugColor,true)
 ctx.beginPath();ctx.rect(0,0,gameRug.width,gameRug.height)
 texture(ctx,'pile',ratio*.5)
})
function mountRug(){
 const home=online?.private||(!online&&place===2)
 const style=online?.private?online.style:user.houseStyle
 const color=home?(houseStyles.rug[style?.rug]||houseStyles.rug[0])[2]:null
 if(color!==rugColor){
  rugColor=color
  rugResize.unobserve(gameRug)
 }
 $('.table').classList.toggle('atHome',!!home)
 if(!home)return
 $('.table .felt').append(gameRug)
 rugResize.observe(gameRug)
}
function renderSpectator(s){
 world?.();world=null;state=null
 syncAudio()
 paintTable(root,spectatorHTML({s,avatar,esc,btn}),s.round)
 mountRug()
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
 syncAudio()
 const p=s.players[s.me],mine=s.turn===s.me,draw=s.phase==='draw',end=s.phase==='end',turn=s.players[s.turn]
 if(!mine||s.phase==='ceki'||prev?.phase!==s.phase||prev?.turn!==s.turn){selected=null;picks=[]}
 if(end){
  const r=s.rules||DEFAULT_RULES
  let reward=s.winner===s.me?32:12
  const advancement=finishLevelRound(user,s,prev)
  const enteringEnd=!!advancement
  let awards=''
  if(enteringEnd){
   sound((s.champ??s.winner)===s.me?'win':'end')
   const {level,current,next,remaining,gained,bonus}=advancement
   const status=gained?'Level '+level+' - '+current.title+(current.gift?'<br>Sekarang kamu bisa menantang '+current.gift+'.':''):next?remaining+' ronde lagi ke level '+(level+1):''
   if(status||bonus)awards+='<small class="levelResult">'+status+(bonus?' Hadiah level +'+bonus+' koin':'')+'</small>'
   user.lastMatch={won:s.winner===s.me,champ:s.champ===s.me,bust:!!p.bust,caught:!!p.caught,round:s.round,at:Date.now()}
   if(s.winner===s.me){
    user.wins=(user.wins||0)+1
    if(s.catchReveal)user.cekiCatches=(user.cekiCatches||0)+1
    if(s.revealedCover!=null&&rank(s.revealedCover)===s.j)user.jokerCloses=(user.jokerCloses||0)+1
   }
   if(s.champ===s.me){user.matchWins=(user.matchWins||0)+1;reward+=50}
   const result=!online&&recordRound(user,s,now())
   if(result){
    reward+=result.bonus
    const oyen=s.players.findIndex(p=>p.rivalId===3)
    if(oyen>0)awards+='<small>Oyen — '+(s.winner===0?'Lah, kok bisa? Sekali lagi, yuk!':s.winner===oyen?'Hehe, hati-hati buang kartu!':'Seru juga ronde ini!')+'</small>'
    if(result.news.length)awards+='<small>+'+result.bonus+' koin — '+result.news.join(' — ')+'</small>'
   }
   credit(user,'round',reward,s.progressKey||s.roundKey);reward+=bonus;save('profile',user)
   if(!online)localNextAt=Date.now()+25000
  }else if(s.champ===s.me)reward+=50
  const nextLabel=online?.iAmReady?'Menunggu pemain lain':(s.champ!=null?'Main lagi':'Lanjut')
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
  const scores='<div class="result"><section><small>RONDE '+s.round+' (+'+reward+' koin)</small>'+matchResult(s,esc)+awards+roundTable(s,esc)+(s.champ==null?'<p>Target '+(r.allowNegativeScore?'±':'')+r.targetScore+'</p>':'')+'<p class="nextCountdown" id="nextMeta">'+metaHTML+'</p><div class="stack">'+btn('next',nextLabel,'primary',!!online?.iAmReady)+(online?.private?btn('backHouse','Kembali ke rumah')+btn('leave','Keluar dari rumah'):btn('leave','Kembali ke kampung'))+'</div></section></div>'
  const showReward=()=>{
   if(!enteringEnd)return
   if(s.champ>=0&&s.champ!=null)celebrateMatch($('.result'))
   collectReward(user,{kind:'coin',amount:reward})
  }
  pendingScores=scores
  if(!enteringEnd&&$('.closingScene'))return
  dlg.close()
  document.querySelectorAll('.flyingBack').forEach(el=>el.remove())
  if(cover!=null&&enteringEnd&&$('.table')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   animateClose(root,s,paper(s,cover),back(),esc(s.note),proof,()=>pendingScores,()=>{countdown();showReward()})
  }else{root.innerHTML=scores;showReward()}
  countdown()
  return
 }
 const hand=ordered(p.hand,s,(cup?'cup-'+ownTable(cup).id:cupNet?.room.match?cupNet.code+'-'+ownTable(cupNet.room.match).id:online?.code||'local')+'-'+s.round+'-'+s.pile[0],quickSort)
 quickSort=false
 const emotes=online?(online.private?online.members.filter(m=>m.seated):online.members).map(m=>m.emote||''):s.players.map((_,k)=>k===s.me&&localEmote&&Date.now()<localEmote.until?localEmote.text:'')
 paintTable(root,tableHTML({s,p,mine,manualBot:!cup&&!cupNet&&!online&&!mine&&read('botTempo')==='step',draw,turn,selected,picks,btn,avatar,back,esc,card,hand,emotes,showPoints}),s.round)
 $('.table .navRight').insertAdjacentHTML('afterbegin',speakerButton())
 mountRug()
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
 show('Mau latihan dulu?', '<p>Skor latihan tidak dihitung.</p><div class="stack">'+
  btn('lesson0','Latihan bersama Oyen','primary')+btn('lessonSkip','Lanjut tanpa latihan')+'</div>','lesson')
}
function teachVillage(force=false){
 const key='villageTutorial:'+user.playerId
 if(!world?.guideCat||dlg.open||(!force&&(user.questsDone||user.rounds||read(key))))return
 root.inert=true
 villageLesson(world,skip=>{
  root.inert=false
  save(key,true)
  if(!skip){story('journal');msg('Latihan selesai. Pilih misi warga.')}
 })
}
// Keep the actual controls so Back restores drafts, open sections and scroll position.
function rememberMenu(a){
 const kind=dlg.dataset.kind
 if(!dlg.open)return
 // Switching between a challenge and the same chat must not grow the back stack.
 if(kind==='conversation'&&/^(duel|chat)\d+$/.test(a)&&menuHistory.at(-1)?.kind==='conversation'){
  menuHistory.pop()
  return
 }
 if(kind==='villageOptions'&&['records','journal','help','leaderboard'].includes(a)||kind==='profile'&&a==='openCloud'||
    kind==='wallet'&&['collection','wardrobe'].includes(a)||
    kind==='homeItems'&&['fishList','decor','wardrobe','tv'].includes(a)||
    kind==='directory'&&a.startsWith('resident')||
    kind==='records'&&a.startsWith('duel')||
    kind==='conversation'&&(a==='journal'||a.startsWith('duel')||a.startsWith('chat'))||
    kind==='houseLobby'&&a==='private'){
  menuHistory.push({kind,nodes:[...dlg.childNodes],scroll:dlg.scrollTop,focus:document.activeElement})
 }
}
function currentFestCal(){
 const ov=typeof window!=='undefined'?window.__festivalOverride:null
 festCal=festivalCalendar(festivalNow(),ov)
 if(typeof window!=='undefined')window.__festivalPhase=festCal.phase
 return festCal
}
const festSessionKey=ed=>'festivalCup:'+user.playerId+':'+ed
function loadFestSession(ed){
 try{
  const raw=read(festSessionKey(ed))
  if(raw?.tables)return raw
  const legacy=read('festivalCup:'+ed)
  if(legacy?.tables&&legacy.players?.[0]?.name===user.name&&user.tournament?.festival?.[ed]?.attemptUsed){
   save(festSessionKey(ed),legacy)
   localStorage.removeItem('festivalCup:'+ed)
   return legacy
  }
  return null
 }catch{return null}
}
function saveFestSession(t){
 if(!t||t.mode!=='festival'||t.replay||t.awaitingDeal||!t.edition)return
 const paused=pauseFestivalSession(t,Date.now())
 localStorage.setItem(festSessionKey(t.edition),JSON.stringify(paused))
 const rec=getFestivalRecord(user,t.edition)
 if(t.stage==='final'){
  rec.semiCleared=true
  if(t.tables.some(x=>x.id==='final'&&x.seats.includes(0)))rec.reachedFinal=true
 }
 saveFestivalRecord(user,rec)
}
function clearFestSession(ed){
 if(ed)localStorage.removeItem(festSessionKey(ed))
}
function syncFestivalExpired(){
 const now=festivalNow()
 for(const ed of Object.keys(user.tournament?.festival||{})){
  const res=settleExpiredFestivalFinal(user,ed,now,{creditFn:credit,confirmed:!authToken})
  if(!res)continue
  clearFestSession(ed)
  for(const ch of [1,2,3,4])unlockFestivalChapter(user,ed,ch)
  save('profile',user);refreshWallet()
 }
}
function getFestivalStatus(){
 syncFestivalExpired()
 const ov=window.__festivalOverride
 currentFestCal()
 const now=festivalNow()
 const active=festivalStatusForUser(user,now,{override:ov})
 const saved=loadFestSession(active.edition)
 return saved?festivalStatusForUser(user,now,{override:ov,savedSession:saved}):active
}
function showFestivalStory(chapterNum,{quote='',after=null}={}){
 const ch=FESTIVAL_STORY.find(c=>c.chapter===chapterNum)
 if(!ch){if(after)after();return}
 festStoryAfter=after
 show('Nama di Papan Ronda',festivalStoryDialog(ch,{quote,btn,esc}),'festStory')
}
function cupNow(){
 const room=cupNet?.room
 return room?.receivedAt!=null?room.now+performance.now()-room.receivedAt:Date.now()
}
function cupClock(){
 for(const el of document.querySelectorAll('[data-cup-time]'))
  el.textContent=Math.max(0,Math.ceil((Number(el.dataset.cupTime)-cupNow())/1000))+' dtk'
}
function cupRewardPending(entry){
 if(!authToken)return false
 const hasPending=(user._credits||[]).some(x=>x[0]==='tournament')||!!read(pendingKey())
 return hasPending&&!entry?.confirmed
}
function settleCupRewards(){
 if(!cup)return null
 const confirmed=!authToken
 const res=applyTournamentSettlement(user,cup,{creditFn:credit,confirmed})
 if(res.entry)cupLastEntry=res.entry
 if(cup.mode==='festival'&&!cup.replay&&cup.edition){
  if(cup.stage==='complete'){
   const rec=getFestivalRecord(user,cup.edition)
   rec.completed=true
   rec.myRank=res.entry?.rank??null
   rec.myScore=res.entry?.finalScore??0
   rec.winnerName=cup.players[cup.champion]?.name||rec.winnerName||''
   saveFestivalRecord(user,rec)
   for(const ch of [1,2,3,4])unlockFestivalChapter(user,cup.edition,ch)
   clearFestSession(cup.edition)
  }else{
   saveFestSession(cup)
  }
 }
 if(res.coinsAdded>0||res.itemsAdded.length>0||res.entry||cup.mode==='festival'){
  save('profile',user)
  refreshWallet()
 }
 return res
}
function paintCup(force=false){
 const mine=ownTable(cup),g=mine.game
 const key=[cup.stage,mine.id,mine.status,g?.round,cupPodium].join('/')
 const changed=key!==cupScreen
 const prevScreen=cupScreen
 if(changed){
  if(cupScreen.startsWith('semifinal/')&&cup.stage==='final')sound('end')
  if(cup.stage==='complete'&&(mine.id!=='hiburan'||cupPodium))sound(cup.champion===0?'win':'end')
  dlg.close();cupScreen=key;selected=null;picks=[]
 }
 if(mine.status==='break'||mine.status==='complete'||cup.stage==='complete')settleCupRewards()
 else if(cup.mode==='festival'&&!cup.replay)saveFestSession(cup)
 if(mine.status==='playing'){
  if(force||changed||state?.turn!==g.turn||state?.phase!==g.phase||state?.deadline!==g.deadline){
   if(state&&state.turn!==g.turn&&dlg.dataset.kind!=='keep')dlg.close()
   const s=ownTable(tournamentView(cup)).game
   s.cupLimit=mine.limit
   render(s)
  }
 }else if(changed||force){
  state=null;syncAudio()
  document.querySelectorAll('.flyingBack').forEach(el=>el.remove())
  const rewardState=cup.stage==='complete'&&cupLastEntry
   ?{coins:cupLastEntry.coins,pending:cupRewardPending(cupLastEntry)}
   :null
  root.innerHTML=cupUI(tournamentView(cup),btn,esc,rewardState).screen(cupPodium)
  drawPodium(root,cup.players)
 }
 if(changed&&cup.mode==='festival'&&!cup.replay&&cup.edition){
  const rec=getFestivalRecord(user,cup.edition)
  if(prevScreen.startsWith('semifinal/')&&cup.stage==='final'&&!rec.storySeen.includes(3)){
   unlockFestivalChapter(user,cup.edition,3);save('profile',user)
   showFestivalStory(3)
  }else if(cup.stage==='complete'&&(mine.id!=='hiburan'||cupPodium)&&!cup._story4Shown){
   cup._story4Shown=true
   const champName=cup.players[cup.champion]?.name||''
   const quote=festivalClosingQuote(champName,cup.champion===0)
   showFestivalStory(4,{quote})
  }
 }
 cupClock()
}
function cupTick(){
 const now=Date.now(),prior=ownTable(cup)
 if(cup.awaitingDeal && now>=prior.startsAt){
  if(!registerFestivalDeal(user,cup,festivalNow(),window.__festivalOverride)){
   home();msg('Pendaftaran festival sudah ditutup.');return
  }
  tickTournament(cup,now)
  saveFestSession(cup);save('profile',user);paintCup(true);return
 }
 const waiting=prior.status==='complete'&&cup.stage==='semifinal'
 const progress=waiting&&cup.tables.map(x=>x.game?.round).join()
 if(cup.stage==='final'&&prior.status==='complete'&&(prior.id==='hiburan'||now>=cup.tables.at(-1).startsAt))
  finishBotFinal(cup,now)
 else tickTournament(cup,now)
 paintCup(waiting&&progress!==cup.tables.map(x=>x.game?.round).join())
 if(cup.stage==='complete')clearInterval(cupTimer)
}
function startCupObject(t){
 clearInterval(cupTimer);clearTimeout(timer);dlg.close()
 world?.();world=null;pausedAt=null;cupScreen='';cupPodium=false;cupLastEntry=null
 cup=t
 if(cup.mode==='festival'&&!cup.replay)saveFestSession(cup)
 renderInviteBar()
 paintCup()
 cupTimer=setInterval(cupTick,500)
}
function startCup(size){
 startCupObject(startBotTournament(size,user))
}
function cupPayload(extra={}){
 return {
  name:user.name||'Tamu',
  avatar:user.avatar||0,
  outfit:user.outfit||0,
  accessory:user.accessory||0,
  playerId:user.playerId,
  authToken:authToken||undefined,
  ...extra
 }
}
async function cupNetRequest(op,extra={}){
 const data=await api(op,cupPayload(extra))
 if(Number.isFinite(data.now))data.receivedAt=performance.now()
 return data
}
function stopCupNet(clearStorage=false){
 clearInterval(cupNetPoll);cupNetPoll=null
 cupNet=null;cupNetScreen=''
 if(clearStorage){localStorage.removeItem('cupNet');cupActiveCache=null}
 renderCupLobbyRibbon()
 renderInviteBar()
}
function settleCupNetRewards(match){
 if(!match||match.myId==null||match.myId<0)return null
 const confirmed=!authToken
 const res=applyTournamentSettlement(user,match,{playerId:match.myId,creditFn:credit,confirmed})
 if(res.entry)cupLastEntry=res.entry
 if(res.coinsAdded>0||res.itemsAdded.length>0||res.entry){
  save('profile',user)
  refreshWallet()
 }
 return res
}
function paintCupNet(force=false){
 if(!cupNet?.room)return
 const room=cupNet.room
 if(room.status==='cancelled'){
  stopCupNet(true);home();msg('Lobi turnamen ditutup.')
  return
 }
 if(room.match){
  if(cupNet.roaming){
   cupNet.roaming=false
   renderCupLobbyRibbon()
   world?.();world=null
  }
  if(room.status==='locked'){
   const key='locked/'+room.v
   if(force||key!==cupNetScreen){
    cupNetScreen=key;state=null;syncAudio();dlg.close()
    root.innerHTML=cupOnlineLobby(room,btn,esc)
   }
   cupClock();return
  }
  const match=room.match
  if(match.myForfeited){
   stopCupNet(true);home();msg('Bot menggantikanmu. Kamu tidak mendapat peringkat.');return
  }
  if(match.myAutoTurns===2&&!cupNet.warned)msg('Main di giliran berikutnya agar kursimu tidak digantikan bot.')
  cupNet.warned=match.myAutoTurns===2
  const mine=ownTable(match)
  const g=mine?.game||null
  const key=[match.stage,mine?.id,mine?.status,g?.round,mine?.status==='playing'?mine.revision:room.v,cupPodium].join('/')
  const changed=key!==cupNetScreen
  if(changed){
   if(cupNetScreen.startsWith('semifinal/')&&match.stage==='final')sound('end')
   if(match.stage==='complete'&&(mine?.id!=='hiburan'||cupPodium))sound(match.champion===match.myId?'win':'end')
   if(dlg.dataset.kind!=='keep'&&dlg.dataset.kind!=='cupRewards')dlg.close()
   cupNetScreen=key;selected=null;picks=[]
  }
  if(match.hiburanResolved && ['A','B'].includes(mine?.id) && match.myHiburanChoice==='leave'){
   settleCupNetRewards({...match,leftAfterSemi:true})
   stopCupNet(true);home();return
  }
  if(changed&&(mine?.status==='break'||mine?.status==='complete'||match.stage==='complete'))settleCupNetRewards(match)
  if(mine?.status==='playing'&&g){
   if(force||changed||state?.turn!==g.turn||state?.phase!==g.phase||state?.deadline!==g.deadline){
    if(state&&state.turn!==g.turn&&dlg.dataset.kind!=='keep')dlg.close()
    const s={...g,cupLimit:mine.limit}
    render(s)
   }
  }else if(changed||force){
   state=null;syncAudio()
   document.querySelectorAll('.flyingBack').forEach(el=>el.remove())
   const rewardState=match.stage==='complete'&&cupLastEntry
    ?{coins:cupLastEntry.coins,pending:cupRewardPending(cupLastEntry)}
    :null
   root.innerHTML=cupUI(match,btn,esc,rewardState).screen(cupPodium)
   drawPodium(root,match.players)
  }
  if(match.stage==='complete'){
   clearInterval(cupNetPoll)
   localStorage.removeItem('cupNet')
   cupActiveCache=null
  }
  cupClock();return
 }
 // Lobby states: open, voting, confirming
 if(cupNet.roaming){
  renderCupLobbyRibbon()
  if(room.status==='confirming'&&room.confirm){
   show('Siap main?',cupConfirmModal(room,btn,esc,true),'cupConfirm')
   cupClock()
  }else if(dlg.open&&dlg.dataset.kind==='cupConfirm'){
   dlg.close()
  }
  return
 }
 const key=['lobby',room.status,room.v,room.seats.length,room.canPropose,room.confirm?.readyCount,room.vote?.yesCount].join('/')
 if(force||key!==cupNetScreen){
  cupNetScreen=key;state=null;syncAudio()
  if(dlg.open&&dlg.dataset.kind==='cupConfirm')dlg.close()
  root.innerHTML=cupOnlineLobby(room,btn,esc)
 }
 cupClock()
}
async function pollCupNet(){
 if(!cupNet)return
 const session=cupNet
 try{
  const d=await cupNetRequest('t_poll',{code:session.code,token:session.token})
  if(cupNet!==session||d.v<session.room.v)return
  cupNet.room=d
  if(d.myToken)cupNet.token=d.myToken
  if(d.status==='complete'||d.status==='cancelled'){
   localStorage.removeItem('cupNet')
   cupActiveCache=null
  }else{
   save('cupNet',{code:d.code,token:cupNet.token})
  }
  paintCupNet()
 }catch(e){
  if(cupNet!==session)return
  if(/tidak ditemukan|Sesi (turnamen )?berakhir|sudah berakhir/i.test(e.message)){
   stopCupNet(true);home();msg(e.message)
  }
 }
}
function enterCupNet(room){
 clearInterval(cupTimer);clearInterval(cupNetPoll);clearTimeout(timer);dlg.close()
 cup=null;world?.();world=null;pausedAt=null;cupScreen='';cupNetScreen='';cupPodium=false;cupLastEntry=null
 cupNet={code:room.code,token:room.myToken,room,roaming:false}
 cupActiveCache={code:room.code,name:room.name,status:room.status,locked:!!room.match,token:room.myToken}
 if(room.status!=='complete'&&room.status!=='cancelled')save('cupNet',{code:room.code,token:room.myToken})
 renderInviteBar();renderCupLobbyRibbon();renderCupPromoBanner()
 paintCupNet(true)
 cupNetPoll=setInterval(pollCupNet,1200)
}
async function checkActiveCup(){
 try{
  const d=await cupNetRequest('t_active')
  if(d?.active){cupActiveCache=d.active;return d.active}
 }catch{}
 const saved=read('cupNet')
 if(saved?.code&&saved?.token){
  try{
   const d=await cupNetRequest('t_poll',{code:saved.code,token:saved.token})
   if(d&&d.status!=='complete'&&d.status!=='cancelled'){
    cupActiveCache={code:d.code,name:d.name,status:d.status,locked:!!d.match,token:saved.token}
    return cupActiveCache
   }
  }catch{}
  localStorage.removeItem('cupNet')
 }
 cupActiveCache=null
 return null
}
function openTrophyShelf(){
 const guest=!!(online?.private&&online.me!==online.host)
 if(guest){
  const payload=online.shelf||{shelf:[null,null,null],details:{}}
  return show('Rak piala '+esc(online.ownerName||'tuan rumah'),trophyShelfDialog({shelf:payload.shelf},btn,esc,{readOnly:true,ownerName:online.ownerName,guestDetails:payload.details}),'trophyShelf')
 }
 user.tournament=sanitizeTournament(user.tournament)
 return show('Rak piala',trophyShelfDialog(user.tournament,btn,esc),'trophyShelf')
}
async function action(a){
 if(cupNet?.roaming&&!cupNet.room?.match&&['offline','public','private','list','cup4','cup8','cupPriv4','cupPriv8','cupPub4','cupPub8','cupQuick4','cupQuick8','cupQuickMenu','festStart','festResume','festRecover','festReplay','resume'].includes(a)){
  return show('Keluar dari lobi turnamen?',
   '<p class="cupSub">Kursimu di '+esc(cupNet.room.name)+' akan dilepas.</p>'+
   '<div class="cupActions">'+btn('cupLeaveThen:'+a,'Keluar dan lanjut','primary')+btn('x','Batal')+'</div>','cupLeaveGuard')
 }
 if(a.startsWith('cupLeaveThen:')){
  const nextAct=a.slice('cupLeaveThen:'.length)
  if(cupNet){
   await cupNetRequest('t_leave',{code:cupNet.code,token:cupNet.token}).catch(()=>{})
   stopCupNet(true)
  }
  dlg.close()
  return action(nextAct)
 }
 if(a.startsWith('pubFilter:')){
  pubFilter=a.slice(10)
  return show('Ruang publik',postBack()+publicRoomsDialog({regular:pubCache.regular,tournaments:pubCache.tournaments,filter:pubFilter,btn,esc}),'publicList')
 }
 if(a==='cupQuickMenu'){
  return show('Gabung cepat','<p class="cupSub">Pilih jumlah pemain.</p><div class="stack">'+btn('cupQuick4','4 pemain','primary wide')+btn('cupQuick8','8 pemain','primary wide')+btn('list','Lihat ruang publik','wide')+'</div>','cupQuickMenu')
 }
 if(a==='cupQuick4'||a==='cupQuick8'){
  const size=Number(a.slice(8))
  const d=await cupNetRequest('t_quick',{size})
  return show('Gabung cepat '+size+' pemain',cupQuickDialog({size,room:d.room,alternatives:d.alternatives,btn,esc}),'cupQuick')
 }
 if(a==='cupPub4'||a==='cupPub8'){
  const size=Number(a.slice(6))
  const sug=await cupNetRequest('t_suggest',{size})
  if(sug?.suggestion)return show('Ada ruang yang hampir siap',cupSuggestDialog(sug.suggestion,size,btn,esc),'cupSuggest')
  const d=await cupNetRequest('t_create',{access:'public',size})
  return enterCupNet(d)
 }
 if(a.startsWith('cupPubForce:')){
  const size=Number(a.slice(12))
  const d=await cupNetRequest('t_create',{access:'public',size})
  return enterCupNet(d)
 }
 if(a.startsWith('cupPubJoin:')){
  const code=a.slice(11)
  try{
   const d=await cupNetRequest('t_join',{code})
   return enterCupNet(d)
  }catch(e){
   if(/penuh|terkunci|voting|berakhir/i.test(e.message)){
    const size=dlg.dataset.kind==='cupQuick'&&dlg.querySelector('h2')?.textContent?.includes('8')?8:4
    if(dlg.dataset.kind==='cupQuick'){
     const alt=await cupNetRequest('t_quick',{size}).catch(()=>({room:null,alternatives:[]}))
     return show('Gabung cepat '+size+' pemain',cupQuickDialog({size,room:alt.room,alternatives:alt.alternatives,notice:'Kursi terakhir baru saja terisi. Berikut pilihan lain.',btn,esc}),'cupQuick')
    }
    msg('Ruang sudah penuh atau berubah. Memuat ulang daftar.')
    return publicTables()
   }
   throw e
  }
 }
 if(a.startsWith('cupInspect:')){
  const code=a.slice(11)
  const d=await cupNetRequest('t_inspect',{code})
  dlg.close();world?.();world=null;state=null;syncAudio()
  root.innerHTML=cupOnlineLobby(d,btn,esc)
  cupClock();return
 }
 if(a==='cupShareVillage'&&cupNet?.code){
  await cupNetRequest('t_share',{code:cupNet.code,token:cupNet.token})
  return msg('Ruang dibagikan ke kampung!')
 }
 if(a.startsWith('cupPromoDismiss:')){
  seenPromoIds.add(a.slice(16))
  return renderCupPromoBanner()
 }
 if(a.startsWith('cupPromoJoin:')){
  const code=a.slice(13)
  if(cupPromo?.id)seenPromoIds.add(cupPromo.id)
  renderCupPromoBanner()
  try{
   const d=await cupNetRequest('t_join',{code})
   return enterCupNet(d)
  }catch(e){
   msg(e.message)
   return publicTables('cup')
  }
 }
 if(a==='festHub'){
  const st=getFestivalStatus()
  const rec=st.record
  if(st.cal.phase==='open'){
   let dirty=false
   if(!rec.kentonganPlayed){rec.kentonganPlayed=true;dirty=true;sound('kentongan')}
   const showCh1=!rec.storySeen.includes(1)
   if(dirty)saveFestivalRecord(user,rec)
   if(showCh1){unlockFestivalChapter(user,st.edition,1);dirty=true}
   if(dirty)save('profile',user)
   if(showCh1)return showFestivalStory(1,{after:()=>show('Jadwal dan hadiah',postBack()+festivalHubDialog(getFestivalStatus(),btn,esc),'festHub')})
  }
  return show('Jadwal dan hadiah',postBack()+festivalHubDialog(st,btn,esc),'festHub')
 }
 if(a==='festStart'||a==='festRecover'||a==='festReplay'){
  const ov=typeof window!=='undefined'?window.__festivalOverride:null
  const opts=a==='festReplay'?{replay:true}:a==='festRecover'?{recovery:true}:{}
  const prevSeen=getFestivalRecord(user,currentFestCal().edition).storySeen.includes(2)
  let res
  try{
   const now=festivalNow()
   res=startFestivalRun(user,now,{override:ov,deferDeal:true,...opts})
   for(const tb of res.cup.tables)tb.startsAt+=Date.now()-now
  }
  catch(e){return msg(e.message)}
  if(!opts.replay){
   saveFestSession(res.cup)
   save('profile',user)
   if(!prevSeen)return showFestivalStory(2,{after:()=>{
    const startsAt=Date.now()+5000
    for(const table of res.cup.tables)table.startsAt=startsAt
    startCupObject(res.cup)
   }})
  }
  return startCupObject(res.cup)
 }
 if(a==='festResume'){
  const st=getFestivalStatus()
  if(!st.canResume)return action('festHub')
  const saved=loadFestSession(st.edition)
  if(!saved)return action('festHub')
  const resumed=resumeFestivalSession(saved,Date.now())
  return startCupObject(resumed)
 }
 if(a==='festBoard'){
  const st=getFestivalStatus()
  return show('Kenanganmu di Pos Ronda',festivalMemoriesBoardDialog(st.record,btn,esc),'festBoard')
 }
 if(a==='cupAlbum'){
  user.tournament=sanitizeTournament(user.tournament)
  return show('Album kenangan',cupAlbumDialog(user.tournament,btn,esc),'cupAlbum')
 }
 if(a==='festStoryOk'){
  const next=festStoryAfter;festStoryAfter=null
  dlg.close()
  if(next)next()
  return
 }
 if(a.startsWith('festReadCh:')){
  const n=Number(a.slice(11))
  const st=getFestivalStatus()
  const quote=n===4&&st.record.completed?festivalClosingQuote(st.record.winnerName,st.record.myRank===1):''
  return showFestivalStory(n,{quote,after:()=>action('festBoard')})
 }
 if(a==='festSaveExit'){
  if(cup?.mode==='festival'&&!cup.replay){saveFestSession(cup);save('profile',user)}
  return home()
 }
 if(a==='cupSetup'){
  const active=await checkActiveCup()
  return show('Turnamen',cupSetup(btn,active,esc),'cupSetup')
 }
 if(a==='cup4'||a==='cup8')return startCup(Number(a.slice(3)))
 if(a==='cupPriv4'||a==='cupPriv8'){
  const size=Number(a.slice(7))
  const d=await cupNetRequest('t_create',{access:'private',size})
  return enterCupNet(d)
 }
 if(a==='cupJoinCode'){
  const code=($('#cupCodeIn')?.value||'').trim().toUpperCase()
  if(!/^[A-F0-9]{6}$/.test(code))return msg('Masukkan kode 6 huruf yang valid')
  const d=await cupNetRequest('t_join',{code})
  return enterCupNet(d)
 }
 if(a==='cupResume'){
  const target=cupActiveCache||read('cupNet')
  if(!target?.code)return msg('Tidak ada turnamen aktif')
  const d=await cupNetRequest('t_join',{code:target.code,token:target.token})
  return enterCupNet(d)
 }
 if(a==='cupReturnLobby'){
  if(!cupNet)return
  cupNet.roaming=false
  renderCupLobbyRibbon()
  world?.();world=null;dlg.close()
  return paintCupNet(true)
 }
 if(a==='cupRoam'){
  if(!cupNet||cupNet.room?.match)return
  cupNet.roaming=true
  home()
  return renderCupLobbyRibbon()
 }
 if(a==='cupCopyLink'){
  if(!cupNet?.code)return
  const url=location.origin+location.pathname+'?t='+cupNet.code
  try{await navigator.clipboard.writeText(url);msg('Tautan turnamen disalin!')}
  catch{msg('Kode turnamen: '+cupNet.code)}
  return
 }
 if(a==='cupInviteFriends'){
  if(!cupNet?.code)return
  return openFriends(true)
 }
 if(a.startsWith('inviteCupFriend:')){
  const toPlayerId=a.slice(16)
  if(!cupNet?.code)return msg('Masuk lobi turnamen dulu')
  await cupNetRequest('t_invite',{code:cupNet.code,token:cupNet.token,toPlayerId})
  return msg('Undangan turnamen terkirim!')
 }
 if(a.startsWith('acceptCupInv:')){
  const [,invId,code]=a.split(':')
  incomingInvites=incomingInvites.filter(x=>x.id!==invId)
  renderInviteBar()
  api('invite_dismiss',{inviteId:invId}).catch(()=>{})
  dlg.close()
  const d=await cupNetRequest('t_join',{code})
  return enterCupNet(d)
 }
 if(a.startsWith('cupProp:')&&cupNet){
  const proposal=a.slice(8)
  const d=await cupNetRequest('t_propose',{code:cupNet.code,token:cupNet.token,proposal})
  if(d.switchToPractice){stopCupNet(true);return startCup(d.size||4)}
  cupNet.room=d
  return paintCupNet(true)
 }
 if((a==='cupVoteYes'||a==='cupVoteNo')&&cupNet?.room?.vote){
  const choice=a==='cupVoteYes'?'yes':'no'
  const d=await cupNetRequest('t_vote',{code:cupNet.code,token:cupNet.token,voteId:cupNet.room.vote.id,choice})
  cupNet.room=d
  return paintCupNet(true)
 }
 if(a==='cupReady'&&cupNet?.room?.confirm){
  const d=await cupNetRequest('t_ready',{code:cupNet.code,token:cupNet.token,confirmId:cupNet.room.confirm.id})
  cupNet.room=d
  if(cupNet.roaming){cupNet.roaming=false;renderCupLobbyRibbon();world?.();world=null}
  dlg.close()
  return paintCupNet(true)
 }
 if(a==='cupLeaveOnline'&&cupNet){
  await cupNetRequest('t_leave',{code:cupNet.code,token:cupNet.token}).catch(()=>{})
  stopCupNet(true)
  return home()
 }
 if(a==='cupHistory'){
  user.tournament=sanitizeTournament(user.tournament)
  let dirty=false
  for(const h of user.tournament.history)if(!h.seen){h.seen=true;dirty=true}
  if(dirty)save('profile',user)
  return show('Riwayat turnamen',cupHistoryList(user.tournament.history,btn,esc),'cupHistory')
 }
 if(a.startsWith('cupHist:')){
  const id=a.slice(8)
  user.tournament=sanitizeTournament(user.tournament)
  const entry=user.tournament.history.find(h=>h.id===id)
  if(entry&&!entry.seen){entry.seen=true;save('profile',user)}
  return show(entry?entry.name:'Detail turnamen',cupHistoryDetail(entry,btn,esc),'cupHistDetail')
 }
 if(a.startsWith('cupTitle:')){
  const id=a.slice(9)
  user.tournament=sanitizeTournament(user.tournament)
  user.tournament.activeTitle=id==='none'?null:(user.tournament.titles.includes(id)?id:user.tournament.activeTitle)
  save('profile',user);if(place<0&&!cup&&!state)home()
  return action('profile')
 }
 if(a.startsWith('cupFrame:')){
  const id=a.slice(9)
  user.tournament=sanitizeTournament(user.tournament)
  user.tournament.activeFrame=id==='none'?null:(user.tournament.frames.includes(id)?id:user.tournament.activeFrame)
  save('profile',user);if(place<0&&!cup&&!state)home()
  return action('profile')
 }
 if(a.startsWith('cupMedal:')){
  const id=a.slice(9)
  user.tournament=sanitizeTournament(user.tournament)
  user.tournament.activeMedal=id==='none'?null:(user.tournament.medals.includes(id)?id:user.tournament.activeMedal)
  save('profile',user)
  return action('profile')
 }
 if(a==='trophyShelf')return openTrophyShelf()
 if(a.startsWith('shelfGuest:')){
  const id=a.slice(11)
  const info=online?.shelf?.details?.[id]
  return show('Catatan piala',trophyGuestInspectDialog(info,btn,esc),'trophyGuest')
 }
 if(a.startsWith('shelfSlot:')){
  if(online?.private&&online.me!==online.host)return openTrophyShelf()
  const slot=Number(a.slice(10))
  user.tournament=sanitizeTournament(user.tournament)
  return show('Atur slot '+SHELF_SLOTS[slot],trophySlotPickerDialog(user.tournament,slot,btn,esc),'shelfPicker')
 }
 if(a.startsWith('shelfConfirm:')){
  const [,slotStr,id]=a.split(':'),slot=Number(slotStr)
  user.tournament=sanitizeTournament(user.tournament)
  const slotName=SHELF_SLOTS[slot]||'Rak'
  const promptText=id==='none'
   ?'Simpan piala dari slot '+slotName+' ke koleksi?'
   :'Pasang '+(TROPHIES[id]?.name||'piala')+' di slot '+slotName+'?'
  return show('Konfirmasi rak piala','<p class="cupSub">'+esc(promptText)+'</p><div class="cupActions">'+btn('shelfApply:'+slot+':'+id,'Simpan','primary')+btn('shelfSlot:'+slot,'Batal')+'</div>','shelfConfirm')
 }
 if(a.startsWith('shelfApply:')){
  if(online?.private&&online.me!==online.host)return openTrophyShelf()
  const [,slotStr,id]=a.split(':'),slot=Number(slotStr)
  setShelfSlot(user,slot,id==='none'?null:id)
  save('profile',user)
  if(online?.private&&online.me===online.host)sync('style',{style:user.houseStyle,tank:user.tank,decor:placedDecor(user),shelf:hostShelfPayload(user)})
  return openTrophyShelf()
 }
 if(cupNet?.room?.match){
  const m=cupNet.room.match
  if(a==='cupHome'){
   if(m.stage==='complete'||cupNet.room.status==='cancelled'){stopCupNet(true);return home()}
   return show('Keluar dari turnamen?','<p class="cupSub">Kursimu akan digantikan bot dan kamu tidak masuk peringkat akhir.</p><div class="cupActions">'+btn('x','Lanjut main','primary')+btn('cupLeaveOnline','Keluar')+'</div>','keep')
  }
  if(a==='cupAgain'){stopCupNet(true);home();return action('cupSetup')}
  if(a==='cupRewards'){
   const entry=cupLastEntry||user.tournament?.history?.find(h=>h.id===m.id)
   return show('Hadiah turnamen',cupRewardsDialog(entry,cupRewardPending(entry),btn,esc),'cupRewards')
  }
  if(a==='cupGoShelf'){stopCupNet(true);home();return openTrophyShelf()}
  if(a==='cupGoCards'){stopCupNet(true);home();return action('collection')}
  if(a==='cupGoProfile'){stopCupNet(true);home();return action('profile')}
  if(a==='exit')return show('Keluar dari turnamen?','<p class="cupSub">Kursimu akan digantikan bot jika kamu meninggalkan pertandingan.</p><div class="cupActions">'+btn('x','Lanjut main','primary')+btn('cupLeaveOnline','Keluar')+'</div>','keep')
  if(a==='cupGoHome'){
   const session=cupNet
   await cupNetRequest('t_leave',{code:session.code,token:session.token})
   if(session!==cupNet)return
   settleCupNetRewards({...m,leftAfterSemi:true})
   stopCupNet(true);return home()
  }
  if(a==='cupJoin'){
   const session=cupNet
   const d=await cupNetRequest('t_hiburan',{code:session.code,token:session.token,join:true})
   if(session!==cupNet||d.v<session.room.v)return
   cupNet.room=d;return paintCupNet(true)
  }
  if(a==='cupResults'){cupPodium=true;return paintCupNet(true)}
  if(a==='scores'||a==='cupBracket'||a==='help'){
   const mine=ownTable(m)
   const next=mine?.startsAt??m.tables.at(-1)?.startsAt
   const time=state?'<p>Waktu giliran <time id="scoreClock"></time></p>':next?'<p>Mulai dalam <time data-cup-time="'+next+'"></time></p>':''
   const rules=a==='help'?'<p>Aturan Standar. Skor mulai dari nol tiap babak. Tiap giliran 30 detik, dengan tambahan 15 detik sekali per babak.</p>':''
   show(a==='help'?'Aturan turnamen':'Bagan turnamen',time+rules+cupUI(m,btn,esc).bracket(),'keep')
   countdown();cupClock();return
  }
 }
 if(cup){
  if(a==='cupHome'){
   if(cup.mode==='festival'&&!cup.replay&&!cup.awaitingDeal&&cup.stage!=='complete'){saveFestSession(cup);save('profile',user)}
   return home()
  }
  if(a==='cupAgain'){
   if(cup.mode==='festival'){home();return action('festHub')}
   return startCup(cup.players.length)
  }
  if(a==='cupRewards'){
   const entry=cupLastEntry||user.tournament?.history?.find(h=>h.id===cup.id)
   return show('Hadiah turnamen',cupRewardsDialog(entry,cupRewardPending(entry),btn,esc),'cupRewards')
  }
  if(a==='cupGoShelf'){home();return openTrophyShelf()}
  if(a==='cupGoCards'){home();return action('collection')}
  if(a==='cupGoProfile'){home();return action('profile')}
  if(a==='exit'){
   if(cup.mode==='festival'&&!cup.replay&&!cup.awaitingDeal&&cup.stage!=='complete'){
    return show('Keluar sementara?','<p>Progres Festival Malam Kentongan tersimpan dan waktu giliran dijeda. Kamu bisa melanjutkannya dalam batas 24 jam.</p><div class="stack">'+btn('x','Lanjut main','primary')+btn('festSaveExit','Simpan dan keluar')+'</div>','keep')
   }
   return show('Keluar dari turnamen?','<p>Turnamen ini tidak bisa dilanjutkan.</p><div class="stack">'+btn('x','Lanjut main','primary')+btn('cupHome','Keluar')+'</div>','keep')
  }
  if(a==='cupJoin'){if(joinConsolation(cup))paintCup();else cupTick();return}
  if(a==='cupResults'){finishBotFinal(cup);cupPodium=true;paintCup();return}
  if(a==='scores'||a==='cupBracket'||a==='help'){
   const next=ownTable(cup).startsAt??cup.tables.at(-1).startsAt
   const time=state?'<p>Waktu giliran <time id="scoreClock"></time></p>':next?'<p>Mulai dalam <time data-cup-time="'+next+'"></time></p>':''
   const rules=a==='help'?'<p>Aturan Standar. Skor mulai dari nol tiap babak. Tiap giliran 30 detik, dengan tambahan 15 detik sekali per babak.</p>':''
   show(a==='help'?'Aturan turnamen':'Bagan turnamen',time+rules+cupUI(tournamentView(cup),btn,esc).bracket(),'keep')
   countdown();cupClock();return
  }
 }
 if(a==='sofaSit'||a==='sofaSleep'){dlg.close();world?.go(a==='sofaSit'?17:18);return}
 if(a==='menuBack'){
  const previous=menuHistory.pop()
  if(!previous)return
  if(previous.kind==='wallet'||previous.kind==='homeItems'||previous.kind==='directory')return action(previous.kind)
  if(previous.kind==='houseLobby')afterLesson=null
  dlg.dataset.kind=previous.kind
  dlg.replaceChildren(...previous.nodes)
  dlg.scrollTop=previous.scroll
  previous.focus?.focus({preventScroll:true})
  return
 }
 if(a!=='leaderboard')rememberMenu(a)
 if(a==='claimLevels'){
  const coins=claimLevels(user)
  if(coins){save('profile',user);refreshWallet();msg('+'+coins+' koin')}
  dlg.querySelector('.levelCard').outerHTML=levelCard()
  return
 }
 if(a==='houseLobby')return lobby(true)
 if(a==='post'){afterLesson=null;return lobby()}
 if(challenge.handle(a))return
 if(a==='villageLesson'){dlg.close();closeMenu();return teachVillage(true)}
 if(a==='lesson0'||a==='lessonSkip'){
  if(dlg.dataset.kind==='post')afterLesson=()=>lobby()
  const proceed=afterLesson
  afterLesson=null
  practicing=a==='lesson0'
  pauseOffline()
  dlg.close()
  const finish=skip=>{
   practicing=false
   root.inert=!startMenu.hidden
   startMenu.inert=false
   if(proceed||!skip)save(lessonKey(),skip?'skip':'beginner')
   pauseOffline()
   if(!skip)msg('Latihan selesai!')
   return proceed?.()
  }
  if(!practicing)return finish(true)
  root.inert=startMenu.inert=true
  return remiLesson(user,{btn,avatar,back,esc,card},finish)
 }
 if(a==='private'&&!user.rounds&&!read(lessonKey()))return introduceRemi(()=>action(a))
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
 if(a==='emoteMenu'){show('Kirim sapaan','<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">'+quickEmotes.map((t,i)=>btn('sendEmote'+i,t)).join('')+(user.league?.badges?.includes(3)?btn('sendEmote10',avatar(8)+' Oyen'):'')+'</div>',state&&state.phase!=='end'?'keep':'');return}
 if(a.startsWith('sendEmote')){
  dlg.close();const t=a==='sendEmote10'&&user.league?.badges?.includes(3)?'[Oyen]':quickEmotes[+a.slice(9)]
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
 if(a==='homeItems')return show('Rumah','<div class="stack">'+(placedDecor(user).includes(5)?btn('fishList','Akuarium'):'')+btn('decor','Perabot')+btn('wardrobe','Lemari')+(placedDecor(user).includes(1)?btn('tv','Televisi'):'')+'</div>','homeItems')
 if(story(a)||economy.act(a,place))return
 if(a==='outside'){
  if(online){
   if(online.private&&!(online.othersPresent??(online.members.length>1)))return sync('leave')
   const note=online.me===online.host?'<p>Tamu tetap bisa tinggal di rumahmu.</p>':''
   show('Keluar dari rumah?',note+btn('leave','Keluar','primary'))
   dlg.querySelector('[data-a=leave]').focus()
   return
  }
  return home()
 }
 if(a.startsWith('seat')){world?.go(+a.slice(4));return}
 if(a==='stand')return sync('stand')

 if(a==='x'){if(online&&!state&&!online.private)return sync('leave');dlg.close();return}
 if(a==='stepBot'){
  if(!cup&&!cupNet&&!online&&local&&local.turn!==0&&local.phase!=='end'&&read('botTempo')==='step'){
   bot(local);offline()
  }
  return
 }
 if(a.startsWith('bust')){
  dlg.close()
  if(state?.turn===state?.me&&state?.phase==='discard'&&state.took&&wouldBust(state.players[state.me].hand.length,state.rules||DEFAULT_RULES))await move('discard',+a.slice(4),true)
  return
 }
 if(a==='togglePoints'&&state&&state.phase!=='end'){
  showPoints=!showPoints
  const hud=$('.table .selfHud')
  if(hud){
   hud.classList.toggle('open',showPoints)
   hud.querySelector('.myAvatar')?.setAttribute('aria-expanded',String(showPoints))
  }
  return
 }
 if(a==='melds'&&state&&state.phase!=='end'){show('Kartu turun',tableDetails(state,esc,avatar),'keep');return}
 if(a==='scores'&&state&&state.phase!=='end'){show('Tabel skor',standings(state,esc,avatar,!!online),'keep');countdown();return}
 if(a==='sort'){sound('fan');quickSort=true;render(state)}
 else if(a==='options')show('Menu kampung',btn('records',icon('trophy')+'Rekor & misi','wide')+btn('leaderboard',icon('people')+'Peringkat kampung','wide')+btn('journal',icon('mission')+'Jadwal kampung','wide')+btn('help',icon('help')+'Cara main','wide')+btn('sound',icon(silent()?'silent':'sound')+'Pengaturan suara','wide'),'villageOptions')
 else if(a==='audioBack')$('#audioPanel').close()
 else if(a==='sound'){
  const nested=!startMenu.hidden||dlg.open&&dlg.dataset.kind==='villageOptions'
  audioSettings(updateSpeakers)
  const panel=$('#audioPanel')
  panel.querySelector('.postBack')?.remove()
  if(nested)panel.querySelector('h2').insertAdjacentHTML('afterend',btn('audioBack',icon('arrow',16)+'Kembali','postBack'))
 }
 else if(a==='tour'){
  effect('map')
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
  for(let y=-800;y<=800;y+=20)streamPts.push(mx(worldStream(y)).toFixed(1)+','+my(y).toFixed(1))
  const streamPoly=streamPts.join(' ')
  const streamLayer='<polyline points="'+streamPoly+'" fill="none" stroke="#8e6847" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><polyline points="'+streamPoly+'" fill="none" stroke="#4a8f83" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><polyline points="'+streamPoly+'" fill="none" stroke="#70bfb3" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/>'
  const bridgesSvg=worldBridges.map(by=>{
   const bx=mx(worldStream(by)),byp=my(by),half=bridgeHalf(by)*230/1560
   return '<rect x="'+(bx-12).toFixed(1)+'" y="'+(byp-half).toFixed(1)+'" width="24" height="'+(2*half).toFixed(1)+'" rx="2" fill="#d9975c" stroke="#4a302a" stroke-width="1.4"/><line x1="'+(bx-6).toFixed(1)+'" y1="'+(byp-half+.5).toFixed(1)+'" x2="'+(bx-6).toFixed(1)+'" y2="'+(byp+half-.5).toFixed(1)+'" stroke="#8a522a" stroke-width="1"/><line x1="'+bx.toFixed(1)+'" y1="'+(byp-half+.5).toFixed(1)+'" x2="'+bx.toFixed(1)+'" y2="'+(byp+half-.5).toFixed(1)+'" stroke="#8a522a" stroke-width="1"/><line x1="'+(bx+6).toFixed(1)+'" y1="'+(byp-half+.5).toFixed(1)+'" x2="'+(bx+6).toFixed(1)+'" y2="'+(byp+half-.5).toFixed(1)+'" stroke="#8a522a" stroke-width="1"/>'
  }).join('')
  const stamp=document.createElement('canvas')
  stamp.width=96;stamp.height=88
  const brush=stamp.getContext('2d')
  const dots=mapSites.map((s,i)=>{
   const px=mx(s.x),py=my(s.y),open=isShopOpen(i)
   brush.clearRect(0,0,96,88)
   buildingSticker(brush,i,0,0,96,88)
   const labelY=i===5?-37:i===1||i===7?-36:13,width=s.title.length*6+12
   return '<g class="mmPin" data-a="go'+i+'" transform="translate('+px+' '+py+')" style="cursor:pointer">'+
    '<rect x="-21" y="-33" width="42" height="43" fill="transparent"/>'+
    '<image href="'+stamp.toDataURL()+'" x="-18" y="-30" width="36" height="33"/>'+
    '<rect x="'+(-width/2)+'" y="'+(labelY-8)+'" width="'+width+'" height="16" rx="6" fill="'+(place===i?'#ffcd68':'#fff8e5')+'" stroke="#805736"/>'+
    '<text y="'+(labelY+3.6)+'" text-anchor="middle" font-size="11" font-weight="900" fill="#422b23">'+s.title+'</text>'+
    (hasMissionAt(i)?'<circle cx="14" cy="-21" r="6" fill="#ffcf48" stroke="#493022"/><text x="14" y="-17.5" text-anchor="middle" font-size="10" font-weight="900">!</text>':'')+
    (open?'':'<circle cx="14" cy="-21" r="6" fill="#874539" stroke="white"/><path d="M11 -21h6" stroke="white" stroke-width="2"/>')+'</g>'
  }).join('')
  const exits=worldRoads.slice(0,3).flatMap(r=>[1,-1].map(d=>'<path transform="translate('+(180+d*171)+' '+my(r[1])+') scale('+d+' 1)" d="M-4 -4L2 0L-4 4" stroke="#814427" stroke-width="2.5" stroke-linecap="round" fill="none"/>')).join('')
  const ux=mx(curPos.x),uy=my(curPos.y)
  const player='<g transform="translate('+ux+' '+uy+')" pointer-events="none"><circle r="11" fill="#ce3044" opacity=".24"/><circle r="6" fill="#d32a40" stroke="white" stroke-width="2.3"/></g>'
  const svg='<svg viewBox="0 0 360 230" style="width:100%;border-radius:16px;border:2px solid #61432f;background:#bbd992;display:block">'+plotSvg+roadLayer('#cfaa71',14)+roadLayer('#ffe2a9',11)+streamLayer+bridgesSvg+exits+dots+player+'</svg>'
  const choices=mapSites.map(({title},i)=>btn('go'+i,title+(isShopOpen(i)?'':' - Tutup'))).join('')
  show('Peta kampung',svg+'<div style="margin-top:12px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">'+choices+'</div>','villageMap')
 }
 else if(a.startsWith('go')){const dest=+a.slice(2);dlg.close();if(place>=0&&!online){home();setTimeout(()=>world?.go(dest),60)}else world?.go(dest)}
 else if(a==='profile'){
  user.tournament=sanitizeTournament(user.tournament)
  const cats=playerAvatars.map(i=>btn('avatar'+i,avatar(i),i===user.avatar?'primary':'')).join('')
  const account=authToken?btn('logout','Keluar dari akun','wide'):btn('openCloud','Hubungkan akun','wide')
  show('Profil',levelCard()+profileTournamentSection(user.tournament,btn,esc)+'<div class="avatars">'+cats+'</div><label>Nama<input id="name" maxlength="14" value="'+esc(user.name)+'"></label>'+
   btn('save','Simpan profil','primary wide')+'<details class="accountInfo"><summary>Akun dan rumah</summary>'+
   '<p>ID pemain – '+esc(user.playerId)+'<br>Kode rumah – '+esc(user.houseCode)+'</p>'+btn('copyHouse','Salin tautan rumah','wide')+account+'</details>','profile')
  dlg.querySelectorAll('.avatars button').forEach((b,i)=>b.setAttribute('aria-label','Kucing '+(i+1)))
 }
 else if(a==='friends')await openFriends()
 else if(a==='copyId'){try{await navigator.clipboard.writeText(user.playerId);msg('ID '+user.playerId+' tersalin')}catch{msg('ID '+user.playerId)}}
 else if(a==='addFriend'){
  const query=($('#friendQuery')?.value||'').trim()
  if(!query)return msg('Masukkan nama atau ID pemain')
  const f=await api('friend_find',{query})
  if(!Array.isArray(user.friends))user.friends=[]
  if(user.friends.includes(f.playerId))return msg(f.name+' sudah ada di daftar teman')
  user.friends=[...user.friends,f.playerId].slice(0,50)
  save('profile',user)
  msg('Teman baru: '+f.name)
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
  if(!await flushProfile())return msg('Tunggu sampai progres tersimpan sebelum keluar.')
  await api('logout',{authToken})
  localStorage.setItem('local:'+user.playerId,JSON.stringify(local))
  localStorage.removeItem('local');local=null
  stopTv()
  authToken=null;setCookie('remi_auth','',0);localStorage.removeItem('authToken');localStorage.removeItem('profile');localStorage.removeItem('room')
  clearTimeout(cloudTimer)
  for(const key of Object.keys(user))delete user[key]
  Object.assign(user,{quests:{},league:{}},{name:'',avatar:0,rounds:0,skin:0,registered:false,playerId:'PLR-'+hex(3),houseCode:hex(3),coins:25,fruit:0,fish:[],tank:[],bag:0,bagItems:[],trees:{},cool:{},outfit:0,decor:[],hiddenDecor:[],outfits:[],friends:[],wins:0,matchWins:0,cekiCatches:0,jokerCloses:0,questsDone:0,houseStyle:{wall:0,floor:0,rug:0},walls:[0],floors:[0],rugs:[0],skins:[0],tournament:sanitizeTournament(null)})
  home();showMenu()
 }
 else if(a==='leaderboard'){
  const origin=dlg.querySelector('h2')
  const data=await api('leaderboard')
  if(!dlg.open||!origin?.isConnected)return
  if(dlg.dataset.kind==='villageOptions')rememberMenu('leaderboard')
  const rows=(data.list||[]).map((p,i)=>'<div class="merch"><b>'+(i+1)+'. '+esc(p.name)+'</b><small>'+icon('trophy',14)+' '+p.matchWins+' juara, '+p.wins+' ronde menang'+'</small></div>').join('')||'<p>Belum ada hasil pertandingan online.</p>'
  show('Peringkat online','<p>Hanya meja yang semua pemainnya masuk ke akun berbeda. Rekor pribadi tetap ada di Rekor &amp; misi.</p>'+rows)
 }
 else if(a.startsWith('avatar')){$('.avatars .primary').classList.remove('primary');$('[data-a='+a+']').classList.add('primary')}
 else if(a==='signup'){
  const username=$('#name').value.trim(),pin=$('#pin')?.value||''
  if(!username)return msg('Masukkan username dulu')
  if(pin.length<4)return msg('PIN/Password minimal 4 karakter')
  const av=+$('.avatars .primary').dataset.a.slice(6)
  const data=await api('register',{username,pin,avatar:av,profile:{...user,avatar:av}})
  authToken=data.authToken;save('authToken',authToken)
  if(local)localStorage.setItem('local:'+data.profile.playerId,JSON.stringify(local))
  acceptProfile(data.profile)
  home();if(!pendingInvite)teachVillage()
  if(pendingInvite){const c=pendingInvite;pendingInvite=null;show('Undangan '+c,btn('room'+c,'Gabung meja','primary'))}
 }
 else if(a==='login'){
  const username=$('#loginId').value.trim(),pin=$('#loginPin').value
  if(!username||!pin)return msg('Isi username/ID dan PIN dulu')
  const data=await api('login',{username,pin})
  authToken=data.authToken;save('authToken',authToken)
  acceptProfile(data.profile)
  home();if(!pendingInvite)teachVillage()
  if(pendingInvite){const c=pendingInvite;pendingInvite=null;show('Undangan '+c,btn('room'+c,'Gabung meja','primary'))}
 }
 else if(a==='copyHouse'){try{await navigator.clipboard.writeText(location.origin+'/?room='+user.houseCode);msg('Tautan rumah tersalin')}catch{msg('Kode rumah '+user.houseCode)}}
 else if(a==='save'){user.avatar=+$('.avatars .primary').dataset.a.slice(6);user.name=$('#name').value.trim()||'Tamu';save('profile',user);home()}
 else if(a==='tableConfig'&&online?.private&&online.me===online.host){
  show('Atur meja','<label>Pemain di meja<select id="size">'+[2,3,4,5,6,7,8].map(n=>'<option value="'+n+'"'+(online.size===n?' selected':'')+'>'+n+'</option>').join('')+'</select></label><label>Jumlah dek<select id="decks">'+[1,2,3,4].map(n=>'<option value="'+n+'"'+(online.decks===n?' selected':'')+'>'+n+'</option>').join('')+'</select></label><small id="stock"></small>'+rulesFormHTML(online.rules||user.houseRules||DEFAULT_RULES)+btn('saveConfig','Simpan pengaturan','primary wide'))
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
  show('Cara main',(user.registered&&world?.guideCat?btn('villageLesson','Latihan di kampung','wide'):'')+(!online?btn('lesson0','Belajar remi bersama Oyen','primary wide'):'')+guide(state?.rules||online?.rules||DEFAULT_RULES),state&&state.phase!=='end'?'keep':'guide')
 }
 else if(['offline','public','private'].includes(a))setup(a)
 else if(a.startsWith('start-')){
  const size=+$('#size').value,decks=+$('#decks').value,rules=readRulesFromForm()
  if(a==='start-offline'){
   save('botTempo',$('#tempo').value)
   save('customRules',rules)
   const ids=$('#size').dataset.ids?.split(',').map(Number)
   const ranked=!!ids&&$('#size').dataset.practice!=='1'
   if(ranked&&!challenge.valid(ids)){challenge.handle('roster');return msg('Undangan berakhir. Pilih lawan lagi.')}
   if(ids?.some(i=>!canChallenge(user,i)))return challenge.handle('roster')
   const opponents=ids||quickOpponents(user,size)
   local=deal([user,...opponents.map(i=>opponent(i,ranked))],decks,1,rules)
   if(ranked)challenge.clear(ids)
   dlg.close();offline()
  }else{
   if(a==='start-private'){user.houseSize=size;user.houseDecks=decks;user.houseRules=rules;save('profile',user)}
   else save('customRules',rules)
   await sync('create',{size,decks,rules,private:a==='start-private',...(a==='start-private'?{houseCode:user.houseCode}:{})})
  }
 }else if(a==='resume'){dlg.close();if(local.phase==='end'&&local.champ==null)local=deal(local.players,local.decks,local.round+1,local.rules||DEFAULT_RULES);local.deadline=Date.now()+TURN_MS;local.players[0].outfit=user.outfit;offline()}
 else if(a==='join'){effect('knock');show('Rumah teman','<input id="code" maxlength="120" placeholder="Kode 6 karakter atau tautan undangan">'+btn('enter','Masuk rumah','primary wide'))}
 else if(a==='enter'){
  const raw=($('#code')?.value||'').trim()
  const m=raw.match(/[?&]room=([a-f0-9]{6})\b/i)
  const code=(m?m[1]:raw).toUpperCase()
  if(!code)return msg('Masukkan kode atau tautan undangan.')
  if(!/^[A-F0-9]{6}$/.test(code))return msg('Periksa kode 6 karakter atau tautan undangan.')
  await sync('join',{code})
 }
 else if(a==='list')return publicTables()
 else if(a.startsWith('room'))await sync('join',{code:a.slice(4)})
 else if(a==='return')await sync('resume')
 else if(a==='copy'){try{await navigator.clipboard.writeText((location.protocol==='https:'?location.origin:online.invite||location.origin)+'/?room='+online.code);msg('Undangan tersalin')}catch{msg((online.private?'Kode rumah ':'Kode meja ')+online.code)}}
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
   if(!opened&&r.allowScoopBeforeRun==='seri'&&picks.length===2&&picks.every(x=>suit(x)===suit(extra[0])&&Math.abs(rank(x)-rank(extra[0]))===1))return msg('Siapkan dua kartu berurutan.')
   if(!picks.length)return msg('Pilih kartu bekal untuk mengeruk.')
   if(!opened&&r.allowFourAcesOpen&&rank(extra[0])===1&&picks.every(x=>rank(x)===1)){
    if(picks.length<2)return msg('Pilih minimal dua As di tangan.')
    if(picks.length===2&&!extra.slice(1).some(x=>rank(x)===1))return msg('Pilih tiga As di tangan atau keruk dua As sekaligus.')
    if(picks.length<=3&&me.hand.length+extra.length<6)return msg('Setelah turun 4 As, sisakan dua kartu di tangan.')
   }
   if(!opened&&!r.allowTrisFirst&&picks.every(x=>rank(x)===rank(extra[0])))return msg(openingHint)
   return msg('Kartu bekal tidak cocok.')
  }
  show('Keruk '+extra.length+' kartu?',cardPreview(state,extra)+btn('confirm'+extra[0],'Keruk','primary wide'))
 }else if(a.startsWith('confirm')){
  dlg.close();await move('take',{card:Number(a.slice(7)),picks:[...picks]})
 }
 else await move(a,a==='close'?state.closeCard:a==='manual'?picks:selected)
}
document.addEventListener('carddrop',e=>{
 if(state?.phase==='discard'&&state.turn===state.me&&state.players[state.me].hand.includes(e.detail))
  Promise.resolve().then(()=>move('discard',e.detail)).catch(err=>msg(err.message))
})
const hasActionAudio=/^(sound|sort|draw|discard|take|close|card|pick|ceki|confirm|mg|mflip|tryOn|wear|purchase-|unequip-|tab-|seat|go[0-9]|talk|claim|resident|roomOf|bag$|tour$|join$|outside$|journal$|shirts$|wardrobe$|sellAll$|upgradeBag$|power$|watchVideo$|furnish$|decor$|achievement$|collection$)/
document.onclick=e=>{
 const b=e.target.closest('[data-a]')
 if(b?.dataset.a){if(!hasActionAudio.test(b.dataset.a))sound('tap');action(b.dataset.a).catch(e=>msg(e.message))}
}
document.addEventListener('keydown',e=>{
 if(!dlg.open)return
 if(e.key==='Enter'&&e.target.id==='code')action('enter')
 if(e.key==='Enter'&&e.target.id==='cupCodeIn')action('cupJoinCode')
 if(e.key==='Enter'&&e.target.id==='friendQuery')action('addFriend')
 if(e.key==='Enter'&&(e.target.id==='name'||e.target.id==='pin')&&!user.registered)action('signup')
 if(e.key==='Enter'&&(e.target.id==='loginId'||e.target.id==='loginPin'))action('login')
})
dlg.oncancel=e=>{if((!user.registered&&startMenu.hidden)||online&&!state&&!online.private)e.preventDefault()}
home()
const urlParams=new URLSearchParams(location.search)
const code=(urlParams.get('room')||'').trim().toUpperCase()
const cupCodeParam=(urlParams.get('t')||'').trim().toUpperCase()
const invited=/^[A-F0-9]{6}$/.test(code)
const invitedCup=/^[A-F0-9]{6}$/.test(cupCodeParam)
if(!invited&&!invitedCup&&!read('room'))showMenu()
if(invitedCup){
 history.replaceState(null,'',location.pathname)
 cupNetRequest('t_join',{code:cupCodeParam}).then(d=>{closeMenu();enterCupNet(d)}).catch(e=>msg(e.message))
}else{
 checkActiveCup().then(active=>{
  if(active&&!cup&&!cupNet&&!state&&!online){
   let bar=$('#cupLobbyRibbon')
   if(!bar){
    bar=document.createElement('div')
    bar.id='cupLobbyRibbon'
    bar.className='cupLobbyRibbon'
    document.body.append(bar)
   }
   bar.innerHTML='<span class="cupRibbonName">'+esc(active.name)+'</span><span class="cupRibbonPill">'+(active.locked?'Aktif':'Di lobi')+'</span><button type="button" data-a="cupResume">Kembali ke turnamen</button>'
  }
 })
}
requestAnimationFrame(()=>$('#splash')?.remove())
if(authToken){
 const bootSession=authToken
 if(authToken==='cookie')setCookie('remi_auth','',0)
 localStorage.setItem('authToken',JSON.stringify(authToken))
 api('profile_get',{authToken}).then(d=>{
  if(bootSession!==authToken)return
  if(d?.profile){
   if(d.authToken){authToken=d.authToken;save('authToken',authToken)}
   const changed=user.rounds!==d.profile.rounds||!user.registered||user.name!==d.profile.name||user.avatar!==d.profile.avatar
   if(user.playerId!==d.profile.playerId&&savedProfile)localStorage.setItem('recovery:'+user.playerId,JSON.stringify(savedProfile))
   acceptProfile(d.profile)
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
  if(bootSession!==authToken)return
  if(read('room')&&!online&&!busy)void sync('poll',{},true)
  if(e.message.includes('tidak valid')){
   authToken=null;setCookie('remi_auth','',0);localStorage.removeItem('authToken')
   if(!user.registered&&startMenu.hidden)openSignup('login')
  }
 })
}else if(code&&/^[A-F0-9]{6}$/.test(code)){
 history.replaceState(null,'','/')
 if(!user.registered){pendingInvite=code;openSignup()}
 else{show('Undangan '+code,btn('room'+code,'Gabung meja','primary'))}
}else if(read('room')){
 void sync('poll',{},true)
}else if(startMenu.hidden){
 showMenu()
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js')
