import {credit} from './wallet.js'
import {rainAt} from './weather.js'
import {canChallenge,rivals as villagers} from './rivals.js'
// One real second represents one minute in Kampung Kucing.
const epoch=Number(localStorage.getItem('kampungOrigin'))||Date.now()-480000
localStorage.setItem('kampungOrigin',epoch)
export const time=()=> (Date.now()-epoch)/1000+Number(localStorage.getItem('skipTime')||0)
export const now=()=>Math.floor(time())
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
 {name:'Mochi',avatar:1,outfit:1,accessory:1,start:360,end:720,days:[0,2,4],activeStart:300,activeEnd:1320,ronda:false,title:'Boneka isi catnip',intro:'Aku mau menjahit tikus kain untuk si kecil. Bisa petik dua tangkai catnip?',finish:'Pas untuk isi bonekanya. Terima kasih!',goal:'Bawa 2 catnip',reward:38,chatter:['Catnipnya seger nih~','Pastelnya baru matang!','Nungguin yang mampir…','Catnip di kebun udah tumbuh belum ya?']},
 {name:'Boba',avatar:4,outfit:3,accessory:2,start:600,end:1020,days:[1,3,5],activeStart:420,activeEnd:1360,ronda:false,title:'Pita untuk adik',intro:'Kain buat pita adikku tercampur. Bantu pilah, yuk!',finish:'Nah gitu dong, rapih lagi! Makasih banget udah bantuin.',goal:'Pilah minimal 1 kain dengan benar di butik',reward:25,task:4,chatter:['Warna mint paling lucu deh','Aduh kainnya nyangkut lagi','Abis ini ngopi ah…','Kalau butuh baju baru, cek aja!']},
 {name:'Cimol',avatar:3,outfit:2,accessory:0,start:900,end:1260,days:[0,3,6],activeStart:690,activeEnd:1410,ronda:false,title:'Iseng tebak kartu',intro:'Temani aku cari pasangan kartu, yuk!',finish:'Mantap juga ingatanmu! Besok aku bikin yang lebih ngecoh ah.',goal:'Cocokkan 1 pasang kartu di minimarket',reward:30,task:3,chatter:['Sepi nih, pada ke mana ya?','Camilan dingin masih banyak!','Latihan ingatan biar jago remi~','Sore gini enak minum yang seger']},
 {name:'Oyen',avatar:8,outfit:4,accessory:0,start:1080,end:1800,days:[1,4,6],activeStart:960,activeEnd:390,ronda:true,title:'Ramein pos ronda',intro:'Kalau pos sepi, aku suka ketiduran. Temani satu ronde, ya?',finish:'Nah gini kan seru, gak sunyi lagi posnya. Kapan-kapan gas lagi!',goal:'Main 1 ronde remi',reward:35,chatter:['Siapa yang mindahin kentongan?','Jangan sampai Ngebom lho ya','Awas Joker ngunci sampah~','Malam ini anginnya adem banget']}
]


// Each offer is stable for one village shift. Old saves keep their original task.
const favors={
 sofa:['Tempat tidur siang','Tiap tidur di kursi, ekorku kejepit. Belikan sofa madu, ya? Uangnya sudah kutitipkan di toko.','Beli Sofa madu di Griya Perabot dengan uang titipan','Akhirnya bisa selonjoran!',42,4],
 fridge:['Es buat besok','Es buat jualan keburu cair. Tolong belikan kulkas pakai uang titipanku.','Beli Kulkas mint di Griya Perabot dengan uang titipan','Besok esnya aman sampai siang.',40,2],
 poster:['Dinding kosong','Aku mau pasang poster di kamar. Uangnya sudah kutitipkan di toko.','Beli Poster juara di Griya Perabot dengan uang titipan','Pas banget di atas meja!',30,3],
 tv:['Nonton bareng','Nanti malam ada pertandingan. Tolong belikan TV pakai uang titipanku, ya.','Beli TV tabung di Griya Perabot dengan uang titipan','Nanti malam mampir, ya!',38,1],
 tank:['Rumah baru buat ikan','Ikanku makin besar. Bisa belikan akuarium pakai uang titipanku?','Beli Akuarium di Griya Perabot dengan uang titipan','Sekarang ikanku bisa berenang bebas.',44,5],
 toy:['Tikus kain','Bonekanya sudah kujahit. Tinggal isi catnip biar wangi.','Serahkan 2 catnip dari tas','Wah, langsung dikejar si kecil!',38],
 tea:['Teh sore','Aku mau coba bikin teh catnip. Boleh minta satu tangkai?','Serahkan 1 catnip dari tas','Wangi banget. Mau secangkir?',19],
 gift:['Bingkisan pindahan','Aku mau bikin tiga bungkus catnip buat tetangga baru. Bisa bantu?','Serahkan 3 catnip dari tas','Pas, masing-masing dapat satu.',50],
 fish:['Lauk malam ini','Tadi umpanku hanyut. Boleh minta satu ikan buat makan malam?','Serahkan 1 ikan terakhir dari tas','Tinggal dibakar, deh!',28],
 pair:['Piknik di sungai','Aku kebagian bawa lauk buat piknik berdua. Bisa carikan dua ikan?','Serahkan 2 ikan terakhir dari tas','Cukup buat kami berdua. Makasih!',48],
 revenge:['Balas kekalahan','Tadi aku kalah terus di meja remi. Coba kamu yang main. Menang sekali buatku, ya!','Menangi 1 ronde remi setelah menerima misi','Nah, terbalas juga kekalahanku!',55],
 practice:['Belajar baca buangan','Aku masih suka salah buang kartu. Boleh aku nonton kamu main?','Main 1 ronde remi sampai selesai','Oh, jadi itu alasanmu menyimpan kartu tadi.',26],
 busy:['Pos lagi sepi','Yang lain belum datang. Main dua ronde dulu, yuk.','Selesaikan 2 ronde remi','Dua ronde cepat juga, ya!',45],
 catch:['Baca lawan','Aku penasaran gimana caranya menang lewat ceki. Bisa kasih contoh?','Menang lewat tangkapan ceki 1 kali','Nah, sekarang aku paham kapan mesti menunggu.',75],
 joker:['Joker terakhir','Katanya menutup pakai Joker itu susah. Coba tunjukkan sekali, dong.','Menang dengan kartu penutup Joker 1 kali','Wah, Jokernya disimpan sampai akhir!',75]
}
const pools=[
 ['sofa','toy','fridge','fish','tea','tv'],
 ['poster','gift','tank','practice','pair','tea'],
 ['revenge','busy','memory'],
 ['catch','joker','revenge','busy']
]
const supplies={toy:2,tea:1,gift:3,fish:1,pair:2}
const stats={revenge:'wins',practice:'rounds',busy:'rounds',catch:'cekiCatches',joker:'jokerCloses'}
function roll(user,key){
 let h=2166136261
 for(const c of user.playerId+'-'+key)h=Math.imul(h^c.charCodeAt(0),16777619)
 return (h^(h>>>16))>>>0
}
export function guestIds(user,t=now()){
 if(!user.playerId)return []
 const count=villagers.length-4,day=Math.floor(t/1440),offset=roll(user,'guest')%count
 return [0,1].map(j=>4+(offset+day*2+j)%count)
}
function pickFavor(user,i,start){
 const choose=(pool,id,at)=>pool[roll(user,id+'-'+at)%pool.length]
 if(i<4){
  // Oyen and Cimol can share a shift. Keep the other residents' requests distinct too.
  const pool=pools[i]
  if(i===3){
   const earlier=start-residents[3].start+residents[2].start
   const taken=residents[2].days.includes(dayIndex(start))?choose(pools[2],2,earlier):null
   return choose(pool.filter(k=>k!==taken),i,start)
  }
  return choose(pool,i,start)
 }
 const used=new Set()
 for(const [id,n] of residents.entries()){
  for(const day of [start-1440,start]){
   if(day+n.end>start&&n.days.includes(dayIndex(day)))used.add(pickFavor(user,id,day+n.start))
  }
 }
 for(const id of guestIds(user,start)){
  const pool=['fish','pair','tea','toy','gift','revenge','practice','busy'].filter(k=>!used.has(k))
  const selected=choose(pool,id,start)
  if(id===i)return selected
  used.add(selected)
 }
}
export function offer(user,i,t=now()){
 const base=residents[i]||(guestIds(user,t).includes(i)?{...villagers[i],days:[dayIndex(t)],start:0,end:1440}:null)
 if(!base)return null
 const w=windowFor(base,t),q=user.quests?.[i]
 if(!user.playerId||q?.start===w.start&&!q.kind)return base
 const kind=q?.start===w.start?q.kind:pickFavor(user,i,w.start)
 if(!favors[kind])return base
 const [title,intro,goal,finish,reward,item]=favors[kind]
 return {...base,kind,title,intro,goal,finish,reward,item,task:null}
}
function inventory(n){return ['fish','pair'].includes(n.kind)?'fish':'fruit'}
function amount(user,n){
 if(n.item)return 0
 if(supplies[n.kind])return inventory(n)==='fish'?user.fish?.length||0:user.fruit||0
 return user[stats[n.kind]]||0
}
function progressText(user,n,q){
 const need=supplies[n.kind]||(n.kind==='busy'?2:1)
 const have=n.item?Number(!!q.purchased):amount(user,n)-(stats[n.kind]?q.before:0)
 return {ready:have>=need,label:n.goal+' ('+Math.min(need,Math.max(0,have))+'/'+need+')'}
}
export function hasFavor(user,i){
 if(!user)return false
 const n=residents[i]||(guestIds(user).includes(i)?{start:0,end:1440}:null)
 if(!n)return false
 const w=windowFor(n),q=user.quests?.[i]
 return w.open&&!(q?.start===w.start&&q.done)
}
export function orders(user){
 return [0,1].flatMap(i=>{
  const n=offer(user,i),q=user.quests?.[i],w=windowFor(n)
  return n.item&&w.open&&q?.start===w.start&&!q.done&&!q.purchased?[{i,n,q}]:[]
 })
}
const roster=[1,3,2,0,3,1,3]
export const watchDay=(t=now())=>dayIndex(t-360)
export const watchId=(t=now())=>roster[watchDay(t)]
export const villageTime=m=>Math.floor(now()/1440)*1440+m
export function isResidentActive(i,m=minute(),t=villageTime(m)){
 const n=residents[i]
 if(!n)return false
 if(i===watchId(t)&&(m>=1320||m<360))return true
 if(i===3)return m>=960&&m<1320||m<390&&roster[dayIndex(t-720)]===3
 return isActiveAt(n.activeStart,n.activeEnd,m)
}


