// One real second represents one minute in Kampung Kucing.
const epoch=Number(localStorage.getItem('kampungOrigin'))||Date.now()-480000
localStorage.setItem('kampungOrigin',epoch)
let drift=Number(localStorage.getItem('serverDrift')||0)
export function syncClock(serverTime){
 if(!Number.isFinite(serverTime))return
 drift=serverTime-Date.now()
 localStorage.setItem('serverDrift',drift)
}
const shared=()=>localStorage.getItem('clockMode')==='shared'
const villageTime=()=> (Date.now()+drift)/1000
const personalTime=()=> (Date.now()-epoch)/1000+Number(localStorage.getItem('skipTime')||0)
const time=()=>shared()?villageTime():personalTime()
export const now=()=>Math.floor(time())
function advanceTo(target){
 localStorage.setItem('skipTime',target-Math.floor((Date.now()-epoch)/1000))
 localStorage.setItem('clockMode','personal')
}
export const minute=()=>((now()%1440)+1440)%1440
export const clock=m=>[Math.floor(m/60)%24,m%60].map(n=>('0'+n).slice(-2)).join(':')

export function timePhase(m=minute()){
 const t=((m%1440)+1440)%1440
 if(t>=300&&t<660)return 'pagi'
 if(t>=660&&t<900)return 'siang'
 if(t>=900&&t<1080)return 'sore'
 if(t>=1080&&t<1380)return 'malam'
 return 'dini_hari'
}

export function isActiveAt(start,end,m=minute()){
 const t=((m%1440)+1440)%1440
 const s=((start%1440)+1440)%1440
 const e=((end%1440)+1440)%1440
 if(s===e)return true
 return s<e?(t>=s&&t<e):(t>=s||t<e)
}

export const dayNames=['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu']
export const dayShort=['Sen','Sel','Rab','Kam','Jum','Sab','Min']
export const dayIndex=(t=now())=>((Math.floor(t/1440)%7)+7)%7
export const dayName=(t=now())=>dayNames[dayIndex(t)]
export const formatDays=days=>days.map(d=>dayShort[d]).join(', ')

export const shopHours={
 0:{open:360,close:1200},
 3:{open:480,close:1320},
 4:{open:540,close:1140},
 5:{open:450,close:1080},
 7:{open:420,close:60}
}
export function isShopOpen(siteIdx,m=minute()){
 const h=shopHours[siteIdx]
 return h?isActiveAt(h.open,h.close,m):true
}

export const residents=[
 {name:'Mochi',avatar:1,outfit:1,accessory:1,start:360,end:720,days:[0,2,4],activeStart:300,activeEnd:1320,ronda:false,title:'Boneka isi catnip',intro:'Aku mau menjahit tikus kain untuk si kecil. Bisa petik dua tangkai catnip?',finish:'Pas untuk isi bonekanya. Terima kasih!',goal:'Bawa 2 catnip',reward:38,chatter:['Catnipnya seger nih~','Kopi panas juga ready!','Nungguin yang mampir…','Catnip di kebun udah tumbuh belum ya?']},
 {name:'Oyen',avatar:2,outfit:3,accessory:2,start:600,end:1020,days:[1,3,5],activeStart:420,activeEnd:1360,ronda:false,title:'Pita untuk adik',intro:'Aduh, kain pesanan buat pita adikku malah kecampur semua di rak. Bantuin pilah sebentar yuk biar cepet kelar!',finish:'Nah gitu dong, rapih lagi! Makasih banget udah bantuin.',goal:'Pilah kain di Butik',reward:25,task:4,chatter:['Warna mint paling lucu deh','Aduh kainnya nyangkut lagi','Abis ini ngopi ah…','Kalau butuh baju baru, cek aja!']},
 {name:'Cimol',avatar:3,outfit:2,accessory:0,start:900,end:1260,days:[0,3,6],activeStart:690,activeEnd:1410,ronda:false,title:'Iseng tebak kartu',intro:'Lagi sepi nih di minimarket. Daripada ngantuk, temenin aku main tebak urutan kartu yuk sekali aja!',finish:'Mantap juga ingatanmu! Besok aku bikin yang lebih ngecoh ah.',goal:'Main tebak kartu sama Cimol',reward:30,task:3,chatter:['Sepi nih, pada ke mana ya?','Camilan dingin masih banyak!','Latihan ingatan biar jago remi~','Sore gini enak minum yang seger']},
 {name:'Boba',avatar:4,outfit:4,accessory:0,start:1080,end:1800,days:[1,4,6],activeStart:960,activeEnd:390,ronda:true,title:'Ramein pos ronda',intro:'Sore-sore gini pos masih sepi nih. Main remi satu ronde yuk, biar rame lagi suara kartu di sini!',finish:'Nah gini kan seru, gak sunyi lagi posnya. Kapan-kapan gas lagi!',goal:'Main 1 ronde remi',reward:35,chatter:['Gas remi yuk!','Jangan sampai Ngebom lho ya','Awas Joker ngunci sampah~','Malam ini anginnya adem banget']}
]

