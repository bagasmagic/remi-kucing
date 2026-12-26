import {server} from './server.js'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'

// Isolate the public session from local games and other services.
server.listen(0,'127.0.0.1',async()=>{
 const origin='http://127.0.0.1:'+server.address().port
 if(process.argv.includes('--check')){
  try{
   const page=await fetch(origin)
   const api=await fetch(origin+'/api',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"op":"list"}'})
   if(!page.ok||!Array.isArray(await api.json()))throw Error('Server gagal')
   console.log('Server sesi online OK')
  }finally{server.close()}
  return
 }
 console.log('Menyiapkan sesi sementara. Siapa pun dengan tautan bisa membuka game.')
 console.log('Biarkan jendela ini terbuka selama bermain. Tekan Ctrl+C untuk berhenti.')
 const tunnel=spawn('cloudflared',['tunnel','--url',origin,'--http-host-header','remi.local'],{stdio:['ignore','pipe','pipe']})
 let url
 for(const stream of [tunnel.stdout,tunnel.stderr]){
  createInterface({input:stream}).on('line',line=>{
   const match=line.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com\b/i)
   if(match&&!url){
    url=match[0]
    console.log('\nBuka di browser  '+url+'\n')
    console.log('Rumahku > Duduk di karpet > Buat meja privat. Salin undangan ke teman.')
   }else if(/ERR|failed|error/i.test(line))console.error(line)
  })
 }
 tunnel.on('error',e=>console.error('Cloudflared gagal dijalankan.',e.message))
 tunnel.on('close',code=>{
  server.close()
  server.closeAllConnections()
  if(!url||code)process.exitCode=1
 })
 process.once('SIGINT',()=>tunnel.kill())
})
