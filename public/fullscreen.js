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

// Use document fullscreen so Escape can exit even when a game dialog is open.
if (!/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)) {
 const root=document.documentElement
 const enter=root.requestFullscreen||root.webkitRequestFullscreen
 const leave=document.exitFullscreen||document.webkitExitFullscreen
 let pending=false
 window.addEventListener('keydown',async e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return
  const active=document.fullscreenElement||document.webkitFullscreenElement
  if(e.key!=='F11'&&!(e.key==='Escape'&&active===root))return
  if(active&&active!==root)return
  if(!enter||!leave||(document.fullscreenEnabled??document.webkitFullscreenEnabled)===false)return
  e.preventDefault()
  e.stopImmediatePropagation()
  if(e.repeat||pending)return
  pending=true
  try{
   if(active)await leave.call(document)
   else await enter.call(root)
  }catch(error){
   console.warn('Fullscreen',error)
  }finally{pending=false}
 },true)
}
