import {drawActor, portrait} from './actor.js'
import {FESTIVAL_COINS, TROPHIES, MEDALS, PINS, TITLES, FRAMES, SHELF_SLOTS} from './tournament-rewards.js'
import {FESTIVAL_STORY} from './festival.js'

export const cupLabel = id => ({final:'Final',hiburan:'Meja hiburan'})[id] || 'Semifinal '+id
export const ownTable = t => {
  const me = t.myId ?? 0
  return t.tables.findLast(x=>x.seats.includes(me)) || t.tables[0]
}
const clock = at => '<time data-cup-time="'+at+'"></time>'
const reason = {closes:'Lebih banyak tutup',deductions:'Pengurang lebih kecil',draw:'Menang undian'}

export function cupRewardPreview(mode, size) {
  if (mode === 'public') return size === 8 ? 'Juara mendapat 160 koin, piala dan motif Mahkota Jawara.' : 'Juara mendapat 90 koin, piala dan motif Arus Emas.'
  if (mode === 'public_mixed') return 'Koin per ronde. Juara mendapat piala kayu.'
  if (mode === 'private') return 'Koin per ronde dan foto bersama. Piala kayu untuk juara.'
  if (mode === 'festival') return 'Piala Kentongan dan motif Malam Kentongan untuk juara.'
  return 'Koin per ronde dan pin untuk juara.'
}

const svgTrophy = '<svg class="cupIco" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v5c0 7-12 7-12 0zM6 5H2q0 6 4 5m12-5h4q0 6-4 5m-6 3v6m-4 2h8"/></svg>'
const svgCard = '<svg class="cupIco" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12 8l3 4-3 4-3-4z"/></svg>'
const svgCoin = '<svg class="cupIco coin" aria-hidden="true" viewBox="0 0 24 24" fill="#ffca4f" stroke="#703920" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M9 10h6" stroke="#703920" stroke-linecap="round"/></svg>'

export function formatCupDate(ms) {
  if (!ms) return ''
  try {
    return new Intl.DateTimeFormat('id-ID', {day: 'numeric', month: 'short', year: 'numeric'}).format(new Date(ms))
  } catch {
    return new Date(ms).toISOString().slice(0, 10)
  }
}

export function trophyIcon(id, shiny = false) {
  const cls = 'trophyArt' + (shiny ? ' shiny' : '')
  if (id === 'ikan-emas') {
    return '<svg class="'+cls+'" aria-hidden="true" viewBox="0 0 48 48"><rect x="14" y="37" width="20" height="6" rx="2" fill="#8a4c28" stroke="#532f21" stroke-width="2"/><rect x="20" y="30" width="8" height="8" fill="#f3b844" stroke="#532f21" stroke-width="2"/><path d="M12 10h24l-4 20H16z" fill="#ffd05b" stroke="#532f21" stroke-width="2" stroke-linejoin="round"/><ellipse cx="25" cy="20" rx="6" ry="3.8" fill="#ff943d" stroke="#532f21" stroke-width="1.5"/><path d="M19 20l-4-3.5v7z" fill="#ff943d" stroke="#532f21" stroke-width="1.4" stroke-linejoin="round"/><circle cx="27.5" cy="19.2" r="1.2" fill="#532f21"/></svg>'
  }
  if (id === 'mahkota-jawara') {
    return '<svg class="'+cls+'" aria-hidden="true" viewBox="0 0 48 48"><rect x="13" y="37" width="22" height="6" rx="2" fill="#73391e" stroke="#532f21" stroke-width="2"/><rect x="20" y="30" width="8" height="8" fill="#e8a832" stroke="#532f21" stroke-width="2"/><path d="M12 20l-1-11 7 6 6-8 6 8 7-6-1 11z" fill="#ffd763" stroke="#532f21" stroke-width="2" stroke-linejoin="round"/><ellipse cx="24" cy="24" rx="11" ry="8.5" fill="#ffcf59" stroke="#532f21" stroke-width="2"/><circle cx="20" cy="23" r="1.5" fill="#532f21"/><circle cx="28" cy="23" r="1.5" fill="#532f21"/><path d="M22 26h4l-2 2.2z" fill="#532f21"/></svg>'
  }
  if (id === 'laga-sahabat') {
    return '<svg class="'+cls+'" aria-hidden="true" viewBox="0 0 48 48"><rect x="14" y="37" width="20" height="6" rx="2" fill="#6b3d24" stroke="#532f21" stroke-width="2"/><rect x="20.5" y="30" width="7" height="8" fill="#b07244" stroke="#532f21" stroke-width="2"/><path d="M13 11h22l-3.5 19h-15z" fill="#c98952" stroke="#532f21" stroke-width="2" stroke-linejoin="round"/><rect x="17" y="17" width="14" height="7" rx="1.5" fill="#fff1cc" stroke="#532f21" stroke-width="1.5"/></svg>'
  }
  return '<svg class="'+cls+'" aria-hidden="true" viewBox="0 0 48 48"><rect x="13" y="37" width="22" height="6" rx="2" fill="#3d3559" stroke="#532f21" stroke-width="2"/><ellipse cx="24" cy="34" rx="12" ry="5" fill="#ffcf60" stroke="#532f21" stroke-width="1.8"/><rect x="18" y="10" width="12" height="23" rx="5" fill="#d4954c" stroke="#532f21" stroke-width="2"/><path d="M24 15v13" stroke="#532f21" stroke-width="2.4" stroke-linecap="round"/><rect x="21" y="6" width="6" height="4" rx="1.5" fill="#8f542c" stroke="#532f21" stroke-width="1.6"/></svg>'
}

