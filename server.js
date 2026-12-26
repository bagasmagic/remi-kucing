import {networkInterfaces} from 'node:os'
import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {randomBytes} from 'node:crypto'
import {deal,commit,view,spectatorView,bot,expireTurn} from './public/game.js'
const rooms=new Map()
const MAX_HOUSE_GUESTS=8
const cleanStyle=st=>({
 wall:Number.isInteger(st?.wall)&&st.wall>=0&&st.wall<=4?st.wall:0,
 floor:Number.isInteger(st?.floor)&&st.floor>=0&&st.floor<=4?st.floor:0,
 rug:Number.isInteger(st?.rug)&&st.rug>=0&&st.rug<=4?st.rug:0
})
const fail=m=>{throw Error(m)}
function api(b){
 const now=Date.now()
 if(b.op==='list')return [...rooms.values()].filter(r=>!r.private&&!r.game&&r.members.length<r.size).map(r=>({code:r.code,name:r.members[0].name,size:r.size,n:r.members.length}))
 const playerId=typeof b.playerId==='string'?b.playerId.replace(/[^A-Z0-9-]/g,'').slice(0,16):''
 const member={playerId,outfit:[1,2,3,4].includes(b.outfit)?b.outfit:0,x:400,y:481,dir:-1.57,seated:false,name:String(b.name||'Tamu').replace(/[^\p{L}\d _-]/gu,'').slice(0,14)||'Tamu',avatar:[0,1,2,3,4].includes(b.avatar)?b.avatar:0,token:randomBytes(24).toString('hex'),last:now}
 let r=rooms.get(b.code),token=b.token,rejoined=false
 if(b.op==='create'){
  if(![2,3,4,5].includes(b.size)||![1,2].includes(b.decks))fail('Pengaturan tidak valid')
  const decor=[1,2,3,4,5].filter(k=>Array.isArray(b.decor)&&b.decor.includes(k))
  const style=cleanStyle(b.style)
  const desired=b.private&&typeof b.houseCode==='string'&&/^[A-F0-9]{6}$/.test(b.houseCode)?b.houseCode:null
  if(desired&&rooms.has(desired)){
   const existing=rooms.get(desired)
   if(existing.private&&existing.ownerId&&existing.ownerId===playerId){
    r=existing;r.decor=decor;r.style=style
    if(!r.game){r.size=b.size;r.decks=b.decks}
    const prev=r.members.find(x=>x.playerId&&x.playerId===playerId)
    if(prev){
     prev.name=member.name;prev.avatar=member.avatar;prev.outfit=member.outfit;prev.last=now
     token=prev.token;rejoined=true
    }
    r.v++
   }
  }
  if(!r){
   let code=desired&&!rooms.has(desired)?desired:null
   while(!code||rooms.has(code))code=randomBytes(3).toString('hex').toUpperCase()
   r={code,size:b.size,decks:b.decks,private:!!b.private,ownerId:b.private?playerId:null,decor,style,members:[],players:null,v:0}
   rooms.set(code,r)
  }
 }
 if(!r)fail('Meja tidak ditemukan')
 const m=r.members
 if(['join','create'].includes(b.op)&&!rejoined){
  if(r.private){
   if(r.game||m.length>=MAX_HOUSE_GUESTS)fail('Rumah penuh atau sedang bermain')
  }else if(r.game||m.length>=r.size){
   fail('Meja penuh atau sudah bermain')
  }
  member.x=220+(m.length%6)*70;m.push(member);token=member.token;r.v++
 }
 const i=m.findIndex(x=>x.token===token)
 if(i<0)fail('Sesi berakhir')
 m[i].last=now
 if(expireTurn(r.game,now))r.v++
 const hostIdx=m.findIndex(x=>now-x.last<60000)
 if(!r.game&&r.private){
  if(b.op==='sit'){
   if(!m[i].seated&&m.filter(x=>x.seated).length>=r.size)fail('Meja sudah penuh ('+r.size+'/'+r.size+')')
   m[i].seated=true;r.v++
  }
  if(b.op==='stand'){m[i].seated=false;r.v++}
  if(b.op==='config'){
   if(i!==hostIdx)fail('Hanya tuan rumah yang mengatur meja')
   if(![2,3,4,5].includes(b.size)||![1,2].includes(b.decks))fail('Pengaturan tidak valid')
   r.size=b.size;r.decks=b.decks
   let seatedCount=m.filter(x=>x.seated).length
   for(let k=m.length-1;k>=0&&seatedCount>r.size;k--){
    if(m[k].seated){m[k].seated=false;seatedCount--}
   }
   r.v++
  }
  if(!m[i].seated&&b.op==='poll'&&[b.x,b.y,b.dir].every(Number.isFinite)){
   m[i].x=Math.max(75,Math.min(725,b.x));m[i].y=Math.max(200,Math.min(520,b.y));m[i].dir=b.dir
  }
 }
 if(r.private&&b.op==='style'){
  if(i!==hostIdx)fail('Hanya tuan rumah yang mengatur rumah')
  r.style=cleanStyle(b.style);r.v++
 }
 if(b.op==='emote'){
  const text=String(b.text||'').trim().slice(0,24)
  if(text){m[i].emote={text,at:now};r.v++}
 }
 if(b.op==='leave'){
  if(!r.game)m.splice(i,1)
  else m[i].last=0
  if(!m.some(x=>x.last))rooms.delete(r.code)
  r.v++;return {}
 }
 if(b.op==='start'||b.op==='next'){
  if(i!==hostIdx||r.game&&r.game.phase!=='end')fail('Tunggu semua pemain')
  if(!r.game){
   if(r.private){
    const seated=m.filter(x=>x.seated)
    if(seated.length!==r.size)fail('Tunggu meja penuh ('+seated.length+'/'+r.size+' duduk)')
    r.players=seated.map(x=>x.token)
    r.game=deal(seated,r.decks)
   }else{
    if(m.length!==r.size)fail('Tunggu semua pemain')
    r.players=m.map(x=>x.token)
    r.game=deal(m,r.decks)
   }
  }else{
   r.game=r.game.champ==null?deal(r.game.players,r.decks,r.game.round+1):deal(r.game.players.map(p=>({...p,score:0})),r.decks,1)
  }
  r.v++
 }
 const gi=r.players?r.players.indexOf(token):i
 if(b.op==='move'){
  if(!r.game||gi<0||b.v!==r.v)fail('Meja berubah')
  commit(r.game,gi,b.a,b.c);r.v++
 }
 return {now:Date.now(),private:r.private,decor:r.private?r.decor:[],style:r.private?r.style:undefined,host:m.findIndex(x=>now-x.last<60000),ownerName:m[0]?.name,code:r.code,token,me:i,size:r.size,decks:r.decks,v:r.v,inGame:!!r.game,seatedCount:m.filter(x=>x.seated).length,maxGuests:r.private?MAX_HOUSE_GUESTS:r.size,members:m.map(x=>({name:x.name,avatar:x.avatar,outfit:x.outfit,x:x.x,y:x.y,dir:x.dir,seated:x.seated,emote:x.emote&&now-x.emote.at<5000?x.emote.text:''})),game:r.game&&gi>=0?view(r.game,gi):undefined,spectate:r.game&&gi<0?spectatorView(r.game):undefined}
}
setInterval(()=>{
 for(const [code,r] of rooms){
  const idle=x=>Date.now()-x.last>60000
  if(r.members.every(idle)){rooms.delete(code);continue}
  if(!r.game){r.members=r.members.filter(x=>!idle(x));continue}
  if(expireTurn(r.game))r.v++
  else if(r.game.phase!=='end'){
   const seatToken=r.players?.[r.game.turn]
   const seatMember=seatToken?r.members.find(x=>x.token===seatToken):r.members[r.game.turn]
   if(seatMember&&idle(seatMember)){bot(r.game,true);r.v++}
  }
 }
},1200).unref()
export const server=http.createServer(async(req,res)=>{
 try{
  if(req.url==='/api'&&req.method==='POST'){
   if(req.headers['content-type']!=='application/json')fail('Format salah')
   let raw=''
   for await(const chunk of req){raw+=chunk;if(raw.length>2048)fail('Terlalu besar')}
   res.setHeader('Content-Type','application/json')
   const result=api(JSON.parse(raw))
   if(/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host)){
    const addr=Object.values(networkInterfaces()).flat().find(x=>x.family==='IPv4'&&!x.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.address))
    if(addr)result.invite='http://'+addr.address+':'+server.address().port
   }
   res.end(JSON.stringify(result));return
  }
  const path=req.url.split('?')[0],file=path==='/'?'index.html':path.slice(1)
  if(!/^[\w-]+\.(html|css|js|svg|png|woff2)$/.test(file)){res.writeHead(404).end();return}
  const data=await readFile(new URL('./public/'+file,import.meta.url))
  const ext=file.split('.')[1]
  res.setHeader('Content-Type',({html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml',png:'image/png',woff2:'font/woff2'})[ext]+'; charset=utf-8')
  if(['html','css','js'].includes(ext))res.setHeader('Cache-Control','no-cache')
  res.end(data)
 }catch(e){res.writeHead(400).end(JSON.stringify({error:e.message}))}
})
if(process.argv[1]?.endsWith('server.js'))server.listen(process.env.PORT||4173,()=>console.log('Remi Kucing http://localhost:'+(process.env.PORT||4173)))




