// Run before the game module loads so a tap during the splash counts.
if ((matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent))
    && !matchMedia('(display-mode: fullscreen),(display-mode: standalone)').matches) {
 const root=document.documentElement
 let pending=false
 async function expand(){
  if(pending)return
  try{
   pending=true
   if(!document.fullscreenElement&&!document.webkitFullscreenElement){
    if(root.requestFullscreen)await root.requestFullscreen({navigationUI:'hide'})
    else if(root.webkitRequestFullscreen)await root.webkitRequestFullscreen()
    else return
   }
   document.removeEventListener('pointerup',expand,true)
   document.removeEventListener('click',expand,true)
  }catch{
   // Keep listening if the browser requires another user gesture.
  }finally{pending=false}
 }
 document.addEventListener('pointerup',expand,true)
 document.addEventListener('click',expand,true)
 if(navigator.userActivation?.isActive)expand()
}