export function cupSetup(btn, activeCup = null, esc = s => String(s ?? '')) {
  const empty=(id,rounds)=>'<div class="cupCard '+(rounds===2?'semi':'')+'"><div class="cupHead">'+
    cupLabel(id)+'<small>'+rounds+' ronde</small></div><div class="cupSeats" aria-label="4 kursi kosong">'+
    '<span></span>'.repeat(4)+'</div></div>'
  const resume = activeCup
    ? '<div class="cupResumeBox"><b>'+esc(activeCup.name)+'</b><small>'+
      (activeCup.locked ? 'Turnamen sedang berlangsung' : 'Menunggu di lobi')+'</small>'+
      btn('cupResume','Kembali ke turnamen','primary wide')+'</div>'
    : ''
  return '<div class="stack">'+resume+
    '<div class="cupSectionLabel">Gabung cepat publik</div>'+
    '<div class="cupTwoCol">'+
    btn('cupQuick4','4 pemain','primary')+
    btn('cupQuick8','8 pemain','primary')+
    '</div>'+
    '<div class="cupSectionLabel">Buat ruang publik</div>'+
    '<div class="cupTwoCol">'+btn('cupPub4','4 pemain')+btn('cupPub8','8 pemain')+'</div>'+
    '<div class="cupSectionLabel">Undang teman</div>'+
    '<div class="cupTwoCol">'+btn('cupPriv4','4 pemain')+btn('cupPriv8','8 pemain')+'</div>'+
    '<div class="cupJoinRow"><input id="cupCodeIn" maxlength="6" aria-label="Kode turnamen" placeholder="Kode ruang" autocomplete="off">'+
    btn('cupJoinCode','Gabung')+'</div>'+
    '<div class="cupSectionLabel">Lawan bot</div>'+
    '<div class="cupTwoCol">'+btn('cup4','4 pemain')+btn('cup8','8 pemain')+'</div>'+
    '<small>4 pemain langsung final. 8 pemain mulai dari semifinal.</small>'+
    '<details class="cupPreview"><summary>Lihat bagan dan aturan seri</summary><p>4 pemain</p><div class="cupGrid">'+
    empty('final',3)+'</div><p>8 pemain</p><div class="cupGrid">'+empty('A',2)+empty('B',2)+
    '<div class="cupLink"></div>'+empty('final',3)+'</div><p>Dua teratas dari tiap meja masuk final. Jika skor seri, jumlah tutup lebih banyak unggul, lalu pengurang terkecil, lalu urutan undian.</p></details></div>'
}

export function cupUI(t, btn, esc, rewardState = null) {
  const me = t.myId ?? 0
  const mine = ownTable(t), final = t.tables.find(x=>x.id==='final')
  const semis = t.tables.filter(x=>x.id==='A'||x.id==='B')
  const name = id => id===me?'Kamu':esc(t.players[id]?.name || 'Pemain')
  const isBot = id => {
    const p = t.players[id]
    if (!p) return false
    if (p.role) return p.role === 'bot_fill' || p.role === 'bot_sub'
    return !!p.bot || (id !== me && t.mode === 'practice')
  }
  const face = id => portrait(t.players[id]?.avatar || 0)
  const person = id => face(id)+'<span class="cupName" title="'+esc(t.players[id]?.name || 'Pemain')+'">'+name(id)+'</span>'
  const bagan = btn('cupBracket','Lihat bagan')
  const results = btn('cupResults','Lihat hasil final','primary')
  const countdown = (text,x) => '<div class="cupTime">'+text+' '+clock(x.startsAt)+'</div>'
  function card(x, detail=false) {
    const semi = semis.includes(x)
    if(x.cancelled)return '<div class="cupCard"><div class="cupHead">Final dibatalkan</div></div>'
    const done = x.status==='complete'
    const status = done?'Selesai':x.round?'Ronde '+x.round+'/'+x.limit:x.limit+' ronde'
    if (x.hidden) {
      const hiddenRows = x.seats.map(id =>
        '<div class="cupRow'+(id===me?' self':'')+'"><b></b>'+person(id)+
        (isBot(id)?'<small>Bot</small>':'')+'<strong>-</strong></div>'
      ).join('')
      return '<div class="cupCard '+(semi?'semi':'')+'"><div class="cupHead">'+cupLabel(x.id)+'<small>'+status+'</small></div>'+hiddenRows+'<p class="cupSub">Skor tersedia setelah babak selesai.</p></div>'
    }
    const ranked = x.rounds?.length>0
    const rows = ranked?(x.standings||[]):x.seats.map(id=>({id}))
    const lines = rows.map(({id,score,rank,aheadBy})=>{
      const check = semi&&final?.seats.includes(id)?'✓ ':''
      const origin = x===final&&semis.length?(semis.find(s=>s.seats.includes(id))?.id||''):''
      const position = rank&&x.id==='hiburan'?rank+4:rank
      return '<div class="cupRow'+(id===me?' self':'')+'"><b>'+(position||'')+'</b>'+person(id)+
        (isBot(id)?'<small>Bot</small>':'')+(origin?'<small>Meja '+origin+'</small>':'')+
        '<strong>'+check+(score??'')+'</strong></div>'+
        (done&&reason[aheadBy]?'<div class="cupTie">'+name(id)+', '+reason[aheadBy]+'</div>':'')
    }).join('')
    const details = !detail||!x.rounds?.length||!x.tieOrder?'':'<details><summary>'+(ranked?'Rincian skor':'Urutan undian')+'</summary>'+
      x.rounds.map(r=>'<p>Ronde '+r.round+'</p>'+x.seats.map((id,i)=>{
        const {plus,bonus,minus,fine,delta}=r.results[i]
        return '<div class="cupSplit"><b>'+name(id)+'</b><span>'+plus+(bonus?' + '+bonus:'')+
          (minus?' − '+minus:'')+(fine?' − '+fine:'')+' = '+delta+'</span></div>'
      }).join('')).join('')+
      '<p>Skor seri? Yang lebih sering tutup unggul. Jika sama, pengurang terkecil menang.</p>Urutan undian jika masih seri<br>'+x.tieOrder.map(name).join(', ')+'</details>'
    return '<div class="cupCard '+(semi?'semi':'')+(x.seats.includes(me)?' own':'')+'"><div class="cupHead">'+cupLabel(x.id)+'<small>'+status+'</small></div>'+lines+details+'</div>'
  }
  function bracket() {
    return '<div class="cupGrid">'+semis.map(x=>card(x,true)).join('')+
      (semis.length?'<div class="cupLink"></div>':'')+
      (final?card(final,true):'<div class="cupCard"><div class="cupHead">Final <small>3 ronde</small></div><p>Dua teratas dari tiap meja</p></div>')+
      (mine?.id==='hiburan'?card(mine,true):'')+'</div>'
  }
  function podium() {
    const rows = final?.standings || []
    if (!rows.length) {
      return '<p class="cupSub">Turnamen ditutup tanpa podium karena peserta tidak mencukupi.</p>'
    }
    const blocks = [1,0,2].filter(i=>rows[i]).map(i=>{
      const {id,rank,score}=rows[i]
      return '<div class="cupWinner place'+rank+'"><canvas width="240" height="300" data-actor="'+id+'"></canvas><div><b>'+rank+'</b><strong>'+name(id)+'</strong>'+score+' poin</div></div>'
    }).join('')
    const fourth=rows[3]
    const notice = t.downgraded
      ? '<p class="cupNotice">Final dengan bot pengganti, tanpa hadiah eksklusif.</p>'
      : t.shortParticipation
        ? '<p class="cupNotice">Peserta final tidak mencukupi. Kamu menerima 30 koin partisipasi.</p>'
        : t.players?.[me]?.forfeited
          ? '<p class="cupNotice">Bot menggantikanmu. Kamu tidak mendapat peringkat.</p>'
          : ''
    const statusPill = rewardState
      ? '<div class="cupRewardBar'+(rewardState.pending?' pending':' done')+'">'+
        '<span class="cupCoinVal">'+svgCoin+'+'+rewardState.coins+' koin</span>'+
        '<span class="cupStatusPill">'+(rewardState.pending?'Hadiah sedang dikirim':'Hadiah sudah masuk')+'</span></div>'
      : ''
    return '<div class="cupPodium">'+blocks+'</div>'+(fourth?'<div class="cupFourth">4 '+person(fourth.id)+' '+fourth.score+' poin</div>':'')+notice+statusPill
  }
  function screen(showPodium) {
    const page = (title,body,actions='')=>'<div class="cupStage"><div class="cupPanel"><h2>'+title+'</h2>'+body+
      (actions?'<div class="cupActions">'+actions+'</div>':'')+'</div></div>'
    if(mine?.status==='break'){
      const last=mine.rounds.at(-1)
      const title = !last||last.winner==null?'Ronde '+mine.round+' selesai':name(last.winner)+' menang ronde '+mine.round
      return page(title,card(mine,true)+countdown('Ronde berikutnya dalam',mine),bagan)
    }
    if(mine?.id==='hiburan'&&mine.status==='complete'&&!showPodium){
      const myRank = mine.standings?.find(r=>r.id===me)?.rank
      return page(myRank?'Peringkat '+(myRank+4):'Meja hiburan selesai',card(mine,true),bagan+(t.myId!=null&&t.stage!=='complete'?btn('cupGoHome','Pulang'):results))
    }
    if(t.stage==='complete')
      return page(
        t.champion===me?'Kamu juara!':t.champion!=null?name(t.champion)+' juara!':'Turnamen selesai',
        podium(),
        bagan+btn('cupRewards','Lihat hadiah')+btn('cupAgain','Main lagi','primary')+btn('cupHome','Pulang')
      )
    if(mine?.status==='scheduled'&&t.tables.length<=2)
      return page('Bagan turnamen',bracket()+countdown('Mulai dalam',mine))
    if(!final){
      const other=semis.find(x=>x!==mine)
      return page('Menunggu meja '+(other?.id||'lain'),card(mine,true)+'<p>'+(other?cupLabel(other.id)+', ronde '+(other.round||1)+'/'+other.limit:'Menunggu meja lain selesai')+'</p>',bagan)
    }
    if(mine===final)
      return page('Kamu lolos ke final!',(t.downgraded?'<p>Final dengan bot pengganti, tanpa hadiah eksklusif.</p>':'')+card(final)+countdown('Final dalam',final),btn('cupBracket','Lihat hasil semifinal'))
    if(mine?.id==='hiburan')
      return page('Kamu ikut meja hiburan',card(mine)+countdown('Mulai dalam',mine),bagan)
    if(t.myId!=null){
      if(t.myHiburanChoice==='join')
        return page('Kamu ikut meja hiburan',card(mine)+countdown('Mulai dalam',final),bagan+btn('cupGoHome','Pulang'))
      const bonus=t.mode==='public'?'<p>Tambah 15 koin jika selesai 2 ronde.</p>':''
      return page('Belum lolos ke final',card(mine)+bonus,bagan+btn('cupGoHome','Pulang ('+clock(final.startsAt)+')')+btn('cupJoin','Ikut meja hiburan','primary'))
    }
    return page('Belum lolos ke final',card(mine)+countdown('Hasil final dalam',final),bagan+results+btn('cupJoin','Ikut meja hiburan'))
  }
  return {bracket,screen}
}

