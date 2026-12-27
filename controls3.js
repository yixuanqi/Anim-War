const canvas=$('#field'), renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});

let quality=0,slowFrames=0,fastFrames=0;
const down=new Set(),input={mx:0,mz:0},params={sound:true,run:false,carry:true,crouch:false};
const vAngle=x=>Math.atan2(sin(x),cos(x));
const start={x:0,z:16};
const player={x:start.x,z:start.z,heading:PI,y:land(start.x,start.z)};
const rig={rot:0,targetRot:0,pitch:.082,targetPitch:.082,zoom:1,wanted:1,t:0,dist:6.3,dress:0,zoomW:1,angleW:0,drag:false};
let portrait=false,active=false,dressing=false,prior=null,clock=0;
function icon(parent,label,path,fn){
 const b=document.createElement('button');b.title=label;b.setAttribute('aria-label',label);
 b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>';
 b.onclick=()=>{fn();b.blur()};parent.append(b);return b;
}
function fit(){
 const w=innerWidth,h=innerHeight;
 portrait=w/h<.91;
 const pix=Math.min(devicePixelRatio,1.75,Math.sqrt([1880000,955000,460000][quality]/(w*h)));
 renderer.setPixelRatio(pix);renderer.setSize(w,h,false);
 camera.aspect=w/h;camera.updateProjectionMatrix();
}
function homeView(){
 if(combat.range){resetLine(false);return}
 rig.targetRot=indoors()?0:player.heading-PI;rig.targetPitch=indoors()?.49:.082;rig.wanted=1;
}
function reset(){
 Object.assign(player,{x:0,z:16,y:land(0,16),heading:PI});
 hero.position.set(0,player.y,16);hero.rotation.y=PI;
 motion.move=motion.run=motion.p=0;params.crouch=false;params.run=false;
 rig.rot=rig.targetRot=0;rig.pitch=rig.targetPitch=.082;rig.zoom=rig.wanted=1;rig.dist=sightDistance();rig.rise=0;
 updateToggles();motion.x=motion.z=0;
}
function useCamera(dt,snap=false){
 const f=snap?1:1-Math.exp(-dt*14);
 const g=snap?1:1-Math.exp(-dt*6.8);
 rig.rot+=vAngle(rig.targetRot-rig.rot)*f;
 rig.pitch=mix(rig.pitch,rig.targetPitch,f);rig.zoom=mix(rig.zoom,rig.wanted,f);
 rig.dress=mix(rig.dress,+dressing,g);
 const q=rig.dress;
 const fov=fieldFov()+2.8*motion.run*motion.move;
 const bottomSheet=innerWidth<=570||innerWidth<960&&innerHeight>570;
 camera.fov=mix(fov,bottomSheet?54:portrait?51:41,q);
 const a=rig.rot,b=rig.pitch,h=player.y;
 // Pull the pivot down for close inspection, while keeping the standard
 // outdoor composition unchanged when drawing or holstering the weapon.
 const level=mix(1.99,sightHeight,sm(.72,1,rig.zoom))-(life.field31?.captive ? .58:0);
 const anchor=V(player.x,h+mix(level,1.48,q),player.z);
 const radius=mix(sightDistance(),portrait?6.35:5.61,q)*rig.zoom;
 const axis=V(sin(a)*cos(b),sin(b),cos(a)*cos(b));
 let wish=anchor.clone().addScaledVector(axis,radius);
 // Arc upward before a wall can force the camera inside the helmet.
 const space=inBarn32()?radius:radius*segmentObstruction(anchor,wish,cutBarn32());
 const arc=Math.min(5.23,radius*.95);
 const rise=space>=arc?0:Math.max(0,Math.acos(clamp((space-.07)/arc,.032,1))-b)*sm(arc,arc-.78,space);
 rig.rise=(!snap&&Number.isFinite(rig.rise)&&rig.rise>rise)?mix(rig.rise,rise,1-Math.exp(-dt*7)):rise;
 let available=space;
 if(rig.rise>.0001){
  const angle=Math.min(b+rig.rise,1.54);
  axis.set(sin(a)*cos(angle),sin(angle),cos(a)*cos(angle));
  anchor.y-=sm(.04,.79,rig.rise)*(.61-.46*q);
  wish=anchor.clone().addScaledVector(axis,radius);
  available=radius*segmentObstruction(anchor,wish,cutBarn32());
  if(available<3.46){
    // A glancing collision with a second wall or a trunk.
    const steep=Math.min(1.555,Math.acos(Math.max(.016,(available-.07)*cos(angle)/4.02)));
    axis.set(sin(a)*cos(steep),sin(steep),cos(a)*cos(steep));
    wish=anchor.clone().addScaledVector(axis,radius);
    available=radius*segmentObstruction(anchor,wish,cutBarn32());
  }
 }
 // Keep the shot below the eaves of low cottages and outside the canopy.
 if(axis.y>.86)available=Math.min(available,mix(radius,3.8,sm(.86,.995,axis.y)));
 const d=Math.max(.38,available-.037);
 rig.dist=snap||d<rig.dist?d:mix(rig.dist,d,1-Math.exp(-dt*5.3));
 camera.position.copy(anchor).addScaledVector(axis,rig.dist);
 camera.position.y=Math.max(camera.position.y,floorAt(camera.position.x,camera.position.z)+.44);
 camera.lookAt(anchor);camera.updateProjectionMatrix();
 camera.projectionMatrix.elements[9]=bottomSheet?-Math.min(.30,176/innerHeight)*q:0;
 if(!bottomSheet)camera.projectionMatrix.elements[8]=-q*Math.min(.33,205/innerWidth);
 camera.updateMatrixWorld();
}
function wardrobeCamera(on){
 if(dressing===on)return;
 dressing=on;
 if(on){
  clearSight();
  routePlan=null;
  document.body.classList.remove("clean");
  prior=[rig.targetRot,rig.targetPitch,rig.wanted];
  rig.targetRot=player.heading-.5;rig.targetPitch=.065;rig.wanted=1;
  down.clear();releasePad();closeGuide();
 }else if(prior){[rig.targetRot,rig.targetPitch,rig.wanted]=prior;prior=null}
}
function playerFrame(dt){
 if(!indoors()&&!combat.range)holdDrain35();
 const key=k=>+down.has(k);
 const engage=gunReady()&&!routePlan;
 if(!locked()){
  const adjust=engage?(combat.aim?.53:1.03)/opticPower():1.94;
  rig.targetRot+=(key('ArrowLeft')-key('ArrowRight'))*dt*adjust;
  if(engage)rig.targetPitch=sightPitch(rig.targetPitch+(key('ArrowDown')-key('ArrowUp'))*dt*adjust*.54)
 }
 let x=key('KeyD')-key('KeyA')+input.mx,z=Math.max(key('KeyW'),engage?0:key('ArrowUp'))-Math.max(key('KeyS'),engage?0:key('ArrowDown'))+input.mz;
 const distance=Math.hypot(x,z);
 if(distance>.15)routePlan=null;
 const waypoint=routePlan?.points[0],path=!!waypoint;
 const walking=(distance>.15||path)&&!locked();
 if(indoors()&&!dressing)rig.targetRot=clamp(rig.targetRot,-.54,.54);
 const run=!combat.range&&!combat.aim&&combat.reloadU<0&&life.energy>=6&&!params.crouch&&walking&&(path&&!indoors()&&gapTo(routePlan.stop)>1.3||params.run||key('ShiftLeft')||key('ShiftRight')||Math.hypot(input.mx,input.mz)>.865);
 const target=task?.bearing!==undefined&&task.kind!=='door'?task.bearing:path?Math.atan2(waypoint.x-player.x,waypoint.z-player.z):walking?rig.rot+PI-Math.atan2(x,z):player.heading;
 if(path&&!indoors()&&gapTo(routePlan.stop)>1.6&&moves.size===0){
  rig.targetRot+=vAngle(target-PI-rig.targetRot)*(1-Math.exp(-dt*3.7));rig.targetPitch=.19
 }
 const faceGoal=engage||survey33&&!walking?rig.rot+PI:target;
 const turn=clamp(vAngle(faceGoal-player.heading),-1,1);
 player.heading+=vAngle(faceGoal-player.heading)*(1-Math.exp(-dt*(engage?28:15)));
 hero.rotation.y=player.heading;
 const c=cos(player.heading),s=sin(player.heading);
 const at=(x,z)=>indoors()?0:floorAt(player.x+x*c+z*s,player.z-x*s+z*c);
 const h=at(0,0),slope=clamp((at(0,.27)-at(0,-.27))/.54,-.35,.35),roll=clamp((at(.27,0)-at(-.27,0))/.54,-.35,.35);
 const step=(x,z)=>({lift:clamp(at(x,z)-h,-.098,.14),slope,roll});
 const old=motion.p;
 const ready=engage&&!run;
 const amt=ready?(combat.range?.93:.77):run?.74:0;
 pose(dt,{move:+walking,run:+run,armed:amt,low:+(params.crouch&&!dressing),aim:ready?Math.max(combat.zoom,combat.raisePose,combat.range?.89:.5):0,carry:canArm32()&&params.carry&&!indoors()&&!locked(),kit:(canArm32()||friendly35()&&!life.field31?.disarmed)&&!indoors()&&!locked(),step,turn,
 strafe:engage?x/Math.max(1,distance):0,forward:engage?z/Math.max(1,distance):1});
 if(!locked()&&motion.move>.015){
  const m=Math.min(path?gapTo(waypoint):10,motion.advance*clamp(1-.28*Math.abs(turn),.1,1)*(combat.aim?.65:1));
  const [nx,nz]=walkable(player.x+m*(path||engage?sin(target):s),player.z+m*(path||engage?cos(target):c));
  const actual=Math.hypot(nx-player.x,nz-player.z);life.trek+=actual;
  if(path)routePlan.stuck=actual<.18*m?routePlan.stuck+dt:0;
  if(Math.hypot(nx-player.x,nz-player.z)<m*.16)motion.move*=Math.exp(-dt*15);
  player.x=combat.range?clamp(nx,-2,2):nx;player.z=combat.range?clamp(nz,14.6,18.5):nz;
  if(path){
   if(gapTo(waypoint)<.055){routePlan.points.shift();if(!routePlan.points.length)finishRoute()}
   else if(routePlan.stuck>.48){routePlan=null;still();say('前面有障碍，试试从侧面接近')}
  }
  if(motion.move>.36&&Math.floor(motion.p*2)!==Math.floor(old*2))footfall(nx,nz);
 }
 const height=indoors()?0:floorAt(player.x,player.z);
 player.y=mix(player.y,height,1-Math.exp(-dt*32));
 hero.position.set(player.x,player.y,player.z);
}
const moves=new Map();let prevDistance=0;
// Pointer events only announce the first press and final release of a mouse
// chord. Keep one owner until its button is released. Touch has its own taps.
let mouseDrag=null;
function endMouseDrag(){
 const drag=mouseDrag;
 if(!drag)return;
 mouseDrag=null;
 document.body.classList.remove('mouseLook');
 if(drag.right){combat.aim=false;combat.steady=false}
 if(canvas.hasPointerCapture?.(drag.id))canvas.releasePointerCapture(drag.id);
 if(document.pointerLockElement===canvas)document.exitPointerLock()
}
function holdMouseAim(){
 const drag=mouseDrag;
 drag.right=true;
 setAim(true);
 // Keep ordinary capture as the fallback for browsers and embeds that deny lock.
 // Pointer lock can finish asynchronously, even after a quick right click.
 if(document.pointerLockElement===canvas)drag.locked=true;
 else if(canvas.requestPointerLock){
  try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
 }
}
document.addEventListener('pointerlockchange',()=>{
 if(document.pointerLockElement===canvas){
  if(mouseDrag?.right)mouseDrag.locked=true;
  else document.exitPointerLock()
 }else if(mouseDrag?.locked)endMouseDrag()
});
window.addEventListener('mousedown',e=>{
 if(!mouseDrag)return;
 if(e.button===2&&!mouseDrag.right)holdMouseAim();
 else if(e.button===0&&mouseDrag.right&&(e.buttons&2))requestShot();
 e.preventDefault()
},true);
window.addEventListener('mouseup',e=>{
 if(mouseDrag&&e.button===(mouseDrag.right?2:0))endMouseDrag()
},true);
// Locked client coordinates are frozen. Ignore the corresponding pointermove
// so browsers emitting both event streams never apply a displacement twice.
window.addEventListener('mousemove',e=>{
 if(mouseDrag?.right&&document.pointerLockElement===canvas){
  if(!(e.buttons&2)){endMouseDrag();return}
  panSight(e,e.movementX,e.movementY)
 }
},true);
window.addEventListener('contextmenu',e=>{
 if(mouseDrag||e.target===canvas||readied&&gunReady())e.preventDefault()
});
canvas.onpointerdown=e=>{
 if(guideUp){closeGuide();return}if(task||panel||!readied)return;
 if(gunReady()&&e.pointerType==='mouse'){
  if(mouseDrag||e.button!==0&&e.button!==2)return;
  mouseDrag={id:e.pointerId,right:false,x:e.clientX,y:e.clientY,travel:0,locked:false};
  document.body.classList.add('mouseLook');
  // A rapid second press may precede completion of exitPointerLock().
  if(document.pointerLockElement!==canvas)canvas.setPointerCapture(e.pointerId);
  if(e.button===2)holdMouseAim();
  awake();return
 }
 if(gunReady())rangePointerStart(e);
 canvas.setPointerCapture(e.pointerId);moves.set(e.pointerId,[e.clientX,e.clientY]);prevDistance=0;awake();
};
function zoomBy(f){if(indoors()&&!dressing){rig.wanted=clamp(rig.wanted*f,.72,1.4);return}rig.wanted=clamp(rig.wanted*f,dressing?.62:.74,dressing?1.26:1.95)}
canvas.onpointermove=e=>{
 const drag=mouseDrag;
 if(drag&&e.pointerId===drag.id){
  if(document.pointerLockElement===canvas)return;
  if(!(e.buttons&(drag.right?2:1))){endMouseDrag();return}
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  drag.travel+=Math.hypot(dx,dy);
  drag.x=e.clientX;drag.y=e.clientY;
  panSight(e,dx,dy);return
 }
 const p=moves.get(e.pointerId);if(!p)return;
 const n=[e.clientX,e.clientY];moves.set(e.pointerId,n);
 if(gunReady()&&moves.size===1){panSight(e,n[0]-p[0],n[1]-p[1]);return}
 if(moves.size===1){
   rig.targetRot-=(n[0]-p[0])*4.48/Math.max(510,Math.min(950,innerWidth));
   rig.targetPitch=clamp(rig.targetPitch+(n[1]-p[1])*.0042,indoors()&&!dressing?.24:-.187,indoors()&&!dressing?.92:1.095);
 }else{
   const [a,b]=moves.values(),d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(prevDistance&&d)zoomBy(prevDistance/d);prevDistance=d;
 }
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
 const drag=mouseDrag;
 if(drag&&e.pointerId===drag.id){
  // Acquiring pointer lock releases ordinary pointer capture.
  if(e.type==='lostpointercapture'&&document.pointerLockElement===canvas)return;
  endMouseDrag();
  if(e.type==='pointerup'&&e.button===0&&!drag.right&&drag.travel<6&&
     Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)requestShot();
  return
 }
 endTriggerPointer(e);moves.delete(e.pointerId);prevDistance=0
};
canvas.addEventListener('wheel',e=>{e.preventDefault();if(gunReady())return;zoomBy(Math.exp(e.deltaY*.00088))},{passive:false});
const stick=$('#pad');let padID=null;
function joystick(e){
 if(e.pointerId!==padID)return;
 const r=stick.getBoundingClientRect(),dx=e.clientX-r.x-r.width/2,dy=e.clientY-r.y-r.height/2;
 const l=Math.max(r.width*.348,Math.hypot(dx,dy));
 input.mx=dx/l;input.mz=-dy/l;stick.firstElementChild.style.transform='translate('+input.mx*r.width*.32+'px,'+-input.mz*r.width*.32+'px)'
}
function releasePad(){input.mx=input.mz=0;padID=null;stick.firstElementChild.style.transform=''}
stick.onpointerdown=e=>{padID=e.pointerId;stick.setPointerCapture(padID);joystick(e);awake()};
stick.onpointermove=joystick;
stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=releasePad;
window.onkeydown=e=>{
 if(!readied||isDead32()||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
 const k=e.code;
 if(task?.kind==='plot33'&&/^(Arrow|Key[ASDW]|Escape)/.test(k)){
  cancelSketch33();if(k==='Escape')return
 }
 if(task)return;
 if(fieldKey33(k)){e.preventDefault();return}
 if(k==='Escape'&&mouseDrag){e.preventDefault();clearSight();return}
 if(k==='Tab')e.preventDefault();
 if(!locked()&&playKey(k)){e.preventDefault();return}
 if(panel){
  if(k==='Escape'||(panel==='bag'&&['KeyI','Tab'].includes(k))||k==='KeyE'&&panel==='loot') {
   if(k==='KeyE')$('#takeAll')?.click();else panelClose()
  }
  return
 }
 if(!dressing&&!guideUp){
  if(k==='KeyE'){e.preventDefault();handleAction();return}
  if(k==='KeyI'||k==='Tab'){bagMenu();return}
  if(k==='KeyT'){clockMenu();return}
  if(k==='Escape'&&routePlan){routePlan=null;still();return}
 }
 if(k==='Escape'){
  if(dressing)$('#close').click();else if(guideUp)closeGuide();else document.body.classList.remove('clean')
 }
 if(k==='KeyH'&&!dressing&&!guideUp)document.body.classList.toggle('clean');
 if(k==='KeyM'&&!dressing&&!combat.range)$('#guide').click();
 if(dressing||guideUp)return;
 if(k==='KeyC')$('#duck').click();
 if(k==='KeyF')homeView();
 
 if(/^(Arrow|Key[ASDW])/.test(k)){e.preventDefault();awake()}
 down.add(k)
};
window.onkeyup=e=>{
 if(e.code==='KeyQ'){
  if(holdQ33&&clock>holdQ33&&survey33&&!survey33.quiz)endSurvey33();
  holdQ33=0
 }
 down.delete(e.code);if(['ShiftLeft','ShiftRight'].includes(e.code))combat.steady=false};
function releaseInput(){clearSight();down.clear();releasePad();moves.clear();prevDistance=0}
window.onblur=()=>{endSurvey33();releaseInput()};
window.addEventListener('pagehide',releaseInput);
window.addEventListener('resize',fit);
