import {leftoverValue,value,label,rank,suit,openingHint,meld,wouldBust,meldLabel} from './game.js'

const icons={
  exit:'M14 5 7 12l7 7M7 12h14',
  help:'M8 8a4 4 0 1 1 6 3.5c-1.6.8-2 1.3-2 3M12 18v.4',
  trophy:'M6 3h12v5c0 8-12 8-12 0zM6 5H2q0 7 5 6m11-6h4q0 7-5 6m-5 3v6m-4 1h8',
  sort:'M7 20V4L3 8M7 4l4 4m6-4v16l4-4m-4 4-4-4',
  lay:'M8 3h9v13H8zM4 6v13h10m6-13v13h-3M12.5 8v3m-1.5-1.5h3',
  discard:'M8 6h8v11H8zM2 5v13h3m14 1h3m-3-4 3 4-3 4',
  chat:'M4 6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-5l-4.5 3.5V17H7a3 3 0 0 1-3-3zM9 10h.01M12 10h.01M15 10h.01',
  lock:'M5 11h14v10H5zM8 11V7a4 4 0 1 1 8 0v4m-4 4v2',
}
const icon=id=>'<svg aria-hidden="true" class="ti" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[id]+'"/></svg>'
export function paper(s,c,{action='',css='',selected=false,enabled=true,face,tilt=0}={}){
 const shown=face??c,title=label(shown),w=rank(c)===s.j
 const print='<i class="cardPrint" style="background-position:'+(rank(shown)-1)*100/12+'% '+suit(shown)*100/3+'%"></i>'
 return '<button class="card '+([1,2].includes(suit(shown))?'red ':'')+css+(w?' wild':'')+'" aria-label="'+title+(w?' Joker '+label(c):'')+'" data-a="'+action+'" data-id="'+c+'" data-card="'+c+'" style="--slope:'+tilt+'" '+(!action?'disabled':action.startsWith('pick')?'aria-pressed="'+selected+'" aria-disabled="'+!enabled+'"':'')+'>'+print+(w?(face!=null?'<small>'+label(c)+'</small>':'<small class="jokerTag">Joker</small>'):'')+(css==='locked'?'<i class="key">'+icon('lock')+'</i>':'')+'</button>'
}
const cafe=`<svg aria-hidden="true" viewBox="0 0 220 220" class="cup">
 <g stroke="#4b3023" stroke-width="3" stroke-linejoin="round">
 <ellipse fill="#996743" cx="102" cy="121" rx="90" ry="82"/>
 <ellipse fill="#d9a971" cx="102" cy="112" rx="91" ry="83"/>
 <ellipse fill="#fff1cd" cx="102" cy="106" rx="91" ry="83"/>
 <ellipse fill="none" stroke="#578472" cx="102" cy="106" rx="84" ry="76"/>
 <ellipse fill="#d5a46e" cx="102" cy="106" rx="67" ry="60"/>
 <path fill="#ebd4ae" d="M140 66c42-49 79-4 12 26l-7-13q40-17 26-24-7-2-23 19z"/>
 <ellipse fill="#bd8768" cx="101" cy="91" rx="57" ry="57"/>
 <ellipse fill="#fff0cb" cx="101" cy="78" rx="59" ry="55"/>
 <ellipse fill="#6b3325" cx="101" cy="78" rx="52" ry="48"/>
 <ellipse fill="#412720" stroke="#a85b36" cx="101" cy="81" rx="48" ry="43"/>
 <path d="M62 78q6-26 32-30M69 86l3-8" stroke="#d48047" stroke-width="5" stroke-linecap="round" fill="none"/>
 <path d="M146 72q4 24-22 38" stroke="#85482e" fill="none"/>
 </g>
 <g class="mist" stroke="#fff6e5" stroke-linecap="round" stroke-width="6" fill="none"><path d="M91 89c15-14-21-20-4-40"/><path d="M109 77c12-15-16-18 0-46"/></g>
</svg>`
const stamp='<div class="wovenMark" aria-hidden="true"></div>'

