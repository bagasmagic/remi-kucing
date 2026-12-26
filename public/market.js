import {preview} from './furnish.js'
import {fabrics} from './actor.js'
export const items={
 outfit:[['Kaos Kasual',0],['Jaket Delima',65],['Kemeja Lurik',110],['Sweater Mint',150],['Songket Ungu',210]],
 decor:[null,['TV tabung',125],['Kulkas mint',160],['Poster juara',120],['Sofa madu',210],['Akuarium',280]],
 skin:[['Ombak bulan',0],['Kopi senja',70],['Rimba giok',110],['Kucing raja',180],['Surya emas',260]]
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
 'decor-5':{stat:'matchWins',min:1,label:'Juara 1 (500 poin)'},
 'skin-3':{stat:'wins',min:5,label:'Menang 5 ronde remi'},
 'skin-4':{stat:'cekiCatches',min:2,label:'Tangkap Ceki 2×'},
 'outfit-4':{stat:'questsDone',min:3,label:'Bantu warga 3×'}
}
export function styleSwatch(kind,i){
 const v=houseStyles[kind]?.[i]
 const bg=kind==='wall'?v?.[2]:v?.[3]||v?.[2]||'#ccc'
 return '<i class="swatch" style="display:inline-block;width:54px;height:42px;border-radius:10px;border:2px solid #4a302a;background:'+bg+';box-shadow:inset 0 -8px 0 rgba(0,0,0,.12)"></i>'
}
export function motif(i=0){
 const n=Number.isInteger(i)&&i>=0&&i<items.skin.length?i:0
 return 'url(backs.png) '+[1,50,99][n%3]+'% '+(n<3?1:99)+'% / 304% auto no-repeat'
}
export const back=i=>'<i class="artBack" style="--motif:'+motif(i)+'"></i>'
export function sample(type,i){
 if(type==='skin')return back(i)
 if(type==='decor')return preview(i)
 if(houseStyles[type])return styleSwatch(type,i)
 const [f,d,a]=fabrics[i]||['#367f83','#194749','#f7df98']
 const detail=i===1?'<path d="M25 14v33" stroke="'+a+'" stroke-width="2.5"/><rect x="15" y="32" width="7" height="7" rx="1.5" fill="'+d+'"/><rect x="28" y="32" width="7" height="7" rx="1.5" fill="'+d+'"/>':
  i===2?'<path d="M13 24h24M13 30h24M13 36h24" stroke="'+a+'" stroke-width="2.2"/><circle cx="25" cy="21" r="1.8" fill="#fff"/>':
  i===3?'<circle cx="19" cy="27" r="3" fill="'+a+'"/><circle cx="31" cy="27" r="3" fill="'+a+'"/><circle cx="25" cy="36" r="3" fill="'+a+'"/><path d="M13 43h24" stroke="#fffdf5" stroke-width="3"/>':
  i===4?'<rect x="21" y="13" width="8" height="34" fill="#fff9eb" stroke="#492c23" stroke-width="1"/><circle cx="25" cy="24" r="3.4" fill="'+a+'" stroke="#492c23" stroke-width="1"/>':
  '<path d="M16 14l18 28" stroke="#db9d58" stroke-width="3.2"/><path d="M25 26l3 4-3 4-3-4z" fill="'+a+'"/>'
 return '<svg width="51" height="55" viewBox="0 0 50 55"><path fill="'+f+'" stroke="#492c23" stroke-width="2" d="M16 5L2 16L7 27L13 23V48H37V23L43 27L48 16L34 5Q25 16 16 5Z"/><path stroke="'+d+'" stroke-width="5" d="M14 44H36"/>'+detail+'</svg>'
}
export const tasks=[
 ['Bantu Warung',['Kopi','Teh','Susu','Jeruk'],15],
 null,null,
 ['Tantangan Cimol',['♠','♥','♦','♣'],22],
 ['Pilah kain',['Merah','Biru','Mint'],18],
 ['Menara peti',['A','B','C','D'],20],
 null,
 ['Barista Kafe',['Kopi','Teh','Susu','Jeruk'],18]
]

