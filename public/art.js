await document.fonts.load('900 24px Nunito').catch(()=>{})
async function load(src){
 const img=new Image()
 img.src=src
 await img.decode()
 return img
}
export const [props,atlas,rug]=await Promise.all(['props.png','terrain.png','rug.png'].map(load))
export function paint(g,i,x,y,w,h){
 const a=props.width/3,b=props.height/3
 g.drawImage(props,i%3*a+3,Math.floor(i/3)*b+3,a-6,b-6,x,y,w,h)
}
export const tiles=[0,1,2,3].map(i=>{
 const c=document.createElement('canvas')
 c.width=c.height=i===3?224:470
 const a=atlas.width/2,b=atlas.height/2
 c.getContext('2d').drawImage(atlas,i%2*a+4,Math.floor(i/2)*b+4,a-8,b-8,0,0,c.width,c.height)
 return c
})
document.documentElement.style.setProperty('--plank','url('+tiles[2].toDataURL()+')')
export function propIcon(i){
 return '<i class="propIcon" style="background-position:'+i%3*50+'% '+Math.floor(i/3)*50+'%"></i>'
}