export function cupOnlineLobby(room, btn, esc) {
  const humans = room.seats.filter(s => s.role === 'human').length
  const bots = room.seats.filter(s => s.role !== 'human').length
  const seatsHtml = Array.from({length: room.size}, (_, i) => {
    const s = room.seats[i]
    if (!s) {
      return '<div class="cupSeatCard empty"><span class="cupEmptyCircle"></span><b>Kursi kosong</b><small>Menunggu</small></div>'
    }
    const tag = s.role !== 'human' ? 'Bot' : s.ready ? 'Siap' : s.isHost ? 'Tuan rumah' : 'Pemain'
    return '<div class="cupSeatCard'+(s.isMe?' self':'')+(s.ready?' ready':'')+'">'+
      portrait(s.avatar)+
      '<b>'+(s.isMe?'Kamu':esc(s.name))+'</b>'+
      '<small>'+tag+'</small></div>'
  }).join('')

  let statusBox = ''
  if (room.status === 'voting' && room.vote) {
    const propLabel = {
      shrink4: 'Ubah turnamen ke 4 pemain',
      add_bots: 'Isi kursi kosong dengan bot',
      practice: 'Lanjut sebagai latihan lawan bot'
    }[room.vote.type] || 'Usulan perubahan lobi'
    const voteActions = room.vote.myVote
      ? '<p class="cupSub">Pilihan kamu sudah dicatat. Menunggu peserta lain.</p>'
      : '<div class="cupActions">'+btn('cupVoteYes','Setuju','primary')+btn('cupVoteNo','Tidak')+'</div>'
    statusBox = '<div class="cupBannerBox"><b>'+propLabel+'</b>'+
      '<p class="cupSub">Semua harus setuju ('+room.vote.yesCount+'/'+room.vote.totalHumans+' setuju)</p>'+
      '<div class="cupTime">Sisa waktu '+clock(room.vote.deadline)+'</div>'+voteActions+'</div>'
  } else if (room.status === 'confirming' && room.confirm) {
    const readyActions = room.confirm.myReady
      ? '<p class="cupSub">Menunggu pemain lain</p>'
      : '<div class="cupActions">'+btn('cupReady','Saya Siap','primary')+btn('cupLeaveOnline','Keluar dari lobi')+'</div>'
    statusBox = '<div class="cupBannerBox highlight"><b>Siap main?</b>'+
      '<p class="cupSub">'+humans+' pemain'+(bots?', '+bots+' bot':'')+' ('+room.confirm.readyCount+'/'+room.confirm.totalSeats+' siap)</p>'+
      '<div class="cupTime">Batas konfirmasi '+clock(room.confirm.deadline)+'</div>'+readyActions+'</div>'
  } else if (room.status === 'locked') {
    const startsAt = room.match?.tables?.[0]?.startsAt || (room.now + 5000)
    statusBox = '<div class="cupBannerBox highlight"><b>Semua peserta siap</b>'+
      '<div class="cupTime">Meja dibuka dalam '+clock(startsAt)+'</div></div>'
  } else {
    const hostChoices = room.isHost && room.canPropose
      ? '<div class="cupHostChoices"><div class="cupActions">'+
        (room.size === 8 && humans <= 4 ? btn('cupProp:shrink4','Ubah ke 4 pemain') : '')+
        (humans>=2?btn('cupProp:add_bots','Isi dengan bot'):btn('cupProp:practice','Lawan bot sendiri'))+
        '</div></div>'
      : room.isHost && room.waitChoiceAt > room.now
        ? '<p class="cupSub">Pilihan lain dalam '+clock(room.waitChoiceAt)+'</p>'
        : '<p class="cupSub">Menunggu pemain ('+room.seats.length+'/'+room.size+' kursi terisi)</p>'
    statusBox = '<div class="cupBannerBox">'+hostChoices+'</div>'
  }

  const actions = room.readOnly
    ? '<div class="cupActions">'+btn('list','Kembali ke ruang publik','primary')+'</div>'
    : room.status === 'locked' || room.status === 'confirming'
      ? ''
      : '<div class="cupActions">'+
        btn('cupInviteFriends','Undang teman','primary')+
        (room.access === 'public' && room.status === 'open' ? btn('cupShareVillage','Bagikan ke kampung') : '')+
        btn('cupCopyLink','Salin tautan')+
        btn('cupRoam','Keliling kampung')+
        btn('cupLeaveOnline','Keluar dari lobi')+
        '</div>'

  return '<div class="cupStage"><div class="cupPanel">'+
    '<h2>'+esc(room.name)+'</h2>'+
    '<div class="cupLobbyMeta"><span>'+(room.access==='public'?'Publik':'Undang teman')+'</span><span>Kode <b>'+esc(room.code)+'</b></span><span>'+room.size+' pemain</span></div>'+
    '<p class="cupSub">'+esc(cupRewardPreview(room.mode, room.size))+'</p>'+
    '<div class="cupLobbySeats'+(room.size===8?' grid8':'')+'">'+seatsHtml+'</div>'+
    statusBox+actions+
    '</div></div>'
}