export const placeNames=['Warung','Pos Ronda','Rumahku','Minimarket','Butik','Griya Perabot','Rumah Teman','Kafe','Kos Sore']

const residentTimeLines=[
 // 0: Mochi
 {
  pagi:['Pagi! Pastelnya masih hangat~','Udara pagi enak banget ya','Catnip di kebun sudah rimbun.','Sarapan dulu yuk biar semangat'],
  siang:['Yuk, berteduh di warung.','Aduh terik, adem dulu di dalam','Jam makan siang paling rame nih','Mau coba klepon?'],
  sore:['Sore gini enaknya makan kue lapis','Angin sore mulai masuk nih','Waktunya santai sambil ngemil','Bentaran lagi lampu kampung nyala'],
  malam:['Malam! Donatnya masih ada nih','Suasana malam adem banget','Jangan pulang kemaleman ya','Abis ini beres-beres warung deh'],
  dini_hari:['Hoam… aku udah istirahat dulu ya','Sudah dini hari, besok pagi lagi~','Zzz… tikus kainku mana…']
 },
 // 1: Boba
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
 // 3: Oyen (Ronda)
 {
  pagi:['Pagi! Sif ronda baru selesai nih','Matahari udah naik, waktunya rehat','Kampung aman semalaman!'],
  siang:['Hoam… lagi tidur siang abis ronda','Siang gini enaknya rebahan dulu','Nanti sore baru turun lagi ke pos'],
  sore:['Sore! Bentar lagi siapin pos ronda','Ayo cek kentongan sebelum gelap','Angin sore enak buat main kartu','Ngopi dulu, yuk.'],
  malam:['Malam! Pos ronda udah buka nih','Lampu pos terang, kopi panas ready','Jangan sampai Ngebom lho ya!','Awas Joker ngunci sampah~'],
  dini_hari:['Dini hari aman, kentongan siap!','Masih jaga ronda nih, kampung sepi','Angin dini hari dingin, ngopi dulu~','Hanya tim ronda yang masih melek!','Klak… klak… patroli jam segini']
 }
]

