function roundSticker(label){
 const art=label==='Tertangkap'
  ? '<path fill="#ee7356" d="M2 12l4-5 3 5 4-5 3 5 5-5-2 10H5Z"/><path d="M3 18h18" stroke-width="3"/><path d="M8 2l2 3m5-3-2 3" stroke="#da502f"/>'
  :label==='Ngebom'
  ? '<path d="M12 10q-1-8 6-6" fill="none"/><circle cx="10" cy="14" r="8" fill="#41405c"/><path d="M5 13q1-3 4-3" stroke="white"/><path d="M19 1v6m-3-3h6" stroke="#f96a21"/>'
  : '<path fill="#ffbd27" d="M4 19 2 6l6 5 4-8 4 8 6-5-2 13Z"/><path d="M5 16h14"/><circle cx="12" cy="12" r="2" fill="#e74b41"/>'
 return '<svg class="roundSticker" role="img" aria-label="'+label+'" viewBox="0 0 24 24" width="22" height="22" stroke="#502d26" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><title>'+label+'</title>'+art+'</svg>'
}
const emoteArt=(text,esc)=>text==='[Oyen]'?'<img src="/icon-512.png" alt="Stiker Oyen" style="width:34px;height:34px;vertical-align:middle">':esc(text)
import {DEFAULT_RULES,rulesSummary,leftoverValue,value,label,rank,suit,meld,plan,wouldBust,meldLabel} from './game.js'

const icons={
  close:'M4 3h12v17H4zM8 11l3 3 10-10',
  ceki:'M4 17q3-3 3-8a5 5 0 0 1 10 0q0 5 3 8zM10 20q2 2 4 0M2 8l1-3m18 0 1 3',
  chat:'M3 12V4l5 3q4-2 8 0l5-3v8q0 6-9 6l-5 3v-4q-4-1-4-5M8 12h.1m4 0h.1m4 0h.1',
  discard:'M12 3l10 3-4 14-10-3zM3 8h4m-6 4h5m-3 4h1m11-8 1 3-2 2-1-3z',
  lay:'M2 5h6v9H2zm7 0h6v9H9zm7 0h6v9h-6zM3 18v2h18v-2',
  sort:'M2 12V6h6v6m1 0V4h6v8m1 0V2h6v10M3 16q8 7 17 0m-5-1 5 1-1 5',
  exit:'M2 11l6-6h13v12H8zM12 3v2m0 12v5m-2-11h7',
  help:'M3 10V3l5 3q4-1.5 8 0l5-3v7c3 15-21 15-18 0zM9.5 11a2.55 2.55 0 1 1 4 2q-1.5.8-1.5 2M12 18h.01',
  trophy:'M6 3h12v5c0 8-12 8-12 0zM6 5H2q0 7 5 6m11-6h4q0 7-5 6m-5 3v6m-4 1h8',
  lock:'M5 11h14v10H5zM8 11V7a4 4 0 1 1 8 0v4m-4 4v2',
}
const icon=id=>'<svg aria-hidden="true" class="ti" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[id]+'"/></svg>'
export function paper(s,c,{action='',css='',selected=false,enabled=true,face,tilt=0,preview=false}={}){
 const shown=face??c,title=label(shown),w=rank(c)===s.j
 const print='<i class="cardPrint" style="background-position:'+(rank(shown)-1)*100/12+'% '+suit(shown)*100/3+'%"></i>'
 const badge=w?(face!=null?'<small>'+label(c)+'</small>':'<small class="jokerTag">Joker</small>'):''
 const attrs='class="card '+([1,2].includes(suit(shown))?'red ':'')+css+(w?' wild':'')+'" aria-label="'+title+(w?' Joker '+label(c):'')+'" data-id="'+c+'"'
 if(preview)return '<span role="img" '+attrs+'>'+print+badge+'</span>'
 return '<button '+attrs+' data-a="'+action+'" data-card="'+c+'" style="--slope:'+tilt+'" '+(!action?'disabled':action.startsWith('pick')?'aria-pressed="'+selected+'" aria-disabled="'+!enabled+'"':'')+'>'+print+badge+(css==='locked'?'<i class="key">'+icon('lock')+'</i>':'')+'</button>'
}
const pileEnd='<button type="button" class="pileEnd" aria-label="Ke kartu sampah terbaru" title="Ke kartu sampah terbaru"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m5 5 7 7-7 7M18 5v14"/></svg></button>'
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
function seatName(q,esc){
 const chars=Array.from(q.name)
 const short=chars.length>7?chars.slice(0,4).join('')+'…'+chars.slice(-2).join(''):q.name
 return '<b><span class="seatFull">'+esc(q.name)+'</span><span class="seatShort">'+esc(short)+'</span></b>'
}
const stamp='<div class="wovenMark" aria-hidden="true"></div>'

