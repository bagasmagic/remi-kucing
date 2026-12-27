import {drawActor} from './actor.js'
import {back,items,houseStyles,unlockRules,sample,tasks,bagTiers,bagCap,bagUsed,bagSlots,bagSpaceFor,placedDecor} from './market.js'
import {coin,icon} from './hud.js'
import {createMinigames} from './minigames.js'

export function activities(user,{save,btn,show,msg,dlg,refresh,onStyleChange,canDecorate=()=>true}){
 const store=()=>{save('profile',user);refresh()}
 const wallet=()=>'<p class="balance">'+coin+user.coins+' koin, '+user.fruit+' catnip</p>'
 const mg=createMinigames({user,show,btn,msg,dlg,store,tasks})
 user.houseStyle=user.houseStyle||{wall:0,floor:0,rug:0}
 user.walls=user.walls||[0];user.floors=user.floors||[0];user.rugs=user.rugs||[0]
 user.hiddenDecor=Array.isArray(user.hiddenDecor)?user.hiddenDecor:[]
 user.bagItems=Array.isArray(user.bagItems)?user.bagItems:[]
 const owned=(k,i)=>!i||(houseStyles[k]?user[k+'s']:user[k==='decor'?'decor':k+'s']).includes(i)
 function shop(k,allowed,look=user.outfit||0){
  const isHouse=k==='decor'||!!houseStyles[k]
  const tabs=isHouse?'<div class="styleTabs" style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 10px">'+[['decor','Perabot'],['wall','Tembok'],['floor','Lantai'],['rug','Karpet']].map(([id,t])=>btn('tab-'+id,t,k===id?'primary':'')).join('')+'</div>':''
  const source=houseStyles[k]||items[k]
  const list=source.map((v,i)=>{
   if(!v)return ''
   const [name,price]=v,got=owned(k,i)
   if(k==='outfit'&&!allowed&&!got)return ''
   const placed=k==='decor'&&got&&!user.hiddenDecor.includes(i)
   const active=k==='decor'?placed:houseStyles[k]?user.houseStyle[k]===i:user[k]===i
   const rule=!got?unlockRules[k+'-'+i]:null
   const cur=rule?(user[rule.stat]||0):0
   const locked=rule&&cur<rule.min
   let label,actName,cls,disabled
   if(k==='decor'&&got){
    if(placed){label='Simpan';actName='unequip-decor-'+i;cls='';disabled=false}
    else{label='Pasang';actName='purchase-decor-'+i;cls='primary';disabled=false}
   }else{
    label=active?'Dipakai':got?'Pakai':allowed?price+' koin':'Beli di toko'
    actName='purchase-'+k+'-'+i
    cls=active?'':'primary'
    disabled=active||!got&&(!allowed||locked||price>user.coins)
   }
   const statusNote=k==='decor'&&got?'<small class="merchReq">'+(placed?'Terpasang di rumah':'Disimpan (tidak tampil)')+'</small>':''
   const desc=locked?'<small class="merchReq">'+icon('lock',12)+' '+rule.label+' ('+cur+'/'+rule.min+')</small>':statusNote
   const art=k==='outfit'?'<button class="tryOn" data-a="tryOn'+i+'" aria-label="'+name+'" title="'+name+'">'+sample(k,i)+'</button>':sample(k,i)
   return '<div class="merch">'+art+'<div class="merchInfo"><b>'+name+'</b>'+desc+'</div>'+btn(actName,label,cls,disabled)+'</div>'
  }).join('')
  const title=k==='outfit'&&allowed?'Butik':({skin:'Galeri kartu',outfit:'Lemari',decor:'Isi rumah',wall:'Tembok rumah',floor:'Lantai rumah',rug:'Karpet & tirai'})[k]
  const accessories=[
   '<path d="M5 5L19 19M5 19L19 5"/>',
   '<path fill="#e85563" d="M12 10Q0 -1 3 14Q4 20 12 14Q23 21 21 8Q20 4 12 10Z"/><circle fill="#ffcf59" cx="12" cy="12" r="3"/>',
   '<path fill="#8bbb63" d="M5 18Q1 4 20 4Q21 22 5 18Z"/><path d="M3 21L14 10"/>',
   '<circle cx="7.5" cy="12.5" r="4.5" fill="#fffef288"/><circle cx="16.5" cy="12.5" r="4.5" fill="#fffef288"/><path d="M12 12.2H12.01M3 11.5L1 10.5M21 11.5L23 10.5"/>'
  ]
  const accLabels=['Lepas','Pita','Daun','Kacamata']
  const wardrobe=k==='outfit'?'<div class="closet"><figure><canvas width="240" height="240"></canvas><figcaption></figcaption></figure><div>'+accLabels.map((label,i)=>'<button data-a="wear'+i+'" aria-label="'+label+'" title="'+label+'" class="'+((user.accessory||0)===i?'primary':'')+'"><svg aria-hidden="true" viewBox="0 0 24 24" stroke="#51352b" fill="none" stroke-width="2" stroke-linecap="round">'+accessories[i]+'</svg></button>').join('')+'</div></div>':''
  const unequipAll=k==='decor'&&placedDecor(user).length>0?btn('unequip-decor-all','Simpan semua perabot','wide'):''
  show(title,wardrobe+(wardrobe&&!allowed?'':wallet())+tabs+list+unequipAll+(k==='decor'&&!user.houseReward?btn('achievement','3 perabot (Klaim 60 koin)','primary wide',user.decor.length<3):'')+(!allowed?'<small>Belanja baru di '+({skin:'Pos Ronda atau Minimarket',outfit:'Butik',decor:'Griya Kayu',wall:'Griya Kayu',floor:'Griya Kayu',rug:'Griya Kayu'})[k]+'.</small>':''))
  if(wardrobe)tryOn(look)
 }
 function tryOn(i){
  const canvas=dlg.querySelector('.closet canvas')
  if(!canvas||!items.outfit[i])return
  const ctx=canvas.getContext('2d')
  ctx.clearRect(0,0,240,240)
  drawActor(ctx,{x:120,y:213,avatar:user.avatar,outfit:i,accessory:user.accessory,scale:2.52,id:'preview'})
  canvas.dataset.look=i
  canvas.nextElementSibling.textContent=items.outfit[i][0]+(user.outfit===i?'':' (Coba)')
  for(const b of dlg.querySelectorAll('.tryOn'))b.setAttribute('aria-pressed',String(b.dataset.a==='tryOn'+i))
 }
 function bagCard(){
  const slots=bagSlots(user),used=slots.length,cap=bagCap(user),tierIdx=user.bag||0,tier=bagTiers[tierIdx]||bagTiers[0],nextTier=bagTiers[tierIdx+1]
  const cols=cap<=6?3:cap<=12?4:5
  const cells=Array.from({length:cap},(_,i)=>{
   const slot=slots[i]
   if(!slot)return '<div class="bagSlot empty" aria-label="Slot kosong"></div>'
   if(slot.type==='catnip'){
    return '<div class="bagSlot filled" title="Catnip ('+slot.count+'/'+slot.maxStack+')" aria-label="Catnip '+slot.count+'"><i class="bagItemSprite catnip" aria-hidden="true"></i><span class="slotQty">'+slot.count+'</span></div>'
   }
   const qtyBadge=slot.maxStack>1?'<span class="slotQty">'+slot.count+'</span>':''
   return '<div class="bagSlot filled" title="'+slot.name+'" aria-label="'+slot.name+'"><span class="bagItemName">'+slot.name+'</span>'+qtyBadge+'</div>'
  }).join('')
  const needMore=nextTier&&user.coins<nextTier[1]?'<small>Butuh '+(nextTier[1]-user.coins)+' koin lagi</small>':''
  const action=nextTier?btn('upgradeBag','Perbesar ke '+nextTier[0]+' ('+nextTier[2]+' slot, '+nextTier[1]+' koin)','primary wide',user.coins<nextTier[1])+needMore:'<small>Kapasitas tas sudah maksimal (20 slot)</small>'
  return '<div class="bagBox"><div class="bagHead"><b>'+tier[0]+'</b><span>'+used+'/'+cap+' slot</span></div><div class="bagGrid" style="--bag-cols:'+cols+'">'+cells+'</div>'+action+'</div>'
 }
 function pocket(){
  const used=bagUsed(user)
  const hint=user.fruit>0?'<small class="bagHint">Bawa '+user.fruit+' catnip — jual di Warung ('+(user.fruit*8)+' koin)</small>':used===0?'<small class="bagHint">Tas masih kosong. Panen catnip di kebun!</small>':''
  show('Tas',bagCard()+hint)
 }
 const earn=n=>{user.coins+=n;store();msg('+'+n+' koin')}
 function act(a,place){
  if(mg.act(a))return true
  if(/^tryOn[0-7]$/.test(a)){tryOn(+a.at(-1));dlg.scrollTop=0;return true}
  if(!canDecorate()&&/^(decor$|furnish$|tab-|unequip-decor-|purchase-(decor|wall|floor|rug)-)/.test(a)){
   msg('Hanya tuan rumah yang bisa mengatur perabot')
   return true
  }
  if(/^wear[0-3]$/.test(a)){
   const look=Number(dlg.querySelector('.closet canvas').dataset.look)
   user.accessory=Number(a.at(-1));store();shop('outfit',place===4,look)
  }
  else if(a==='tv')show('Televisi',btn('power',user.tvOn?'Matikan TV':'Nyalakan TV','wide')+'<label class="videoField"><span>Video YouTube</span><input id="videoLink" type="url" placeholder="https://youtu.be/…" value="'+(user.tvVideo?'https://youtu.be/'+user.tvVideo:'')+'"></label>'+btn('watchVideo','Putar di TV','primary wide'))
  else if(a==='power'){user.tvOn=!user.tvOn;if(!user.tvOn){user.tvVideo=null;document.querySelector('#tvPlayer')?.remove()}dlg.close()}
  else if(a==='watchVideo'){
   const id=videoId(dlg.querySelector('#videoLink').value)
   if(!id){msg('Periksa tautan YouTube');return true}
   user.tvOn=true;user.tvVideo=id;dlg.close()
  }
  else if(a==='sell')show('Jual catnip',wallet()+'<p>Satu catnip bernilai 8 koin. Cari tanda daun di kebun.</p>'+btn('sellAll','Jual semua ('+user.fruit*8+' koin)','primary wide',!user.fruit)+bagCard())
  else if(a==='sellAll'){const n=user.fruit*8;user.fruit=0;dlg.close();earn(n)}
  else if(a==='upgradeBag'){
   const nextTier=bagTiers[(user.bag||0)+1]
   if(!nextTier||user.coins<nextTier[1])return true
   user.coins-=nextTier[1];user.bag=(user.bag||0)+1;store()
   msg(nextTier[0]+' siap ('+nextTier[2]+' slot)!')
   pocket()
  }
  else if(a==='task')mg.start(place)
  else if(a.startsWith('tab-')){
   const k=a.slice(4)
   if(k==='decor'||houseStyles[k])shop(k,[2,5].includes(place))
  }
  else if(a==='unequip-decor-all'){
   user.hiddenDecor=[...new Set(user.decor)]
   if(user.tvOn){user.tvOn=false;user.tvVideo=null;document.querySelector('#tvPlayer')?.remove()}
   onStyleChange?.();store()
   msg('Semua perabot disimpan')
   shop('decor',[2,5].includes(place))
  }
  else if(a.startsWith('unequip-decor-')){
   const i=+a.slice(14)
   if(owned('decor',i)&&!user.hiddenDecor.includes(i)){
    user.hiddenDecor=[...user.hiddenDecor,i]
    if(i===1&&user.tvOn){user.tvOn=false;user.tvVideo=null;document.querySelector('#tvPlayer')?.remove()}
    onStyleChange?.();store()
   }
   shop('decor',[2,5].includes(place))
  }
  else if(a.startsWith('purchase-')){
   const [,k,n]=a.split('-'),i=+n
   const source=houseStyles[k]||items[k]
   const price=source[i][1]
   if(!owned(k,i)){
    const rule=unlockRules[k+'-'+i]
    if(rule&&(user[rule.stat]||0)<rule.min){msg('Belum terbuka: '+rule.label);return true}
    if(user.coins<price)return true
    user.coins-=price
    ;(houseStyles[k]?user[k+'s']:user[k==='decor'?'decor':k+'s']).push(i)
   }
   if(houseStyles[k]){user.houseStyle[k]=i;onStyleChange?.()}
   else if(k==='decor'){user.hiddenDecor=user.hiddenDecor.filter(x=>x!==i);onStyleChange?.()}
   else user[k]=i
   store()
   shop(k,place===(k==='outfit'?4:(k==='decor'||houseStyles[k])?5:1)||k==='skin'&&place===3||(k==='decor'||houseStyles[k])&&place===2)
  }
  else if(a==='cards'||a==='collection')shop('skin',[1,3].includes(place))
  else if(a==='shirts'||a==='wardrobe')shop('outfit',place===4)
  else if(a==='furnish'||a==='decor')shop('decor',[2,5].includes(place))
  else if(a==='achievement'){
   if(!user.houseReward&&user.decor.length>=3){user.houseReward=true;dlg.close();earn(60)}
   else msg('Lengkapi tiga perabot rumah')
  }
  else if(a==='bag')pocket()
  else if(a==='wallet'){
   const fan='<span class="pocketFan"><i></i><i></i>'+back(user.skin)+'</span>'
   const label='<span><b>Galeri kartu</b><small>'+(items.skin[user.skin]||items.skin[0])[0]+'</small></span>'
   show('Kantong',wallet()+'<div class="stack">'+btn('collection',label+fan,'pocket')+btn('wardrobe','Lemari')+(canDecorate()?btn('decor','Perabot'):'')+btn('bag','Buka tas')+'</div>')
  }
  else return false
  return true
 }
 return {act,harvest:k=>mg.harvest(k)}
}

function videoId(value){
 try{
  const u=new URL(value),host=u.hostname.replace(/^(www|m)\./,''),parts=u.pathname.split('/')
  if(u.protocol!=='https:')return
  const id=host==='youtu.be'?parts[1]:host==='youtube.com'?parts[1]==='watch'?u.searchParams.get('v'):['shorts','live','embed'].includes(parts[1])?parts[2]:null:null
  if(/^[\w-]{11}$/.test(id||''))return id
 }catch{return}
}