export function tableHTML({s,p,mine,manualBot=false,draw,turn,selected,picks,btn,avatar,back,esc,hand=p.hand,emotes=[]}){
 const lock=s.pile.findLastIndex(c=>rank(c)===s.j)
 const announce=s.phase==='ceki'&&(!mine||!!s.waits?.length)
 const can=mine&&s.phase==='discard'
 const canPick=mine&&(s.phase==='draw'||s.phase==='discard')
 const over=can&&s.took&&wouldBust(p.hand.length)
 const seats=s.players.map((q,i)=>{
   if(i===s.me)return ''
   const handBacks=Array.from({length:Math.min(7,q.hand)},(_,k)=>'<i style="--angle:'+((k-(Math.min(7,q.hand)-1)/2)*9)+'deg"></i>').join('')
   return `<div class="seat ${i===s.turn?'active':''}" data-seat="${i}" ${i===s.turn?'aria-current="true"':''}>
    ${q.set?'<span class="cekiBadge">CEKI!</span>':''}
    <div class="fan">${handBacks}</div>
    ${avatar(q.avatar)}${q.outfit?'<i class="collar suit'+q.outfit+'"></i>':''}<b>${esc(q.name)}</b>
    <small>${q.bust?'Ngebom':q.hand+' kartu'} <span>· ${q.score}</span></small>
    ${emotes[i]?`<span class="seatEmote">${esc(emotes[i])}</span>`:''}
   </div>`
 }).join('')
 const groupHTML=(q,i)=>q.groups.length?'<article data-seat="'+i+'"><b>'+esc(q.name)+'</b>'+q.groups.map(g=>'<div>'+g.ids.map((c,k)=>paper(s,c,{face:g.faces[k]})).join('')+'</div>').join('')+'</article>':''
 const rivalGroups=s.players.map((q,i)=>i===s.me?'':groupHTML(q,i)).join('')
 const myGroups=groupHTML(p,s.me)
 const opening=can&&!p.groups.some(g=>g.run)
 const preview=canPick&&picks.length>=3?meld(picks,s.j,p.groups.some(g=>g.run),s.decks):null
 const early=mine&&draw&&preview?.run&&picks.length<p.hand.length
 const blocked=opening&&picks.length>=3&&!preview?.run
 const selectedHint=preview?.run&&picks.some(c=>rank(c)===s.j)?meldLabel(preview,s.j):''
 const waits=s.waits||[]
 const hint=waits.length?'Tunggu '+waits.map(w=>w.card+(w.catchable?'':'*')).join(' · ')+(waits.some(w=>!w.catchable)?'  (* dek saja)':''):''
 const closing=can&&s.closeCard!=null&&!(preview?.run&&p.hand.length-picks.length>=2)
 const myHasRun=p.groups.some(g=>g.run)
 const myLaid=p.groups.reduce((n,g)=>n+g.faces.reduce((a,c)=>a+value(c),0),0)
 const myPlus=myHasRun?myLaid:0
 const myMinus=(myHasRun?0:myLaid)+p.hand.reduce((n,c)=>n+leftoverValue(c,s.j),0)
 const status=closing?'Siap tutup dengan '+label(s.closeCard):early?'Seri siap · Turunkan sebelum ambil':blocked?openingHint:opening&&!picks.length&&!over?'Seri dulu · 3 kartu berurutan sekembang, tanpa Joker':announce?(mine?'Tinggal satu langkah · Tekan Ceki':'Menunggu '+esc(turn.name)):mine?draw?(picks.length?'Bekal: '+picks.map(label).join(' ')+' · Ketuk sampah untuk keruk':'Ambil dek, atau pilih bekal lalu ketuk sampah'):selectedHint||picks.length>1?selectedHint||picks.length+' kartu dipilih':over?(selected!=null?'Buang '+label(selected)+' akan Ngebom (ronde berakhir)':'Setelah buang tersisa '+(p.hand.length-1)+' · Turunkan lagi agar tidak Ngebom'):s.took&&p.hand.length===8?'8 kartu · Buang satu aman, tersisa 7':selected!=null?'Buang '+label(selected)+'?':'Geser ke sampah atau pilih kartu':'Giliran '+esc(turn.name)
 return `<div class="table ceki ${mine?'my-turn':''}">
  <div class="felt"></div>${cafe}
  <nav>
   <button class="icon" data-a="exit" aria-label="Keluar">${icon('exit')}</button>
   <button class="score" data-a="scores" aria-label="Lihat tabel skor" title="Tabel skor">${icon('trophy')}<b>${p.score}<small> / 500</small></b><svg width="11" height="7" viewBox="0 0 11 7" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 1l4.5 4L10 1"/></svg></button>
   <div class="round">Ronde ${s.round} <time id="turnClock"></time></div>
   <div class="joker">Joker <b>${label(s.j-1).slice(0,-1)}</b></div>
   <div class="navRight">
    <button class="icon" data-a="emoteMenu" aria-label="Sapa cepat" title="Sapa cepat">${icon('chat')}</button>
    <button class="icon" data-a="help" aria-label="Cara main">${icon('help')}</button>
   </div>
  </nav>
  <div class="rivals">${seats}</div>
  <div class="groups">${rivalGroups||stamp}</div>
  <div class="middle">
   ${btn('draw',back()+'<b>'+(s.deck?'Dek · '+s.deck:'Dek habis')+'</b>','deck',!mine||!draw)}
   <div class="trash"><div class="pile">${s.pile.map((c,i)=>paper(s,c,{action:mine&&draw&&i>lock?'take'+i:'',css:i<=lock?'locked':s.offer?.card===c&&!picks.length?'readyCard':''})).join('')}</div><b>Sampah · ${s.pile.length}</b></div>
  </div>
  <div class="turnInfo">
   ${p.set?`<div class="myCeki" role="status" aria-label="Kamu sudah Ceki">${avatar(p.avatar)}<span class="cekiBadge">CEKI!</span></div>`: ''}
   <div class="status" aria-live="polite"><b>${mine?'<span class="yourTurn">Giliranmu</span>':''}${status}</b><small>${esc(hint&&mine?hint:s.note)}</small></div>
   <div class="myPoints" aria-label="Ringkasan poin kartumu"><span>Kartumu</span>${myPlus?`<b class="ptPlus">+${myPlus}</b><span>·</span>`:''}<b class="ptMinus">−${myMinus}</b></div>
   ${emotes[s.me]?`<span class="myEmote">${esc(emotes[s.me])}</span>`:''}
  </div>
  <div class="myGroups" data-seat="${s.me}">${myGroups}</div>
  <div class="handRail">
   <button class="railArrow" data-scroll="-1" aria-label="Kartu sebelumnya"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
   <div class="hand" aria-label="Kartu di tangan">${hand.map((c,i)=>paper(s,c,{action:'pick'+c,selected:picks.includes(c),enabled:canPick,css:picks.includes(c)?'chosen':c===s.drawn?'fresh':'',tilt:i-(hand.length-1)/2})).join('')}</div>
   <button class="railArrow" data-scroll="1" aria-label="Kartu berikutnya"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
  </div>
  <div class="actions">
   <button data-a="sort" aria-label="Urutkan kartu" title="Urutkan kartu">${icon('sort')}<span>Urutkan</span></button>
   ${closing?btn('close','Tutup '+label(s.closeCard),'primary'):btn('manual',icon('lay')+'Turunkan','',!early&&(!can||picks.length<3||blocked))}
   ${manualBot?btn('stepBot','Lanjut','primary'):announce&&mine?btn('ceki','Ceki!','callCeki'):btn('discard',icon('discard')+(over?'Buang (Ngebom)':'Buang'),'primary',!can||selected==null)}
  </div></div>`
}





