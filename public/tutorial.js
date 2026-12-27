import {deal,step,view} from './game.js'
import {tableHTML} from './table.js'
import {portrait} from './actor.js'
import {sound} from './audio.js'

function coach(count,done){
 const layer=document.createElement('div')
 layer.id='coach'
 layer.className=count===3?'villageCoach':'remiCoach'
 layer.innerHTML='<div class="practice" inert></div><button class="spot"></button><div class="coachNote" role="status"><div class="coachHead">'+portrait(1)+'<span>Mochi</span><small></small><button class="skip">Lewati</button></div><div class="progressTrack"><i></i></div><strong></strong><div class="tip"></div></div>'
 document.body.append(layer)
 const board=layer.firstChild,spot=layer.querySelector('.spot'),note=layer.lastChild
 let raf,finished=false
 function finish(skip=false){
  if(finished)return
  finished=true
  cancelAnimationFrame(raf)
  layer.remove()
  done(skip)
 }
 note.querySelector('button').onclick=()=>finish(true)
 layer.onkeydown=e=>{if(e.key==='Escape')finish(true)}
 function point(i,title,tip,target,run){
  cancelAnimationFrame(raf)
  layer.dataset.step=i
  note.querySelector('strong').textContent=title
  note.querySelector('small').textContent=i+' / '+count
  note.querySelector('i').style.width=(100*i/count)+'%'
  note.querySelector('.tip').innerHTML=tip
  spot.setAttribute('aria-label',note.querySelector('.tip').textContent)
  spot.onclick=()=>{sound('tap');run()}
  function position(){
   if(finished)return
   const r=target(),pad=4
   const above=count===10?(![1,9].includes(i)||innerHeight>730):r.top+r.height/2>innerHeight*.5
   Object.assign(spot.style,{left:r.left-pad+'px',top:r.top-pad+'px',width:r.width+2*pad+'px',height:r.height+2*pad+'px'})
   spot.classList.toggle('above',above)
   const h=note.offsetHeight
   if(count===3){
    const y=i===2?(innerHeight-h-76)/2:above?r.top-h-58:r.top+r.height+58
    note.style.top=Math.max(8,Math.min(innerHeight-h-8,y))+'px'
    if(i===2)board.style.top=note.offsetTop+h-4+'px'
   }
   raf=requestAnimationFrame(position)
  }
  position()
  spot.focus({preventScroll:true})
 }
 return {board,spot,point,finish}
}

export function villageLesson(world,done){
 const cat=world.guideCat()
 const {board,spot,point,finish}=coach(3,skip=>{cat.remove();done(skip)})
 point(1,'Kenalan','Tanda <b>!</b> berarti ada misi. Ketuk aku untuk berjalan mendekat.',cat.rect,()=>{
  cat.approach()
  spot.disabled=true
  function meet(){
   if(!spot.isConnected)return
   if(!cat.arrived())return requestAnimationFrame(meet)
   spot.disabled=false
   board.innerHTML='<div class="practiceQuest"><button class="primary wide">Terima misi</button></div>'
   point(2,'Misi pertamamu','Cari tahu kapan warga punya misi. Terima dulu misinya, lalu buka jam kampung.',()=>board.querySelector('button').getBoundingClientRect(),()=>{
    board.replaceChildren()
    point(3,'Cek jadwal','Ketuk <b>jam kampung</b> untuk melihat jadwal warga dan menyelesaikan latihan.',()=>document.querySelector('.vClock').getBoundingClientRect(),()=>finish())
   })
  }
  meet()
 })
}

export function remiLesson(user,ui,done){
 const game=deal([user,{name:'Mochi',avatar:1,bot:true}])
 game.players[0].hand=[30,31,7,8,12,14]
 game.players[1].hand=[0,1,2,3,4,5,10]
 game.j=10
 game.pile=[9]
 const used=new Set([...game.players.flatMap(p=>p.hand),9,6,20,32])
 game.deck=Array.from({length:52},(_,i)=>i).filter(c=>!used.has(c)).concat(6,20,32)
 game.note='Ronde latihan'
 const {board,point,finish}=coach(10,done)
 let picks=[]
 const actions=[
  ['draw','Ambil kartu','Ketuk <b>Dek</b>. Kita cari 7♥ untuk melengkapi Seri.'],
  ['pick30','Pilih 5♥','Seri berisi minimal tiga kartu berurutan dengan lambang sama. Mulai dari <b>5♥</b>.'],
  ['pick31','Pilih 6♥','Ketuk <b>6♥</b> untuk melanjutkan urutan.'],
  ['pick32','Pilih 7♥','Tambahkan <b>7♥</b> yang baru kamu ambil.'],
  ['manual','Turunkan Seri','Ketuk <b>Turunkan</b> untuk memindahkan 5♥ 6♥ 7♥ ke meja.'],
  ['pick14','Pilih buangan','Simpan 8♣ dan 9♣. Pilih <b>2♦</b> yang tidak terhubung.'],
  ['discard','Akhiri giliran','Ketuk <b>Buang</b> untuk melepas 2♦.'],
  ['ceki','Umumkan Ceki','Kamu tinggal menunggu kartu penentu. Tekan <b>Ceki!</b> sebelum giliran Mochi.'],
  ['draw','Giliranmu lagi','Ketuk <b>Dek</b> untuk melengkapi 8♣ dan 9♣.'],
  ['close','Tutup ronde','Kamu dapat 7♣! Seri 7♣ 8♣ 9♣ lengkap. Ketuk <b>Tutup</b> dengan K♣.']
 ]
 function render(i){
  const s=view(game,0),p=s.players[0]
  board.innerHTML=tableHTML({...ui,s,p,mine:true,draw:s.phase==='draw',turn:p,picks,selected:picks.length===1?picks[0]:null,hand:p.hand,emotes:[]})
  const [a,title,tip]=actions[i],target=board.querySelector('[data-a="'+a+'"]')
  target.dataset.practiceTarget=a
  if(a.startsWith('pick')){
   const rail=target.parentElement
   rail.scrollLeft+=target.getBoundingClientRect().left-rail.getBoundingClientRect().left-rail.clientWidth/2+target.offsetWidth/2
   target.style.zIndex=50
  }
  point(i+1,title,tip,()=>target.getBoundingClientRect(),()=>{
   if(a.startsWith('pick'))picks.push(+a.slice(4))
   else{
    step(game,0,a,a==='manual'?picks:a==='close'?s.closeCard:picks[0])
    picks=[]
    if(a==='ceki'){step(game,1,'draw');step(game,1,'discard',20)}
   }
   if(a==='close')finish()
   else render(i+1)
  })
 }
 render(0)
}