export function isResidentActive(i,m=minute()){
 const n=residents[i]
 if(!n)return false
 return isActiveAt(n.activeStart,n.activeEnd,m)
}

const phaseLabel={
 pagi:'pagi',
 siang:'siang',
 sore:'sore',
 malam:'malam',
 dini_hari:'dini hari'
}

const placeNames=['Warung','Pos Ronda','Rumahku','Minimarket','Butik','Griya Kayu','Kos Sore','Kafe']

const residentTimeLines=[
 // 0: Mochi
 {
  pagi:['Pagi! Kopi susu baru diseduh nih~','Udara pagi enak banget ya','Catnip di kebun sudah rimbun.','Sarapan dulu yuk biar semangat'],
  siang:['Yuk, berteduh di warung.','Aduh terik, adem dulu di dalam','Jam makan siang paling rame nih','Butuh yang dingin-dingin gak?'],
  sore:['Sore gini enaknya teh hangat','Angin sore mulai masuk nih','Waktunya santai sambil ngemil','Bentaran lagi lampu kampung nyala'],
  malam:['Malam! Masih ada kopi buat begadang','Suasana malam adem banget','Jangan pulang kemaleman ya','Abis ini beres-beres warung deh'],
  dini_hari:['Hoam… aku udah istirahat dulu ya','Sudah dini hari, besok pagi lagi~','Zzz… tikus kainku mana…']
 },
 // 1: Oyen
 {
  pagi:['Pagi! Rak kain baru dirapiin nih','Sinar pagi cocok buat pilih warna','Semangat mulai hari di Butik!','Ada motif baru datang lho'],
  siang:['Siang terik, kain pastel kelihatan adem','Lagi jahit pesanan pita nih','Istirahat sebentar sambil minum','Jangan lupa pakai topi pas jalan'],
  sore:['Sore-sore gini santai ah di teras','Cahaya sore bikin warna kain cakep','Bentaran lagi tutup sif butik','Habis ini mau mampir kafe kayaknya'],
  malam:['Malam! Masih ngecek pesanan dikit','Suasana kampung udah mulai tenang','Besok pagi lanjut pilih bahan lagi','Lampu jalan udah terang semua ya'],
  dini_hari:['Hoam… mata udah berat nih','Sudah dini hari, waktunya tidur…','Zzz… kain mint…']
 },
 // 2: Cimol
 {
  pagi:['Pagi… aku masih ngantuk nih','Baru mau siap-siap buka nanti','Zzz… bentar lagi bangun kok'],
  siang:['Siang! Camilan dingin masih penuh','Panas banget, mampir minimarket yuk','Lagi nyusun rak minuman nih','Ada yang nyari es krim gak?'],
  sore:['Sore gini enak ngemil sambil main','Latihan ingatan biar jago remi~','Udah jam ramai nih di minimarket','Mampir bentar yuk, lagi seger'],
  malam:['Malam! Masih jaga kasir sebentar','Mampir buat beli bekal ronda ya','Malam gini camilan gurih laku banget','Habis tutup mau mampir pos ronda ah'],
  dini_hari:['Hoam… sudah mau tutup, waktunya pulang','Dini hari sepi banget, besok lagi ya','Zzz… urutan kartu…']
 },
 // 3: Boba (Ronda)
 {
  pagi:['Pagi! Sif ronda baru selesai nih','Matahari udah naik, waktunya rehat','Kampung aman semalaman!'],
  siang:['Hoam… lagi tidur siang abis ronda','Siang gini enaknya rebahan dulu','Nanti sore baru turun lagi ke pos'],
  sore:['Sore! Bentar lagi siapin pos ronda','Ayo cek kentongan sebelum gelap','Angin sore enak buat main kartu','Gas remi sore-sore yuk!'],
  malam:['Malam! Pos ronda udah buka nih','Lampu pos terang, kopi panas ready','Jangan sampai Ngebom lho ya!','Awas Joker ngunci sampah~'],
  dini_hari:['Dini hari aman, kentongan siap!','Masih jaga ronda nih, kampung sepi','Angin dini hari dingin, ngopi dulu~','Hanya tim ronda yang masih melek!','Klak… klak… patroli jam segini']
 }
]

