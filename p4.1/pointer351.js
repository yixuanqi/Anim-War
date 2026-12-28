// The browser, not the pressed buttons, owns the mouse-look session.
// A request can complete after a menu, blur or quick Alt release.
const pointer351={
 desktop:false,id:1,state:'free',ticket:0,alt:false,resume:false,age:0,denied:false
};
let mouseDrag=null;
function ownsMouse351(){return pointer351.state==='look'&&document.pointerLockElement===canvas}
function pointerMenu351(){return panel||guideUp||dressing||isDead32()}
function playMouse351(){return readied&&!document.hidden&&!pointerMenu351()&&!pointer351.alt}
function endMouseDrag(){
 const drag=mouseDrag;
 if(!drag)return;
 mouseDrag=null;
 if(drag.right)combat.aim=combat.steady=false;
 if(drag.id!=null&&canvas.hasPointerCapture?.(drag.id))canvas.releasePointerCapture(drag.id);
 if(!ownsMouse351())document.body.classList.remove('mouseLook')
}
function releasePointer351(){
 const p=pointer351;
 p.ticket++;p.state='free';p.alt=p.resume=false;
 document.body.classList.remove('locked415');
 document.body.classList.remove('mouseLook');
 endMouseDrag();
 if(document.pointerLockElement===canvas)document.exitPointerLock()
}
function pauseMouse351(){
 if(ridge41.status==='play'&&!panel&&!task)return showMap41();
 releasePointer351();releaseInput()
}
function resumeMouse351(){
 if(panel!=='pause351')return;
 $('#pause351').hidden=true;panel=null;
 if(pointer351.denied)pointer351.state='fallback';
 else takeMouse351()
}
function takeMouse351(returning=false){
 const p=pointer351;
 if(!playMouse351()||p.state==='pending'||document.pointerLockElement)return;
 p.state='pending';p.age=0;p.resume=returning;
 const ticket=++p.ticket;
 const failed=()=>{if(p.ticket===ticket)deniedMouse351()};
 if(!canvas.requestPointerLock){failed();return}
 try{canvas.requestPointerLock()?.catch(failed)}catch{failed()}
}
function deniedMouse351(){
 const p=pointer351;
 if(p.state!=='pending')return;
 // Alt key-up may not qualify for activation. The next click only retries.
 if(p.resume){p.state='free';p.resume=false;return}
 p.state='fallback';p.denied=true;
 say('浏览器未锁定鼠标。按住右键拖到边缘可持续转镜，方向键也能调整。左键只射击。',5)
}
function changedMouse351(){
 const p=pointer351;
 if(document.pointerLockElement===canvas){
  if(p.state==='look')return;
  if(p.state!=='pending'||!playMouse351()){document.exitPointerLock();return}
  p.state='look';p.denied=p.resume=false;
  document.body.classList.add('locked415');
  document.body.classList.add('mouseLook')
 }else if(p.state==='look'){
  // Escape may be eaten by the browser and never reach keydown.
  if(document.hidden||document.hasFocus?.()===false){releasePointer351();releaseInput()}
  // Escape may release native lock without ever sending keydown. Alt,
  // menus and programmatic release switch state before exiting the lock.
  else if(ridge41.status==='play'&&task?.aid41){
   stopAid41();releasePointer351();releaseInput()
  }else pauseMouse351()
 }
}
function pointerKey351(e){
 const p=pointer351;
 if(panel==='pause351'){
  if(e.code==='Escape'||e.code==='Enter'||e.code==='Space')resumeMouse351();
  e.preventDefault();return true
 }
 if(e.code==='Escape'&&!pointerMenu351()&&(p.state!=='free'||p.alt)){
  e.preventDefault();
  pauseMouse351();
  return true
 }
 if((e.code==='AltLeft'||e.code==='AltRight')&&playMouse351()){
  e.preventDefault();
  const resume=ownsMouse351()||p.state==='pending'||p.state==='fallback';
  releasePointer351();clearSight();p.alt=true;p.resume=resume;
  return true
 }
 return false
}
function restoreAlt351(){
 const p=pointer351;
 if(!p.alt)return;
 const resume=p.resume;p.alt=p.resume=false;
 if(!resume||!playMouse351())return;
 if(p.denied)p.state='fallback';
 else takeMouse351(true)
}
function pressMouse351(e){
 const p=pointer351;
 if(e.target!==canvas||e.sourceCapabilities?.firesTouchEvents||!playMouse351()||task&&(!lookBandage415()||e.button!==2)||e.button!==0&&e.button!==2)return;
 e.preventDefault();p.desktop=true;awake();
 if(p.state==='free'){
  if(p.denied)p.state='fallback';
  else takeMouse351();
  return
 }
 if(!ownsMouse351()&&p.state!=='fallback')return;
 if(e.button===0){
  if(gunReady()&&!routePlan)requestShot();
  return
 }
 const fallback=p.state==='fallback';
 mouseDrag={right:gunReady()&&!routePlan,id:fallback?p.id:null,x:e.clientX,y:e.clientY,
  edgeX:0,edgeY:0,edgeTime:0};
 if(mouseDrag.right)setAim(true);
 if(fallback){
  try{canvas.setPointerCapture(p.id)}catch{}
  document.body.classList.add('mouseLook')
 }
}
function moveMouse351(e){
 const p=pointer351;
 if(!playMouse351())return;
 if(mouseDrag&&!(e.buttons&2))endMouseDrag();
 if(task&&!lookBandage415()||routePlan)return;
 let dx=e.movementX,dy=e.movementY;
 if(!ownsMouse351()){
  if(!mouseDrag||p.state!=='fallback')return;
  dx=e.clientX-mouseDrag.x;dy=e.clientY-mouseDrag.y;
  // Only an outward drag engages edge panning. Simply pressing the
  // button at a corner must leave the sight still, even at high zoom.
  const edge=(pos,span,delta,old)=>pos<=4?(delta<0?-1:delta>0?0:old):
    pos>=span-5?(delta>0?1:delta<0?0:old):0;
  const ex=edge(e.clientX,innerWidth,dx,mouseDrag.edgeX);
  const ey=edge(e.clientY,innerHeight,dy,mouseDrag.edgeY);
  if(ex!==mouseDrag.edgeX||ey!==mouseDrag.edgeY)mouseDrag.edgeTime=0;
  Object.assign(mouseDrag,{x:e.clientX,y:e.clientY,edgeX:ex,edgeY:ey})
 }
 rotateMouse351(e,dx,dy)
}
function rotateMouse351(e,dx,dy){
 if(!Number.isFinite(dx)||!Number.isFinite(dy))return;
 if(gunReady()||lookBandage415()&&params.carry){panSight(e,dx,dy);return}
 const sens=1.47/Math.max(400,Math.min(920,innerHeight));
 rig.targetRot-=dx*sens;
 rig.targetPitch=clamp(rig.targetPitch+dy*sens,indoors()?.24:-.187,indoors()?.92:1.095)
}
function wheel351(e){
 if(!readied||panel||guideUp||task||isDead32()||pointer351.alt||e.ctrlKey||!e.deltaY)return;
 e.preventDefault();
 const amount=clamp(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1),-140,140);
 if(!gunReady()){zoomBy(Math.exp(amount*.00088));return}
 if(!combat.aim){
  rig.wanted=clamp(rig.wanted*Math.exp(amount*.00088),.74,1.33);return
 }
 const i=combat.weapon,step=[.1,.1,.25][i];
 lens351[i]=clamp(Math.round((lens351[i]-Math.sign(amount)*step)*100)/100,i===2?1.5:1,gunData().mag);
 $('#lens em').textContent=lens351[2]+'×';
 if(i!==2)note3('瞄准　'+lens351[i].toFixed(1)+'×',.85)
}
function pointerFrame351(dt){
 const p=pointer351;
 if((p.state!=='free'||p.alt)&&(pointerMenu351()||document.hidden))releasePointer351();
 if(p.state==='pending'&&(p.age+=dt)>3)deniedMouse351();
 const drag=mouseDrag;
 if(p.state==='fallback'&&drag&&(drag.edgeX||drag.edgeY)&&playMouse351()&&(!task||lookBandage415())&&!routePlan){
  drag.edgeTime+=dt;
  const speed=sm(.07,.32,drag.edgeTime)*Math.max(400,Math.min(920,innerHeight))*dt;
  rotateMouse351({type:'mousemove'},drag.edgeX*speed,drag.edgeY*speed*.76)
 }
 if(panel!=='pause351'&&!$('#pause351').hidden)$('#pause351').hidden=true;
 const label=p.state==='look'?'移动转镜 · Alt 光标 · Esc 暂停':p.alt?'松开 Alt 返回':p.state==='pending'?'正在接管…':p.state==='fallback'?'右键拖动 · 方向键转镜':'WASD 移动 · 点击接管鼠标';
 put('#turn351',p.desktop?label:'拖动转向');
 const hint=$('#mouseHint351');
 hint.hidden=!p.desktop||!!(pointerMenu351()||task||routePlan||survey33)||gunReady()&&innerWidth>850&&!combat.challenge&&!combat.glass||p.state==='look';
 if(!hint.hidden)put('#mouseHint351',label)
}
function bootPointer351(){
 const p=pointer351;
 p.desktop=!window.matchMedia?.('(pointer: coarse)').matches;
 $('#continue351').onclick=resumeMouse351;
 $('#retry351').onclick=()=>{p.denied=false;resumeMouse351()};
 document.addEventListener('pointerlockchange',changedMouse351);
 document.addEventListener('pointerlockerror',deniedMouse351);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)releasePointer351()});
 window.addEventListener('pagehide',releasePointer351);
 window.addEventListener('mousedown',pressMouse351,true);
 window.addEventListener('mouseup',e=>{if(e.button===2)endMouseDrag()},true);
 window.addEventListener('mousemove',moveMouse351,true);
 window.addEventListener('contextmenu',e=>{
  if(e.target===canvas||ownsMouse351()||mouseDrag)e.preventDefault()
 });
 // Modal actions must release the HUD immediately even on a slow rendering frame.
 window.addEventListener('keydown',()=>{if(pointerMenu351())releasePointer351()});
 pointerFrame351(0)
}
