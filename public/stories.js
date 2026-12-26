// One real second represents one minute in Kampung Sore.
const epoch=Number(localStorage.getItem('kampungOrigin'))||Date.now()-480000
localStorage.setItem('kampungOrigin',epoch)
export const now=()=>Math.floor((Date.now()-epoch)/1000)+Number(localStorage.getItem('skipTime')||0)
export const minute=()=>((now()%1440)+1440)%1440
export const clock=m=>[Math.floor(m/60)%24,m%60].map(n=>('0'+n).slice(-2)).join(':')
export const residents=[
 {name:'Mochi',avatar:1,start:360,end:720,title:'Bikin es jeruk',intro:'Panas banget ya hari ini! Aku lagi kepengin bikin es jeruk nih, tapi jeruk di kafe abis. Kalau lewat kebun, nitip dua dong!',finish:'Asik, wangi banget jeruknya! Makasih ya, nanti mampir lagi.',goal:'Bawa 2 jeruk',reward:38,chatter:['Es jeruknya seger nih~','Kopi panas juga ready!','Nungguin yang mampir…','Jeruk di kebun udah mateng belum ya?']},
 {name:'Oyen',avatar:2,start:600,end:1020,title:'Berantakin kain',intro:'Aduh, kain pesanan buat pita adikku malah kecampur semua di rak. Bantuin pilah sebentar yuk biar cepet kelar!',finish:'Nah gitu dong, rapih lagi! Makasih banget udah bantuin.',goal:'Pilah kain di Butik Pita',reward:25,task:4,chatter:['Warna mint paling lucu deh','Aduh kainnya nyangkut lagi','Abis ini ngopi ah…','Kalau butuh baju baru, cek aja!']},
 {name:'Cimol',avatar:3,start:900,end:1260,title:'Iseng tebak kartu',intro:'Lagi sepi nih di minimarket. Daripada ngantuk, temenin aku main tebak urutan kartu yuk sekali aja!',finish:'Mantap juga ingatanmu! Besok aku bikin yang lebih ngecoh ah.',goal:'Main tebak kartu sama Cimol',reward:30,task:3,chatter:['Sepi nih, pada ke mana ya?','Camilan dingin masih banyak!','Latihan ingatan biar jago remi~','Sore gini enak minum yang seger']},
 {name:'Boba',avatar:4,start:1080,end:1800,title:'Ramein pos ronda',intro:'Sore-sore gini pos masih sepi nih. Main remi satu ronde yuk, biar rame lagi suara kartu di sini!',finish:'Nah gini kan seru, gak sunyi lagi posnya. Kapan-kapan gas lagi!',goal:'Main 1 ronde remi',reward:35,chatter:['Gas remi yuk!','Jangan sampai Ngebom lho ya','Awas Joker ngunci sampah~','Malam ini anginnya adem banget']}
]
export function residentChatter(i,t=Date.now()/1000){
 const lines=residents[i]?.chatter
 if(!lines?.length)return ''
 const cycle=Math.floor((t+i*3.7)%12)
 if(cycle>4)return ''
 const pick=Math.floor((t+i*3.7)/12)%lines.length
 return lines[pick]
}
// Arrival times. The last 24 village minutes of each stay are spent walking.
const schedules=[
 [[300,6],[360,0],[990,6],[1140,1],[1320,6]],
 [[450,5],[600,4],[1050,6],[1170,1],[1360,6]],
 [[720,5],[810,6],[900,3],[1290,1],[1410,6]],
 [[390,6],[960,5],[1080,1]]
]
export function routine(i,m=(Date.now()-epoch)/1000+Number(localStorage.getItem('skipTime')||0)){
 const day=schedules[i],t=((m%1440)+1440)%1440
 const j=day.findLastIndex(([at])=>at<=t)
 const [at,from]=day.at(j),[next,to]=day[(j+1)%day.length]
 const elapsed=(t-at+1440)%1440,left=(next-t+1440)%1440
 const walking=from!==to&&left<=24
 return {from,to,inside:walking?null:from,progress:walking?1-left/24:0,
  indoor:Math.min(1,day.at(j===-1?-2:j-1)[1]===from?1:elapsed/4,from===to?1:(left-24)/4),leaving:left<28}
}
export function windowFor(n){
 const t=now(),start=Math.floor((t-n.start)/1440)*1440+n.start,end=start+n.end-n.start
 return {start,end,open:t<end,next:start+1440}
}
export function light(){
 const h=minute()/60
 return {dark:Math.max(0,Math.min(1,(Math.abs(h-12)-5)/2)),warm:Math.max(0,1-Math.abs(Math.abs(h-12)-6))}
}
export function stories({user,save,show,btn,msg,world,dlg,refresh}){
 user.quests??={}
 const count=n=>n.task?user.cool[n.task]||0:user.rounds
 function talk(i){
  const n=residents[i],win=windowFor(n),q=user.quests[i],active=q?.start===win.start
  const ready=i===0?user.fruit>=2:count(n)>q?.before
  let content='<p>'+n.intro+'</p>'
  if(!win.open)content+='<p>Aku lagi santai dulu, ketemu lagi jam '+clock(n.start)+'–'+clock(n.end)+' ya!</p>'+btn('journal','Lihat jadwal','wide')
  else if(active&&q.done)content='<p>'+n.finish+'</p><p>Makasih buat hari ini, besok ngobrol lagi ya.</p>'
  else content+='<p class="balance">'+n.goal+' · +'+n.reward+' koin</p><p>Sebelum '+clock(n.end)+' · '+(win.end-now())+' menit kampung lagi</p>'+(active?btn('claim'+i,'Serahkan','primary wide',!ready):btn('accept'+i,'Boleh, ayo!','primary wide'))
  show(n.name+' · '+n.title,content)
 }
 return function handle(a){
  if(a==='journal'){
   show('Jam kampung · '+clock(minute()),'<small>Satu menit kampung = satu detik. Cek siapa aja yang lagi nongkrong sekarang.</small><div class="diary">'+residents.map((n,i)=>{
    const w=windowFor(n),q=user.quests[i]
    const p=routine(i),where=['Kafe & Warung','Pos Ronda','Rumahku','Minimarket','Butik Pita','Griya Kayu','Rumah Teman'];return '<div><b>'+n.name+' · '+clock(n.start)+'–'+clock(n.end)+'</b><small>'+(p.inside==null?'Jalan ke '+where[p.to]:where[p.inside])+' · '+(w.open&&q?.start===w.start?q.done?'Berhasil!':n.goal:n.title)+'</small>'+btn(w.open?'meet'+i:'wait'+i,w.open?'Samperin':'Tunggu',w.open?'primary':'')+'</div>'
   }).join('')+'</div>')
  }else if(/^(accept|talk|claim|wait|meet)[0-3]$/.test(a)){
   const i=+a.at(-1),n=residents[i],w=windowFor(n),q=user.quests[i]
   if(a.startsWith('meet')){dlg.close();world().go(20+i)}
   else if(a.startsWith('wait')){
    show('Tunggu sampai '+clock(n.start)+'?', '<p>Waktu bakal maju ke jam itu ya.</p>'+btn('skip'+i,'Tunggu','primary wide'))
   }else if(a.startsWith('accept')&&w.open){
    user.quests[i]={start:w.start,before:count(n)}
    save('profile',user);dlg.close();msg(n.goal)
   }else if(a.startsWith('claim')&&w.open&&q?.start===w.start&&!q.done&&(i===0?user.fruit>=2:count(n)>q.before)){
    if(i===0)user.fruit-=2
    q.done=true;user.questsDone=(user.questsDone||0)+1;user.coins+=n.reward;save('profile',user);refresh();talk(i)
   }else talk(i)
  }else if(/^skip[0-3]$/.test(a)){
   const i=+a.at(-1),w=windowFor(residents[i])
   if(!w.open)localStorage.setItem('skipTime',+localStorage.getItem('skipTime')+w.next-now())
   dlg.close();world().go(20+i)
  }else return false
  return true
 }
}