const residentPlaceLines={
 0:['Stok jajanan warung lagi komplit nih','Aroma kopi tubruknya mantap ya'],
 1:['Pos Ronda paling seru kalau rame','Meja kartu udah siap buat tanding'],
 3:['Minuman dingin di kulkas baru diisi','Rak depan baru aja kurapiin'],
 4:['Warna mint lagi banyak dicari nih','Kain-kain baru udah dijemur'],
 5:['Perabot kayu baru wangi banget ya','Griya Kayu selalu adem buat mampir'],
 6:['Rumah teman nyaman banget buat kumpul','Enaknya nongkrong santai di sini'],
 7:['Espresso pagi-pagi mantap banget','Croissant hangat baru keluar oven!'],
 jalan:['Lagi jalan santai lewat kampung nih','Hati-hati di jembatan ya','Kampung Kucing hari ini kelihatan asri!']
}

const lastSpoken=new Map()
const lastSlot=new Map()

function pickNonRepeating(key,slot,pool){
 if(!pool.length)return ''
 const prevSlot=lastSlot.get(key)
 const prevText=lastSpoken.get(key)
 if(prevSlot===slot&&prevText&&pool.includes(prevText))return prevText
 let candidates=pool
 if(pool.length>1&&prevText)candidates=pool.filter(l=>l!==prevText)
 let h=0
 const seed=key+':'+slot
 for(let i=0;i<seed.length;i++)h=(h*31+seed.charCodeAt(i))>>>0
 const chosen=candidates[h%candidates.length]
 lastSlot.set(key,slot)
 lastSpoken.set(key,chosen)
 return chosen
}

function buildContextLines(i,user,phase){
 const out=[]
 if(!user)return out
 const recent=user.lastMatch&&Date.now()-user.lastMatch.at<15*60*1000?user.lastMatch:null
 if(recent){
  if(recent.champ)out.push('Selamat ya juara satu barusan!')
  else if(recent.won)out.push('Keren banget tadi menang ronde '+recent.round+'!')
  else if(recent.bust)out.push('Waduh tadi Ngebom ya? Santai, coba lagi!')
  else if(recent.caught)out.push('Aduh ketangkep Ceki ya tadi? Hati-hati!')
  else out.push('Gimana ronde '+recent.round+' tadi? Seru gak?')
 }
 if(i===0&&user.fruit>=2)out.push('Eh, kamu bawa catnip ya? Wangi banget!')
 if(user.quests?.[i]){
  const w=windowFor(residents[i]),q=user.quests[i]
  if(q.start===w.start&&q.done)out.push('Makasih banget buat bantuannya tadi ya!')
  else if(q.start===w.start&&!q.done)out.push('Jangan lupa ya: '+residents[i].goal)
 }
 if(phase!=='dini_hari'||residents[i]?.ronda){
  if(user.coins>=200)out.push('Wah koinmu banyak banget, traktir dong!')
  else if(user.coins<20)out.push('Lagi hemat koin ya? Cek misi kampung yuk!')
  if(user.rounds===0)out.push('Pemain baru ya? Yuk mampir Pos Ronda!')
  else if(user.wins>=5)out.push('Jagoan remi kampung nih, udah '+user.wins+' menang!')
 }
 return out
}

