// Run with sharp installed. Original sprite sheets live outside the deployed game.
const sharp=require('sharp'),fs=require('node:fs')
function removeRim(d,w,h){
 const queue=new Int32Array(w*h)
 let end=0
 function visit(i){
  const p=i*4
  if(d[p+3]&&d[p]>182&&d[p+1]>164&&d[p+2]>135){
   d[p+3]=0
   queue[end++]=i
  }
 }
 for(let i=0;i<w*h;i++){
  if(!d[i*4+3])continue
  if(i<w||i>=w*(h-1)||i%w===0||i%w===w-1||!d[i*4-1]||!d[i*4+7]||!d[(i-w)*4+3]||!d[(i+w)*4+3])visit(i)
 }
 for(let j=0;j<end;j++){
  const i=queue[j]
  if(i%w){visit(i-1);visit(i-w-1);visit(i+w-1)}
  if(i%w!==w-1){visit(i+1);visit(i-w+1);visit(i+w+1)}
  visit(i-w);visit(i+w)
 }
}
async function build(){
 const replacements={'shop-walls.png':'fixtures.png','outfits.png':'wardrobe.png'}
 for(const file of fs.readdirSync('art-source').filter(f=>f.endsWith('.png')&&f!=='backs.png'&&!Object.values(replacements).includes(f))){
  if(process.argv.length>2&&!process.argv.slice(2).includes(file))continue
  const {data,info:raw}=await sharp('art-source/'+(replacements[file]||file)).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  if(!['props.png','terrain.png','rug.png','shop-walls.png','outfits.png','logo.png'].includes(file))removeRim(data,raw.width,raw.height)
  const path='public/'+file.replace('.png','.webp')
  await sharp(data,{raw}).webp({lossless:true,effort:5}).toFile(path)
  const out=await sharp(path).ensureAlpha().raw().toBuffer()
  for(let i=0;i<data.length;i+=4)if(data[i+3]!==out[i+3]||data[i+3]&&data.readUInt32LE(i)!==out.readUInt32LE(i))throw Error(file+' pixel '+i)
  console.log(file,fs.statSync(path).size)
 }
}
build().catch(e=>{console.error(e);process.exitCode=1})
