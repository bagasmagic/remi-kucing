// Build-time card printing. Each 120 x 168 panel is a finished vector face.
// The narrow sheet is a separate print for stacked cards, sharing the index master.
import {writeFileSync} from 'node:fs'
const marks=[
 'M-4 7C-16 18-25-4-10-6Q-7-6-5-5C-17-23 17-23 5-5Q7-6 10-6C25-4 16 18 4 7Q4 13 9 17H-9Q-4 13-4 7Z',
 'M0-19Q6-8 16 0Q7 8 0 19Q-7 8-16 0Q-6-8 0-19Z',
 'M0 17C-5 10-18 3-18-7C-18-17-6-21 0-11C6-21 18-17 18-7C18 3 5 10 0 17Z',
 'M0-19C5-12 17-5 17 3C17 12 9 15 3 9Q4 14 9 18H-9Q-4 14-3 9C-9 15-17 12-17 3C-17-5-5-12 0-19Z'
]
const ranks=[
'M2 29L11 2H13L22 29M6 20H18',
'M3 8C5-1 21 0 21 9C21 15 10 21 3 28H22',
'M3 6C9-2 21 1 20 9Q19 14 11 14C27 13 23 30 11 29Q5 29 2 24',
'M17 29V2H14L2 21H22',
'M20 3H6L4 15C21 6 28 28 12 29Q5 29 3 25',
'M19 3C10-1 3 8 3 19C3 32 21 33 21 20C21 10 7 10 3 19',
'M3 3H21Q11 17 8 29',
'M12 15C0 15 2 2 12 2S24 15 12 15C-1 15 0 29 12 29S25 15 12 15Z',
'M5 28C14 32 21 23 21 12C21-1 3-2 3 11C3 21 17 21 21 12',
'M-5 7L1 2V29M18 2C8 2 8 29 18 29S28 2 18 2Z',
'M10 3H23M18 3V21C18 31 4 32 3 23',
'M12 2C-1 2-1 28 12 28S25 2 12 2ZM14 21L23 31',
'M4 2V29M21 2L4 18M11 12L22 29'
]
const dark='#182638',cream='#fff7db'
const path=(d,f,s='none',w=1)=>'<path d="'+d+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'"/>'
const group=(t,content)=>'<g transform="'+t+'">'+content+'</g>'
const at=(x,y,z,content)=>group('translate('+x+' '+y+') scale('+z+')',content)
const circle=(x,y,r,f)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'"/>'
const mirror=body=>body+group('scale(-1 1)',body)
function index(r,t,color){
 return group('translate('+(r===9?'9 2) scale(.83 .92)':'6 2)'),path(ranks[r],'none',color,5.8))+at(18,48,.65,path(marks[t],color))
}
const paw=path('M-6 3Q0-8 6 3C10 11 3 8 0 8S-10 11-6 3',cream)+mirror(circle(2.9,-5,2.4,cream)+circle(8,-1.5,2,cream))
function court(r,t,color){
 const fur=['#e99745','#fff3cf','#8f9dad'][r-10],ink='#382523'
 const robe=['#24766d','#b33946','#59427c','#225987'][t]
 const crown=r===10?path('M-20-20Q-17-38 3-32Q19-30 22-19L1-15Z',robe,ink,2)+path('M8-24Q14-43 25-39Q24-28 8-24','#eda232',ink,1.6)
 :path(r===11?'M-18-19L-14-34L-6-27L0-40L6-27L14-34L18-19Z':'M-18-19L-21-36L-9-30L0-41L9-30L21-36L18-19Z','#ffc04d',ink,2)+circle(0,-29,3.4,robe)
 return circle(0,0,33,'#e8bd6c')+circle(0,0,30,robe)+
 path('M-32 31Q-29 13 0 13Q29 13 32 31L0 40Z',robe,ink,2)+
 mirror(path('M0 38L-18 22L-8 19L0 27','#ffc85d'))+
 path('M-23-7L-25-29L-10-19Q0-22 10-19L25-29L23-7C36 29-36 29-23-7Z',fur,ink,2.4)+
 mirror(path('M-21-22L-14-16L-20-11Z','#cd6b51')+circle(-9,7,7,cream)+
 path('M-15-3L-6-1L-12 2Z',ink,ink,1.8)+path('M-17 6L-32 4M-16 9L-30 12','none',ink,1.6))+
 path('M-3 4H3L0 7ZM0 7Q-2 12-5 9M0 7Q2 12 5 9',ink,ink,1.4)+crown+
 circle(0,27,10,cream)+at(0,27,.43,path(marks[t],color))
}
function face(r,t){
 const color=t===1||t===2?'#c12332':dark
 const idx=at(4,5,1,index(r,t,color))
 const trim=path('M46 9H102Q111 9 111 18V50M50 13H101Q107 13 107 19V43','none','#d2a560',1.3)
 const sides=idx+trim
 const center=r>=10?court(r,t,color):
 (r===0?circle(0,0,36,'#ebc278')+circle(0,0,33,'#fff4d4'):'')+
 at(0,0,r===0?1.65:1.46,path(marks[t],color))+
 at(0,t===3?1:-3,r===0?1.13:.85,paw)
 return [sides+group('rotate(180 60 84)',sides)+at(60,84,.91,center),at(3,5,1,index(r,t,color))]
}
const sheets=['','']
for(let t=0;t<4;t++)for(let r=0;r<13;r++){
 const panels=face(r,t)
 panels.forEach((art,i)=>sheets[i]+=at(r*(i?42:120),t*(i?80:168),1,art))
}
for(const i of [0,1]){
 const w=13*(i?42:120),h=4*(i?80:168)
 writeFileSync(i?'public/indices.svg':'public/faces.svg','<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" stroke-linecap="round" stroke-linejoin="round">'+sheets[i]+'</svg>')
}