export function residentChatter(i,t=Date.now()/1000,ctx={}){
 const n=residents[i]
 if(!n)return ''
 const m=ctx.minute??minute()
 const phase=timePhase(m)
 const active=isResidentActive(i,m)
 const cycle=Math.floor((t+i*3.7)%11)
 if(!ctx.force&&cycle>4)return ''
 const pool=[...(residentTimeLines[i]?.[phase]||n.chatter)]
 if(active||n.ronda){
  if(ctx.place==='jalan')pool.push(...residentPlaceLines.jalan)
  else if(ctx.place!=null&&residentPlaceLines[ctx.place])pool.push(...residentPlaceLines[ctx.place])
 }
 pool.push(...buildContextLines(i,ctx.user,phase))
 const slot=ctx.slot??Math.floor((t+i*3.7)/11)
 return pickNonRepeating('res:'+i+':'+phase,slot,pool)
}

const pairScripts={
 warung:{
  pagi:[
   ['Pagi! Es kopinya belum keluar ya?','Panas dulu aja, seger kok~'],
   ['Burung-burung udah rame nih','Tandanya pagi cerah!'],
   ['Mau sarapan apa hari ini?','Roti hangat sama teh manis deh']
  ],
  siang:[
   ['Siang terik banget ya hari ini','Teduh juga di sini.'],
   ['Abis ini mau main remi gak?','Ayok, tunggu agak adem dikit'],
   ['Duh ngantuk habis makan siang','Ngopi dulu biar melek lagi']
  ],
  sore:[
   ['Sore adem banget di depan warung','Iya nih, enak buat nongkrong~'],
   ['Lampu warung bentar lagi nyala','Makin hangat suasananya!'],
   ['Nanti malam mau ke Pos Ronda?','Gas, bawa camilan ya']
  ],
  malam:[
   ['Malam ini rame juga ya di warung','Masih banyak yang cari minum hangat'],
   ['Udah mulai malam nih, pulang yuk','Bentar lagi, habisin kopi dulu'],
   ['Hati-hati kalau lewat jembatan','Siap, jalan pelan-pelan kok']
  ],
  dini_hari:[
   ['Dini hari sepi banget…','Waktunya istirahat~']
  ]
 },
 ronda:{
  pagi:[
   ['Udah subuh nih, sif hampir selesai','Akhirnya bisa sarapan hangat!'],
   ['Kampung aman sampai pagi','Mantap, pulang dulu yuk']
  ],
  siang:[
   ['Masih siang, istirahat dulu ah','Nanti malam siap jaga lagi']
  ],
  sore:[
   ['Bentar lagi masuk jam ronda nih','Siapin kopi sama kentongan ya'],
   ['Langit sore cakep banget','Abis magrib kita mulai keliling']
  ],
  malam:[
   ['Tadi kamu hampir Ngebom lho!','Ssst jangan kenceng-kenceng'],
   ['Awas Joker ngunci sampah ya','Siap, aku udah simpan Seri'],
   ['Kopi pos ronda mantap malam ini','Biar mata tetap melek jaga!']
  ],
  dini_hari:[
   ['Jam segini sepi banget ya…','Tenang, itu tandanya kampung aman'],
   ['Angin dini hari dingin banget','Untung ada kopi panas di pos!'],
   ['Denger suara jangkrik gak?','Iya, enak juga buat ronda malam'],
   ['Hanya kita yang masih jaga ya','Warga lain udah pada tidur pulas']
  ]
 },
 butik:{
  pagi:[
   ['Pagi! Etalase udah rapi nih','Sinar pagi bikin warna baju cerah'],
   ['Oyen rajin banget ya pagi-pagi','Iya, katanya lagi banyak pesanan']
  ],
  siang:[
   ['Siang gini adem di dekat Griya Kayu','Iya, teduh di bawah pohon'],
   ['Baju baru Oyen lucu ya','Iya, mau nabung koin juga ah']
  ],
  sore:[
   ['Sore-sore enak jalan ke Griya Kayu','Gaskeun lihat perabot baru!'],
   ['Langit oranye bagus banget ya','Cocok buat foto di depan butik']
  ],
  malam:[
   ['Malam, butik udah mulai tenang','Besok lagi lihat koleksi barunya'],
   ['Abis ini mampir kafe bentar?','Boleh, keburu tutup!']
  ],
  dini_hari:[
   ['Hoam… sudah dini hari','Tidur dulu ah…']
  ]
 },
 jalan:{
  pagi:[
   ['Pagi seger banget buat jalan!','Anginnya masih dingin ya~'],
   ['Yuk mampir warung bentar','Boleh, cari sarapan dulu']
  ],
  siang:[
   ['Panas banget ya siang ini','Jalan di dekat sungai biar adem'],
   ['Habis ini mau ke mana kita?','Ke minimarket cari es yuk!']
  ],
  sore:[
   ['Sore adem banget ya','Enak buat jalan-jalan~'],
   ['Nanti mampir Kafe yuk','Boleh, aku traktir!']
  ],
  malam:[
   ['Lampu kampung cantik banget ya','Iya, suasananya hangat'],
   ['Jangan keluyuran kemaleman ya','Siap, abis muter ini pulang']
  ],
  dini_hari:[
   ['Dini hari, waktunya pulang','Besok jalan lagi~']
  ]
 },
 cafe1:{
  pagi:[
   ['Kopi pagi ini harum banget!','Croissant hangatnya juga mantap~'],
   ['Enak banget mulai hari di Kafe','Setuju, tenang banget!']
  ],
  siang:[
   ['Es kopinya seger banget!','Iya, favoritku di sini~'],
   ['Adem di dalam kafe pas siang gini','Gak mau keluar panas-panas ah']
  ],
  sore:[
   ['Sore gini pas buat santai','Setuju, cahaya jendelanya bagus'],
   ['Habis ini mau main remi?','Boleh, nanti ke Pos Ronda ya']
  ],
  malam:[
   ['Malam di Kafe rasanya hangat ya','Enak buat ngobrol sebelum pulang'],
   ['Kopi terakhir malam ini deh','Jangan sampai susah tidur lho!']
  ],
  dini_hari:[
   ['Kafe udah tutup nih…','Besok pagi mampir lagi']
  ]
 },
 cafe2:{
  pagi:[
   ['Sarapan roti di kafe enak ya','Apalagi ditemani kopi susu'],
   ['Rencana hari ini apa nih?','Nanti siang mau petik catnip ah']
  ],
  siang:[
   ['Tadi hampir Ngebom haha','Untung masih selamat!'],
   ['Siang gini enaknya yang dingin','Pesan es kopi satu lagi yuk']
  ],
  sore:[
   ['Habis ini ke Pos yuk?','Boleh, gaskeun!'],
   ['Main Ceki jangan buru-buru ya','Siap, aku tahan sampai aman']
  ],
  malam:[
   ['Malam gini kafe makin nyaman','Pelan-pelan nikmatin kuenya'],
   ['Bentaran lagi kafe mau tutup','Yuk siap-siap pulang!']
  ],
  dini_hari:[
   ['Sudah dini hari, waktunya istirahat','Sampai ketemu besok!']
  ]
 },
 pos1:{
  pagi:[
   ['Subuh nih, selesai ronda!','Pulang tidur dulu yuk'],
   ['Kartunya diberesin dulu ya','Siap, nanti malam lanjut lagi']
  ],
  siang:[
   ['Masih siang, pos lagi sepi','Tunggu sore baru rame']
  ],
  sore:[
   ['Siap-siap ronde pertama sore ini?','Ayok, kocok kartunya!'],
   ['Boba bentar lagi datang kayaknya','Mantap, makin seru nih']
  ],
  malam:[
   ['Siapa yang udah Ceki nih?','Jangan lupa umumkan ya!'],
   ['Awas Joker ngunci sampah','Aman, aku udah siap']
  ],
  dini_hari:[
   ['Dini hari masih kuat satu ronde?','Gas, asal jangan salah buang!'],
   ['Kentongan aman, kampung tenang','Ngopi dulu biar gak ngantuk'],
   ['Ceki dini hari lebih menegangkan!','Bener, sunyi-sunyi seru']
  ]
 }
}

