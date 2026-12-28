// Bank chapters only. The browser owns the lock. A menu can open while a
// request is pending, and Esc can release the lock without sending keydown.
let tpsMouseMode='free',tpsMouseRequest=0;
function tpsDropAim(){
 sxMouse=sxAim=false
}
function tpsLockFailed(request){
 if(request!==tpsMouseRequest||tpsMouseMode!=='pending')return;
 tpsMouseMode='drag';
 sxHud.classList.add('tps-drag')
}
function tpsTakeMouse(){
 if(sxPage||sxTouch||motionReviewSX||document.hidden||document.pointerLockElement||tpsMouseMode==='pending')return;
 const request=++tpsMouseRequest;
 tpsMouseMode='pending';
 if(!canvas.requestPointerLock){tpsLockFailed(request);return}
 try{
  canvas.requestPointerLock()?.catch(()=>tpsLockFailed(request));
  // Older implementations return void and may suppress pointerlockerror.
  setTimeout(()=>tpsLockFailed(request),1800)
 }catch{tpsLockFailed(request)}
}
function tpsReleaseDrag(){
 const id=sxDrag?.id;
 sxDrag=null;
 if(id!=null&&canvas.hasPointerCapture?.(id))canvas.releasePointerCapture(id)
}
function tpsPanelInput(which){
 tpsReleaseDrag();
 if(sxPadId!=null){
  sxPadId=null;
  $('#sxPad i').style.transform=''
 }
 tpsMouseRequest++;
 tpsMouseMode='free';
 sxHud.classList.remove('tps-drag');
 canvas.classList.toggle('tps-play',!which&&!sxTouch&&!motionReviewSX);
 if(which||motionReviewSX||sxTouch){
  if(document.pointerLockElement===canvas)document.exitPointerLock();
  return
 }
 if(document.pointerLockElement===canvas)tpsMouseMode='look';
 else if(navigator.userActivation?.isActive!==false)tpsTakeMouse()
}
function tpsRightMouse(down){
 if(sxMouse===down)return;
 if(down){
  const p=sx.player;
  if(p.vault||p.wrap||p.press||p.dive>.22)return;
  if(m6Job&&!m6Job.npc)m6Cancel('动作中断');
  sxHold=sxFocus=false;sxWait=0;p.armed=true
 }
 sxMouse=down;sxTape.push([sx.tick,'aim',down])
}
function tpsBindMouse(bind){
 document.addEventListener('pointerlockerror',()=>tpsLockFailed(tpsMouseRequest));
 document.addEventListener('pointerlockchange',()=>{
  if(document.pointerLockElement===canvas){
   if(sxPage||document.hidden||sxTouch||motionReviewSX||tpsMouseMode==='free'){
    document.exitPointerLock();return
   }
   tpsMouseMode='look';sxHud.classList.remove('tps-drag');tpsReleaseDrag()
  }else if(tpsMouseMode==='look'&&!sxPage)panelSX('pause')
 });
 bind('mousemove',e=>{
  if(!sxPage&&document.pointerLockElement===canvas&&(e.movementX||e.movementY))
   lookSX(e.movementX,e.movementY)
 });
 // Pointerdown/up report only the first/last button in a chord. Mouse
 // events report each change, including a right release while left is held.
 bind('mousedown',e=>{
  if(sxPage||e.target!==canvas||e.sourceCapabilities?.firesTouchEvents)return;
  if(e.button===2){tpsRightMouse(true);return}
  if(e.button!==0)return;
  if(document.pointerLockElement!==canvas&&!sxMouse&&!sxAim){
   // An unlocked left drag turns the camera. A recapture click must not fire.
   if(tpsMouseMode==='free')tpsTakeMouse();
   return
  }
  if(!sxKeys.has('Space')){inputSX('Space');inputSX('Space',false)}
 });
 bind('mouseup',e=>{if(!sxPage&&e.button===2)tpsRightMouse(false)})
}