export function captureRecap(s,esc){
 const {hand,cover,from}=s.catchReveal
 const winner=s.players[s.winner],caught=s.winningCard
 const row=cards=>'<div class="proofRow">'+cards+'</div>'
 const group=g=>row(g.ids.map((c,i)=>paper(s,c,{face:g.faces[i],css:c===caught?'incoming':hand.includes(c)?'':'prior'})).join(''))
 const groups=winner.groups.filter(g=>g.ids.some(c=>c===caught||hand.includes(c)))
 const previous=winner.groups.filter(g=>!groups.includes(g))
 const wild=groups.flatMap(g=>g.ids.flatMap((c,i)=>rank(c)===s.j?[label(c)+' jadi '+label(g.faces[i])]:[]))
 return '<div class="proof" style="--count:'+hand.length+'">'+
  '<div class="beforeCatch"><div><b>Tangan '+esc(winner.name)+'</b>'+row(hand.map(c=>paper(s,c)).join(''))+'</div>'+
  '<strong>+</strong><div><b>Dari '+esc(s.players[from].name)+'</b>'+row(paper(s,caught,{css:'incoming'}))+'</div></div>'+
  '<div class="afterCatch"><b>Kombinasi saat tutup</b><div class="proofGroups">'+groups.map(group).join('')+'</div>'+
  (wild.length?'<div class="wildKey">Joker · '+wild.join(' · ')+'</div>':'')+'</div>'+
  '<div class="coverLine">Penutup '+paper(s,cover)+'<strong>+'+winner.bonus+' poin</strong></div>'+
  (previous.length?'<div class="priorSummary">Sudah turun · '+previous.map(g=>meldLabel(g,s.j)).join(' / ')+'</div>':'')+'</div>'
}