export function pairChatter(pairId,side,t=Date.now()/1000,ctx={}){
 const m=ctx.minute??minute()
 const phase=timePhase(m)
 const script=pairScripts[pairId]?.[phase]||pairScripts.warung.sore
 const slot=ctx.slot??Math.floor(t/10)
 const idx=slot%script.length
 const pairPool=script.slice()
 const recent=ctx.user?.lastMatch&&Date.now()-ctx.user.lastMatch.at<15*60*1000?ctx.user.lastMatch:null
 if(recent){
  if(recent.won)pairPool.push(['Lihat tuh, dia baru menang remi!','Hebat juga ya mainnya!'])
  else if(recent.bust)pairPool.push(['Ada yang barusan Ngebom tuh','Haha santai, namanya juga main'])
 }
 const pick=pickNonRepeating('pair:'+pairId+':'+phase,slot,pairPool.map(p=>p[0]+'||'+p[1]))
 const parts=pick.split('||')
 return parts[side]??script[idx][side]
}

// Arrival times. The last 24 village minutes of each stay are spent walking.
const schedules=[
 [[300,8],[360,0],[990,8],[1140,1],[1320,8]],
 [[450,5],[600,4],[1050,8],[1170,1],[1360,8]],
 [[720,5],[810,8],[900,3],[1290,1],[1410,8]],
 [[390,8],[960,5],[1080,1]]
]
export function routine(i,m=time()){
 const day=schedules[i],t=((m%1440)+1440)%1440
 const j=day.findLastIndex(([at])=>at<=t)
 const [at,from]=day.at(j),[next,to]=day[(j+1)%day.length]
 const elapsed=(t-at+1440)%1440,left=(next-t+1440)%1440
 const walking=from!==to&&left<=24
 return {from,to,inside:walking?null:from,progress:walking?1-left/24:0,
  indoor:Math.min(1,day.at(j===-1?-2:j-1)[1]===from?1:elapsed/4,from===to?1:(left-24)/4),leaving:left<28}
}
export function windowFor(n,t=now()){
 const baseDay=Math.floor((t-n.start)/1440)
 const baseDow=((baseDay%7)+7)%7
 const candStart=baseDay*1440+n.start,candEnd=baseDay*1440+n.end
 const allowed=!n.days||n.days.includes(baseDow)
 const open=allowed&&t>=candStart&&t<candEnd
 let next=candStart+1440
 for(let k=open?1:0;k<=7;k++){
  const d=baseDay+k,s=d*1440+n.start
  const dow=((d%7)+7)%7
  if(s>t&&(!n.days||n.days.includes(dow))){next=s;break}
 }
 return {start:open?candStart:next,end:open?candEnd:next+n.end-n.start,open,next}
}
export function light(){
 const h=minute()/60
 return {dark:Math.max(0,Math.min(1,(Math.abs(h-12)-5)/2)),warm:Math.max(0,1-Math.abs(Math.abs(h-12)-6))}
}
const chats=[
 ['Anak kucing yang suka tidur di keranjang kopi itu enaknya dikasih nama apa?',
  ['Kopi aja!','Kopi! Coba nanti kupanggil pas dia bangun.'],['Gimana kalau Bantal?','Hahaha, cocok! Dia suka tidur di atas kepalaku.']],
 ['Aku mau bikin pita dua warna. Mint cocoknya sama apa?',
  ['Kuning muda, biar cerah.','Kayak es lemon pakai daun mint, ya? Aku suka!'],['Putih aja, biar lembut.','Eh, aku masih punya renda putih. Pas banget!']],
 ['Kalau ada es krim baru di minimarket, kamu mau rasa apa?',
  ['Mangga yang agak asam!','Aku juga suka mangga! Apalagi kalau ada potongan buahnya.'],['Cokelat dobel, dong.','Sama! Aku selalu makan bagian cokelatnya duluan.']],
 ['Kalau lagi ronda terus ngantuk, biasanya kamu ngapain?',
  ['Jalan keliling sebentar.','Boleh juga. Sekalian aku cek lampu gang sebelah.'],['Nyanyi pelan-pelan.','Aku pernah coba. Oyen malah ikut nyanyi dari jendela!']]
]
export function stories({user,save,show,btn,msg,world,dlg,refresh,onTask,onPlayBoba}){
 user.quests??={}
 const count=n=>n.task?user.cool[n.task]||0:user.rounds
 function warning(target){
  const lost=residents.filter((n,i)=>{
   const q=user.quests[i],w=windowFor(n)
   return w.open&&q?.start===w.start&&!q.done&&target>=w.end
  })
  return (shared()?'<p>Menunggu akan mengaktifkan jam pribadi.</p>':'')+(lost.length?'<p role="alert">Misi yang akan berakhir sebelum kamu tiba: '+lost.map(n=>n.name+' ('+n.title+')').join(', ')+'. Hadiah yang belum diambil akan hangus.</p>':'')
 }
 function greeting(i){
  const p=timePhase(minute()),n=residents[i],name=user.name||'teman'
  if(p==='dini_hari')return n.ronda?'Halo '+name+', masih melek jam segini? Aman kok, aku lagi jaga ronda.':'Hoam… halo '+name+', udah dini hari nih. Aku mau istirahat sebentar ya.'
  const greet={pagi:'Selamat pagi',siang:'Selamat siang',sore:'Selamat sore',malam:'Selamat malam'}[p]
  const recent=user.lastMatch&&Date.now()-user.lastMatch.at<15*60*1000?user.lastMatch:null
  if(recent?.champ)return greet+', '+name+'! Selamat ya barusan jadi juara satu!'
  if(recent?.won)return greet+', '+name+'! Keren tadi menang ronde '+recent.round+'!'
  if(recent?.bust)return greet+', '+name+'! Tadi sempat Ngebom ya? Santai, next ronde pasti rapi.'
  return greet+', '+name+'! '+['Catnip di kebun sudah harum, lho.','Eh, pitaku nyangkut di ekor lagi!','Aku baru selesai menata rak camilan.','Angin di pos ronda adem banget.'][i]
 }
 function talk(i){
  const n=residents[i],win=windowFor(n),q=user.quests[i],active=q?.start===win.start
  const isAct=isResidentActive(i)
  const ready=i===0?user.fruit>=2:count(n)>q?.before
  let content='<p><small>'+greeting(i)+'</small></p>'
  if(!win.open)content+='<p>Misi aktif tiap '+formatDays(n.days)+' jam '+clock(n.start)+'–'+clock(n.end)+' ya! ('+(isAct?(n.ronda?'Sedang ronda':'Sedang beraktivitas'):'Sedang istirahat')+')</p>'+btn('journal','Lihat jadwal','wide')
  else if(active&&q.done)content+='<p>'+n.finish+'</p>'
  else{
   const label=['Aku carikan catnip','Pilah kain di butik','Main tebak kartu di minimarket','Main remi sekarang'][i]
   const tipKey='missionTutorial:'+user.playerId
   if(!user.questsDone&&!localStorage.getItem(tipKey)){
    content='<div class="lessonNote"><b>! &nbsp; MISI PERTAMAMU</b><p>Tanda seru di nama kucing berarti ada misi. '+(active?'':'Ketuk <strong>'+label+'</strong> untuk menerima misi. ')+'Selesaikan sebelum jam yang tertera, lalu temui '+n.name+' lagi untuk mengambil koin. Ketuk jam kampung untuk melihat jadwal warga.</p></div>'+content
    localStorage.setItem(tipKey,'1')
   }
   if(!active)content+='<p>'+n.intro+'</p>'
   content+='<p class="balance">'+n.goal+' (+'+n.reward+' koin)</p><p>Sebelum '+clock(n.end)+' ('+(win.end-now())+' menit kampung lagi)</p>'
   if(!active)content+=btn('accept'+i,label,'primary wide')
   else if(ready)content+=btn('claim'+i,i===0?'Serahkan catnip':'Ambil hadiah','primary wide')
   else if(i!==0)content+=btn(i===3?'playBoba':'accept'+i,label,'primary wide')
  }
  content+=btn('chat'+i,'Ngobrol santai','wide')
  show(n.name+': '+n.title,content)
 }
 return function handle(a){
  if(a==='syncVillage'){
   const target=Math.floor(villageTime())
   show('Ikuti jam bersama?', '<p>'+dayName(target)+' '+clock(target%1440)+'. Jadwal toko dan warga akan sama dengan pemain lain yang memakai jam bersama.</p>'+warning(target)+btn('confirmVillage','Ikuti jam bersama','primary wide')+btn('x','Batal','wide'))
  }else if(a==='confirmVillage'){
   localStorage.setItem('clockMode','shared')
   dlg.close();msg('Jam bersama aktif')
  }else if(/^shop(Wait|Skip)[03457]$/.test(a)){
   const i=Number(a.at(-1)),h=shopHours[i],delta=(h.open-minute()+1440)%1440
   if(!isShopOpen(i)&&a.startsWith('shopWait')){
    show(placeNames[i]+' sedang tutup','<p>Buka '+clock(h.open)+'–'+clock(h.close)+'. Sekitar '+delta+' detik lagi.</p>'+warning(now()+delta)+btn('shopSkip'+i,'Tunggu sampai buka','primary wide')+btn('x','Kembali','wide'))
   }else{
    if(!isShopOpen(i))advanceTo(now()+delta)
    dlg.close();world().go(i)
   }
  }else if(a==='journal'){
   const m=minute()
   const residentList=residents.map((n,i)=>{
    const w=windowFor(n),q=user.quests[i],act=isResidentActive(i,m)
    const badge=act?(n.ronda?'Ronda':'Aktif'):'Istirahat'
    const p=routine(i)
    return '<div><b>'+n.name+' '+badge+' ('+clock(n.activeStart)+'–'+clock(n.activeEnd)+')</b><small>'+(p.inside==null?'Jalan ke '+placeNames[p.to]:placeNames[p.inside])+', Misi '+formatDays(n.days)+' '+clock(n.start)+'–'+clock(n.end)+', '+(w.open&&q?.start===w.start?q.done?'Berhasil!':n.goal:n.title)+'</small>'+btn(w.open?'meet'+i:'wait'+i,w.open?'Samperin':'Tunggu',w.open?'primary':'')+'</div>'
   }).join('')
   const shopList=Object.entries(shopHours).map(([idx,h])=>{
    const open=isShopOpen(+idx,m)
    return '<div><b>'+placeNames[+idx]+' ('+(open?'Buka':'Tutup')+')</b><small>Jam buka '+clock(h.open)+'–'+clock(h.close)+'</small></div>'
   }).join('')
   show('Jam kampung ('+dayName()+', '+clock(m)+' '+phaseLabel[timePhase(m)]+')',(shared()?'<p>Jam bersama aktif</p>':btn('syncVillage','Ikuti jam bersama','wide'))+'<div class="diary">'+residentList+'</div><h3 style="margin:14px 0 4px;font-size:16px">Jam buka toko</h3><div class="diary">'+shopList+'</div>')
  }else if(/^chat[0-3]$/.test(a)){
   const i=+a.at(-1),[question,left,right]=chats[i]
   show(residents[i].name,'<p>'+question+'</p>'+btn('reply'+i+'1',left[0],'wide')+btn('reply'+i+'2',right[0],'wide')+btn('talk'+i,'Kembali','wide'))
  }else if(/^reply[0-3][12]$/.test(a)){
   const i=+a.at(-2),answer=chats[i][+a.at(-1)][1]
   show(residents[i].name,'<p>'+answer+'</p>'+btn('talk'+i,'Kembali','wide')+btn('x','Sampai nanti!','primary wide'))
  }else if(a==='playBoba'){
   return handle('accept3')
  }else if(/^(accept|talk|claim|wait|meet)[0-3]$/.test(a)){
   const i=+a.at(-1),n=residents[i],w=windowFor(n),q=user.quests[i]
   if(a.startsWith('meet')){dlg.close();world().go(20+i)}
   else if(a.startsWith('wait')){
    show('Tunggu sampai '+dayName(w.next)+' '+clock(n.start)+'?', '<p>Waktu bakal maju ke jadwal itu ya.</p>'+warning(w.next)+btn('skip'+i,'Tunggu','primary wide'))
   }else if(a.startsWith('accept')&&w.open){
    if(q?.start!==w.start){
     user.quests[i]={start:w.start,before:count(n)}
     save('profile',user)
    }else if(q.done||i===0||count(n)>q.before){talk(i);return true}
    dlg.close()
    if(n.task&&onTask)onTask(n.task)
    else if(i===3&&onPlayBoba)onPlayBoba()
    else msg(n.goal)
   }else if(a.startsWith('claim')&&w.open&&q?.start===w.start&&!q.done&&(i===0?user.fruit>=2:count(n)>q.before)){
    if(i===0)user.fruit-=2
    q.done=true;user.questsDone=(user.questsDone||0)+1;user.coins+=n.reward;save('profile',user);refresh();talk(i)
   }else talk(i)
  }else if(/^skip[0-3]$/.test(a)){
   const i=+a.at(-1),w=windowFor(residents[i])
   if(!w.open)advanceTo(w.next)
   dlg.close();world().go(20+i)
  }else return false
  return true
 }
}