export function publicRoomsDialog({regular = [], tournaments = [], filter = 'all', btn, esc}) {
  const tabs = '<div class="menuTabs cupFilterTabs">'+
    btn('pubFilter:all','Semua',filter==='all'?'primary':'')+
    btn('pubFilter:regular','Biasa',filter==='regular'?'primary':'')+
    btn('pubFilter:cup','Turnamen',filter==='cup'?'primary':'')+
    '</div>'
  const rows = []
  if (filter === 'all' || filter === 'cup') {
    for (const r of tournaments) {
      const tag = r.botCount > 0 ? 'Turnamen campuran' : 'Turnamen'
      const extra = r.status === 'voting' ? ', sedang voting' : r.status === 'confirming' ? ', konfirmasi' : r.botCount > 0 ? ', '+r.botCount+' bot' : ''
      const seatInfo = r.count+'/'+r.size+' kursi'+extra
      const actBtn = r.canJoin
        ? btn('cupPubJoin:'+r.code,'Gabung','primary')
        : btn('cupInspect:'+r.code,'Lihat')
      rows.push('<div class="pubRoomRow cupPub">'+portrait(r.hostAvatar)+
        '<div class="pubRoomBody"><div class="pubRoomTop"><span class="pubTag cup">'+tag+'</span><b>'+esc(r.name)+'</b></div>'+
        '<small>'+seatInfo+'</small></div>'+actBtn+'</div>')
    }
  }
  if (filter === 'all' || filter === 'regular') {
    for (const r of regular) {
      const rem = Math.max(0, r.size - r.n)
      rows.push('<div class="pubRoomRow"><div class="pubRoomBody"><div class="pubRoomTop"><span class="pubTag">Biasa</span><b>Meja '+esc(r.name)+'</b></div>'+
        '<small>'+r.n+'/'+r.size+' kursi, sisa '+rem+'</small></div>'+btn('room'+r.code,'Gabung')+'</div>')
    }
  }
  const emptyText = filter === 'cup'
    ? 'Belum ada turnamen publik terbuka.'
    : filter === 'regular'
      ? 'Belum ada meja biasa terbuka.'
      : 'Belum ada ruang publik terbuka.'
  const body = rows.length ? '<div class="pubRoomList">'+rows.join('')+'</div>' : '<p class="cupEmpty">'+emptyText+'</p>'
  return tabs + body + '<div class="cupActions">'+
    btn('cupQuickMenu','Gabung cepat','primary')+
    btn('cupSetup','Buat turnamen')+
    btn('public','Buat meja biasa')+
    '</div>'
}

export function cupSuggestDialog(room, size, btn, esc) {
  return '<div class="cupSuggestBox">'+portrait(room.hostAvatar)+
    '<b>Sisa '+room.remaining+' kursi di '+esc(room.name)+'</b>'+
    '<small>'+room.count+'/'+room.size+' kursi terisi</small>'+
    '<p class="cupSub">'+esc(cupRewardPreview(room.mode, room.size))+'</p></div>'+
    '<div class="stack">'+
    btn('cupPubJoin:'+room.code,'Gabung ke '+esc(room.name),'primary wide')+
    btn('cupPubForce:'+size,'Tetap buat ruang','wide')+
    btn('cupSetup','Kembali','wide')+
    '</div>'
}

