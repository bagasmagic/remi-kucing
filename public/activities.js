import {items,houseStyles,unlockRules,sample,tasks} from './market.js'
import {coin} from './hud.js'
import {createMinigames} from './minigames.js'

export function activities(user,{save,btn,show,msg,dlg,refresh,onStyleChange}){
 const store=()=>{save('profile',user);refresh()}
 const wallet=()=>'<p class="balance">'+coin+user.coins+' koin · '+user.fruit+' jeruk</p>'
 const mg=createMinigames({user,show,btn,msg,dlg,store,tasks})
 user.houseStyle=user.houseStyle||{wall:0,floor:0,rug:0}
 user.walls=user.walls||[0];user.floors=user.floors||[0];user.rugs=user.rugs||[0]
 const owned=(k,i)=>!i||(houseStyles[k]?user[k+'s']:user[k==='decor'?'decor':k+'s']).includes(i)
 function shop(k,allowed){
  const isHouse=k==='decor'||!!houseStyles[k]
  const tabs=isHouse?'<div class="styleTabs" style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 10px">'+[['decor','Perabot'],['wall','Tembok'],['floor','Lantai'],['rug','Karpet']].map(([id,t])=>btn('tab-'+id,t,k===id?'primary':'')).join('')+'</div>':''
  const source=houseStyles[k]||items[k]
  const list=source.map((v,i)=>{
   if(!v)return ''
   const [name,price]=v,got=owned(k,i)
   const active=k==='decor'?got:houseStyles[k]?user.houseStyle[k]===i:user[k]===i
   const rule=!got?unlockRules[k+'-'+i]:null
   const cur=rule?(user[rule.stat]||0):0
   const locked=rule&&cur<rule.min
   const label=active?(k==='decor'?'Terpasang':'Dipakai'):got?'Pakai':allowed?price+' koin':'Beli di toko'
   const desc=locked?'<small class="merchReq">🔒 '+rule.label+' ('+cur+'/'+rule.min+')</small>':''
   return '<div class="merch">'+sample(k,i)+'<div class="merchInfo"><b>'+name+'</b>'+desc+'</div>'+btn('purchase-'+k+'-'+i,label,active?'':'primary',active||!got&&(!allowed||locked||price>user.coins))+'</div>'
  }).join('')
  const title=({skin:'Galeri kartu',outfit:'Lemari baju',decor:'Isi rumah',wall:'Tembok rumah',floor:'Lantai rumah',rug:'Karpet & tirai'})[k]
  show(title,wallet()+tabs+list+(k==='decor'&&!user.houseReward?btn('achievement','3 perabot · Klaim 60 koin','primary wide',user.decor.length<3):'')+(!allowed?'<small>Belanja baru di '+({skin:'Pos Ronda atau Minimarket',outfit:'Butik',decor:'Griya Kayu',wall:'Griya Kayu',floor:'Griya Kayu',rug:'Griya Kayu'})[k]+'. Yang sudah dimiliki bisa dipasang kapan saja.</small>':''))
 }
 const earn=n=>{user.coins+=n;store();msg('+'+n+' koin')}
 function act(a,place){
  if(mg.act(a))return true
  if(a==='sell')show('Warung jeruk',wallet()+'<p>Satu jeruk bernilai 8 koin. Petik di pohon bertanda buah.</p>'+btn('sellAll','Jual semua · '+user.fruit*8+' koin','primary',!user.fruit))
  else if(a==='sellAll'){const n=user.fruit*8;user.fruit=0;dlg.close();earn(n)}
  else if(a==='task')mg.start(place)
  else if(a.startsWith('tab-')){
   const k=a.slice(4)
   if(k==='decor'||houseStyles[k])shop(k,place===5)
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
   else if(k!=='decor')user[k]=i
   store();shop(k,place===(k==='outfit'?4:(k==='decor'||houseStyles[k])?5:1)||k==='skin'&&place===3)
  }
  else if(a==='cards'||a==='collection')shop('skin',[1,3].includes(place))
  else if(a==='shirts'||a==='wardrobe')shop('outfit',place===4)
  else if(a==='furnish'||a==='decor')shop('decor',place===5)
  else if(a==='achievement'){
   if(!user.houseReward&&user.decor.length>=3){user.houseReward=true;dlg.close();earn(60)}
   else msg('Lengkapi tiga perabot rumah')
  }
  else if(a==='wallet')show('Kantong & Prestasi',wallet()+'<p style="font-size:13px">Ronde: <b>'+(user.rounds||0)+'</b> · Menang: <b>'+(user.wins||0)+'</b> · Juara 500: <b>'+(user.matchWins||0)+'</b><br>Tangkap Ceki: <b>'+(user.cekiCatches||0)+'</b> · Bantu warga: <b>'+(user.questsDone||0)+'</b></p><p>Ronde selesai +12 · Menang +20 · Juara 500 +50</p><div class="stack">'+btn('wardrobe','Lemari baju')+btn('collection','Kartu')+btn('decor','Atur rumah')+'</div>')
  else return false
  return true
 }
 return {act,harvest:k=>mg.harvest(k)}
}