const residentPlaceLines={
 0:['Stok jajanan warung lagi komplit nih','Wangi pandan dari klepon nih'],
 1:['Pos Ronda paling seru kalau rame','Meja kartu udah siap buat tanding'],
 3:['Minuman dingin di kulkas baru diisi','Rak depan baru aja kurapiin'],
 4:['Warna mint lagi banyak dicari nih','Kain-kain baru udah dijemur'],
 5:['Perabot kayu baru wangi banget ya','Griya Perabot selalu adem buat mampir'],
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
  else if(q.start===w.start&&!q.done)out.push('Jangan lupa ya: '+offer(user,i).goal)
 }
 if(phase!=='dini_hari'||watchId()===i){
  if(user.coins>=200)out.push('Wah koinmu banyak banget, traktir dong!')
  else if(user.coins<20)out.push('Lagi hemat koin ya? Cek misi kampung yuk!')
  if(user.wins>=5)out.push('Jagoan remi kampung nih, udah '+user.wins+' menang!')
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
 const pool=phase==="dini_hari"&&active&&i!==3?["Aku kebagian ronda malam ini.","Sebentar, aku cek gang sebelah dulu."]:[...(residentTimeLines[i]?.[phase]||n.chatter)]
 if(active){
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
   ['Pagi! Kleponnya sudah ada?','Baru ditaburi kelapa nih~'],
   ['Burung-burung udah rame nih','Tandanya pagi cerah!'],
   ['Mau sarapan apa hari ini?','Pastel sama kue lapis deh']
  ],
  siang:[
   ['Siang terik banget ya hari ini','Teduh juga di sini.'],
   ['Kok tumben diem?','Lagi nunggu gorengannya adem.'],
   ['Duh ngantuk habis makan siang','Bagi donat yuk!']
  ],
  sore:[
   ['Sore adem banget di depan warung','Iya nih, enak buat nongkrong~'],
   ['Lampu warung bentar lagi nyala','Makin hangat suasananya!'],
   ['Nanti malam mau ke Pos Ronda?','Gas, bawa camilan ya']
  ],
  malam:[
   ['Malam ini rame juga ya di warung','Banyak yang beli pastel buat ronda'],
   ['Udah mulai malam nih, pulang yuk','Bentar lagi, habisin klepon dulu'],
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
   ['Boba rajin banget ya pagi-pagi','Iya, katanya lagi banyak pesanan']
  ],
  siang:[
   ['Siang gini adem di dekat Griya Perabot','Iya, teduh di bawah pohon'],
   ['Baju baru Boba lucu ya','Iya, mau nabung koin juga ah']
  ],
  sore:[
   ['Sore-sore enak jalan ke Griya Perabot','Gaskeun lihat perabot baru!'],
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
   ['Kamu pesan apa tadi?','Sama kayak kamu. Kok punyamu lebih enak, ya?']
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
   ['Oyen bentar lagi datang kayaknya','Mantap, makin seru nih']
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
 [[390,8],[960,5],[1080,8]]
]
const nightSchedules=[
 [[360,0],[990,8],[1140,1]],
 [[384,8],[450,5],[600,4],[1050,8],[1170,1]],
 [[384,8],[720,5],[810,8],[900,3],[1290,1]],
 [[390,8],[960,5],[1080,1]]
]
export function routine(i,m=time()){
 // Select the same shift on either side of midnight.
 const day=roster[dayIndex(m-720)]===i?nightSchedules[i]:schedules[i],t=((m%1440)+1440)%1440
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
// Shop activities are separate from quests offered by a resident.
export function residentMission(i,site,user,t=now()){
 const w=windowFor(residents[i],t),q=user.quests?.[i]
 return w.open&&routine(i,t).inside===site&&isShopOpen(site,t)&&!(q?.start===w.start&&q.done)
}
export function stationMission(site,user){
 return [0,4,5,7].includes(site)&&isShopOpen(site)&&!(user.cool?.[site]>Date.now())
}
export function light(){
 const h=minute()/60
 const ramp=(a,b)=>{const u=Math.max(0,Math.min(1,(h-a)/(b-a)));return u*u*(3-2*u)}
 const morning=ramp(5,6.5)*(1-ramp(7,10.5))
 const sunset=ramp(15,17.5)*(1-ramp(17.7,19))
 return {morning,sunset,dark:1-ramp(5,6.8)+ramp(17.6,19.25),warm:morning+sunset}
}
// Stable rival IDs. Each reply contains player, NPC, optional follow-up and answer.
const topics=[
 ["Anak kucing yang tidur di keranjang kopi itu belum punya nama, lho.",["Kopi aja, Chi.","Aku juga kepikiran itu. Coba nanti aku panggil.","Kalau dia cuek?","Goyangin stoples dulu. Pasti nengok."],["Gimana kalau Bantal?","Cocok sih. Tiap malam kepalaku dia pakai buat bantal.","Kamu bisa tidur?","Bisa. Cuma kalau mau miring mesti izin dulu."]],
 ["Aku lagi bikin pita buat adikku. Sebelahnya mint, sebelahnya apa, ya?",["Kuning muda.","Eh, iya. Kayak es lemon pakai daun mint.","Mau aku pegangin?","Boleh. Tarik dikit biar aku bisa ukur."],["Putih aja.","Ada sisa renda putih tuh. Pas ukurannya.","Adikmu suka renda?","Suka. Tirai di rumah aja pernah dia jadiin rok."]],
 ["Aku mau usul rasa es krim baru buat minimarket. Kamu mau rasa apa?",["Mangga yang asem.","Yang masih ada potongan mangganya, ya?","Pakai sambal dikit.","Lho, kok jadi rujak?"],["Cokelat dobel.","Nah, ini. Luar dalam cokelat.","Nggak enek, Mol?","Makanya beli satu dulu. Kita bagi dua."]],
 ["Aku kalau ronda bareng Bubu bisa melek semalaman. Begitu sendirian, langsung ngantuk.",["Coba jalan keliling.","Boleh juga. Sekalian lihat lampu gang yang suka kedip itu.","Mau ditemenin?","Boleh. Nanti kalau aku mulai nguap, kita jalan."],["Nyanyi pelan aja.","Pernah. Boba malah nyaut dari jendela.","Nyanyi juga?","Iya. Aku baru mau masuk reff, dia udah duluan."]],
 ["Eh, gulanya masih nempel di kumisku, nggak?",["Dikit, sebelah kiri.","Yang ini? Dari tadi aku lap yang kanan.","Nah, udah bersih.","Makasih. Tadi malu mau nyapa orang."],["Habis makan donat?","Kelihatan banget, ya? Padahal makannya pelan-pelan.","Enak nggak?","Enak. Masih anget pas aku beli."]],
 ["Tadi aku sama Cemong balapan sampai jembatan. Dia minta ulang.",["Kamu menang, ya?","Katanya aku duluan lari. Padahal dia sendiri yang bilang mulai.","Persisnya bilang apa?","“Nanti kalau aku bilang mulai…” Oh."],["Ulang aja, Mil.","Nanti deh. Napasku belum balik.","Capek juga ternyata.","Jangan bilang Cemong, ya."]],
 ["Tadi ada bunyi di atas genteng. Pelan, terus berhenti pas aku nengok.",["Mungkin ranting.","Bisa jadi. Pohon sebelah udah sampai atap.","Besok coba lihat.","Iya, kalau udah terang baru kelihatan."],["Aku tadi lewat situ.","Ya ampun. Aku sampai matiin radio biar kedengeran.","Kaget, ya?","Dikit. Lain kali lewat pintu aja, deh."]],
 ["Kalau tinggal satu kartu, aku suka dudukin ekorku sendiri.",["Kok gitu?","Kalau lagi seneng, ekorku goyang. Oyen hafal.","Terus berhasil?","Sekarang dia malah ngelihatin cara dudukku."],["Nggak kesemutan?","Banget. Pernah pas berdiri aku hampir jatuh.","Oyen lihat?","Dia yang bantuin aku bangun."]],
 ["Satu kartu di dekku punggungnya lebih pudar. Coba tebak yang mana.",["As hati?","Enam keriting. Aku baru sadar pas lagi beresin.","Masih dipakai?","Buat latihan ngocok aja."],["Kok bisa tahu?","Aku jejerin semuanya dekat jendela. Kelihatan bedanya.","Satu-satu, Ko?","Iya. Sekalian ngitung, takut ada yang kurang."]],
 ["Eh, kamu tadi lihat ada yang nyari uang receh? Aku nemu satu.",["Di mana?","Dekat pos, pas di bawah bangku.","Titip Oyen aja.","Iya, biasanya kalau ada yang hilang pada nanya ke dia."],["Coba lihat.","Nih. Pinggirnya ada bekas cat merah.","Punyaku polos.","Oke, aku tanyain yang lain dulu."]],
 ["Aku paling suka duduk dekat pintu bus. Begitu berhenti, tinggal turun.",["Kalau penuh gimana?","Ya berdiri. Kemarin malah kebagian megangin belanjaan orang.","Banyak?","Dua kantong. Satu isinya semangka."],["Aku pilih jendela.","Enak sih kalau nggak ketiduran.","Pernah kelewatan?","Dua halte. Pulangnya jalan kaki."]],
 ["Oyen ngajarin aku ngocok kartu. Sekarang udah nggak berantakan lagi.",["Coba lihat.","Sebentar, aku cari tempat yang agak luas.","Katanya udah bisa?","Iya, kalau pelan-pelan."],["Berapa lama belajarnya?","Dari kemarin. Yang lama tuh mungutin kartunya.","Ada yang hilang?","Tadi ketemu satu di sandal Oyen."]],
 ["Lulu nitip sarapan. Katanya terserah, tapi bubur nggak mau, roti juga nggak.",["Nasi uduk, Cil.","Nah, iya. Dia suka bawang gorengnya.","Minta tambah aja.","Biasanya dia ngambil punyaku juga."],["Tanya lagi aja.","Udah. Sekarang jawabnya “apa aja”.","Sama aja dong.","Makanya aku masih di sini."]],
 ["Kalau Ucil bilang mau ke pasar sebentar, aku udah tahu bakal lama.",["Suka nawar, ya?","Dia kenal semua yang jualan. Baru masuk aja udah ditanya kabar.","Kamu nungguin?","Aku tinggal belanja. Pas balik dia masih di situ."],["Kamu juga suka ngobrol.","Iya sih. Kemarin malah dia yang nyariin aku.","Lagi di mana?","Di tukang buah, lihat foto cucunya."]],
 ["Kumisku miring sebelah, ya? Tadi ketiduran nempel tembok.",["Dikit. Sini aku rapihin.","Pelan-pelan, geli.","Udah, coba lihat.","Nah, mendingan. Makasih, ya."],["Biarin aja, Hu.","Kumis pasti komen kalau lihat.","Dia udah lihat?","Udah. Dia cuma senyum. Itu yang bikin curiga."]],
 ["Tahu tadi nanya jalan pintas. Padahal jalan biasa juga paling beda dua menit.",["Kamu kasih tahu?","Iya. Aku lewat jalan biasa, sampai duluan.","Kok bisa?","Dia berhenti buat ngelus anak kucing."],["Aku juga mau tahu.","Lewat gang sempit dekat warung. Ujungnya ada pagar.","Bisa lewat situ?","Bisa, asal nggak bawa banyak barang."]],
 ["Bolu minta bantu pilih warna cangkir buat kafe. Aku malah suka dua-duanya.",["Yang hijau aja.","Aku juga lebih suka itu. Tapi katanya aku selalu milih hijau.","Mentang-mentang Pandan?","Nah, kamu juga mikir gitu, kan?"],["Satunya warna apa?","Biru muda. Bagus kalau isinya teh.","Ambil dua-duanya.","Boleh juga. Nanti tinggal pilih mau pakai yang mana."]],
 ["Kuenya tinggal sepotong. Kamu masih mau?",["Bagi dua, yuk.","Aku potong, kamu pilih dulu.","Yang kecil aja.","Yang kecil itu cokelatnya lebih banyak, lho."],["Buat kamu aja.","Beneran? Aku dari tadi ngincer bagian pinggirnya.","Yang agak gosong itu?","Iya, renyah. Tengahnya malah biasa aja."]],
 ["Tadi di hulu ada ikan gede banget. Madu sampai manggil aku dua kali.",["Segede apa, Tan?","Hampir sepanjang lenganku. Sama ekornya, sih.","Sempat dapet?","Baru mau lempar kail, udah pergi."],["Madu juga lihat?","Dia yang lihat duluan. Aku lagi sibuk ngelepas benang kusut.","Kusut kenapa?","Nyantol di kumisku. Jangan ketawa."]],
 ["Aku kalau bikin teh suka lupa udah masukin madu apa belum.",["Dicicip dulu aja.","Tadi aku cicip, manis banget. Kayaknya udah dua kali.","Tambah air dikit.","Iya, sekalian jadi dua gelas. Mau?"],["Aku juga gitu.","Kamu biasanya gimana?","Sendoknya aku keluarin.","Oh iya, jadi kalau masih di dalam berarti belum, ya?"]],
 ["Kata Ceri, aku kalau mancing sabar banget. Padahal seringnya ketiduran.",["Kalau umpannya dimakan?","Makanya kupasang lonceng kecil.","Kedengeran?","Kata Ceri sih kenceng. Aku tahunya dia yang bangunin."],["Ceri nggak ikut mancing?","Dia lebih suka duduk sambil nyanyi.","Ikannya nggak kabur?","Kalau aku bilang gitu, nanti dia ngambek."]],
 ["Tadi di kafe aku nyanyi pelan banget. Kok ada yang ikut nyambung, ya?",["Lagu apa, Cer?","Itu lho, yang sering diputar di warung. Aku cuma hafal awalnya.","Terus gimana?","Aku diem. Dia yang nyelesaiin lagunya."],["Aku tadi yang nyambung.","Pantes kayak kenal suaranya.","Kedengeran jelas?","Jelas. Bagian yang salah juga."]],
 ["Pita tadi ketawa pas aku keluar dapur. Masih ada tepung di mukaku, ya?",["Di alis, Bu.","Pantes. Tadi aku cuma cuci pipi.","Lagi bikin apa?","Roti. Baru ngaduk aja tepungnya udah ke mana-mana."],["Coba ngaca.","Lho, alisku putih sebelah.","Sebelahnya sekalian?","Nanti Pita malah manggil aku Kakek."]],
 ["Aku mau kasih Abu hadiah. Kalau aku tanya dia pengin apa, ketahuan nggak?",["Pasti. Mau kasih apa?","Celemek. Tiap bikin roti, bajunya penuh tepung.","Bikin sendiri aja.","Iya, sekalian aku tambahin saku buat resep."],["Pura-pura minta saran.","Bilangnya buat siapa, dong?","Buat teman yang suka masak.","Dia pasti langsung bilang, “Oh, kayak aku?”"]],
 ['Wijen tadi nyari aku pakai senter. Padahal aku duduk di sebelahnya.', ['Kamu diem aja?', 'Aku kedip sekali. Dia malah mundur.', 'Dikira apa?', 'Katanya ada dua kunang-kunang gede.'], ['Gelap banget, ya?', 'Lampu pos mati. Aku lagi nyari saklarnya.', 'Ketemu?', 'Ketemu. Ketutupan kalender.']],
 ['Aku bawa dua onde-onde. Yang satu kok kempes, ya?', ['Tasmu ketindih?', 'Tadi sempat aku dudukin.', 'Masih enak?', 'Enak. Sekarang muat sekali gigit.'], ['Bagi satu, dong.', 'Mau yang bulat apa yang gepeng?', 'Yang gepeng aja.', 'Nah, ini. Wijennya masih lengkap.']],
 ['Aku bikin bangku buat mancing. Coba duduk, deh.', ['Kok miring?', 'Iya, satu kakinya kependekan.', 'Ganjel aja.', 'Coba pakai sandal dulu, ya.'], ['Ringan banget!', 'Biar gampang dibawa ke sungai.', 'Bikin satu lagi, dong.', 'Boleh. Bantuin amplas, ya.']],
 ['Tadi ada awan mirip ikan di atas pos.', ['Mana?', 'Udah pecah jadi dua.', 'Jadi apa?', 'Dua ikan kecil.'], ['Kamu sempat foto?', 'Sempat, tapi ada kuping Kayu.', 'Nutupin ikannya?', 'Pas banget di mulutnya. Kayak digigit.']]
]
// Indexed by the stable resident IDs in rivals.js.
const everyday=[
 ['Aku nemu satu kaus kaki kecil di keranjang. Sebelahnya ke mana, ya?', ['Cek kolong kasur.', 'Di sana adanya tiga. Motifnya beda semua.'], ['Bikin boneka aja.', 'Tinggal tambah dua kuping kecil. Kamu mau satu?']],
 ['Jangan ketawa, ya. Aku tadi keluar pakai baju kebalik.', ['Kok baru sadar?', 'Mau ambil koin, sakunya di dalam.'], ['Bilang aja model baru.', 'Nah! Besok kamu pakai juga, ya.']],
 ['Tutup mata dulu. Coba tebak aku bawa berapa permen.', ['Tiga!', 'Tadi iya. Satu udah kumakan sambil nunggu jawabanmu.'], ['Nol.','Kok tahu? Bungkusnya masih bunyi, lho.']],
 ['Ada yang bilang tiap malam kedengeran suara gergaji dari pos.', ['Lagi ada renovasi?', 'Aku juga mikir gitu. Terus Bubu muter rekaman aku ngorok.'], ['Kamu ngorok, Yen?', 'Pelan-pelan dong. Aku masih punya wibawa di sini.']],
 ['Bisa lihat pipiku sebentar? Ada noda lagi, ya?', ['Sebelah kiri.', 'Oh, yang itu dari lahir. Coba sebelahnya.'], ['Habis makan apa?', 'Donat gula. Mestinya tadi aku pilih yang bolongnya gede.']],
 ['Aku bisa sampai jembatan dalam sepuluh lompatan.', ['Pernah dihitung?', 'Sembilan setengah. Sisanya kepleset.'], ['Kalau sambil mundur?', 'Wah. Tolong awasin kalau ada sepeda, ya.']],
 ['Aku kalau pergi suka balik lagi buat cek pintu.', ['Takut lupa ngunci?', 'Iya. Padahal kuncinya kugenggam sampai berbekas.'], ['Coba difoto.', 'Boleh juga. Asal aku ingat itu foto hari apa.']],
 ['Aku punya bantal cadangan. Sengaja nggak pernah kupakai.', ['Buat tamu?', 'Buat meluk kalau bantal utamaku dipinjam tamu.'], ['Kok disayang banget?', 'Isinya bulu dari sisirku sendiri. Lama ngumpulinnya.']],
 ['Garis di ekorku ada tujuh. Kemarin kuhitung delapan.', ['Coba hitung lagi.', 'Satu, dua… eh, ujungnya jangan digelitik.'], ['Yang satu kotoran?', 'Masuk akal. Kemarin aku duduk di atas koran basah.']],
 ['Tutup botol bekas jangan dibuang dulu, ya.', ['Buat apa?', 'Roda mobil-mobilan. Tinggal kurang satu yang merah.'], ['Kalau tutup stoples?', 'Wah, bisa bikin traktor sekalian.']],
 ['Aku pernah nyebrang sungai lewat batang pohon.', ['Nggak takut jatuh?', 'Takut. Makanya aku merangkak. Tolong rahasiakan bagian itu.'], ['Baliknya lewat mana?', 'Jembatan. Sekali aja cukup.']],
 ['Aku baru belajar bersiul. Dengerin, ya. Ffff…', ['Coba lagi.', 'Fiiit! Eh, itu aku apa burung?'], ['Bibirnya dimajuin.', 'Segini? Aduh, kumisku malah masuk mulut.']],
 ['Kalau Lulu bilang aku nyasar, jangan percaya.', ['Terus kenapa?', 'Aku hafal jalan pulang. Cuma lupa tadi mau ke mana.'], ['Lulu juga nyasar?', 'Dia sih ngikutin aku dari tadi.']],
 ['Ucil selalu bilang cuma mau lihat-lihat. Aku bawa tas ekstra sekarang.', ['Sering belanja?', 'Kemarin pulang bawa semangka. Digelindingin.'], ['Tasnya muat?', 'Kalau nggak muat, Ucil yang gendong.']],
 ['Aku latihan berdiri diam biar burung mau hinggap.', ['Berhasil?', 'Pernah. Terus aku bersin.'], ['Kok ekormu gerak?', 'Ssst. Dia belum diajak kompromi.']],
 ['Kumis sebelah kanan ini bisa buat ngukur celah pagar.', ['Kalau muat?', 'Kepalaku bisa lewat. Perut beda urusan.'], ['Sebelah kiri?', 'Itu khusus buat ngetes kuah masih panas apa nggak.']],
 ['Aku simpan daun pandan di tas. Coba cium.', ['Wangi banget.', 'Iya, kan? Sekarang saputanganku wangi bubur sumsum.'], ['Kok bau ikan?', 'Aduh, bekal kemarin!']],
 ['Aku baru belajar bikin bolu gulung.', ['Bisa digulung?', 'Bisa. Pas kulepas, dia lurus lagi.'], ['Boleh icip?', 'Boleh. Yang retak dulu, ya. Yang bagus mau kufoto.']],
 ['Madu bilang aku kalau cerita soal ikan suka berlebihan.', ['Memangnya segede apa?', 'Sebantal. Bantal kecil. Ya, bantalan jarum.'], ['Ada fotonya?', 'Ada foto airnya. Ikannya keburu nyelam.']],
 ['Aku suka bawa dua sendok kalau bepergian.', ['Buat teman?', 'Iya. Siapa tahu ada yang mau berbagi puding.'], ['Kalau pergi sendiri?', 'Yang satu buat ngorek madu di dasar stoples.']],
 ['Aku pasang lonceng kecil di ujung pancing.', ['Biar bisa tidur?', 'Hehe. Ketahuan juga.'], ['Kalau kena angin?', 'Kemarin aku bangun sebelas kali.']],
 ['Aku bisa niruin suara tiga burung.', ['Coba satu.', 'Kuk… eh, tunggu. Itu suara perutku.'], ['Belajar di mana?', 'Di pinggir sungai. Piko sampai pindah tempat mancing.']],
 ['Kalau tepung nempel di bulu abu-abu, kelihatan banget, ya?', ['Mau bikin apa?', 'Roti. Baru buka bungkusnya aja aku udah kayak kakek-kakek.'], ['Coba kibas.', 'Mundur dulu. Kemarin Pita ikut putih.']],
 ['Aku paling lama kalau bungkus kado. Pita simpulnya harus pas.', ['Biar cantik?', 'Biar narik ujungnya sekali aja langsung terbuka.'], ['Kalau kusut?', 'Itu dia. Kemarin aku sendiri yang harus buka pakai gunting.']],
 ['Ada yang lihat kalungku?', ['Yang kuning?', 'Iya. Kalau ada bunyi kring, panggil aku, ya.'], ['Coba raba lehermu.', 'Oh. Pantes bunyinya ngikutin terus.']],
 ['Aku lagi belajar bikin onde-onde.', ['Susah, ya?', 'Bikin bulatnya gampang. Biar ukurannya sama itu yang susah.'], ['Isinya apa?', 'Kacang hijau. Satu kuisi cokelat buat Arang.']],
 ['Ada serbuk kayu di ekorku, ya?', ['Dikit.', 'Tolong tepuk, dong.'], ['Habis bikin apa?', 'Rak kecil buat bumbu dapur.']],
 ['Kayu bilang sebentar. Aku udah hitung tujuh motor lewat.', ['Coba panggil.', 'Baru mau manggil, dia muncul.'], ['Lagi nunggu apa?', 'Mau sarapan bareng. Perutku udah bunyi.']]
]
// The next encounter can pick up the player's suggestion from the previous one.
const callbacks=[
 [
  ['Si Kopi udah hafal namanya! Tadi kupanggil, kupingnya gerak.', ['Terus dia bangun?', 'Nggak. Tapi sekarang aku tahu dia pura-pura tidur.'], ['Coba panggil lagi.', 'Nanti aja. Akhirnya dia tidur di keranjang, kepalaku bebas.']],
  ['Nama Bantal usulanmu itu bikin aku panik semalam.', ['Lho, kenapa?', 'Ibu teriak mau jemur Bantal. Ternyata yang beneran bantal.'], ['Ganti nama lagi?', 'Jangan. Dia udah nengok kalau dipanggil.']]
 ],
 [
  ['Aku coba saranmu, pita mint sama kuning. Adikku langsung minta dua.', ['Buat kuncir dua?', 'Satu buat dia, satu buat ekorku. Katanya biar kembar.'], ['Kuningnya cocok?', 'Cocok banget. Kayak es lemon yang kita omongin.']],
  ['Renda putih buat pita mint itu akhirnya kepakai.', ['Adikmu suka?', 'Suka. Sampai mandi pun pitanya dititipin ke aku.'], ['Masih ada sisa?', 'Ada sedikit. Pas buat dasi kupu-kupu bonekanya.']]
 ],
 [
  ['Gara-gara kamu bilang mangga, aku coba bekukan mangga sendiri.', ['Enak?', 'Enak. Cuma sendokku bengkok.'], ['Dikupas dulu, kan?', 'Nah, itu yang kelupaan.']],
  ['Aku coba bikin es cokelat dobel pilihanmu.', ['Pakai dua batang?', 'Dua batang buat esnya. Satu buat yang bikin.'], ['Boleh icip?', 'Tinggal stiknya. Itu juga udah kujilat.']]
 ],
 [
  ['Aku coba jalan keliling biar nggak ngantuk. Baru lewat satu gang, Bubu udah ngikut.', ['Mau ikut ronda?', 'Kirain begitu. Ternyata dia kira aku mau beli makan.'], ['Masih ngantuk?', 'Nggak. Bubu cerita terus sepanjang jalan.']],
  ['Aku coba nyanyi pelan. Baru dua baris, jendela Boba kebuka lagi.', ['Ikut nyanyi lagi?', 'Kali ini dia bawa tamborin.'], ['Disuruh diam?', 'Lebih parah. Disuruh naik setengah nada.']]
 ]
]
const rainyTopics=[
 ['Aduh, jemuranku. Tadi udah hampir kering.', ['Nggak ada yang angkat?', 'Mudah-mudahan. Tadi aku udah nitip sama Boba.'], ['Banyak, Chi?', 'Cuma satu. Tapi itu celemek yang mau kupakai besok.']],
 ['Kalau hujan gini, kain yang baru dicuci susah keringnya.', ['Pakai kipas aja.', 'Udah. Sekarang seisi rumah bau pewangi.'], ['Pesanannya banyak?', 'Tinggal satu rok. Untung baru diambil lusa.']],
 ['Aneh, ya. Lagi hujan gini aku malah pengin es krim.', ['Rasa apa, Mol?', 'Cokelat. Tapi kalau kamu mau mangga, kita bisa tukeran dikit.'], ['Aku pengin yang anget.', 'Roti bakar? Es krimnya taruh di atasnya aja.']],
 ['Tadi hujannya sempat pelan, kan? Aku baru mau jalan, eh, deres lagi.', ['Tunggu reda aja, Yen.', 'Iya, nanggung. Ujung ekorku aja belum kering.'], ['Nggak bawa payung?', 'Bawa. Cuma kalau ada motor lewat, kena cipratan juga.']]
]
const localTopics={
 rain:['Dengar, deh. Hujan di atas seng bunyinya kayak apa?', ['Kayak orang goreng ikan.', 'Pantas dari tadi aku lapar.'], ['Kayak tepuk tangan.', 'Coba aku membungkuk dulu. Makasih, makasih!']],
 catnip:['Eh, dari tasmu kecium bau catnip. Si kecil kalau nyium itu langsung guling-guling.', ['Suka banget, ya?', 'Iya. Habis itu minta dielus sampai tidur.'], ['Kamu juga suka?', 'Aku? Sedikit. Boleh cium sekali lagi?']],
 warung:['Pastel yang pinggirnya paling tebal itu buatku.', ['Suka yang renyah?', 'Iya. Dulu Ibu suka nyisihin pinggirannya buat aku.'], ['Isinya apa?', 'Wortel sama telur. Yang ini telurnya sengaja kubanyakin.']],
 boutique:['Aku baru sadar, semua baju yang kupajang ada warna mintnya.', ['Termasuk yang hitam?', 'Coba intip bagian dalam kerahnya.'], ['Ganti warna, yuk.', 'Oke. Hijau muda agak kebiruan gimana? Eh, mint lagi.']],
 shop:['Ada yang tiap hari beli es krim jam empat. Tebak siapa.', ['Kamu sendiri?', 'Kok langsung ketebak, sih?'], ['Boba?', 'Boba cuma nitip. Yang beli tetap aku.']],
 late:['Ssst. Tadi ada yang jawab pas aku mukul kentongan.', ['Dari pos sebelah?', 'Dari perutku. Lupa makan malam.'], ['Berapa kali?', 'Dua. Terus bunyi panjang. Kayaknya aku perlu sarapan lebih awal.']],
 cafe:['Aku niatnya cuma mau ngopi. Terus kecium bau roti panggang.', ['Pesan satu aja.', 'Kalau dibagi dua masih bisa dibilang cuma ngopi, kan?'], ['Coba tutup hidung.', 'Percuma. Kebayang menteganya meleleh.']],
 post:['Aku baru tahu kenapa bangku pos yang ujung itu selalu kosong.', ['Ada yang punya?', 'Iya. Semut satu keluarga.'], ['Kakinya goyang?', 'Nggak. Tapi kalau duduk di situ pasti kebagian nyapu.']]
}
export function conversation({show,avatar=()=>'',user},npc,lines,choices,note=''){
 const bubbles=lines.map(([mine,text])=>'<div class="bubbleRow'+(mine?' mine':'')+'">'+avatar(mine?user.avatar:npc.avatar)+'<div class="speech"><span class="speaker">'+(mine?'Kamu':npc.name)+'</span>'+text+'</div></div>').join('')
 show(npc.name,'<div class="thread" role="log">'+bubbles+'</div>'+note+'<div class="answers">'+choices+'</div>','conversation')
}
export function stories({rain=rainAt,location=()=>-1,avatar,rivals=[],effect=()=>{},user,save,show,btn,msg,world,dlg,refresh,onTask,onPlayOyen}){
 user.quests??={}
 const count=n=>n.task?user.cool?.[n.task]||0:user.rounds
 function mission(i){
  const n=offer(user,i)
  if(!n)return handle('journal')
  const win=windowFor(n),q=user.quests[i],active=q?.start===win.start
  if(n.kind){
   const progress=active&&progressText(user,n,q)
   const done=active&&q.done
   const line=done?n.finish:progress?.ready?'Sudah siap?':n.intro
   const tipKey='missionTutorial:'+user.playerId
   const first=win.open&&!user.questsDone&&!localStorage.getItem(tipKey)
   if(first)localStorage.setItem(tipKey,'1')
   const note=done?'':'<div class="questSlip"><b>'+(progress?progress.label:n.goal)+'</b><br>+'+n.reward+' koin - Ambil hadiah sebelum '+clock(n.end)+(first?'<small>MISI PERTAMAMU - Cek progres dan ambil hadiah di Misi warga.</small>':'')+'</div>'
   let choices=!win.open||done?'':!active?btn('accept'+i,'Terima misi','primary'):progress.ready?btn('claim'+i,supplies[n.kind]?'Serahkan dan ambil hadiah':'Ambil hadiah','primary'):''
   choices+=btn('journal','Misi warga')+btn('x','Tutup')
   return conversation({show,avatar,user},n,[[false,line]],choices,note)
  }
  const ready=i===0?user.fruit>=2:count(n)>q?.before
  const lines=[]
  let note='',choices=''
  if(!win.open){
   note='<div class="questSlip">'+n.title+' - '+formatDays(n.days)+' - '+clock(n.start)+'–'+clock(n.end)+'</div>'
   choices=btn('journal','Jadwal misi')
  }else if(active&&q.done)lines.push([false,n.finish])
  else{
   const label=['Aku carikan','Pilah kain untuk Boba','Main dengan Cimol',canChallenge(user,3)?'Main remi dengan Oyen':'Main remi dengan bot'][i]
   const tipKey='missionTutorial:'+user.playerId
   if(n.task){
    note='<small>Upah langsung masuk. Temui '+n.name+' lagi untuk mengambil bonus misi.</small>'
   }else if(!user.questsDone&&!localStorage.getItem(tipKey)){
    note='<small><b>MISI PERTAMAMU</b> - Temui '+n.name+' lagi untuk mengambil hadiah.</small>'
    localStorage.setItem(tipKey,'1')
   }
   lines.push([false,!active?n.intro:ready?'Sudah selesai? Sini, ada hadiah buatmu.':i===0?'Aku masih butuh dua tangkai catnip.':n.intro])
   note='<div class="questSlip"><b>'+n.goal+' (+'+n.reward+' koin)</b><br>Sebelum '+clock(n.end)+' ('+(win.end-now())+' menit kampung lagi)'+note+'</div>'
   if(active&&ready)choices=btn('claim'+i,i===0?'Ini catnipnya':'Ambil hadiah','primary')
   else if(!active||i!==0)choices=btn(active&&i===3?'playOyen':'accept'+i,label,'primary')
  }
  choices+=btn('talk'+i,'Kembali ngobrol')
  conversation({show,avatar,user},n,lines,choices,note)
 }

 const history=new Map(),pending=new Map()
 function opening(i,switching){
  const site=location(),m=minute()
  const context=i===0&&user.fruit>=2?'catnip':
   i===0&&site===0?'warung':i===1&&site===4?'boutique':i===2&&site===3?'shop':
   i===3&&timePhase(m)==='dini_hari'?'late':
   i===4&&rain()>0?'rain':site===7&&[5,11,17].includes(i)?'cafe':
   site===1&&[7,9,12].includes(i)?'post':null
  const key=user.playerId+':'+i
  const recent=history.get(key)||[]
  const pair=(dayIndex()+i+Math.floor(m/360))%2?[topics[i],everyday[i]]:[everyday[i],topics[i]]
  const next=!switching&&pending.get(key)
  if(next)pending.delete(key)
  const weatherTopic=rainyTopics[i]&&rain()>0?rainyTopics[i]:null
  const pool=[next,localTopics[context],weatherTopic,...pair].filter(Boolean)
  const topic=pool.find(t=>!recent.includes(t))||pool.find(t=>t!==recent[0])
  history.set(key,[topic,recent[0]])
  return topic
 }
 let current
 function chat(i,pick,continued=false,switching=false){
  const n=residents[i]||rivals[i]
  if(!n||!topics[i])return
  if(!pick)current={i,topic:opening(i,switching)}
  if(current?.i!==i)return
  const {topic}=current
  const lines=[[false,topic[0]]]
  if(pick){
   lines.push([true,topic[pick][0]],[false,topic[pick][1]])
   if(!continued&&topic===topics[i]&&callbacks[i])pending.set(user.playerId+':'+i,callbacks[i][pick-1])
  }
  const follow=topic[pick]?.length===4?topic[pick].slice(2):null
  if(continued&&follow)lines.push([true,follow[0]],[false,follow[1]])
  let choices=pick?(follow&&!continued?btn('continueChat'+i+pick,follow[0],'primary'):'')+
   btn('nextTopic'+i,'Ganti topik')+btn('x','Sampai nanti!'):
   btn('reply'+i+'1',topic[1][0])+btn('reply'+i+'2',topic[2][0])
  let menu=''
  const request=offer(user,i)
  if(request?.kind){
   const w=windowFor(request),q=user.quests[i],active=q?.start===w.start
   if(w.open&&!(active&&q.done))menu+=btn('mission'+i,active?'Cek misi':'Lihat misi')
  }else if(i<4){
   const w=windowFor(n),q=user.quests[i],active=q?.start===w.start
   if(w.open&&!(active&&q.done)){
    const ready=active&&(i===0?user.fruit>=2:count(n)>q.before)
    menu+=ready?btn('claim'+i,i===0?'Serahkan catnip':'Ambil hadiah','primary'):btn('mission'+i,active?'Cek misi':'Lihat misi')
   }else if(!w.open)menu+=btn('journal','Jadwal misi')
  }
  if(canChallenge(user,i))menu+=btn('duel'+i,'Main remi')
  if(menu)choices+='<div class="chatMenu">'+menu+'</div>'
  conversation({show,avatar,user},n,lines,choices)
  const thread=dlg?.querySelector?.(".thread")
  if(thread)thread.scrollTop=thread.scrollHeight
 }
 return function handle(a){
  const target=/^(?:talk|chat|nextTopic|mission|accept|claim|meet)([0-3])$/.exec(a)||/^(?:reply|continueChat)([0-3])[12]$/.exec(a)
  if(target&&!isResidentActive(+target[1])){
   msg(residents[+target[1]].name+' lagi tidur. Coba mampir nanti.')
   return true
  }
  if(/^shopWait[03457]$/.test(a)){
   const i=Number(a.at(-1)),h=shopHours[i]
   if(!isShopOpen(i)){
    show(placeNames[i]+' sedang tutup','<p>Buka '+clock(h.open)+'–'+clock(h.close)+'.</p>'+btn('x','Kembali','primary wide'))
   }else{
    dlg.close();world().go(i)
   }
  }else if(a==='journal'||a==='shopHours'){
   effect('journal')
   const m=minute(),shops=a==='shopHours'
   const tabs='<div class="menuTabs">'+btn('journal','Misi warga',shops?'':'primary')+btn('shopHours','Jam buka',shops?'primary':'')+'</div>'
   const rows=shops?Object.entries(shopHours).map(([idx,h])=>{
    const open=isShopOpen(+idx,m)
    return '<div><b>'+placeNames[+idx]+'</b><small>'+clock(h.open)+'–'+clock(h.close)+'</small><strong>'+(open?'Buka':'Tutup')+'</strong></div>'
   }):[0,1,2,3,...guestIds(user)].map(i=>{
    const n=offer(user,i)
    const w=windowFor(n),q=user.quests?.[i],active=w.open&&q?.start===w.start,done=active&&q.done
    if(n.kind){
     const progress=active&&progressText(user,n,q)
     const status=done?'Selesai':progress?.ready?'Hadiah siap diambil':active?progress.label:w.open?n.title:formatDays(n.days)+' '+clock(n.start)+'-'+clock(n.end)
     const action=!w.open||done?'':btn('mission'+i,progress?.ready?'Ambil':active?'Cek':'Lihat','primary')
     return '<div><b>'+n.name+'</b><small>'+status+'</small>'+action+'<details><summary>'+(i<4?placeNames[routine(i).inside]||'Di jalan':'Titipan hari ini')+'</summary>'+n.goal+' (+'+n.reward+' koin) - Sebelum '+clock(n.end)+'</details></div>'
    }
    const ready=active&&!done&&(i===0?user.fruit>=2:count(n)>q.before)
    const status=ready?'Temui '+n.name+' untuk '+(i===0?'menyerahkan 2 catnip':'mengambil hadiah'):active&&!done?n.goal:w.open&&!done?'Bisa diterima' :''
    const p=routine(i),where=isResidentActive(i,m)?(p.inside==null?'Menuju '+placeNames[p.to]:placeNames[p.inside]):'Istirahat'
    return '<div><b>'+n.name+'</b><small>'+(status?status+'<br>':'')+formatDays(n.days)+', '+clock(n.start)+'–'+clock(n.end)+'</small>'+
     (done?'<strong>Selesai</strong>':w.open?btn('meet'+i,'Temui','primary'):'')+
     '<details><summary>'+n.title+'</summary>'+(done?'':n.goal+'<br>')+where+' – Aktif '+clock(n.activeStart)+'–'+clock(n.activeEnd)+'</details></div>'
   })
   show('Jadwal kampung','<small class="scheduleTime">'+dayName()+', '+clock(m)+'</small>'+tabs+(shops?'':'<small>Tanda seru menandai misi warga. Ikon koin menandai pekerjaan berupah.</small>')+'<div class="diary">'+rows.join('')+'</div>','journal')
  }else if(/^mission[0-9]{1,2}$/.test(a)){
   mission(+a.slice(7))
  }else if(/^nextTopic[0-9]{1,2}$/.test(a)){
   chat(+a.slice(9),0,false,true)
  }else if(/^(chat|talk)[0-9]{1,2}$/.test(a)){
   const i=+a.slice(4)
   if(a.startsWith('talk'))effect('greet',{volume:.73,rate:.94+(i%4)*.04})
   chat(i)
  }else if(/^reply[0-9]{1,2}[12]$/.test(a)){
   chat(+a.slice(5,-1),+a.at(-1))
  }else if(/^continueChat[0-9]{1,2}[12]$/.test(a)){
   chat(+a.slice(12,-1),+a.at(-1),true)
  }else if(a==='playOyen'){
   return handle('accept3')
  }else if(/^(accept|claim|meet)[0-9]{1,2}$/.test(a)){
   const i=Number(a.match(/\d+$/)[0]),n=offer(user,i)
   if(!n)return handle('journal')
   const w=windowFor(n),q=user.quests[i]
   if(n.kind&&!a.startsWith('meet')){
    if(!w.open)return handle('journal')
    if(a.startsWith('accept')&&q?.start!==w.start){
     user.quests[i]={kind:n.kind,start:w.start,before:amount(user,n)}
     save('profile',user)
    }else if(a.startsWith('claim')&&q?.start===w.start&&!q.done&&progressText(user,n,q).ready){
     if(supplies[n.kind]){
      if(inventory(n)==='fish')user.fish.splice(-supplies[n.kind])
      else user.fruit-=supplies[n.kind]
     }
     q.done=true
     user.questsDone=(user.questsDone||0)+1
     credit(user,'quest',n.reward,i+'-'+q.start)
     save('profile',user)
     refresh({kind:'coin',amount:n.reward})
    }
    mission(i)
    return true
   }
   if(a.startsWith('meet')){dlg.close();world().go(20+i)}
   else if(a.startsWith('accept')&&w.open){
    if(n.task&&(!isShopOpen(n.task)||routine(i).inside!==n.task)){
     dlg.close();msg(n.name+' sedang tidak bertugas');return true
    }
    if(q?.start!==w.start){
     user.quests[i]={start:w.start,before:count(n)}
     save('profile',user)
    }else if(q.done||i===0||count(n)>q.before){mission(i);return true}
    dlg.close()
    if(n.task&&onTask)onTask(n.task)
    else if(i===3&&onPlayOyen)onPlayOyen()
    else msg(n.goal)
   }else if(a.startsWith('claim')&&w.open&&q?.start===w.start&&!q.done&&(i===0?user.fruit>=2:count(n)>q.before)){
    if(i===0)user.fruit-=2
    q.done=true;user.questsDone=(user.questsDone||0)+1;credit(user,'quest',n.reward,i+'-'+q.start);save('profile',user);refresh({kind:'coin',amount:n.reward});mission(i)
   }else{effect('greet',{volume:.73,rate:.94+i*.04});mission(i)}
  }else return false
  return true
 }
}