export function cupQuickDialog({size, room = null, alternatives = [], notice = '', btn, esc}) {
  const noteHtml = notice ? '<p class="cupNotice">'+esc(notice)+'</p>' : ''
  if (!room) {
    return noteHtml+
      '<p class="cupEmpty">Belum ada turnamen publik '+size+' pemain yang terbuka.</p>'+
      '<div class="stack">'+
      btn('cupPubForce:'+size,'Buat ruang publik '+size+' pemain','primary wide')+
      btn('list','Lihat ruang publik','wide')+
      '</div>'
  }
  const others = alternatives.filter(a => a.code !== room.code).slice(0, 3)
  const altHtml = others.length
    ? '<div class="cupSubSection"><b>Pilihan lain</b><div class="pubRoomList">'+
      others.map(r => '<div class="pubRoomRow cupPub">'+portrait(r.hostAvatar)+
        '<div class="pubRoomBody"><b>'+esc(r.name)+'</b><small>'+r.count+'/'+r.size+' kursi, sisa '+r.remaining+'</small></div>'+
        btn('cupPubJoin:'+r.code,'Gabung')+'</div>').join('')+'</div></div>'
    : ''
  return noteHtml+
    '<div class="cupSuggestBox">'+portrait(room.hostAvatar)+
    '<b>'+esc(room.name)+'</b>'+
    '<small>'+room.count+'/'+room.size+' kursi terisi, sisa '+room.remaining+'</small>'+
    '<p class="cupSub">'+esc(cupRewardPreview(room.mode, room.size))+'</p></div>'+
    '<div class="stack">'+
    btn('cupPubJoin:'+room.code,'Gabung ke '+esc(room.name),'primary wide')+
    btn('cupPubForce:'+size,'Buat ruang publik '+size+' pemain','wide')+
    '</div>'+altHtml
}

export function cupPromoBannerHtml(promo, esc) {
  return portrait(promo.hostAvatar)+
    '<div class="cupPromoText"><b>'+esc(promo.name)+'</b><small>Sisa '+promo.remaining+' dari '+promo.size+' kursi</small></div>'+
    '<div class="cupPromoBtns">'+
    '<button type="button" class="primary" data-a="cupPromoJoin:'+esc(promo.code)+'">Gabung</button>'+
    '<button type="button" data-a="cupPromoDismiss:'+esc(promo.id)+'">Tutup</button></div>'
}

export function cupConfirmModal(room, btn, esc, inVillage = true) {
  const humans = room.seats.filter(s => s.role === 'human').length
  const bots = room.seats.filter(s => s.role !== 'human').length
  const readyLabel = inVillage ? 'Siap dan kembali' : 'Saya Siap'
  return '<p class="cupSub"><b>'+esc(room.name)+'</b></p>'+
    '<p class="cupSub">'+humans+' pemain'+(bots?', '+bots+' bot':'')+' ('+room.confirm.readyCount+'/'+room.confirm.totalSeats+' siap)</p>'+
    '<p class="cupSub">'+esc(cupRewardPreview(room.mode, room.size))+'</p>'+
    '<div class="cupTime">Batas waktu '+clock(room.confirm.deadline)+'</div>'+
    (room.confirm.myReady
      ? '<p class="cupSub">Menunggu pemain lain</p>'
      : '<div class="cupActions">'+btn('cupReady',readyLabel,'primary')+btn('cupLeaveOnline','Keluar dari lobi')+'</div>')
}

export function cupLobbyRibbonHtml(room, esc) {
  const badge = room.status === 'confirming' ? 'Konfirmasi' : room.status === 'voting' ? 'Voting' : room.seats.length+'/'+room.size+' kursi'
  return '<span class="cupRibbonName">'+esc(room.name)+'</span>'+
    '<span class="cupRibbonPill">'+badge+'</span>'+
    '<button type="button" data-a="cupReturnLobby">Kembali</button>'
}

export function cupRewardsDialog(entry, pending, btn, esc) {
  if (!entry) return '<p>Hadiah belum tercatat.</p>'
  const destLabel = {shelf: 'Koleksi piala', cards: 'Galeri kartu', profile: 'Profil', album: 'Album kenangan'}
  const status = '<div class="cupRewardBar'+(pending?' pending':' done')+'">'+
    '<span class="cupCoinVal">'+svgCoin+'+'+entry.coins+' koin</span>'+
    '<span class="cupStatusPill">'+(pending?'Hadiah sedang dikirim':'Hadiah sudah masuk')+'</span></div>'
  const note = entry.coinNote ? '<p class="cupSub">'+esc(entry.coinNote)+'</p>' : ''
  const items = entry.rewards?.length
    ? '<div class="cupRewardList">'+entry.rewards.map(r =>
        '<div class="cupRewardRow"><b>'+esc(r.label)+'</b><small>'+(destLabel[r.dest]||'Koleksi')+'</small></div>'
      ).join('')+'</div>'
    : '<p class="cupSub">Koin masuk otomatis ke dompet.</p>'
  const dests = [...new Set((entry.rewards || []).map(r => r.dest))]
  const nav = []
  if (dests.includes('shelf')) nav.push(btn('cupGoShelf', 'Koleksi piala', '', pending))
  if (dests.includes('cards')) nav.push(btn('cupGoCards', 'Galeri kartu', '', pending))
  if (dests.includes('profile')) nav.push(btn('cupGoProfile', 'Profil', '', pending))
  if (dests.includes('album')) nav.push(btn('cupAlbum', 'Album kenangan', '', pending))
  return status + note + items + '<div class="cupActions">' + nav.join('') + btn('x', 'Lihat podium', 'primary') + '</div>'
}

export function cupHistoryList(history, btn, esc, error = '') {
  if (error) return '<p class="cupEmpty">'+esc(error)+'</p>'+btn('profile','Kembali ke profil','wide')
  if (!history?.length) return '<p class="cupEmpty">Belum ada turnamen</p>'+btn('profile','Kembali ke profil','wide')
  const rows = history.map(h => {
    const iconHtml = h.champion ? '<span class="cupHistIcon win">'+svgTrophy+'</span>' : '<span class="cupHistIcon">'+svgCard+'</span>'
    const meta = '<span class="cupHistMeta"><span>'+esc(formatCupDate(h.finishedAt))+'</span><span>'+esc(h.stageLabel || ('Peringkat '+(h.rank||'-')))+'</span></span>'
    return '<button type="button" class="cupHistRow" data-a="cupHist:'+esc(h.id)+'">'+
      iconHtml+
      '<span class="cupHistBody"><b>'+esc(h.name)+'</b>'+meta+'</span>'+
      '<strong class="cupHistCoin">+'+h.coins+' koin</strong></button>'
  }).join('')
  return '<div class="cupHistList">'+rows+'</div>'+btn('profile','Kembali ke profil','wide')
}