export function standings(s,esc,avatar,online){
 const ranked=s.players.map((p,i)=>({p,i})).sort((a,b)=>b.p.score-a.p.score)
 const rows=ranked.map(({p,i})=>{
  const place=1+ranked.filter(r=>r.p.score>p.score).length
  const laid=p.groups.reduce((n,g)=>n+g.faces.reduce((a,c)=>a+value(c),0),0)
  return '<tr class="'+(i===s.me?'self':'')+'"><td>'+place+'</td><th scope="row"><div>'+avatar(p.avatar)+'<span>'+esc(p.name)+(i===s.me?'<em>Kamu</em>':'')+'</span></div></th><td>'+laid+'</td><td>'+(p.fine?'−'+p.fine:'–')+'</td><td>'+p.score+'</td></tr>'
 }).join('')
 return '<div class="standings"><div class="roundInfo">Ronde '+s.round+' · Target 500 poin</div><table aria-label="Klasemen pertandingan"><thead><tr><th>#</th><th>Pemain</th><th>Turun</th><th>Denda</th><th>Skor</th></tr></thead><tbody>'+rows+'</tbody></table><p>Skor diperbarui setelah ronde selesai.</p>'+(online?'<b>Waktu berjalan · <time id="scoreClock"></time></b>':'')+'</div>'
}

export function roundCards(s,i,esc){
 const p=s.players[i],won=s.winner===i&&s.winningCard!=null
 if(!p||s.phase!=='end')return ''
 const cover=s.revealedCover??s.catchReveal?.cover??s.myCover
 const base=p.groups.find(g=>g.run)
 const groups=p.groups.slice().sort((a,b)=>Number(b===base)-Number(a===base))
 const rows=groups.map(g=>{
  const name=g===base?'Seri dasar':g.run?'Seri':g.ids.length===4?'Kembar empat':'Tris'
  const points=g.faces.reduce((a,c)=>a+value(c),0)
  const cards=g.ids.map((c,i)=>paper(s,c,{face:g.faces[i],css:won&&c===s.winningCard?'incoming':''})).join('')
  const wild=g.ids.findIndex(c=>rank(c)===s.j)
  return '<div class="meldRow"><b>'+name+'</b><div class="meldCards" style="--n:'+g.ids.length+'">'+cards+'</div><strong>'+(base?'+':'−')+points+'</strong>'+
   (wild<0?'':'<small>Joker '+label(g.ids[wild])+' jadi '+label(g.faces[wild])+'</small>')+'</div>'
 }).join('')
 const from=s.catchReveal?'dari '+esc(s.players[s.catchReveal.from].name):'dari dek'
 const bonus=!won||cover==null?'':'<div class="coverLine bonusLine">Penutup '+paper(s,cover)+'<b>'+label(cover)+'</b><strong>+'+p.bonus+' poin</strong></div>'
 const leftover=p.hand.map(c=>'<div class="lossCard">'+paper(s,c)+'<b>−'+leftoverValue(c,s.j)+'</b></div>').join('')
 const reason=!base&&rows?'<div class="lostGroup">Tanpa Seri, nilai kembar ikut dikurangi.</div>':''
 const penalty=p.fine?'<div class="penalty">'+(p.caught?'Tertangkap · ':'')+'Denda −'+p.fine+'</div>':''
 const sum=p.plus+(p.bonus?' + '+p.bonus:'')+' − '+p.minus+(p.fine?' − '+p.fine:'')+' = '+(p.delta>0?'+':'')+p.delta
 const proof=won&&s.catchReveal?'<details class="catchDetails"><summary>Lihat tangan sebelum tangkapan</summary>'+captureRecap(s,esc)+'</details>':''
 return '<div class="winSheet"><h3>Kartu '+esc(p.name)+'</h3>'+
  (won?'<div class="decider">Kartu penentu <b>'+label(s.winningCard)+'</b> '+from+'</div>':'')+
  (rows||'<div class="emptyMeld">Belum ada kartu turun</div>')+reason+bonus+
  (leftover?'<div class="remaining"><b>Sisa tangan · '+p.hand.length+' kartu</b><div>'+leftover+'</div></div>':'<div class="emptyMeld">Tidak ada kartu tersisa</div>')+
  penalty+'<div class="roundMath">Poin ronde &nbsp; '+sum+'</div></div>'+proof
}