export function tableHTML({s,p,mine,manualBot=false,draw,turn,selected,picks,btn,avatar,back,esc,hand=p.hand,emotes=[],showPoints=false}){
 const r=s.rules||DEFAULT_RULES
 const lock=s.pile.findLastIndex(c=>rank(c)===s.j)
 const announce=s.phase==='ceki'&&(!mine||!!s.waits?.length)
 const can=mine&&s.phase==='discard'
 const canPick=mine&&(s.phase==='draw'||s.phase==='discard')
 const over=can&&s.took&&wouldBust(p.hand.length,r)
 const seats=s.players.map((q,i)=>{
   if(i===s.me)return ''
   const handBacks=Array.from({length:Math.min(7,q.hand)},(_,k)=>'<i style="--angle:'+((k-(Math.min(7,q.hand)-1)/2)*9)+'deg"></i>').join('')
   return `<div class="seat ${i===s.turn?'active':''}" data-seat="${i}" ${i===s.turn?'aria-current="true"':''}>
    ${q.set?'<span class="cekiBadge">CEKI!</span>':''}
    <div class="fan">${handBacks}</div>
    ${avatar(q.avatar)}${seatName(q,esc)}
    <small>${q.bust?'Ngebom':'<strong>'+q.hand+'</strong>'+'<span class="unit"> kartu</span>'} <span>(${q.score})</span></small>
    ${emotes[i]?`<span class="seatEmote">${emoteArt(emotes[i],esc)}</span>`:''}
   </div>`
 }).join('')
 const groupHTML=(q,i)=>q.groups.length?'<article style="grid-column:'+(i<s.me?i+1:i)+'" data-seat="'+i+'"><b>'+esc(q.name)+'</b>'+q.groups.map(g=>'<div>'+g.ids.map((c,k)=>paper(s,c,{face:g.faces[k]})).join('')+'</div>').join('')+'</article>':''
 const rivalGroups=s.players.map((q,i)=>i===s.me?'':groupHTML(q,i)).join('')
 const myGroups=groupHTML(p,s.me)
 const isBase=g=>!!g&&(g.run||(r.allowFourAcesOpen&&!g.run&&g.ids.length===4&&g.faces.every(c=>rank(c)===1)))
 const myHasBase=p.groups.some(isBase)
 const myOpened=r.allowTrisFirst?p.groups.length>0:myHasBase
 const canWild=r.allowJokerFirstRun||myOpened
 const opening=can&&!myOpened
 const preview=canPick&&picks.length>=3?meld(picks,s.j,canWild,s.decks):null
 const early=mine&&draw&&preview&&(r.allowTrisFirst||isBase(preview))&&picks.length<p.hand.length
 const blocked=opening&&picks.length>=3&&(!preview||(!r.allowTrisFirst&&!isBase(preview)))
 const waits=s.waits||[]
 const hint=waits.length?'Tunggu '+waits.map(w=>w.card+(w.catchable?'':'*')).join(', ')+(waits.some(w=>!w.catchable)?'  (* dek saja)':''):''
 const closing=can&&s.closeCard!=null&&!(preview&&(myOpened||r.allowTrisFirst||isBase(preview))&&p.hand.length-picks.length>=2)
 const proj=plan({...p,decks:s.decks},s.j,[],false,false,null,1,r)||p
 const projHasBase=proj.groups.some(isBase)
 const projLaid=proj.groups.reduce((n,g)=>n+g.faces.reduce((a,c)=>a+value(c,r),0),0)
 const myPlus=(!r.noRunForfeit||projHasBase)?projLaid:0
 const myMinus=(projLaid-myPlus)+proj.hand.reduce((n,c)=>n+leftoverValue(c,s.j,r),0)
 const openTip=r.allowTrisFirst?(r.allowJokerFirstRun?'Boleh buka Seri atau Tris (Joker bebas)':'Boleh buka Seri atau Tris tanpa Joker'):r.allowFourAcesOpen?(r.allowJokerFirstRun?'Seri (boleh Joker) atau 4 As dulu':'Seri tanpa Joker atau 4 As dulu'):(r.allowJokerFirstRun?'Seri dulu (boleh pakai Joker)':'Seri dulu: 3 kartu berurutan sekembang, tanpa Joker')
 const status=closing?'Siap tutup dengan '+label(s.closeCard):blocked?(r.allowTrisFirst?'Kombinasi belum sah':openTip):opening&&!picks.length&&!over?openTip:announce?(mine?'Tekan Ceki untuk umumkan Set':'Menunggu '+esc(turn.name)):mine?draw?(picks.length?(picks.length<=3?picks.map(label).join(' '):picks.length+' kartu')+' (ketuk sampah)':'Ambil dek atau pilih bekal'):picks.length>1?picks.length+' kartu dipilih':over?(selected!=null?'Buang '+label(selected)+' akan Ngebom (ronde berakhir)':'Setelah buang tersisa '+(p.hand.length-1)+', turunkan lagi agar tidak Ngebom'):s.took&&r.allowBust&&p.hand.length===r.maxHand+1?(r.maxHand+1)+' kartu (buang satu aman, tersisa '+r.maxHand+')':selected!=null?'Buang '+label(selected)+'?':'Geser ke sampah atau pilih kartu':'Giliran '+esc(turn.name)
 return `<div style="--seats:${s.players.length-1}" class="table ceki playing ${mine?'my-turn':''}">
  <div class="felt"></div>${cafe}
  <nav>
   <button class="icon" data-a="exit" aria-label="Keluar">${icon('exit')}</button>
   <button class="score" data-a="scores" aria-label="${s.cupLimit?'Lihat bagan':'Lihat tabel skor'}" title="${s.cupLimit?'Bagan':'Tabel skor'}">${icon('trophy')}<b>${s.cupLimit?'Bagan':p.score+'<small> / '+r.targetScore+'</small>'}</b><svg width="11" height="7" viewBox="0 0 11 7" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 1l4.5 4L10 1"/></svg></button>
   <div class="round">Ronde ${s.round}${s.cupLimit?"/"+s.cupLimit:""} <time id="turnClock"></time></div>
   <div class="joker">Joker <b><span>${label(s.j-1).slice(0,-1)}</span></b></div>
   <div class="navRight">
    <button class="icon" data-a="emoteMenu" aria-label="Sapa cepat" title="Sapa cepat">${icon('chat')}</button>
    <button class="icon" data-a="help" aria-label="Cara main">${icon('help')}</button>
   </div>
  </nav>
  <div class="rivals ${s.players.length>5?'many':''}">${seats}</div>
  <div class="groups">${rivalGroups||stamp}</div>
  <button class="openMelds" data-a="melds">${icon("lay")} Turunan ${s.players.reduce((n,q)=>n+q.groups.length,0)} ›</button>
  <div class="middle">
   ${btn('draw',back()+'<b>'+(s.deck?'Dek '+s.deck:'Dek habis')+'</b>','deck',!mine||!draw)}
   <div class="trash"><div class="pile">${s.pile.map((c,i)=>paper(s,c,{action:mine&&draw&&i>lock?'take'+i:'',css:i<=lock?'locked':s.offer?.card===c&&!picks.length?'readyCard':''})).join('')}</div>${pileEnd}<b>Sampah ${s.pile.length}</b></div>
  </div>
  <div class="turnInfo">
   <div class="status" aria-live="polite"><b>${mine?'<span class="yourTurn">Giliranmu</span>':''}${status}</b><small class="${hint&&mine?"waitHint":"note"}">${esc(over&&!status.includes('Ngebom')?'Buang akan Ngebom':hint&&mine?hint:s.note)}</small></div>
  </div>
  <div class="selfHud${showPoints?' open':''}">
   <div class="myPoints" aria-live="polite" aria-label="Perkiraan poin bila kombinasi diturunkan"><span>Estimasi</span><b class="ptPlus">+${myPlus}</b><span>/</span><b class="ptMinus">−${myMinus}</b></div>
   <button type="button" data-a="togglePoints" aria-expanded="${showPoints}" class="myAvatar${p.set?' myCeki':''}${mine?' active':''}" aria-label="${p.set?'Kamu sudah Ceki, lihat estimasi poin':'Profil '+esc(p.name)+', lihat estimasi poin'}" title="${esc(p.name)}">${avatar(p.avatar)}<span class="handCount" role="status" aria-label="${p.hand.length} kartu di tangan" title="${p.hand.length} kartu di tangan">${p.hand.length}</span>${p.set?'<span class="cekiBadge">CEKI!</span>':''}${emotes[s.me]?`<span class="myEmote" role="status">${emoteArt(emotes[s.me],esc)}</span>`:''}</button>
  </div>
  <div class="myGroups" data-seat="${s.me}">${myGroups}</div>
  <div class="handRail">
   <button class="railArrow" data-scroll="-1" aria-label="Kartu sebelumnya"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
   <div class="hand" aria-label="Kartu di tangan">${hand.map((c,i)=>paper(s,c,{action:'pick'+c,selected:picks.includes(c),enabled:canPick,css:picks.includes(c)?'chosen':c===s.drawn?'fresh':'',tilt:i-(hand.length-1)/2})).join('')}</div>
   <button class="railArrow" data-scroll="1" aria-label="Kartu berikutnya"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
  </div>
  <div class="actions">
   <button data-a="sort" aria-label="Urutkan kartu" title="Urutkan kartu">${icon('sort')}<span>Urutkan</span></button>
   ${closing?btn('close',icon('close')+'Tutup '+label(s.closeCard),'primary'):btn('manual',icon('lay')+'Turunkan','',!early&&(!can||picks.length<3||blocked))}
   ${manualBot?btn('stepBot','Lanjut','primary'):announce&&mine?btn('ceki',icon('ceki')+'Ceki!','callCeki'):btn('discard',icon('discard')+'Buang','primary',!can||selected==null)}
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
  (wild.length?'<div class="wildKey">Joker: '+wild.join(', ')+'</div>':'')+'</div>'+
  '<div class="coverLine">Penutup '+paper(s,cover)+'<strong>+'+winner.bonus+' poin</strong></div>'+
  (previous.length?'<div class="priorSummary">Sudah turun: '+previous.map(g=>meldLabel(g,s.j)).join(' / ')+'</div>':'')+'</div>'
}

export function cardPreview(s,ids,faces){
 return '<span class="cardPreview">'+ids.map((c,i)=>paper(s,c,{face:faces?.[i],preview:true})).join('')+'</span>'
}

export function tableDetails(s,esc,avatar){
 return '<div class="tableDetails">'+s.players.map((q,i)=>
  '<section>'+avatar(q.avatar)+'<div><strong>'+esc(q.name)+(i===s.me?' (kamu)':'')+'</strong> ('+(Array.isArray(q.hand)?q.hand.length:q.hand)+' kartu)'+
  (q.groups.length?q.groups.map(g=>cardPreview(s,g.ids,g.faces)).join(''):'<p>Belum turun</p>')+'</div></section>').join('')+'</div>'
}

export function standings(s,esc,avatar,online){
 const r=s.rules||DEFAULT_RULES
 const ranked=s.players.map((p,i)=>({p,i})).sort((a,b)=>b.p.score-a.p.score)
 const rows=ranked.map(({p,i})=>{
  const place=1+ranked.filter(x=>x.p.score>p.score).length
  const total=p.groups.reduce((n,g)=>n+g.faces.reduce((a,c)=>a+value(c,r),0),0)
  const laid=r.noRunForfeit&&!p.groups.some(g=>g.run||r.allowFourAcesOpen&&g.ids.length===4&&g.faces.every(c=>rank(c)===1))?-total:total
  return '<tr class="'+(i===s.me?'self':'')+'"><td>'+place+'</td><th scope="row"><div>'+avatar(p.avatar)+'<span>'+esc(p.name)+(i===s.me?'<em>Kamu</em>':'')+'</span></div></th><td>'+laid+'</td><td>'+(p.fine?'−'+p.fine:'–')+'</td><td>'+p.score+'</td></tr>'
 }).join('')
 return '<div class="standings"><div class="roundInfo">Ronde '+s.round+', '+s.decks+' dek, '+s.players.length+' pemain</div><small style="display:block;margin:-4px 0 8px;opacity:.8">'+rulesSummary(r)+'</small><table aria-label="Klasemen pertandingan"><thead><tr><th>#</th><th>Pemain</th><th>Turun</th><th>Denda</th><th>Skor</th></tr></thead><tbody>'+rows+'</tbody></table>'+(online?'<b>Waktu berjalan: <time id="scoreClock"></time></b>':'')+'</div>'
}

export function roundCards(s,i,esc){
 const r=s.rules||DEFAULT_RULES
 const p=s.players[i],won=s.winner===i&&s.winningCard!=null
 if(!p||s.phase!=='end')return ''
 const cover=s.revealedCover??s.catchReveal?.cover??s.myCover
 const isBase=g=>!!g&&(g.run||(r.allowFourAcesOpen&&!g.run&&g.ids.length===4&&g.faces.every(c=>rank(c)===1)))
 const base=p.groups.find(isBase)
 const keepPlus=!r.noRunForfeit||!!base
 const groups=p.groups.slice().sort((a,b)=>Number(b===base)-Number(a===base))
 const rows=groups.map(g=>{
  const name=g===base?(g.run?'Seri dasar':'4 As pembuka'):g.run?'Seri':g.ids.length===4?'Kembar empat':'Tris'
  const points=g.faces.reduce((a,c)=>a+value(c,r),0)
  const cards=g.ids.map((c,i)=>paper(s,c,{face:g.faces[i],css:won&&c===s.winningCard?'incoming':''})).join('')
  const wild=g.ids.findIndex(c=>rank(c)===s.j)
  return '<div class="meldRow"><b>'+name+'</b><div class="meldCards" style="--n:'+g.ids.length+'">'+cards+'</div><strong>'+(keepPlus?'+':'−')+points+'</strong>'+
   (wild<0?'':'<small>Joker '+label(g.ids[wild])+' jadi '+label(g.faces[wild])+'</small>')+'</div>'
 }).join('')
 const from=s.catchReveal?'dari '+esc(s.players[s.catchReveal.from].name):'dari dek'
 const bonus=!won||cover==null?'':'<div class="coverLine bonusLine">Penutup '+paper(s,cover)+'<b>'+label(cover)+'</b><strong>+'+p.bonus+' poin</strong></div>'
 const leftover=p.hand.map(c=>'<div class="lossCard">'+paper(s,c)+'<b>−'+leftoverValue(c,s.j,r)+'</b></div>').join('')
 const reason=!keepPlus&&rows?'<div class="lostGroup">Tanpa Seri, nilai kembar ikut dikurangi.</div>':''
 const penalty=p.fine?'<div class="penalty">'+(p.caught?roundSticker('Tertangkap'):'')+'Denda −'+p.fine+'</div>':''
 const sum=p.plus+(p.bonus?' + '+p.bonus:'')+' − '+p.minus+(p.fine?' − '+p.fine:'')+' = '+(p.delta>0?'+':'')+p.delta
 const proof=won&&s.catchReveal?'<details class="catchDetails"><summary>Lihat tangan sebelum tangkapan</summary>'+captureRecap(s,esc)+'</details>':''
 return '<div class="winSheet"><h3>Kartu '+esc(p.name)+'</h3>'+
  (won?'<div class="decider">Kartu penentu <b>'+label(s.winningCard)+'</b> '+from+'</div>':'')+
  (rows||'<div class="emptyMeld">Belum ada kartu turun</div>')+reason+bonus+
  (leftover?'<div class="remaining"><b>Sisa tangan ('+p.hand.length+' kartu)</b><div>'+leftover+'</div></div>':'<div class="emptyMeld">Tidak ada kartu tersisa</div>')+
  penalty+'<div class="roundMath">Poin ronde &nbsp; '+sum+'</div></div>'+proof
}

export function spectatorHTML({s,avatar,esc,btn}){
 const lock=s.pile.findLastIndex(c=>rank(c)===s.j)
 const seats=s.players.map((q,i)=>{
  const count=Array.isArray(q.hand)?q.hand.length:q.hand
  const handBacks=Array.from({length:Math.min(7,count)},(_,k)=>'<i style="--angle:'+((k-(Math.min(7,count)-1)/2)*9)+'deg"></i>').join('')
  return `<div class="seat ${i===s.turn?'active':''}" data-seat="${i}">
   ${q.set?'<span class="cekiBadge">CEKI!</span>':''}
   <div class="fan">${handBacks}</div>
   ${avatar(q.avatar)}${seatName(q,esc)}
   <small>${q.bust?'Ngebom':count+' kartu'} <span>(${q.score})</span></small>
  </div>`
 }).join('')
 const groups=s.players.map((q,i)=>q.groups.length?'<article data-seat="'+i+'"><b>'+esc(q.name)+'</b>'+q.groups.map(g=>'<div>'+g.ids.map((c,k)=>paper(s,c,{face:g.faces[k]})).join('')+'</div>').join('')+'</article>':'').join('')
 const turn=s.players[s.turn]
 return `<div class="table ceki">
  <div class="felt"></div>${cafe}
  <nav>
   <button class="icon" data-a="unwatch" aria-label="Kembali ke rumah">${icon('exit')}</button>
   <div class="round">Nonton (Ronde ${s.round})</div>
   <div class="joker">Joker <b><span>${label(s.j-1).slice(0,-1)}</span></b></div>
  </nav>
  <div class="rivals ${s.players.length>5?'many':''}">${seats}</div>
  <div class="groups">${groups||stamp}</div>
  <div class="middle">
   <div class="deck"><b>${s.deck?'Dek '+s.deck:'Dek habis'}</b></div>
   <div class="trash"><div class="pile">${s.pile.map((c,i)=>paper(s,c,{css:i<=lock?'locked':''})).join('')}</div>${pileEnd}<b>Sampah ${s.pile.length}</b></div>
  </div>
  <div class="turnInfo">
   <div class="status" aria-live="polite"><b>Giliran ${esc(turn?.name||'-')}</b><small>${esc(s.note||'')}</small></div>
  </div>
  <div class="actions">${btn('unwatch','Kembali ke rumah','primary')}</div>
 </div>`
}

export function celebrateMatch(panel){
 if(!panel||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const layer=document.createElement('div')
 layer.setAttribute('aria-hidden','true')
 layer.style.cssText='position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:100'
 panel.append(layer)
 const colors=['#ffc33d','#ff7863','#47cfaf','#fff1ab','#86cfff']
 for(let i=0;i<48;i++){
  const bit=document.createElement('i'),side=i%2?1:-1
  bit.style.cssText='position:absolute;top:-16px;left:'+(50+side*(8+Math.random()*42))+'%;width:7px;height:13px;border-radius:2px;background:'+colors[i%5]
  layer.append(bit)
  bit.animate([{transform:'none'},{transform:'translate('+(-side*Math.random()*22)+'vw,60vh) rotateX(530deg) rotate(280deg)',opacity:1,offset:.65},{transform:'translate('+side*6+'vw,105vh) rotateX(870deg) rotate(490deg)',opacity:0}],{duration:1700+Math.random()*800,delay:Math.random()*550,fill:'both'})
 }
 setTimeout(()=>layer.remove(),3100)
}

export function matchResult(s,esc){
 if(s.champ==null)return '<h2>'+esc(s.note)+'</h2>'
 const target=(s.rules||DEFAULT_RULES).targetScore
 const describe=p=>esc(p.name)+' ('+p.score+')'
 const losers=s.players.filter(p=>p.score<=-target)
 const top=Math.max(...s.players.map(p=>p.score))
 const title=s.champ===-1
  ? 'Seri — '+s.players.filter(p=>p.score===top).map(describe).join(', ')
  : 'Menang — '+describe(s.players[s.champ])
 return '<div class="matchMedal">'+(s.champ===-1?'Hasil akhir':icon('trophy')+'Juara pertandingan')+'</div><h2>'+title+'</h2>'+(losers.length?'<p><b>Kalah</b> — '+losers.map(describe).join(', ')+'</p>':'')
}

export function roundTable(s,esc){
 const rows=s.players.map((q,i)=>{
  const current=s.winner===i
  const note=q.caught?'Tertangkap':q.bust?'Ngebom':current?'Menang ronde':''
  return '<tr><td><button class="inspectSeat" data-a="inspect'+i+'" aria-controls="roundCards" aria-expanded="'+current+'"><span>'+esc(q.name)+(note?roundSticker(note):'')+'</span><svg width="10" height="10" viewBox="0 0 10 10"><path d="M3 1l4 4-4 4" fill="none" stroke="currentColor" stroke-width="2"/></svg></button></td><td>'+q.plus+'</td><td>'+(q.bonus||0)+'</td><td>'+(q.minus?'−'+q.minus:'0')+'</td><td>'+(q.fine?'−'+q.fine:'0')+'</td><td>'+q.delta+'</td><th>'+q.score+'</th></tr>'
 }).join('')
 return '<table class="roundTable"><thead><tr><th>Pemain</th><th>Turun</th><th>Bonus</th><th>Sisa</th><th>Denda</th><th>Δ</th><th>Total</th></tr></thead><tbody>'+rows+'</tbody></table><div id="roundCards" aria-live="polite">'+roundCards(s,s.winner,esc)+'</div>'
}