export function cupHistoryDetail(h, btn, esc) {
  if (!h) return '<p class="cupEmpty">Riwayat tidak ditemukan.</p>'+btn('cupHistory','Kembali ke riwayat','wide')
  const status = '<div class="cupRewardBar'+(h.confirmed?' done':' pending')+'">'+
    '<span class="cupCoinVal">'+svgCoin+'+'+h.coins+' koin</span>'+
    '<span class="cupStatusPill">'+(h.confirmed?'Hadiah sudah masuk':'Hadiah sedang dikirim')+'</span></div>'
  const finalCard = h.finalRows?.length
    ? '<div class="cupCard"><div class="cupHead">Final <small>'+esc(formatCupDate(h.finishedAt))+'</small></div>'+
      h.finalRows.map(r => '<div class="cupRow'+(r.self?' self':'')+'"><b>'+r.rank+'</b><span class="cupName">'+esc(r.name)+'</span><strong>'+r.score+'</strong></div>').join('')+
      '</div>'
    : ''
  const rewards = h.rewards?.length
    ? '<div class="cupRewardList">'+h.rewards.map(r => '<div class="cupRewardRow"><b>'+esc(r.label)+'</b></div>').join('')+'</div>'
    : ''
  const semiDetails = h.semiTables?.length
    ? '<details class="cupHistDetails"><summary>Rincian semifinal dan bagan</summary>'+
      h.semiTables.map(tb =>
        '<div class="cupCard"><div class="cupHead">'+esc(cupLabel(tb.id))+'</div>'+
        tb.rows.map(r => '<div class="cupRow'+(r.self?' self':'')+'"><b>'+r.rank+'</b><span class="cupName">'+esc(r.name)+'</span><strong>'+r.score+'</strong></div>').join('')+
        '</div>'
      ).join('')+
      '</details>'
    : ''
  const tieDetails = h.tieNotes?.length
    ? '<details class="cupHistDetails"><summary>Penentuan seri</summary><ul>'+
      h.tieNotes.map(n => '<li>'+esc(n)+'</li>').join('')+'</ul></details>'
    : ''
  return '<p class="cupSub">'+esc(h.stageLabel)+(h.coinNote?' ('+esc(h.coinNote)+')':'')+'</p>'+
    status + finalCard + rewards + semiDetails + tieDetails +
    '<div class="cupActions">'+btn('cupHistory','Kembali ke riwayat','primary wide')+'</div>'
}

export function trophyShelfDialog(ts, btn, esc, {readOnly = false, ownerName = '', guestDetails = null} = {}) {
  const shelf = ts?.shelf || [null, null, null]
  const trophies = guestDetails || ts?.trophies || {}
  const slotsHtml = '<div class="shelfGrid">'+SHELF_SLOTS.map((label, i) => {
    const id = shelf[i]
    const info = id ? trophies[id] : null
    const meta = id ? TROPHIES[id] : null
    const act = readOnly ? (id ? 'shelfGuest:'+id : '') : 'shelfSlot:'+i
    const body = meta
      ? trophyIcon(id, !!info?.shiny)+'<b>'+esc(meta.name)+'</b>'+(info?.shiny?'<small class="shinyTag">Berkilau</small>':'<small>'+label+'</small>')
      : '<span class="shelfEmpty">+</span><b>Kosong</b><small>'+label+'</small>'
    return '<button type="button" class="shelfSlot'+(meta?' filled':'')+'"'+(act?' data-a="'+act+'"':' disabled')+'>'+body+'</button>'
  }).join('')+'</div>'

  if (readOnly) {
    const hasAny = shelf.some(Boolean)
    return '<p class="cupSub">'+(hasAny?'Ketuk piala untuk melihat catatan juara.':'Rak piala '+esc(ownerName||'tuan rumah')+' masih kosong.')+'</p>'+slotsHtml
  }

  const ownedTrophies = Object.values(trophies)
  const trophyList = ownedTrophies.length
    ? ownedTrophies.map(info => {
        const meta = TROPHIES[info.id]
        if (!meta) return ''
        const slotIdx = shelf.indexOf(info.id)
        const where = slotIdx >= 0 ? 'Dipajang di slot '+SHELF_SLOTS[slotIdx] : 'Di koleksi'
        return '<div class="cupRewardRow"><span class="trophyMini">'+trophyIcon(info.id, !!info.shiny)+'</span><div class="cupRewardMeta"><b>'+esc(meta.name)+(info.shiny?' (Berkilau)':'')+'</b><small>'+info.wins+'× juara, skor terbaik '+info.bestScore+'</small></div><small>'+where+'</small></div>'
      }).join('')
    : '<p class="cupSub">Belum ada piala. Menangi turnamen untuk mengisi rak.</p>'

  const medals = (ts?.medals || []).map(id => MEDALS[id]?.name).filter(Boolean)
  const practicePins = (ts?.pins || []).filter(id => PINS[id]?.practice).map(id => PINS[id].name)
  const otherPins = (ts?.pins || []).filter(id => PINS[id] && !PINS[id].practice).map(id => PINS[id].name)
  const extraBadges = [
    medals.length ? '<div class="cupSubSection"><b>Medali publik</b><p>'+medals.map(esc).join(', ')+'</p></div>' : '',
    otherPins.length ? '<div class="cupSubSection"><b>Pin festival</b><p>'+otherPins.map(esc).join(', ')+'</p></div>' : '',
    practicePins.length ? '<div class="cupSubSection"><b>Pin latihan (terpisah dari koleksi publik)</b><p>'+practicePins.map(esc).join(', ')+'</p></div>' : ''
  ].join('')

  return '<p class="cupSub">Ketuk slot untuk memasang, memindah, atau menyimpan piala.</p>'+
    slotsHtml+
    '<div class="cupSubSection"><b>Koleksi piala</b><div class="cupRewardList">'+trophyList+'</div></div>'+
    extraBadges
}

