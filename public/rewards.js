import {coin,icon} from './hud.js'
import {fishIcon} from './fishing.js'
import {bagUsed,bagCap} from './market.js'
import {effect} from './audio.js'

const running=new Map()

// Only animate confirmed gains. Never write intermediate display values to the profile.
export function collectReward(user,{kind,amount,id}){
 if(!(amount>0)||document.hidden)return
 const money=kind==='coin',fish=kind==='fish',key=money?'wallet':'bag'
 const total=money?user.coins:fish?user.fish.length:user.fruit
 const slots=bagUsed(user),cap=bagCap(user)
 const before=money?0:bagUsed({...user,fruit:fish?user.fruit:total-amount,
  fish:fish?user.fish.slice(0,-amount):user.fish})
 const art=money?coin:fish?fishIcon(id,44):'<i class="bagItemSprite catnip"></i>'
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 running.get(key)?.()
 let frame,layer,node,finalText
 function finish(){
  cancelAnimationFrame(frame)
  if(node?.isConnected)node.textContent=finalText
  layer?.remove()
  running.delete(key)
 }
 running.set(key,finish)
 // Wait until the receiving HUD and any result dialog have rendered.
 frame=requestAnimationFrame(()=>{
  const target=document.querySelector('main [data-a="'+key+'"]')
  const rect=target?.getBoundingClientRect()
  const x=rect?.width?rect.left+rect.width/2:innerWidth-65
  const y=rect?.height?rect.top+rect.height/2:44
  const modal=document.querySelector('dialog[open]')
  layer=document.createElement('div')
  layer.className='rewardFlight'
  layer.setAttribute('aria-hidden','true')
  if(layer.showPopover)layer.popover='manual'
  document.body.append(layer)
  layer.showPopover?.()
  const part=(cls,html,left,top)=>{
   const el=document.createElement('div')
   el.className=cls
   el.innerHTML=html
   el.style.left=left+'px'
   el.style.top=top+'px'
   layer.append(el)
   return el
  }
  const receiver=(!rect?.width||modal)?part('rewardReceiver',(money?coin:icon('bag',19))+'<b></b>',Math.min(innerWidth-55,x),y):target
  node=receiver.querySelector('b')||receiver.lastChild
  const format=n=>money?String(n):n+'/'+cap
  finalText=format(money?total:slots)
  node.textContent=format(money?total-amount:before)
  const dest=Math.min(innerWidth-65,Math.max(65,x))
  const badge=part('rewardAmount',art+'<b></b>',dest,y+48)
  const label=badge.querySelector('b')
  const count=money?Math.min(5,amount):Math.min(3,amount)
  const travel=reduced?0:540
  if(!reduced){
   const origin=modal?.querySelector('.caughtFish svg')?.getBoundingClientRect()
   const dx=(origin?origin.left+origin.width/2:innerWidth*.5)-x
   const dy=(origin?origin.top+origin.height/2:innerHeight*.54)-y
   for(let i=0;i<count;i++){
    const item=part('rewardItem',art,x,y)
    const spread=(i-(count-1)/2)*24
    item.animate([
     {transform:'translate('+dx+'px,'+dy+'px) scale(.45)',opacity:0},
     {transform:'translate('+(dx+spread)+'px,'+(dy-25)+'px) rotate(-12deg)',opacity:1,offset:.2},
     {transform:'translate('+(dx*.65+spread)+'px,'+(dy*.34)+'px) rotate(12deg)',opacity:1,offset:.66},
     {transform:'scale(.55)',opacity:1}
    ],{duration:travel,delay:i*68,easing:'cubic-bezier(.25,.6,.6,1)',fill:'both'}).onfinish=()=>item.remove()
   }
  }
  const start=performance.now()+travel
  let landed=false
  function tick(now){
   if(!receiver.isConnected||!node.isConnected||document.hidden)return finish()
   if(now>=start){
    if(!landed){
     landed=true
     effect(money?'sell':fish?'reward':'store',{volume:money ? .92 : .78,rate:money?1.08:1,group:'collect-'+key})
     if(!reduced)receiver.animate([{scale:1},{scale:1.12},{scale:1}],{duration:290})
     badge.style.opacity=1
    }
    const t=reduced?1:Math.min(1,(now-start)/480)
    const n=Math.ceil(amount*(1-(1-t)**2))
    node.textContent=format(money?total-amount+n:Math.round(before+(slots-before)*t))
    label.textContent=money?'+'+n:(total-amount+n)+(fish?' ikan':' catnip')
    if(now-start>950)badge.style.opacity=Math.max(0,1-(now-start-950)/180)
    if(now-start>1150)return finish()
   }
   frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
 })
}
