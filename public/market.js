import {outfitIcon} from './actor.js'
import {preview} from './furnish.js'
export const items={
 outfit:[['Kaus Jalan',0],['Varsity Ceri',65],['Pelaut',110],['Hoodie Mint',150],['Songket Plum',210],['Jaket Denim',175],['Kimono Senja',240],['Jubah Juara',320],['Jersey Nomor 10',125]],
 decor:[null,['TV tabung',180],['Kulkas mint',230],['Poster juara',175],['Sofa madu',300],['Akuarium',400]],
 skin:[['Telapak laut',0],['Hati kopi',110],['Wajik giok',170],['Raja (Terbatas)',260],['Surya (Terbatas)',360],['Jawara Oyen',0],['Arus Emas',0],['Mahkota Jawara',0],['Malam Kentongan',0]]
}
export const CATNIP_STACK=5
export const bagTiers=[['Tas Kecil',0,6],['Tas Sedang',140,12],['Tas Besar',280,20]]
export const bagCap=u=>(bagTiers[u?.bag]||bagTiers[0])[2]
export function bagSlots(u){
 const slots=[]
 let rem=Math.max(0,Math.floor(Number(u?.fruit)||0))
 while(rem>0){
  const n=Math.min(CATNIP_STACK,rem)
  slots.push({type:'catnip',name:'Catnip',count:n,maxStack:CATNIP_STACK})
  rem-=n
 }
 for(const id of u?.fish||[])slots.push({type:'fish',id,count:1,maxStack:1})
 const extras=Array.isArray(u?.bagItems)?u.bagItems:[]
 for(const it of extras){
  if(!it||typeof it!=='object')continue
  const ms=Number.isInteger(it.maxStack)&&it.maxStack>0?it.maxStack:(it.stackable?CATNIP_STACK:1)
  let q=Math.max(0,Math.floor(Number(it.qty)||1))
  while(q>0){
   const n=Math.min(ms,q)
   slots.push({type:String(it.id||'item'),name:String(it.name||'Barang'),count:n,maxStack:ms})
   q-=n
  }
 }
 return slots
}
export const bagUsed=u=>bagSlots(u).length
export function bagSpaceFor(u,type='catnip',maxStack=type==='catnip'?CATNIP_STACK:1){
 const freeSlots=Math.max(0,bagCap(u)-bagUsed(u))
 if(type==='catnip'){
  const rem=Math.max(0,Math.floor(Number(u?.fruit)||0))%CATNIP_STACK
  const partial=rem?CATNIP_STACK-rem:0
  return freeSlots*CATNIP_STACK+partial
 }
 return freeSlots*maxStack
}
export function placedDecor(u){
 const hidden=new Set(Array.isArray(u?.hiddenDecor)?u.hiddenDecor:[])
 return (Array.isArray(u?.decor)?u.decor:[]).filter(k=>!hidden.has(k))
}
export const houseStyles={
 wall:[
  ['Krem hangat',0,'#f9dea7','#c58458','#99543b'],
  ['Hijau sage',70,'#c9dfc5','#8aa88b','#537054'],
  ['Biru laut',95,'#bfd8e8','#7ea4bd','#43647a'],
  ['Terakota senja',120,'#f1c0a3','#b97a5a','#7f4632'],
  ['Lavender santai',150,'#ddd2ee','#9b8ab7','#5e4f78']
 ],
 floor:[
  ['Kayu jati',0,'none','#b67c4c'],
  ['Kayu terang',75,'brightness(1.22) saturate(.75)','#d7ad7d'],
  ['Kayu gelap',100,'brightness(.72) saturate(.95)','#784d30'],
  ['Tegel krem',130,'brightness(1.28) saturate(.22) contrast(.92)','#e8dfc8'],
  ['Tegel toska',165,'hue-rotate(138deg) saturate(.78) brightness(1.02)','#6fa8a2']
 ],
 rug:[
  ['Biru klasik',0,'#3f7890','hue-rotate(-32deg) saturate(.8)'],
  ['Merah marun',65,'#9e3c42','hue-rotate(140deg) saturate(.95) brightness(.95)'],
  ['Hijau zamrud',90,'#2f7a5c','hue-rotate(-68deg) saturate(.95)'],
  ['Kuning kunyit',125,'#c98c24','hue-rotate(-145deg) saturate(1.1) brightness(1.08)'],
  ['Ungu anggrek',160,'#764b8c','hue-rotate(85deg) saturate(.95)']
 ]
}
export const unlockRules={
 'decor-3':{stat:'wins',min:3,label:'Menang 3 ronde remi'},
 'decor-5':{stat:'matchWins',min:1,label:'Menangi satu pertandingan'},
 'skin-5':{stat:'oyenReward',min:10,label:'Menangi 10 duel Oyen'},
 'skin-6':{stat:'tournamentReward',min:1,label:'Juara turnamen publik 4 pemain'},
 'skin-7':{stat:'tournamentReward',min:1,label:'Juara turnamen publik 8 pemain'},
 'skin-8':{stat:'tournamentReward',min:1,label:'Juara festival kampung'},
 'skin-3':{stat:'wins',min:5,label:'Menang 5 ronde remi'},
 'skin-4':{stat:'cekiCatches',min:2,label:'Tangkap Ceki 2×'},
 'outfit-4':{stat:'questsDone',min:3,label:'Selesaikan 3 misi warga'},
 'outfit-5':{stat:'rounds',min:5,label:'Main 5 ronde remi'},
 'outfit-6':{stat:'wins',min:4,label:'Menang 4 ronde remi'},
 'outfit-7':{stat:'matchWins',min:1,label:'Menangi satu pertandingan'}
}
export function styleSwatch(kind,i){
 const [, ,base,trim,edge]=houseStyles[kind][i]
 const ink='#542f26',cream='#ffefce'
 const art=kind==='wall'?
  '<path fill="'+base+'" d="M7 12L30 5L54 12V41L30 48L7 41Z"/><path fill="'+trim+'" d="M30 5L54 12V41L30 48Z"/><path fill="none" stroke="'+edge+'" stroke-width="4" d="M9 37L30 43L52 37"/><path fill="'+cream+'" d="M12 18L24 14V25L12 29Z"/><path d="M18 16V27"/>':
 kind==='floor'?
  '<path fill="'+trim+'" d="M3 20L30 7L57 20V30L30 44L3 30Z"/><path fill="#fff4d03b" d="M3 20L30 7L57 20L30 34Z"/><path fill="none" d="M30 34V44M16 14L43 27M43 14L'+(i>=3?'16 27':'30 21')+'"/>'+
  (i>=3?'<path fill="#fff8da99" d="M16 14L30 7L43 14L30 21ZM16 27L30 21L43 27L30 34Z"/>':'<path stroke-width="1" d="M10 20l7 4M33 13l6 3M32 27l4 2"/>'):
  '<path stroke-width="3" d="M10 19L4 27M14 26L8 34M19 33L13 41M45 8L51 14M51 16L56 21"/><path fill="'+base+'" d="M6 19L42 7L55 32L18 45Z"/><path fill="none" stroke="'+cream+'" d="M12 21L40 12L49 30L20 40Z"/><path fill="'+cream+'" stroke="none" d="M20 29L28 18L41 23L33 34Z"/>'
 return '<svg class="material" viewBox="0 0 60 52" aria-hidden="true" stroke="'+ink+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">'+art+'</svg>'
}
const backMotifs=(()=>{
 const cream='#fff5dc',ink='#382523'
 const star=(x,y,r,f,s='none',w=1)=>'<path fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'" d="M'+x+' '+(y-r)+'L'+(x+r*.32)+' '+(y-r*.32)+'L'+(x+r)+' '+y+'L'+(x+r*.32)+' '+(y+r*.32)+'L'+x+' '+(y+r)+'L'+(x-r*.32)+' '+(y+r*.32)+'L'+(x-r)+' '+y+'L'+(x-r*.32)+' '+(y-r*.32)+'Z"/>'
 const diam=(x,y,rx,ry,f,s='none',w=1)=>'<path fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'" d="M'+x+' '+(y-ry)+'L'+(x+rx)+' '+y+'L'+x+' '+(y+ry)+'L'+(x-rx)+' '+y+'Z"/>'
 const m4=fn=>[[0,0,1,1],[120,0,-1,1],[0,168,1,-1],[120,168,-1,-1]].map(([x,y,sx,sy])=>'<g transform="translate('+x+' '+y+') scale('+sx+' '+sy+')">'+fn()+'</g>').join('')
 const mY=fn=>fn()+'<g transform="translate(0 168) scale(1 -1)">'+fn()+'</g>'
 const notch=(c,i)=>'<path d="M13 6H107Q107 13 114 13V155Q107 155 107 162H13Q13 155 6 155V13Q13 13 13 6Z" fill="none" stroke="'+c+'" stroke-width="2.1"/><path d="M17 11H103Q103 17 109 17V151Q103 151 103 157H17Q17 151 11 151V17Q17 17 17 11Z" fill="none" stroke="'+i+'" stroke-width="1" stroke-opacity=".75"/>'
 const scallop=(cx,cy,rx,ry,lobes,amp)=>{
  let d=''
  const steps=lobes*10
  for(let i=0;i<=steps;i++){
   const t=i/steps*Math.PI*2,k=1+amp*Math.abs(Math.cos(lobes*t/2))
   d+=(i?'L':'M')+(cx+Math.cos(t)*rx*k).toFixed(1)+' '+(cy+Math.sin(t)*ry*k).toFixed(1)
  }
  return d+'Z'
 }
 const cat=(cx,cy,fur,ear,crown)=>'<g transform="translate('+cx+' '+cy+')" stroke-linecap="round" stroke-linejoin="round"><path d="M-15-4L-16-20L-6-13Q0-15 6-13L16-20L15-4C22 13-22 13-15-4Z" fill="'+fur+'" stroke="'+ink+'" stroke-width="1.8"/><path d="M-13-16L-8-11L-12-8ZM13-16L8-11L12-8Z" fill="'+ear+'"/><ellipse cx="-9.5" cy="2" rx="3" ry="1.8" fill="#eba07e" opacity=".55"/><ellipse cx="9.5" cy="2" rx="3" ry="1.8" fill="#eba07e" opacity=".55"/><path d="M-8.5-3.5Q-6-7-3.5-3.5M3.5-3.5Q6-7 8.5-3.5" fill="none" stroke="'+ink+'" stroke-width="1.8"/><path d="M-2-.8H2L0 1.6ZM0 1.6Q-2 4.6-4.2 3M0 1.6Q2 4.6 4.2 3" fill="'+ink+'" stroke="'+ink+'" stroke-width="1"/><path d="M-11 2L-20 .5M-11 4.5L-19 6.5M11 2L20 .5M11 4.5L19 6.5" stroke="'+ink+'" stroke-width="1.2"/>'+(crown?'<path d="M-11-14L-8.5-26L-3-19L0-29L3-19L8.5-26L11-14Z" fill="#ffd25e" stroke="'+ink+'" stroke-width="1.5"/>'+diam(0,-19,2.2,3,'#783194'):'')+'</g>'
 const wrap=(defs,body)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 168"><defs><clipPath id="c"><rect width="120" height="168" rx="7"/></clipPath><clipPath id="in"><rect x="12" y="12" width="96" height="144" rx="4"/></clipPath>'+defs+'</defs><g clip-path="url(#c)">'+body+'</g></svg>'
 const rays12=Array.from({length:12},(_,k)=>{
  const a=k*Math.PI/6-Math.PI/2,b=a+Math.PI/12
  return '<path d="M60 84L'+(60+Math.cos(a)*118).toFixed(1)+' '+(84+Math.sin(a)*118).toFixed(1)+'L'+(60+Math.cos(b)*118).toFixed(1)+' '+(84+Math.sin(b)*118).toFixed(1)+'Z" fill="#ffd86e" fill-opacity=".24"/>'
 }).join('')
 const surya24=Array.from({length:24},(_,k)=>{
  const a=k*Math.PI/12-Math.PI/2,r=k%2?31:41
  return (k?'L':'M')+(60+Math.cos(a)*r).toFixed(1)+' '+(84+Math.sin(a)*r).toFixed(1)
 }).join('')+'Z'
 const skins=[
  ['#123959',
   '<radialGradient id="g" cx="50%" cy="50%" r="72%"><stop offset="0%" stop-color="#287bb5"/><stop offset="58%" stop-color="#1e6496"/><stop offset="100%" stop-color="#103352"/></radialGradient><pattern id="p" width="24" height="14" patternUnits="userSpaceOnUse"><path d="M0 14Q12 1 24 14M-12 14Q0 1 12 14M12 14Q24 1 36 14" fill="none" stroke="#a6def7" stroke-opacity=".22" stroke-width="1.3"/><path d="M0 14Q12 6 24 14M-12 14Q0 6 12 14M12 14Q24 6 36 14" fill="none" stroke="#fff5dc" stroke-opacity=".11" stroke-width="1"/></pattern>',
   '<rect width="120" height="168" fill="url(#g)"/><g clip-path="url(#in)"><rect x="12" y="12" width="96" height="144" fill="url(#p)"/>'+
   mY(()=>'<path d="M12 48Q28 32 44 45Q60 30 76 45Q92 32 108 48V12H12Z" fill="#0d2e4a" fill-opacity=".42"/><path d="M12 44Q28 28 44 41Q60 26 76 41Q92 28 108 44" fill="none" stroke="#8fd4f5" stroke-width="1.5" stroke-opacity=".75"/><path d="M22 33Q34 21 48 31Q60 19 72 31Q86 21 98 33" fill="none" stroke="#f5d27b" stroke-width="1.3" stroke-opacity=".85"/><circle cx="60" cy="21" r="3" fill="#ffe18c"/>'+star(32,23,3.8,cream)+star(88,23,3.8,cream))+
   '</g>'+notch('#f3cd75','#fff2cf')+m4(()=>'<circle cx="15" cy="15" r="2.2" fill="#f3cd75"/>')+
   '<path d="'+scallop(60,84,33,40,12,.055)+'" fill="#123a5c" stroke="#f5d178" stroke-width="2.2"/><ellipse cx="60" cy="84" rx="28.5" ry="34.5" fill="#184d78" stroke="#fff2cf" stroke-width="1" stroke-opacity=".75"/>'+
   star(23,84,4.2,'#ffd978')+star(97,84,4.2,'#ffd978')+
   '<g transform="translate(60 85)"><path d="M-13 6Q-13-5 0-8.5Q13-5 13 6Q14 15 6.5 15Q2.8 15 0 12.2Q-2.8 15-6.5 15Q-14 15-13 6Z" fill="#ffd978"/><path d="M-10 6Q-10-3 0-6Q10-3 10 6Q10.5 12 5 12Q2 12 0 10Q-2 12-5 12Q-10.5 12-10 6Z" fill="'+cream+'"/><ellipse cx="-14.5" cy="-6" rx="4.7" ry="6.4" transform="rotate(-22 -14.5 -6)" fill="'+cream+'" stroke="#ffd978" stroke-width="1.3"/><ellipse cx="-5.8" cy="-14.5" rx="4.5" ry="6.4" transform="rotate(-8 -5.8 -14.5)" fill="'+cream+'" stroke="#ffd978" stroke-width="1.3"/><ellipse cx="5.8" cy="-14.5" rx="4.5" ry="6.4" transform="rotate(8 5.8 -14.5)" fill="'+cream+'" stroke="#ffd978" stroke-width="1.3"/><ellipse cx="14.5" cy="-6" rx="4.7" ry="6.4" transform="rotate(22 14.5 -6)" fill="'+cream+'" stroke="#ffd978" stroke-width="1.3"/></g>'+
   mY(()=>'<path d="M51 41L60 35L69 41L60 44Z" fill="#f5d178"/>')
  ],
  ['#5e211b',
   '<radialGradient id="g" cx="50%" cy="48%" r="72%"><stop offset="0%" stop-color="#b55140"/><stop offset="56%" stop-color="#96392c"/><stop offset="100%" stop-color="#541d17"/></radialGradient><pattern id="p" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M10 0L20 10L10 20L0 10Z" fill="none" stroke="#ffd89c" stroke-opacity=".16" stroke-width="1.1"/><circle cx="10" cy="10" r="1.7" fill="#fff2d2" fill-opacity=".15"/></pattern>',
   '<rect width="120" height="168" fill="url(#g)"/><g clip-path="url(#in)"><rect x="12" y="12" width="96" height="144" fill="url(#p)"/>'+
   mY(()=>'<path d="M60 15C50 28 32 30 22 25C30 35 45 36 60 31C75 36 90 35 98 25C88 30 70 28 60 15Z" fill="#5e2018" fill-opacity=".5"/><path d="M60 30C47 22 33 21 24 27C35 32 48 33 60 30Z" fill="#e5a866"/><path d="M60 30C73 22 87 21 96 27C85 32 72 33 60 30Z" fill="#e5a866"/><path d="M60 30C52 19 44 16 38 17C44 25 51 28 60 30Z" fill="#ffd995"/><path d="M60 30C68 19 76 16 82 17C76 25 69 28 60 30Z" fill="#ffd995"/><circle cx="60" cy="28" r="3.4" fill="#fff3d6" stroke="#7a2c22" stroke-width="1.2"/><circle cx="38" cy="39" r="2.2" fill="#f7cf86"/><circle cx="82" cy="39" r="2.2" fill="#f7cf86"/>')+
   '</g>'+notch('#f6cf7f','#ffeec9')+m4(()=>'<circle cx="15" cy="15" r="2.1" fill="#f6cf7f"/>')+
   '<path d="'+scallop(60,84,33,40,12,.055)+'" fill="#521d17" stroke="#f6cf7f" stroke-width="2.2"/><ellipse cx="60" cy="84" rx="28.5" ry="34.5" fill="#702820" stroke="#ffeec9" stroke-width="1" stroke-opacity=".75"/>'+
   '<path d="M22 84H28M92 84H98" stroke="#f6cf7f" stroke-width="1.8" stroke-linecap="round"/>'+
   '<g transform="translate(60 85)"><path d="M0 22C-6 14.5-23 6-23-7.5C-23-19-9.5-23 0-11.5C9.5-23 23-19 23-7.5C23 6 6 14.5 0 22Z" fill="#f6cf7f"/><path d="M0 17.5C-4.8 11.5-18.5 4.8-18.5-6.5C-18.5-15.5-7.6-18.5 0-9C7.6-18.5 18.5-15.5 18.5-6.5C18.5 4.8 4.8 11.5 0 17.5Z" fill="'+cream+'"/><path d="M0 9.5C-2.5 6-10 2.5-10-3.5C-10-8-4-9.5 0-4.8C4-9.5 10-8 10-3.5C10 2.5 2.5 6 0 9.5Z" fill="#c9653f" fill-opacity=".85"/><path d="M-12.5-8.5C-11-12.5-7-13-5-10.5" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/></g>'+
   mY(()=>diam(60,41,4.5,5.5,'#f6cf7f')+'<circle cx="60" cy="41" r="1.6" fill="#521d17"/>')
  ],
  ['#0e473a',
   '<radialGradient id="g" cx="50%" cy="50%" r="72%"><stop offset="0%" stop-color="#279678"/><stop offset="56%" stop-color="#1b7d65"/><stop offset="100%" stop-color="#0b3b30"/></radialGradient><pattern id="p" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M11 0L22 11L11 22L0 11Z" fill="none" stroke="#f0cd75" stroke-opacity=".2" stroke-width="1.2"/><path d="M11 5L17 11L11 17L5 11Z" fill="#9ff0d3" fill-opacity=".08"/></pattern>',
   '<rect width="120" height="168" fill="url(#g)"/><g clip-path="url(#in)"><rect x="12" y="12" width="96" height="144" fill="url(#p)"/>'+
   m4(()=>'<path d="M12 36Q24 36 36 12" fill="none" stroke="#f2cf79" stroke-width="1.6" stroke-opacity=".8"/><path d="M12 28Q21 28 28 12" fill="none" stroke="#fff4d6" stroke-width="1" stroke-opacity=".6"/>')+
   mY(()=>diam(60,29,13,9,'#0f473a','#f2cf79',1.6)+diam(60,29,6,4.2,'#f2cf79')+diam(34,29,5,3.8,'#8be8c7','#f2cf79',.9)+diam(86,29,5,3.8,'#8be8c7','#f2cf79',.9))+
   '</g>'+notch('#f2cf79','#eafff5')+m4(()=>'<circle cx="15" cy="15" r="2.2" fill="#f2cf79"/>')+
   diam(60,84,38,46,'#0d3f33','#f2cf79',2.4)+diam(60,84,33,40,'#166652','#fff4d6',1.1)+diam(60,84,25,31,'#259476','#f2cf79',1.8)+diam(60,84,16,20,'#f2cf79')+diam(60,84,11,14,cream)+star(60,84,8.5,'#1b7d65')+
   '<circle cx="60" cy="84" r="2.5" fill="#ffd978"/>'+diam(21,84,5,7,'#f2cf79','#0d3f33',1)+diam(99,84,5,7,'#f2cf79','#0d3f33',1)
  ],
  ['#3a154f',
   '<radialGradient id="g" cx="50%" cy="50%" r="72%"><stop offset="0%" stop-color="#873ea1"/><stop offset="56%" stop-color="#6e2e87"/><stop offset="100%" stop-color="#351147"/></radialGradient><pattern id="p" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M9 0L18 9L9 18L0 9Z" fill="none" stroke="#ffd878" stroke-opacity=".18" stroke-width="1"/><circle cx="9" cy="9" r="1.3" fill="#ffd878" fill-opacity=".28"/></pattern>',
   '<rect width="120" height="168" fill="url(#g)"/><g clip-path="url(#in)"><rect x="12" y="12" width="96" height="144" fill="url(#p)"/>'+
   mY(()=>'<path d="M36 33L41 19L49 26L60 15L71 26L79 19L84 33Z" fill="#ffd466" stroke="#3c154f" stroke-width="1.5" stroke-linejoin="round"/><rect x="37" y="31" width="46" height="4" rx="1.5" fill="#ffe9a3"/>'+diam(60,26,3.2,4.2,'#8b39a8')+'<circle cx="43" cy="28" r="1.8" fill="#8b39a8"/><circle cx="77" cy="28" r="1.8" fill="#8b39a8"/>'+star(26,25,4,'#ffd466')+star(94,25,4,'#ffd466'))+
   '</g>'+notch('#ffd466','#fff2d0')+m4(()=>'<circle cx="15" cy="15" r="2.2" fill="#ffd466"/>')+
   '<path d="'+scallop(60,84,34,41,14,.06)+'" fill="#321142" stroke="#ffd466" stroke-width="2.3"/><ellipse cx="60" cy="84" rx="29.5" ry="35.5" fill="#4f1e66" stroke="#fff2d0" stroke-width="1" stroke-opacity=".75"/>'+
   '<path d="M39 99Q60 110 81 99L76 89Q60 96 44 89Z" fill="#8c3aa8" stroke="#ffd466" stroke-width="1.3"/>'+
   cat(60,81,cream,'#e6a580',true)+diam(60,99,3.2,4.2,'#ffd466','#382523',1)+star(23,84,4.2,'#ffd466')+star(97,84,4.2,'#ffd466')
  ],
  ['#68121a',
   '<radialGradient id="g" cx="50%" cy="50%" r="72%"><stop offset="0%" stop-color="#d43542"/><stop offset="56%" stop-color="#b52834"/><stop offset="100%" stop-color="#5c0e15"/></radialGradient>',
   '<rect width="120" height="168" fill="url(#g)"/><g clip-path="url(#in)">'+rays12+
   mY(()=>star(60,26,7.5,'#ffd86e','#75151d',1)+star(32,26,4.2,cream)+star(88,26,4.2,cream))+
   '</g>'+notch('#ffd86e','#fff3cf')+m4(()=>'<circle cx="15" cy="15" r="2.2" fill="#ffd86e"/>')+
   '<path d="'+surya24+'" fill="#ffd86e" stroke="'+ink+'" stroke-width="1.5" stroke-linejoin="round"/>'+
   '<circle cx="60" cy="84" r="28" fill="#6b121a" stroke="#fff3cf" stroke-width="1.5"/><circle cx="60" cy="84" r="24.5" fill="#9c1f2b" stroke="#ffd86e" stroke-width=".9"/>'+
   cat(60,83,cream,'#f29f72',false)+
   '<path d="M47 94Q60 101 73 94L71 100Q60 106 49 100Z" fill="#e0313d" stroke="'+ink+'" stroke-width="1.3"/><circle cx="60" cy="99.5" r="4.4" fill="#ffd86e" stroke="'+ink+'" stroke-width="1.3"/><circle cx="60" cy="99.5" r="1.1" fill="'+ink+'"/>'
  ]
 ]
 const enc=s=>encodeURIComponent(s).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase())
 return skins.map(([bg,defs,body])=>'url(data:image/svg+xml,'+enc(wrap(defs,body))+') center / 100% 100% no-repeat '+bg)
})()
export function motif(i=0){
 const n=Number.isInteger(i)&&i>=0&&i<items.skin.length?i:0
 if(n===5)return 'url(/jawara.svg) center / 100% 100% no-repeat #102443'
 if(n===6)return 'url(/arus-emas.svg) center / 100% 100% no-repeat #15403e'
 if(n===7)return 'url(/mahkota-jawara.svg) center / 100% 100% no-repeat #4e1c24'
 if(n===8)return 'url(/malam-kentongan.svg) center / 100% 100% no-repeat #14213d'
 return backMotifs[n]
}
export const back=i=>'<i class="artBack" style="--motif:'+motif(i)+'"></i>'
export function sample(type,i){
 if(type==='skin')return back(i)
 if(type==='decor')return preview(i)
 if(houseStyles[type])return styleSwatch(type,i)
 return '<i class="garment" aria-hidden="true" style="background: center / contain no-repeat url('+outfitIcon(i)+')"></i>'
}
export const tasks=[
 ['Pesanan jajanan',['Pastel','Klepon','Kue lapis','Donat'],15],
 null,null,
 ['Tantangan Cimol',['♠','♥','♦','♣'],22],
 ['Pilah kain',['Merah','Biru','Mint'],18],
 ['Menara balok',['A','B','C','D'],20],
 null,
 ['Barista Kafe',['Kopi','Teh','Susu','Matcha'],18]
]