export function trophySlotPickerDialog(ts, slotIndex, btn, esc) {
  const label = SHELF_SLOTS[slotIndex] || 'Rak'
  const current = ts.shelf[slotIndex]
  const owned = Object.values(ts.trophies || {})
  const rows = owned.map(info => {
    const meta = TROPHIES[info.id]
    if (!meta) return ''
    const inSlot = ts.shelf.indexOf(info.id)
    const isHere = inSlot === slotIndex
    const actionName = isHere ? '' : (current || inSlot >= 0 ? 'shelfConfirm:'+slotIndex+':'+info.id : 'shelfApply:'+slotIndex+':'+info.id)
    const btnLabel = isHere ? 'Terpasang' : inSlot >= 0 ? 'Pindah ke sini' : current ? 'Ganti' : 'Pasang'
    return '<div class="cupRewardRow"><span class="trophyMini">'+trophyIcon(info.id, !!info.shiny)+'</span><div class="cupRewardMeta"><b>'+esc(meta.name)+'</b><small>'+info.wins+'× juara'+(inSlot>=0&&!isHere?' (di slot '+SHELF_SLOTS[inSlot]+')':'')+'</small></div>'+btn(actionName, btnLabel, isHere?'':'primary', isHere)+'</div>'
  }).join('')
  const emptyMsg = owned.length ? '' : '<p class="cupSub">Belum ada piala di koleksi.</p>'
  const removeBtn = current ? btn('shelfConfirm:'+slotIndex+':none', 'Simpan ke koleksi', 'wide') : ''
  return '<p class="cupSub">Slot '+label+'</p><div class="cupRewardList">'+rows+'</div>'+emptyMsg+removeBtn+btn('trophyShelf','Kembali ke rak','wide')
}

export function trophyGuestInspectDialog(info, btn, esc) {
  if (!info) return '<p class="cupSub">Data piala tidak tersedia.</p>'+btn('trophyShelf','Kembali','wide')
  const meta = TROPHIES[info.id]
  return '<div class="guestTrophyBox">'+trophyIcon(info.id, !!info.shiny)+
    '<b>'+esc(meta?.name || info.name)+(info.shiny?' (Berkilau)':'')+'</b></div>'+
    '<div class="cupRewardList">'+
    '<div class="cupRewardRow"><span>Juara</span><b>'+esc(info.lastWinner || '-')+'</b></div>'+
    '<div class="cupRewardRow"><span>Tanggal</span><b>'+esc(formatCupDate(info.lastAt) || '-')+'</b></div>'+
    '<div class="cupRewardRow"><span>Ukuran</span><b>'+info.lastSize+' pemain</b></div>'+
    '<div class="cupRewardRow"><span>Skor akhir</span><b>'+info.lastScore+'</b></div>'+
    '<div class="cupRewardRow"><span>Jumlah menang</span><b>'+info.wins+'×</b></div>'+
    '</div>'+btn('trophyShelf','Kembali ke rak','primary wide')
}

export function profileTournamentSection(ts, btn, esc) {
  const unseen = (ts?.history || []).filter(h => !h.seen).length
  const histBtn = btn('cupHistory', 'Riwayat turnamen' + (unseen ? ' (' + unseen + ' baru)' : ''), 'wide')
  const albumCount = (ts?.album || []).length
  const albumBtn = btn('cupAlbum', 'Album kenangan' + (albumCount ? ' (' + albumCount + ')' : ''), 'wide')
  const hasTitles = (ts?.titles?.length || 0) > 0
  const hasFrames = (ts?.frames?.length || 0) > 0
  const hasMedals = (ts?.medals?.length || 0) > 0
  if (!hasTitles && !hasFrames && !hasMedals) return '<div class="cupProfileBox">' + histBtn + albumBtn + '</div>'

  const titlePick = hasTitles
    ? '<div class="cupPickRow"><small>Gelar</small><div class="cupChips">'+
      btn('cupTitle:none', 'Tanpa gelar', !ts.activeTitle?'primary':'')+
      ts.titles.map(id => btn('cupTitle:'+id, esc(TITLES[id]?.name || id), ts.activeTitle===id?'primary':'')).join('')+
      '</div></div>'
    : ''
  const framePick = hasFrames
    ? '<div class="cupPickRow"><small>Bingkai profil</small><div class="cupChips">'+
      btn('cupFrame:none', 'Standar', !ts.activeFrame?'primary':'')+
      ts.frames.map(id => btn('cupFrame:'+id, esc(FRAMES[id]?.name || id), ts.activeFrame===id?'primary':'')).join('')+
      '</div></div>'
    : ''
  const medalPick = hasMedals
    ? '<div class="cupPickRow"><small>Medali</small><div class="cupChips">'+
      btn('cupMedal:none', 'Tanpa medali', !ts.activeMedal?'primary':'')+
      ts.medals.map(id => btn('cupMedal:'+id, esc(MEDALS[id]?.name || id), ts.activeMedal===id?'primary':'')).join('')+
      '</div></div>'
    : ''
  return '<div class="cupProfileBox">' + histBtn + albumBtn + titlePick + framePick + medalPick + '</div>'
}

