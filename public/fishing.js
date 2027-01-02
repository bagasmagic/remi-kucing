import {rainAt,ripples,shower} from './weather.js'
export const species=[
 ['Wader','#99d6dd',9],['Nila','#aa9cdf',14],['Ikan mas','#ff9e34',20],
 ['Cupang','#f15a76',28],['Koi','#fff1cc',40]
]
// Pixel bounds in the transparent 1254px atlas, including fin margins.
const frames=[[26,102,580,254],[641,27,580,393],[9,431,601,368],[635,422,601,413],[11,865,605,349]]
let atlas
export function drawFish(g,id,x,y,width,direction=1){
 if(!atlas&&typeof Image!=='undefined'){
  atlas=new Image()
  atlas.decoding='async'
  atlas.src='fish.png'
 }
 if(!atlas?.naturalWidth)return
 const [u,v,w,h]=frames[id]
 const height=width*h/w
 g.save()
 g.translate(x,y);g.scale(direction,1)
 g.drawImage(atlas,u,v,w,h,-width/2,-height/2,width,height)
 g.restore()
}
export function fishIcon(id,width=52){
 return '<svg aria-hidden="true" style="width:'+width+'px;height:'+width*frames[id][3]/frames[id][2]+'px;vertical-align:middle;flex:none;overflow:hidden" viewBox="'+frames[id].join(' ')+'"><image href="fish.png" width="1254" height="1254"/></svg>'
}
export function fishing(user,{show,btn,store,dlg,effect,canDecorate,feed,onStyleChange,hasSpace}){
 const basket=()=>user.fish??=[]
 const tank=()=>user.tank??=[]
 const icon=fishIcon
 const link=()=>btn('bag','Buka tas','wide')
 function list(place){
  const home=place===2&&canDecorate()&&user.decor.includes(5)&&!user.hiddenDecor.includes(5)
  const row=(id,action)=>'<div style="display:flex;align-items:center;gap:6px;margin:8px 0">'+icon(id)+'<b style="flex:1">'+species[id][0]+'</b>'+action+'</div>'
  const contents=species.map(([,color,price],id)=>{
   const count=basket().filter(n=>n===id).length
   if(!count)return ''
   return row(id,'×'+count+' '+(home?btn('fishPut'+id,'Masukkan','primary',tank().length>=2):price+' koin'))
  }).join('')
  show(home?'Akuarium':'Hasil pancing',
   (home?'<b>Penghuni — '+tank().length+'/2</b>'+(tank().length?tank().map(id=>row(id,btn('fishTake'+id,'Ambil','',!hasSpace()))).join('')+btn('fishFeed','Beri makan','wide'):'<p>Masih kosong.</p>')+'<hr>':'')+
   '<b>Ikan di tas — '+basket().length+'</b>'+(contents||(place===-1?'':'<p>Pancing ikan di sungai.</p>'))+
   (contents&&!home?'<p>Jual di Warung atau simpan di akuarium.</p>':'')+
   (place===2&&!home&&canDecorate()?'<small>Akuarium tersedia di Griya Perabot.</small>':'')+
   (place===-1?btn('go17','Ke tempat mancing','primary wide'):''))
 }
 function cast(){
  if(!hasSpace()){show('Tas penuh','<p>Jual ikan di Warung atau pindahkan ke akuarium dulu.</p>'+link());return}
  show('Mancing di kali','<canvas width="640" height="342" style="display:block;width:100%;max-height:36vh;border-radius:16px;border:2px solid #493638"></canvas><p aria-live="polite" style="min-height:2.6em;margin:8px 0"></p><button data-pad-fish type="button" class="primary wide">Lempar kail</button>','fishing')
  const canvas=dlg.querySelector('canvas'),g=canvas.getContext('2d'),button=dlg.querySelector('.primary'),hint=dlg.querySelector('p')
  let phase='ready',bite=0,hits=0,miss=0,center=0,start=0,deadline=0
  const flight=740,reel=530
  const stages=[{radius:52,speed:.0032},{radius:37,speed:.0042},{radius:24,speed:.0053}]
  const marker=t=>160+126*Math.sin((t-start)*stages[hits].speed)
  const clamp=n=>Math.min(1,Math.max(0,n))
  function round(t){
   phase='pull';button.disabled=false;start=t;center=hits===1?75+Math.random()*45:205+Math.random()*40
   hint.textContent='Tarik di zona hijau — '+hits+'/3 berhasil — '+(3-miss)+' kesempatan'
   button.textContent='Tarik!'
  }
  function finish(reason){
   phase='done'
   // No species-specific cues before the catch is landed.
   const r=Math.random(),id=r<.34?0:r<.61?1:r<.81?2:r<.94?3:4
   if(!reason){basket().push(id);store({kind:'fish',amount:1,id})}
   show(reason?'Ikan lepas!':'Dapat '+species[id][0]+'!',(reason?'<p>'+reason+'</p>':'<div class="caughtFish" style="text-align:center">'+icon(id,158)+'</div><p>Masuk tas — '+species[id][2]+' koin di Warung.</p>')+btn('fishAgain','Mancing lagi','primary wide')+link())
  }
  hint.textContent='Sentak saat pelampung tenggelam. Tarik 3 kali di zona hijau.'
  function tap(){
   const t=performance.now()
   if(phase==='ready'){
    phase='cast';start=t;button.disabled=true
    bite=t+flight+1300+Math.random()*2400
    hint.textContent='Kail meluncur ke air…';button.textContent='Melempar…'
   }else if(phase==='wait'){
    if(t<bite)return finish('Terlalu cepat. Tunggu sampai muncul tulisan Sentak!')
    if(t>bite+1650)return finish('Terlambat menyentak kail.')
    deadline=t+18000;round(t)
   }else if(phase==='pull'){
    if(t>deadline)return finish('Waktu menarik habis.')
    if(Math.abs(marker(t)-center)<=stages[hits].radius){
     hits++;phase='reel';start=t;deadline+=reel
     button.disabled=true;button.textContent='Menarik…'
     hint.textContent=hits===3?'Angkat ikannya!':'Tarikan '+hits+' berhasil! Zona berikutnya lebih sempit.'
     effect('select')
    }else if(++miss===3)finish('Tali putus. Tarik di zona hijau.')
    else {round(t);hint.textContent='Meleset! Sisa '+(3-miss)+' kesempatan — '+hits+'/3 berhasil'}
   }
  }
  button.onclick=tap;canvas.onclick=tap;button.focus()
  g.scale(2,2)
  const water=g.createLinearGradient(0,0,0,171)
  water.addColorStop(0,'#287779');water.addColorStop(1,'#75d4bf')
  function oval(x,y,w,h,color){
   g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()
  }
  function draw(t){
   if(!dlg.open||!canvas.isConnected||phase==='done')return
   if(phase==='cast'&&t-start>=flight){
    phase='wait';button.disabled=false;button.textContent='Tunggu…'
    hint.textContent='Tunggu sampai pelampung tenggelam…'
   }
   if(phase==='reel'&&t-start>=reel){
    if(hits===3)return finish()
    round(t)
   }
   const hooked=phase==='pull',dip=phase==='wait'&&t>=bite
   if(dip&&t>bite+1650)return finish('Terlambat menyentak kail.')
   if(hooked&&t>deadline)return finish('Waktu menarik habis.')
   if(dip&&button.textContent!=='Sentak!'){button.textContent='Sentak!';hint.textContent='Ada yang menggigit!';effect('bell')}
   g.fillStyle=water;g.fillRect(0,0,320,171)
   for(let j=0;j<32;j++)oval((j*73+t*.026)%360-20,8+j*43%158,5+j%12,1,'#dbfff657')
   for(let j=0;j<4;j++){
    const x=24+j*85,y=17+Math.sin(j*8)*8
    oval(x,y+3,21,10,'#24695d');oval(x,y,20,10,'#93be59')
    if(j%2)oval(x,y-4,6,4,'#ffbdcc')
   }
   const rain=rainAt()
   if(rain){
    const clock=matchMedia('(prefers-reduced-motion: reduce)').matches?0:t
    ripples(g,clock,rain,26,(a,b)=>[a*320,b*171])
    shower(g,clock,320,171,rain)
   }
   const casting=phase==='cast',pulling=phase==='reel',ready=phase==='ready'
   const flightPos=ready?0:casting?clamp((t-start)/flight):1
   const progress=pulling?clamp((t-start)/reel):0
   const strain=Math.sin(progress*Math.PI)
   const landed=hits-(pulling?1-progress:0)
   const bob=2*Math.sin(t*.005)
   const x=51+178*flightPos-54*landed+flightPos*Math.sin(t*.004)*5
   const y=91-12*flightPos-69*Math.sin(flightPos*Math.PI)-strain*27+bob
   const splash=phase==='wait'?clamp((t-start-flight)/430):progress
   const attached=hooked||pulling||dip
   const approach=phase==='wait'?clamp((t-bite+850)/850):0
   const drift=153+Math.sin(t*.0016)*106
   const fx=attached?x+9:drift+(x+9-drift)*approach
   const fy=attached?y+17+Math.sin(t*.017)*3:105+bob
   // A single underwater silhouette conceals both the species and its rarity.
   g.save();g.translate(fx,fy)
   g.scale(attached||Math.cos(t*.0016)<0?-1:1,1)
   g.rotate(attached ? .18*Math.sin(t*.022)-strain*.7:.06*Math.sin(t*.006))
   g.fillStyle='#133f50a6';g.beginPath()
   g.moveTo(23,0);g.bezierCurveTo(8,-12,0,-9,-11,-4)
   g.quadraticCurveTo(-17,-4,-24,-9+3*Math.sin(t*.012))
   g.lineTo(-24,8+3*Math.sin(t*.012));g.lineTo(-11,4)
   g.quadraticCurveTo(9,13,23,0);g.fill();g.restore()
   // The flexible rod follows through on the cast and bends under tension.
   const swing=clamp(flightPos*2.7)
   const tipX=30+71*swing-54*strain,tipY=46-31*Math.sin(swing*Math.PI)-34*strain
   g.lineCap='round'
   g.beginPath();g.moveTo(-5,158);g.quadraticCurveTo(19+45*swing,22-strain*14,tipX,tipY)
   g.strokeStyle='#50352c';g.lineWidth=5;g.stroke()
   g.strokeStyle='#ffc26b';g.lineWidth=2.5;g.stroke()
   g.strokeStyle='#fff7da';g.lineWidth=1.2;g.beginPath();g.moveTo(tipX,tipY)
   g.quadraticCurveTo((tipX+x)/2,(tipY+y)/2+(attached?0:11),x,y);g.stroke()
   if(!ready&&!casting){
    for(let j=0;j<3;j++){
     const f=(t*.00065+j/3)%1
     g.globalAlpha=1-f;g.beginPath();g.ellipse(x,86,9+f*36,4+f*12,0,0,Math.PI*2);g.stroke()
    }
    if(splash>0&&splash<1)for(let j=-4;j<=4;j++){
     g.globalAlpha=1-splash
     oval(x+j*10*splash,85-(25+12*Math.cos(j*3))*Math.sin(splash*Math.PI),2,3,'#e6ffff')
    }
    g.globalAlpha=1
   }
   if(!dip){oval(x,y,7,11,'#493638');oval(x,y,5.5,9,'#ff6141');oval(x,y+2,5.5,3,'#fff6dc')}
   else{g.fillStyle='#fff6cb';g.font='bold 27px Nunito';g.fillText('!',x-4,y-17)}
   const radius=stages[hits]?.radius
   if(hooked){
    g.fillStyle='#513b3a';g.fillRect(18,126,284,23)
    g.fillStyle='#84e891';g.fillRect(center-radius,129,2*radius,17)
    g.fillStyle='white';g.fillRect(marker(t)-3,123,6,29)
    g.fillStyle='#ffda77';g.fillRect(18,155,284*(deadline-t)/18000,4)
   }
   requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
 }
 function act(a,place){
  if(a==='fishList')list(place)
  else if(a==='fishAgain'&&place===-1)cast()
  else if(a==='fishFeed'&&place===2&&canDecorate()&&tank().length){dlg.close();feed()}
  else if(/^fish(Put|Take)[0-4]$/.test(a)){
   const id=+a.at(-1),take=a.startsWith('fishTake')
   if(place!==2||!canDecorate()||!user.decor.includes(5)||user.hiddenDecor.includes(5))return true
   const from=take?tank():basket(),to=take?basket():tank(),index=from.indexOf(id)
   if(index>=0&&(take?hasSpace():to.length<2)){
    from.splice(index,1)
    to.push(id)
    effect('place');store()
    onStyleChange?.()
   }
   list(place)
  }else return false
  return true
 }
 return {act,cast}
}
