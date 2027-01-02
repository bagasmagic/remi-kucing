import {credit} from './wallet.js'
import {orders,isShopOpen} from './stories.js'
import {fishing,fishIcon,species} from './fishing.js'
import {effect} from './audio.js'
import {drawActor} from './actor.js'
import {back,items,houseStyles,unlockRules,sample,tasks,bagTiers,bagCap,bagUsed,bagSlots,bagSpaceFor,placedDecor} from './market.js'
import {coin,icon} from './hud.js'
import {createMinigames} from './minigames.js'

export function activities(user,{feed,save,btn,show,msg,dlg,refresh,onStyleChange,canDecorate=()=>true}){
 const store=reward=>{save('profile',user);refresh(reward)}
 const wallet=()=>'<p class="balance">'+coin+user.coins+' koin, '+user.fruit+' catnip</p>'
 const fish=fishing(user,{show,btn,store,dlg,effect,canDecorate,feed,onStyleChange,hasSpace:()=>bagSpaceFor(user,"fish")>0})
 const mg=createMinigames({effect,user,show,btn,msg,dlg,store,tasks})
 user.houseStyle=user.houseStyle||{wall:0,floor:0,rug:0}
 user.walls=user.walls||[0];user.floors=user.floors||[0];user.rugs=user.rugs||[0]
 user.hiddenDecor=Array.isArray(user.hiddenDecor)?user.hiddenDecor:[]
 user.bagItems=Array.isArray(user.bagItems)?user.bagItems:[]
 const owned=(k,i)=>!i||(houseStyles[k]?user[k+'s']:user[k==='decor'?'decor':k+'s']).includes(i)
 const views=[
  {dir:Math.PI/2,name:'Depan'},{dir:0,name:'Kanan'},
  {dir:-Math.PI/2,name:'Belakang'},{dir:Math.PI,name:'Kiri'}
 ]
 const turnButton=(side,label)=>'<button type="button" class="turnLook" data-turn="'+side+'" aria-label="Putar ke '+label+'"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></button>'
 let placeForCloset=''
 function shop(k,allowed,look=user.outfit||0,storeOnly=false){
  const rotation=dlg.open?Number(dlg.querySelector('.closet canvas')?.dataset.view||0):0
  const isHouse=k==='decor'||!!houseStyles[k]
  const tabs=isHouse?'<div class="styleTabs" style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 10px">'+[['decor','Perabot'],['wall','Tembok'],['floor','Lantai'],['rug','Karpet']].map(([id,t])=>btn('tab-'+id,t,k===id?'primary':'')).join('')+'</div>':''
  const source=houseStyles[k]||items[k]
  const errands=storeOnly&&k==='decor'?orders(user).map(({i,n})=>{
   const [name,price]=items.decor[n.item]
   return '<div class="merch">'+sample(k,n.item)+'<div class="merchInfo"><b>'+name+'</b><small>Uang titipan '+n.name+' ('+price+' koin)</small></div>'+btn('orderFor'+i,'Beli untuk '+n.name,'primary')+'</div>'
  }).join(''):''
  const list=source.map((v,i)=>{
   if(!v)return ''
   const [name,price]=v,got=owned(k,i)
   const previewOnly=k==='outfit'&&!allowed&&!got
   if(previewOnly&&placeForCloset!=='home')return ''
   const placed=k==='decor'&&got&&!user.hiddenDecor.includes(i)
   const active=k==='decor'?placed:houseStyles[k]?user.houseStyle[k]===i:user[k]===i
   const rule=!got?unlockRules[k+'-'+i]:null
   const cur=rule?.stat==='oyenReward'?user.league?.stats?.[3]?.win||0:rule?.stat==='tournamentReward'?0:rule?(user[rule.stat]||0):0
   const locked=rule&&cur<rule.min
   let label,actName,cls,disabled
   if(storeOnly&&got){label='Dimiliki';actName='owned';cls='';disabled=true}
   else if(k==='decor'&&got){
    if(placed){label='Simpan';actName='unequip-decor-'+i;cls='';disabled=false}
    else{label='Pasang';actName='purchase-decor-'+i;cls='primary';disabled=false}
   }else{
    label=(rule?.stat==='oyenReward'||rule?.stat==='tournamentReward')?'Hadiah':active?'Dipakai':got?'Pakai':allowed?price+' koin':'Beli di toko'
    actName='purchase-'+k+'-'+i
    cls=active?'':'primary'
    disabled=active||!got&&(!allowed||locked||price>user.coins)
   }
   const desc=k==='decor'&&i===5&&!got?'<small>Muat 2 ikan</small>':locked?'<small class="merchReq">'+icon('lock',12)+' '+rule.label+(rule.stat==='tournamentReward'?'':' ('+cur+'/'+rule.min+')')+'</small>':''
   const art=k==='skin'?'<button class="deckZoom" data-a="previewDeck'+i+'" aria-label="Lihat dek '+name+'">'+sample(k,i)+'</button>':k==='outfit'?'<button class="tryOn" data-a="tryOn'+i+'" aria-label="Coba '+name+'" title="Coba '+name+'">'+sample(k,i)+'</button>':sample(k,i)
   if(k==='outfit'){
    const cost=!got&&allowed?'<small>'+price+' koin</small>':''
    const action=previewOnly?'<span class="boutiqueOnly">Di butik</span>':btn(actName,got?label:'Beli',cls,disabled)
    return '<div class="merch">'+art+'<div class="merchInfo"><b>'+name+'</b>'+cost+'</div>'+action+desc+'</div>'
   }
   const action=btn(actName,label,cls,disabled)
   return '<div class="merch">'+art+'<div class="merchInfo"><b>'+name+'</b>'+desc+'</div>'+action+'</div>'
  }).join('')
  const title=storeOnly?'Griya Perabot':k==='outfit'&&allowed?'Butik':({skin:'Galeri kartu',outfit:'Lemari',decor:'Isi rumah',wall:'Tembok rumah',floor:'Lantai rumah',rug:'Karpet & tirai'})[k]
  const accessories=[
   '<path d="M5 5L19 19M5 19L19 5"/>',
   '<path fill="#e85563" d="M12 10Q0 -1 3 14Q4 20 12 14Q23 21 21 8Q20 4 12 10Z"/><circle fill="#ffcf59" cx="12" cy="12" r="3"/>',
   '<path fill="#8bbb63" d="M5 18Q1 4 20 4Q21 22 5 18Z"/><path d="M3 21L14 10"/>',
   '<circle cx="7.5" cy="12.5" r="4.5" fill="#fffef288"/><circle cx="16.5" cy="12.5" r="4.5" fill="#fffef288"/><path d="M12 12.2H12.01M3 11.5L1 10.5M21 11.5L23 10.5"/>'
  ]
  accessories.push('<path fill="#489fc3" d="M2 15Q3 3 11 5Q19 6 18 14L23 17H2Z"/>','<path fill="#ffc434" d="M4 19L2 6L8 11L12 3L16 11L22 6L20 19Z"/>')
  const crown=user.league?.stats?.[3]?.win>0
  const accLabels=['Lepas aksesori','Pita','Daun','Kacamata','Topi','Mahkota']
  const wardrobe=k==='outfit'?'<div class="closet"><figure><div class="lookTurn">'+turnButton(-1,'kiri')+'<canvas width="900" height="900" role="img"></canvas>'+turnButton(1,'kanan')+'</div><figcaption aria-live="polite" aria-atomic="true"></figcaption></figure><article><b>Aksesori</b><div class="extras">'+accLabels.map((label,i)=>'<button '+(i===5&&!crown?'disabled ':'')+'data-a="wear'+i+'" aria-label="'+label+'" title="'+label+'" class="'+((user.accessory||0)===i?'primary':'')+'"><svg aria-hidden="true" viewBox="0 0 24 24" stroke="#51352b" fill="none" stroke-width="2" stroke-linecap="round">'+accessories[i]+'</svg></button>').join('')+'</div>'+(crown?'':'<small>Kalahkan Oyen untuk mendapat mahkota.</small>')+'<div class="clothesTitle"><b>Baju</b>'+(allowed?'<span>'+user.coins+' koin</span>':'')+'</div>'+list+'</article></div>':''
  const unequipAll=!storeOnly&&k==='decor'&&placedDecor(user).length>0?btn('unequip-decor-all','Simpan semua perabot','wide'):''
  show(title,wardrobe||(wallet()+tabs+errands+list+unequipAll+(!storeOnly&&k==='decor'&&!user.houseReward?btn('achievement','Hadiah 3 perabot (+60 koin)','primary wide',user.decor.length<3):'')+(!allowed?'<small>Beli di '+({skin:'Pos Ronda atau Minimarket',outfit:'Butik',decor:'Griya Perabot',wall:'Griya Perabot',floor:'Griya Perabot',rug:'Griya Perabot'})[k]+'.</small>':'')))
  if(wardrobe){
   const canvas=dlg.querySelector('.closet canvas'),figure=canvas.closest('figure')
   const turn=step=>tryOn(Number(canvas.dataset.look),(Number(canvas.dataset.view)+step+views.length)%views.length)
   for(const button of figure.querySelectorAll('[data-turn]')){
    button.onclick=()=>turn(Number(button.dataset.turn))
   }
   figure.onkeydown=e=>{
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return
    e.preventDefault()
    turn(e.key==='ArrowLeft'?-1:1)
   }
   let drag
   canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
   }
   canvas.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    drag=null
    if(Math.abs(dx)>=22&&Math.abs(dx)>Math.abs(dy))turn(Math.sign(dx))
   }
   canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null}
   tryOn(look,rotation)
  }
 }
 function tryOn(i,rotation){
  const canvas=dlg.querySelector('.closet canvas')
  if(!canvas||!items.outfit[i])return
  const view=rotation??Number(canvas.dataset.view||0)
  const {dir,name}=views[view]
  const ctx=canvas.getContext('2d')
  ctx.setTransform(3,0,0,3,0,0)
  ctx.clearRect(0,0,300,300)
  drawActor(ctx,{x:150,y:265,preview:true,avatar:user.avatar,outfit:i,accessory:user.accessory,scale:3.12,dir,time:1500,id:'preview-'+view})
  canvas.dataset.look=i
  canvas.dataset.view=view
  const outfit=items.outfit[i][0]
  canvas.setAttribute('aria-label',outfit+', tampak '+name.toLowerCase())
  canvas.closest('figure').querySelector('figcaption').innerHTML=(user.outfit===i?'':'Coba ')+outfit+'<br>'+name
  for(const b of dlg.querySelectorAll('.tryOn'))b.setAttribute('aria-pressed',String(b.dataset.a==='tryOn'+i))
 }
 function bagCard(){
  const slots=bagSlots(user),used=slots.length,cap=bagCap(user),tierIdx=user.bag||0,tier=bagTiers[tierIdx]||bagTiers[0],nextTier=bagTiers[tierIdx+1]
  const cols=cap<=6?3:cap<=12?4:5
  const cells=Array.from({length:Math.max(cap,used)},(_,i)=>{
   const slot=slots[i]
   if(!slot)return '<div class="bagSlot empty" aria-label="Slot kosong"></div>'
   if(slot.type==='fish'&&species[slot.id]){
    const [name,,price]=species[slot.id]
    return '<div class="bagSlot filled" title="'+name+' ('+price+' koin)" aria-label="'+name+'">'+fishIcon(slot.id,42)+'</div>'
   }
   if(slot.type==='catnip'){
    return '<div class="bagSlot filled" title="Catnip ('+slot.count+'/'+slot.maxStack+')" aria-label="Catnip '+slot.count+'"><i class="bagItemSprite catnip" aria-hidden="true"></i><span class="slotQty">'+slot.count+'</span></div>'
   }
   const qtyBadge=slot.maxStack>1?'<span class="slotQty">'+slot.count+'</span>':''
   return '<div class="bagSlot filled" title="'+slot.name+'" aria-label="'+slot.name+'"><span class="bagItemName">'+slot.name+'</span>'+qtyBadge+'</div>'
  }).join('')
  const needMore=nextTier&&user.coins<nextTier[1]?'<small>Butuh '+(nextTier[1]-user.coins)+' koin lagi</small>':''
  const action=nextTier?btn('upgradeBag','Perbesar ke '+nextTier[0]+' ('+nextTier[2]+' slot, '+nextTier[1]+' koin)','primary wide',user.coins<nextTier[1])+needMore:'<small>Tas maksimal 20 slot</small>'
  return '<div class="bagBox"><div class="bagHead"><b>'+tier[0]+'</b><span>'+used+'/'+cap+' slot</span></div><div class="bagGrid" style="--bag-cols:'+cols+'">'+cells+'</div>'+action+'</div>'
 }
 function pocket(){
  show('Tas',bagCard())
 }
 const earn=(n,kind,details)=>{credit(user,kind,n,undefined,details);store({kind:'coin',amount:n});msg('+'+n+' koin')}
 const fishValue=()=>(user.fish||[]).reduce((sum,id)=>sum+species[id][2],0)
 function act(a,place){
  if(/^orderFor[01]$/.test(a)){
   const order=orders(user).find(o=>o.i===Number(a.at(-1)))
   if(!order||place!==5||!isShopOpen(5))return true
   order.q.purchased=true
   store()
   show('Pesanan terkirim','<p>'+items.decor[order.n.item][0]+' sudah dikirim ke '+order.n.name+'. Koinmu tetap utuh.</p>'+btn('mission'+order.i,'Lihat misi','primary wide'))
   return true
  }
  const houseShop=k=>shop(k,[2,5].includes(place),undefined,place===5)
  if(fish.act(a,place)||mg.act(a))return true
  if(/^tryOn[0-8]$/.test(a)){effect('wear');tryOn(+a.at(-1));dlg.scrollTop=0;return true}
  if(!canDecorate()&&/^(decor$|furnish$|tab-|unequip-decor-|purchase-(decor|wall|floor|rug)-)/.test(a)){
   msg('Hanya tuan rumah yang bisa mengatur perabot')
   return true
  }
  if(/^wear[0-5]$/.test(a)){
   if(a==='wear5'&&!(user.league?.stats?.[3]?.win>0))return true
   const look=Number(dlg.querySelector('.closet canvas').dataset.look)
   effect('wear')
   user.accessory=Number(a.at(-1));store();shop('outfit',place===4,look)
  }
  else if(a==='tv')show('Televisi',btn('power',user.tvOn?'Matikan TV':'Nyalakan TV','wide')+'<label class="videoField"><span>Video YouTube</span><input id="videoLink" type="url" placeholder="https://youtu.be/…" value="'+(user.tvVideo?'https://youtu.be/'+user.tvVideo:'')+'"></label>'+btn('watchVideo','Putar di TV','primary wide'))
  else if(a==='power'){effect('tv');user.tvOn=!user.tvOn;if(!user.tvOn){user.tvVideo=null;document.querySelector('#tvPlayer')?.remove()}dlg.close()}
  else if(a==='watchVideo'){
   const id=videoId(dlg.querySelector('#videoLink').value)
   if(!id){msg('Periksa tautan YouTube');return true}
   effect('tv');user.tvOn=true;user.tvVideo=id;dlg.close()
  }
  else if(a==='sell'){
   const extra=user.fruit-2
   show('Jual hasil',wallet()+btn('sellFish','Jual semua ikan (+'+fishValue()+' koin)','wide',!user.fish?.length)+'<p>Catnip — 8 koin per tangkai</p><small>Misi Mochi — 2 tangkai untuk 38 koin</small>'+
    (extra>0?btn('sellExtra','Sisakan 2, jual '+extra+' (+'+extra*8+' koin)','primary wide'):'')+
    btn('sellAll','Jual semua catnip (+'+user.fruit*8+' koin)','wide',!user.fruit)+bagCard())
  }
  else if(a==='sellFish'&&place===0&&user.fish?.length){
   const total=fishValue(),sold=user.fish.slice()
   user.fish=[];dlg.close();earn(total,'fish',sold)
  }
  else if(a==='sellAll'||a==='sellExtra'){
   const amount=Math.max(0,user.fruit-(a==='sellExtra'?2:0))
   if(amount){user.fruit-=amount;dlg.close();earn(amount*8,'catnip',amount)}
  }
  else if(a==='upgradeBag'){
   const nextTier=bagTiers[(user.bag||0)+1]
   if(!nextTier||user.coins<nextTier[1])return true
   effect('pay');effect('bag',{delay:.3,volume:.68})
   user.coins-=nextTier[1];user.bag=(user.bag||0)+1;store()
   msg(nextTier[0]+' siap ('+nextTier[2]+' slot)!')
   pocket()
  }
  else if(a==='task')mg.start(place)
  else if(a.startsWith('tab-')){
   effect('select')
   const k=a.slice(4)
   if(k==='decor'||houseStyles[k])houseShop(k)
  }
  else if(a==='unequip-decor-all'){
   if(placedDecor(user).length)effect('move')
   user.hiddenDecor=[...new Set(user.decor)]
   if(user.tvOn){user.tvOn=false;user.tvVideo=null;document.querySelector('#tvPlayer')?.remove()}
   onStyleChange?.();store()
   msg('Semua perabot disimpan')
   houseShop('decor')
  }
  else if(a.startsWith('unequip-decor-')){
   const i=+a.slice(14)
   if(owned('decor',i)&&!user.hiddenDecor.includes(i)){
    effect('move')
    user.hiddenDecor=[...user.hiddenDecor,i]
    if(i===1&&user.tvOn){user.tvOn=false;user.tvVideo=null;document.querySelector('#tvPlayer')?.remove()}
    onStyleChange?.();store()
   }
   houseShop('decor')
  }
  else if(a.startsWith('purchase-')){
   const [,k,n]=a.split('-'),i=+n
   const source=houseStyles[k]||items[k]
   const price=source[i][1]
   const buying=!owned(k,i)
   if(buying){
    if(k==='outfit'&&place!==4)return true
    const rule=unlockRules[k+'-'+i]
    if(rule&&(rule.stat==='tournamentReward'||(user[rule.stat]||0)<rule.min)){msg('Belum terbuka: '+rule.label);return true}
    if(user.coins<price)return true
    if(price)effect('pay')
    user.coins-=price
    ;(houseStyles[k]?user[k+'s']:user[k==='decor'?'decor':k+'s']).push(i)
   }
   const cue={rug:'rug',outfit:'wear',skin:'select',decor:'place',wall:'place',floor:'place'}[k]
   effect(cue,{delay:buying ? .28:0,volume:buying ? .78:1})
   if(place===5&&(k==='decor'||houseStyles[k])){
    if(k==='decor'&&buying)user.hiddenDecor.push(i)
    msg('Atur di rumah lewat menu Perabot')
   }else if(houseStyles[k]){user.houseStyle[k]=i;onStyleChange?.()}
   else if(k==='decor'){user.hiddenDecor=user.hiddenDecor.filter(x=>x!==i);onStyleChange?.()}
   else user[k]=i
   store()
   if(k==='decor'||houseStyles[k])houseShop(k)
   else shop(k,k==='outfit'?place===4:[1,3].includes(place))
  }
  else if(/^previewDeck[0-8]$/.test(a)){
   const i=+a.at(-1)
   show(items.skin[i][0],'<div class="deckPortrait">'+back(i)+'</div>'+btn('cards','Kembali ke galeri','wide'),'deckPreview')
  }
  else if(a==='cards'||a==='collection'){effect('select');shop('skin',[1,3].includes(place))}
  else if(a==='shirts'||a==='wardrobe'){
   effect(a==='wardrobe'?'closet':'select')
   placeForCloset=place===2||place===6?'home':''
   shop('outfit',place===4)
  }
  else if(a==='furnish'||a==='decor'){effect('select');houseShop('decor')}
  else if(a==='achievement'){
   if(!user.houseReward&&user.decor.length>=3){user.houseReward=true;dlg.close();earn(60,'house')}
   else msg('Lengkapi tiga perabot rumah')
  }
  else if(a==='bag'){effect('bag');pocket()}
  else if(a==='wallet'){
   const fan='<span class="pocketFan"><i></i><i></i>'+back(user.skin)+'</span>'
   const label='<span><b>Galeri kartu</b><small>'+(items.skin[user.skin]||items.skin[0])[0]+'</small></span>'
   show('Kantong',wallet()+'<div class="stack">'+btn('collection',label+fan,'pocket')+btn('wardrobe','Lemari')+'</div>','wallet')
  }
  else return false
  return true
 }
 return {act,cast:fish.cast,harvest:k=>mg.harvest(k)}
}

function videoId(value){
 try{
  const u=new URL(value),host=u.hostname.replace(/^(www|m)\./,''),parts=u.pathname.split('/')
  if(u.protocol!=='https:')return
  const id=host==='youtu.be'?parts[1]:host==='youtube.com'?parts[1]==='watch'?u.searchParams.get('v'):['shorts','live','embed'].includes(parts[1])?parts[2]:null:null
  if(/^[\w-]{11}$/.test(id||''))return id
 }catch{return}
}
