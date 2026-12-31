import fs from 'node:fs'
import {chromium} from 'playwright-core'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const page=await browser.newPage()
 for(const [name,size] of [['favicon-16',16],['favicon-32',32],['apple-touch-icon',180],['icon-192',192],['icon-512',512],['remi-kucing',1350]]){
 const src=fs.readFileSync('art-source/remi-a-'+(size===1350?'horizontal':'icon')+'.png','base64')
 const data=await page.evaluate(async({size,src})=>{
 const img=new Image();img.src='data:image/png;base64,'+src;await img.decode()
 const c=document.createElement('canvas');c.width=size;c.height=size*img.height/img.width
 const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,c.width,c.height)
 return c.toDataURL().split(',')[1]
 },{size,src})
 fs.writeFileSync('public/'+name+'.png',Buffer.from(data,'base64'))
 }
}finally{await browser.close()}