export function spectatorHTML({s,avatar,esc,btn}){
 const seats=s.players.map((q,i)=>{
  const count=Array.isArray(q.hand)?q.hand.length:q.hand
  const handBacks=Array.from({length:Math.min(7,count)},(_,k)=>'<i style="--angle:'+((k-(Math.min(7,count)-1)/2)*9)+'deg"></i>').join('')
  return `<div class="seat ${i===s.turn?'active':''}" data-seat="${i}">
   ${q.set?'<span class="cekiBadge">CEKI!</span>':''}
   <div class="fan">${handBacks}</div>
   ${avatar(q.avatar)}${q.outfit?'<i class="collar suit'+q.outfit+'"></i>':''}<b>${esc(q.name)}</b>
   <small>${q.bust?'Ngebom':count+' kartu'} <span>· ${q.score}</span></small>
  </div>`
 }).join('')
 const groups=s.players.map((q,i)=>q.groups.length?'<article data-seat="'+i+'"><b>'+esc(q.name)+'</b>'+q.groups.map(g=>'<div>'+g.ids.map((c,k)=>paper(s,c,{face:g.faces[k]})).join('')+'</div>').join('')+'</article>':'').join('')
 const turn=s.players[s.turn]
 return `<div class="table ceki">
  <div class="felt"></div>${cafe}
  <nav>
   <button class="icon" data-a="unwatch" aria-label="Kembali ke rumah">${icon('exit')}</button>
   <div class="round">Nonton · Ronde ${s.round}</div>
   <div class="joker">Joker <b>${label(s.j-1).slice(0,-1)}</b></div>
  </nav>
  <div class="rivals">${seats}</div>
  <div class="groups">${groups||stamp}</div>
  <div class="middle">
   <div class="deck"><b>${s.deck?'Dek · '+s.deck:'Dek habis'}</b></div>
   <div class="trash"><div class="pile">${s.pile.map(c=>paper(s,c,{css:rank(c)===s.j?'locked':''})).join('')}</div><b>Sampah · ${s.pile.length}</b></div>
  </div>
  <div class="turnInfo">
   <div class="status" aria-live="polite"><b>Giliran ${esc(turn?.name||'-')}</b><small>${esc(s.note||'')}</small></div>
  </div>
  <div class="actions">${btn('unwatch','Kembali ke rumah','primary')}</div>
 </div>`
}

export function roundTable(s,esc){
 const rows=s.players.map((q,i)=>{
  const current=s.winner===i
  const note=q.caught?'Tertangkap':q.bust?'Ngebom':current?'Menang':''
  return '<tr><td><button class="inspectSeat" data-a="inspect'+i+'" aria-controls="roundCards" aria-expanded="'+current+'"><svg width="10" height="10" viewBox="0 0 10 10"><path d="M3 1l4 4-4 4" fill="none" stroke="currentColor" stroke-width="2"/></svg><span>'+esc(q.name)+(note?'<small>'+note+'</small>':'')+'</span></button></td><td>'+q.plus+'</td><td>'+(q.bonus||0)+'</td><td>'+(q.minus?'−'+q.minus:'0')+'</td><td>'+(q.fine?'−'+q.fine:'0')+'</td><td>'+q.delta+'</td><th>'+q.score+'</th></tr>'
 }).join('')
 return '<table class="roundTable"><thead><tr><th>Pemain</th><th>Turun</th><th>Bonus</th><th>Sisa</th><th>Denda</th><th>Δ</th><th>Total</th></tr></thead><tbody>'+rows+'</tbody></table><div id="roundCards" aria-live="polite">'+roundCards(s,s.winner,esc)+'</div>'
}