export function festivalHubDialog(status, btn, esc) {
  const cal = status.cal
  const rec = status.record
  const isOpen = cal.phase === 'open'
  const phaseLabel = status.canResume||status.canRecover ? 'Sesi tersimpan' : isOpen
    ? 'Sedang berlangsung'
    : cal.phase === 'h1'
      ? 'Besok malam dibuka'
      : cal.phase === 'h2'
        ? 'Dua hari lagi'
        : cal.phase === 'h3'
          ? 'Tiga hari lagi'
          : 'Jadwal berikutnya'
  const banner = '<div class="festBanner'+(isOpen?' open':'')+'">'+
    '<div class="festBannerTop"><span class="pubTag cup">Bulanan</span><small>'+esc(phaseLabel)+'</small></div>'+
    '<b>'+((status.canResume||status.canRecover)?'Sesi '+esc(status.edition):'Festival Malam Kentongan')+'</b>'+
    '<small>'+esc(status.canResume||status.canRecover?'Batas sesi '+new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'}).format(rec.expiresAt)+' WIB':cal.dateRangeText)+'</small>'+
    '</div>'
  const summary = '<div class="festMetaGrid">'+
    '<div><small>Format</small><b>Solo 8 pemain</b></div>'+
    '<div><small>Jatah hadiah</small><b>'+(rec.completed?'Sudah selesai':rec.attemptUsed?'Sedang berjalan':'1 percobaan')+'</b></div>'+
    '</div>'+
    '<p class="cupSub">Satu kesempatan berhadiah. Selesaikan dalam 24 jam sejak kartu pertama dibagikan.</p>'+
    '<div class="cupRewardList">'+
    '<div class="cupRewardRow"><span>Koin peringkat 1 hingga 4</span><b>'+[1,2,3,4].map(i=>FESTIVAL_COINS[i]).join(' / ')+'</b></div>'+
    '<div class="cupRewardRow"><span>Gugur semifinal</span><b>30 koin + foto bersama</b></div>'+
    '<div class="cupRewardRow"><span>Juara 1</span><b>Piala Kentongan, Pin, Motif Kartu, Foto Finalis</b></div>'+
    '</div>'

  const actions = []
  if (status.canResume) {
    actions.push(btn('festResume', 'Lanjutkan festival', 'primary wide'))
  } else if (status.canRecover) {
    actions.push(btn('festRecover', 'Pulihkan percobaan berhadiah', 'primary wide'))
    actions.push('<p class="cupNotice">Sesi lama tidak bisa dibuka. Hadiah tetap satu kali.</p>')
  } else if (status.canStartRewarded) {
    actions.push(btn('festStart', 'Mulai festival', 'primary wide'))
  } else if (status.canReplay) {
    actions.push(btn('festReplay', 'Main lagi tanpa hadiah', 'primary wide'))
  } else if (!isOpen) {
    const preText = cal.phase === 'h3'
      ? 'Poster festival baru saja ditempel di Pos Ronda.'
      : cal.phase === 'h2'
        ? 'Warga kampung mulai ramai membicarakan Malam Kentongan.'
        : cal.phase === 'h1'
          ? 'Boba sudah menyiapkan papan skor dan Mochi memasang umbul-umbul.'
          : 'Festival buka setiap Jumat pertama pukul 18.00 WIB hingga Minggu pukul 22.00 WIB.'
    actions.push('<p class="cupSub">'+preText+'</p>')
  }

  return banner + summary +
    '<div class="stack">'+actions.join('')+'</div>'+
    '<div class="cupTwoCol" style="margin-top:8px">'+
    btn('festBoard', 'Kenanganmu di Pos Ronda')+
    btn('cupAlbum', 'Album kenangan')+
    '</div>'
}

export function festivalStoryDialog(ch, {quote = '', btn, esc}) {
  if (!ch) return '<p class="cupSub">Bab cerita tidak ditemukan.</p>'+btn('x','Tutup','wide')
  const lines = (ch.lines || []).map(l => '<p class="festStoryLine">'+esc(l)+'</p>').join('')
  const quoteHtml = quote ? '<blockquote class="festQuote">'+esc(quote)+'</blockquote>' : ''
  return '<div class="festStoryCard">'+
    '<div class="festStoryHead">'+portrait(ch.avatar)+'<div><small>Bab '+ch.chapter+' dari 4</small><b>'+esc(ch.title)+'</b><small>'+esc(ch.speaker)+'</small></div></div>'+
    lines + quoteHtml +
    '<div class="festTrace">Jejak tersimpan: '+esc(ch.trace)+'</div>'+
    '</div>'+
    '<div class="cupActions">'+btn('festStoryOk','Lanjutkan','primary wide')+'</div>'
}

export function festivalMemoriesBoardDialog(record, btn, esc) {
  const unlocked = new Set(record?.storySeen || [])
  const rows = FESTIVAL_STORY.map(ch => {
    const open = unlocked.has(ch.chapter)
    return '<div class="cupRewardRow'+(open?'':' locked')+'">'+
      '<div class="cupRewardMeta"><b>Bab '+ch.chapter+': '+esc(ch.title)+'</b>'+
      '<small>'+(open ? esc(ch.trace) : 'Belum terbuka')+'</small></div>'+
      (open ? btn('festReadCh:'+ch.chapter, 'Baca') : '<small>Terkunci</small>')+
      '</div>'
  }).join('')
  const summary = record?.completed
    ? '<p class="cupSub">Edisi '+esc(record.edition)+' selesai'+(record.myRank?' di peringkat '+record.myRank:'')+(record.winnerName?', juara '+esc(record.winnerName):'')+'.</p>'
    : '<p class="cupSub">Papan pribadi ini menyimpan jejak cerita Nama di Papan Ronda tanpa mengubah rute warga kampung.</p>'
  return summary +
    '<div class="cupRewardList">'+rows+'</div>'+
    '<div class="cupActions">'+btn('cupAlbum','Buka album kenangan')+btn('festHub','Kembali ke festival','primary')+'</div>'
}

export function cupAlbumDialog(ts, btn, esc) {
  const photos = ts?.album || []
  const photoHtml = photos.length
    ? '<div class="festAlbumGrid">'+photos.map(p => {
        const badge = p.framed ? 'Foto finalis berbingkai' : p.mode === 'festival' ? 'Foto bersama festival' : 'Foto bersama undangan'
        return '<div class="festPhotoCard'+(p.framed?' framed':'')+'">'+
          '<span class="pubTag'+(p.framed?' cup':'')+'">'+badge+'</span>'+
          '<b>'+esc(p.title)+'</b>'+
          '<small>'+esc(formatCupDate(p.date))+(p.winner?', Juara '+esc(p.winner):'')+'</small>'+
          '</div>'
      }).join('')+'</div>'
    : '<p class="cupEmpty">Belum ada foto kenangan. Ikuti Festival Malam Kentongan atau turnamen undangan untuk mengisi album.</p>'

  const unlockedChapters = new Set()
  for (const rec of Object.values(ts?.festival || {})) {
    for (const c of rec.storySeen || []) unlockedChapters.add(c)
  }
  const storyRows = FESTIVAL_STORY.filter(ch => unlockedChapters.has(ch.chapter))
  const storyHtml = storyRows.length
    ? '<div class="cupSubSection"><b>Cerita Nama di Papan Ronda</b><div class="cupRewardList">'+
      storyRows.map(ch =>
        '<div class="cupRewardRow"><div class="cupRewardMeta"><b>Bab '+ch.chapter+': '+esc(ch.title)+'</b><small>'+esc(ch.trace)+'</small></div>'+
        btn('festReadCh:'+ch.chapter, 'Baca ulang')+'</div>'
      ).join('')+'</div></div>'
    : ''
  return photoHtml + storyHtml + '<div class="cupActions">'+btn('x','Tutup','primary wide')+'</div>'
}

export function drawPodium(root,players) {
  for(const canvas of root.querySelectorAll('[data-actor]')){
    const {avatar,outfit}=players[canvas.dataset.actor]
    drawActor(canvas.getContext('2d'),{x:120,y:275,preview:true,avatar,outfit,time:410,scale:3.5,shadowLength:0})
  }
}
