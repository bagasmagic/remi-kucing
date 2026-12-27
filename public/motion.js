// Presentation only. Card order never changes the canonical hand or turn.
const $=s=>document.querySelector(s)
const cards=()=>Array.from(document.querySelectorAll('.hand [data-card]'))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const box=el=>el?.getBoundingClientRect()
const middle=r=>r.left+r.width/2
let drag,order=[],key,sortMode=0,mute=localStorage.getItem('mute')==='yes',audio
export const silent=()=>mute
export function toggleSound(){
 mute=!mute;localStorage.setItem('mute',mute?'yes':'no')
 sound('tap')
}
export function sound(type){
 if(mute||!window.AudioContext)return
 try{
  if(!audio&&!navigator.userActivation.hasBeenActive)return
  audio??=new AudioContext()
  if(audio.state==='suspended')audio.resume()
  const t=audio.currentTime
  const notes={tap:[420],deal:[540,650],take:[360,498],drop:[250],win:[392,494,587,784],step:[300]}
  ;(notes[type]||notes.tap).forEach((hz,i)=>{
   const o=audio.createOscillator(),g=audio.createGain(),start=t+i*.078
   o.type='sine';o.frequency.setValueAtTime(hz,start)
   const d=type==='win'?.45:.095
   o.frequency.exponentialRampToValueAtTime(hz*(type==='drop'?.45:1.04),start+d)
   g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(.06,start+.008)
   g.gain.exponentialRampToValueAtTime(.0001,start+d)
   o.connect(g);g.connect(audio.destination);o.start(start);o.stop(start+d)
  })
 }catch{}
}
export function ordered(hand,s,session,sort=false){
 const nextKey='order-'+session
 if(key!==nextKey||sort){
  key=nextKey
  order=sort?[]:JSON.parse(sessionStorage.getItem(key)||'[]')
  if(sort)sortMode=1-sortMode
 }
 order=order.filter(c=>hand.includes(c))
 let extra=hand.filter(c=>!order.includes(c))
 if(!order.length)extra.sort((a,b)=>sortMode?(a%13-b%13||a-b):(a%52-b%52))
 order.push(...extra)
 sessionStorage.setItem(key,JSON.stringify(order))
 return [...order]
}
function animate(el,frames,ms,delay=0){
 if(!el||reduced.matches)return
 return el.animate(frames,{duration:ms,easing:'cubic-bezier(.2,.72,.26,1)',delay,fill:'backwards'})
}
function slide(el,from,to,duration=330,delay=0,flip=false){
 if(!from||!to||!to.width||!from.width)return
 const x=middle(from)-middle(to),y=from.top+from.height/2-to.top-to.height/2
 if(Math.abs(x)+Math.abs(y)<2)return
 const ratio=Math.min(1.3,from.width/to.width)
 return animate(el,[
  {translate:x+'px '+y+'px',rotate:(x<0?-11:11)+'deg',scale:(flip?.08:ratio)+' '+ratio,opacity:flip?.5:1},
  {translate:x*.37+'px '+(y*.37-(Math.abs(y)>40?22:0))+'px',rotate:'3deg',scale:'1.035',offset:.56},
  {translate:'0px 0px',rotate:'0deg',scale:'1'}
 ],duration,delay)
}
export function capture(){
 const loc=new Map()
 for(const el of document.querySelectorAll('.table [data-card]'))loc.set(+el.dataset.card,box(el))
 const pileEl=$('.pile'),myGroupsEl=$('.myGroups')
 const pileAtEnd=!pileEl||pileEl.scrollLeft+pileEl.clientWidth>=pileEl.scrollWidth-12
 const myGroupsAtEnd=!myGroupsEl||myGroupsEl.scrollLeft+myGroupsEl.clientWidth>=myGroupsEl.scrollWidth-12
 return {loc,hand:$('.hand')?.scrollLeft,deck:box($('.deck')),pile:pileEl?.scrollLeft,pileAtEnd,groups:$('.groups')?.scrollTop,myGroups:myGroupsEl?.scrollLeft,myGroupsAtEnd}
}
function hiddenFlight(from,to,delay=0){
 if(!from||!to||reduced.matches)return
 const el=document.createElement('i')
 el.className='flyingBack'
 Object.assign(el.style,{left:middle(to)-22+'px',top:to.top+to.height/2-32+'px'})
 document.body.append(el)
 const m=slide(el,from,box(el),350,delay)
 if(m)m.onfinish=()=>el.remove()
 else el.remove()
}
export function transition(before,prev,s){
 if(drag?.active&&drag.ghost&&!drag.ghost.isConnected){
  $('.table').append(drag.ghost)
 }
 const same=prev===s,deal=!prev||prev.phase==='end'||prev.round!==s.round
 const pile=$('.pile'),groups=$('.groups'),myGroups=$('.myGroups')
 if(pile)pile.scrollLeft=deal||before.pileAtEnd||before.pile==null?99999:before.pile
 if(groups)groups.scrollTop=same?before.groups:99999
 if(myGroups)myGroups.scrollLeft=deal||before.myGroupsAtEnd||before.myGroups==null?99999:before.myGroups
 const hand=$('.hand')
 if(hand){
  fitHand()
  hand.scrollLeft=deal?0:cards().some(el=>!before.loc.has(+el.dataset.card)||prev?.pile.includes(+el.dataset.card))?hand.scrollWidth:before.hand||0
  hand.onscroll=updateArrows
  updateArrows()
 }
 const deck=box($('.deck')),seat=i=>box($('[data-seat="'+i+'"]'))
 if(deal){
  sound('deal')
  s.players.forEach((_,i)=>{if(i!==s.me)for(let n=0;n<3;n++)hiddenFlight(deck,seat(i),90*n+25*i)})
 }else if(!same){
  if(prev.turn!==s.me&&s.deck<prev.deck)hiddenFlight(deck,seat(prev.turn))
  if(s.pile.length<prev.pile.length&&prev.turn!==s.me)
   for(const c of prev.pile.slice(s.pile.length))if(!$('[data-card="'+c+'"]'))hiddenFlight(before.loc.get(c),seat(prev.turn))
  sound(s.pile.length>prev.pile.length?'drop':'take')
 }
 let k=0
 for(const el of document.querySelectorAll('.table [data-card]')){
  const id=+el.dataset.card,hand=el.closest('.hand'),inPile=el.closest('.pile')
  if(drag?.id===id&&drag.active&&hand){drag.el=el;el.classList.add('vacant');continue}
  if(deal&&!hand)continue
  const old=before.loc.get(id)
  if(old&&!hand&&inPile&&prev?.pile.includes(id))continue
  const from=deal?deck:old||seat(prev.turn)||deck
  if(!old||hand||!prev?.players.some(p=>p.groups.some(g=>g.ids.includes(id))))
   slide(el,from,box(el),deal?420:same?190:360,deal?k++*57:0,!old&&!!hand)
 }
}
function discardZone(d,e){
 const table=$('.table'),hand=box($('.hand')),pile=box($('.trash')),deck=box($('.deck')),button=box($('[data-a=discard]'))
 if(!d.canDiscard||table?.dataset.phase!=='discard'||!pile||!hand)return false
 const x=e.clientX,y=e.clientY
 const inside=(r,m)=>r&&x>=r.left-m&&x<=r.right+m&&y>=r.top-m&&y<=r.bottom+m
 if(inside(button,6))return true
 if(inside(deck,0))return false
 return inside(pile,26)||y<hand.top-8&&y>Math.min(pile.top-64,hand.top-135)&&x>deck.right-4
}
function fitHand(){
 const rail=$('.handRail'),h=$('.hand')
 if(!rail||!h)return
 rail.classList.remove('overflowing')
 const list=cards()
 if(list.length>8&&list.at(-1).offsetLeft+list.at(-1).offsetWidth-list[0].offsetLeft>rail.clientWidth-6)rail.classList.add('overflowing')
 updateArrows()
}
function updateArrows(){
 const h=$('.hand')
 if(!h)return
 const [left,right]=document.querySelectorAll('.railArrow')
 if(!left||!right)return
 left.disabled=h.scrollLeft<=1
 right.disabled=h.scrollLeft+h.clientWidth>=h.scrollWidth-1
}
window.addEventListener('resize',()=>{
 fitHand()
 const pile=$('.pile')
 if(pile&&!pile.dataset.browsing)pile.scrollLeft=pile.scrollWidth
 const groups=$('.groups')
 if(groups&&!groups.dataset.browsing)groups.scrollTop=groups.scrollHeight
})
document.addEventListener('scroll',e=>{
 const pile=e.target
 if(pile.matches?.('.groups'))pile.dataset.browsing=pile.scrollTop+pile.clientHeight<pile.scrollHeight-6?'1':''
 if(pile.matches?.('.pile'))pile.dataset.browsing=pile.scrollLeft+pile.clientWidth<pile.scrollWidth-12?'1':''
},true)
document.addEventListener('click',e=>{
 const b=e.target.closest('.railArrow')
 if(b){
  const h=$('.hand')
  h.scrollBy({left:Number(b.dataset.scroll)*h.clientWidth*.7,behavior:reduced.matches?'instant':'smooth'})
 }
})
document.addEventListener('wheel',e=>{
 const scroller=e.target.closest('.overflowing .hand,.pile,.myGroups')
 if(!scroller||scroller.scrollWidth<=scroller.clientWidth||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return
 e.preventDefault()
 scroller.scrollLeft+=e.deltaY*(e.deltaMode===1?18:1)
},{passive:false})
function updateDrag(e){
 if(!drag||drag.pointer!==e.pointerId)return
 const d=drag
 if(!d.active&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<6)return
 if(!d.active&&d.swipe){
  if(d.scrolling||performance.now()-d.start<240&&Math.abs(e.clientX-d.x)>1.25*Math.abs(e.clientY-d.y)){
   d.scrolling=true
   $('.hand').scrollLeft=d.offset+d.x-e.clientX
   return
  }
 }
 if(!d.active){
  d.active=true;d.ghost=d.el.cloneNode(true)
  const r=box(d.el)
  Object.assign(d.ghost.style,{position:'fixed',width:r.width+'px',height:r.height+'px','left':r.x+'px','top':r.y+'px'})
  d.ghost.style.setProperty('--w',r.width+'px')
  d.ghost.removeAttribute('data-card');d.ghost.removeAttribute('data-a')
  d.ghost.classList.add('lifted')
  if(d.canDiscard)$('.table').classList.add('dragging')
  $('.table').append(d.ghost);d.el.classList.add('vacant')
  sound('take')
 }
 d.ghost.style.translate=(e.clientX-d.x)+'px '+(e.clientY-d.y-14)+'px'
 const targetPile=$('.table .trash')
 const hot=discardZone(d,e)
 targetPile?.classList.toggle('target',!!hot)
 d.drop=!!hot
 const all=cards(),r=box($('.hand'))
 if(!all.length||d.drop||e.clientY<r.top-6||e.clientY>r.bottom+12)return
 const hand=$('.handRail.overflowing .hand')
 if(hand)hand.scrollLeft+=e.clientX<r.left+22?-15:e.clientX>r.right-22?15:0
 const idx=all.indexOf(d.el),last=all.length-1
 const left=middle(box(all[0])),right=middle(box(all[last]))
 const target=Math.max(0,Math.min(last,Math.round((e.clientX-left)*last/(right-left||1))))
 if(idx===target||idx<0)return
 const boxes=all.map(box)
 if(target>idx)all[target].after(d.el)
 else all[target].before(d.el)
 cards().forEach((el,i,list)=>el.style.setProperty('--slope',i-(list.length-1)/2))
 all.forEach((el,i)=>{
  if(el===d.el)return
  el.getAnimations().filter(m=>!m.animationName).forEach(m=>m.cancel())
  slide(el,boxes[i],box(el),155)
 })
}
function finishDrag(e,cancel=false){
 if(!drag||e.pointerId!==drag.pointer)return
 if(!cancel&&!drag.active)updateDrag(e)
 const d=drag;drag=null
 $('.table')?.classList.remove('dragging')
 if(d.scrolling){
  const block=ev=>{if(ev.target.closest('.hand')){ev.preventDefault();ev.stopImmediatePropagation()}}
  document.addEventListener('click',block,{capture:true,once:true})
  setTimeout(()=>document.removeEventListener('click',block,true),160)
  return
 }
 if(!d.active)return
 $('.trash')?.classList.remove('target')
 const from=box(d.ghost)
 d.ghost.remove();d.el.classList.remove('vacant')
 if(cancel){
  const h=$('.hand')
  if(h)cards().sort((a,b)=>order.indexOf(+a.dataset.card)-order.indexOf(+b.dataset.card)).forEach(el=>h.append(el))
 }else if(d.el.isConnected){
  order=cards().map(el=>+el.dataset.card)
  sessionStorage.setItem(key,JSON.stringify(order))
  sound('drop')
 }
 if(!cancel&&discardZone(d,e)){
  document.dispatchEvent(new CustomEvent('carddrop',{detail:d.id}))
 }else slide(d.el,from,box(d.el),210)
 const suppress=event=>{if(event.detail&&event.target.closest('.hand,.trash,.actions')){event.stopImmediatePropagation();event.preventDefault()}}
 document.addEventListener('click',suppress,{capture:true,once:true})
 setTimeout(()=>document.removeEventListener('click',suppress,true),100)
}
document.addEventListener('pointerdown',e=>{
 const el=e.target.closest('.hand [data-card]')
 if(!el||e.button!==0||drag||!e.isPrimary)return
 drag={el,swipe:e.pointerType==='touch'&&!!el.closest('.overflowing'),start:performance.now(),offset:$('.hand').scrollLeft,canDiscard:$('.table')?.dataset.phase==='discard',x:e.clientX,y:e.clientY,id:+el.dataset.card,pointer:e.pointerId}
 el.setPointerCapture(e.pointerId)
})
document.addEventListener('pointermove',updateDrag)
document.addEventListener('pointerup',e=>finishDrag(e))
document.addEventListener('pointercancel',e=>finishDrag(e,true))
window.addEventListener('blur',()=>{if(drag)finishDrag({pointerId:drag.pointer},true)})





// Use the visible table as the stage. Only the final state carries the reveal.
export function animateClose(root,s,front,back,title,proof,scores,onDone){
 const table=$('.table'),pile=$('.pile'),mine=s.winner===s.me
 const source=mine?$('.hand [data-card="'+s.revealedCover+'"]'):$('.seat[data-seat="'+s.winner+'"] .fan')
 const from=box(source)||box(mine?$('.hand'):$('.rivals'))
 table.inert=true
 if(source&&mine)source.style.visibility='hidden'
 if(proof&&+pile.lastElementChild?.dataset.card===s.winningCard)pile.lastElementChild.remove()
 pile.scrollLeft=pile.scrollWidth
 const dest=box(pile.lastElementChild)||box(pile)
 const scene=document.createElement('div')
 scene.className='closingScene revealScene'
 scene.innerHTML='<h2>'+title+'</h2><div class="closingFlip">'+back+'<div class="closingFace">'+front+'</div></div><div class="award"><span>Kartu penutup</span><strong>+'+s.players[s.winner].bonus+' poin</strong></div>'
 root.append(scene)
 const flip=scene.querySelector('.closingFlip'),target=box(flip)
 const pose=(r,z,scale)=>'translate3d('+(middle(r)-middle(target))+'px,'+(r.top+r.height/2-target.top-target.height/2)+'px,0) rotateZ('+z+'deg) scale('+scale+')'
 const landed=pose(dest,0,dest.height/target.height)
 flip.animate([
  {transform:pose(from,mine?-10:10,mine?from.height/target.height:.38)},
  {transform:landed,offset:.36},
  {transform:landed,offset:.60},
  {transform:'translate3d(0,0,0) rotateZ(0deg) scale(1)'}
 ],{duration:1650,easing:'linear',fill:'forwards'})
 const later=(ms,fn)=>setTimeout(()=>{if(scene.isConnected)fn()},ms)
 later(590,()=>sound('drop'))
 const done=()=>{if(scene.isConnected){root.innerHTML=typeof scores==='function'?scores():scores;onDone?.()}}
 later(1750,()=>{scene.onclick=done})
 later(3100,()=>{
  if(!proof)return done()
  scene.className='closingScene catchScene'
  scene.innerHTML='<h2>'+title+'</h2>'+proof+'<button class="primary">Lihat skor</button>'
  later(5500,done)
 })
}
