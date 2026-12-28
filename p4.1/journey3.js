// Interactions share one path for keyboard, pointer and touch.
let task=null,panel=null,routePlan=null,nearSite=null,rate=1,readied=false,toastTime=0,saveTicker=0;
const locked=()=>!!(task||panel||guideUp||dressing);
const gapTo=s=>Math.hypot(s.x-player.x,s.z-player.z);
const walkable=(x,z)=>indoors()?room.collide(x,z):displace(x,z,blocks,params.crouch);
function still(){
 releaseInput();motion.move=motion.run=0;
}
function toSite(s){
 if(survey33)endSurvey33();
 if(life.field31?.captive&&s?.kind!=='escape32')return;
 if(combat.range)return;
 if(locked())return;
 if(!s)return;
 awake();still();
 // A half-metre grid uses exactly the same collision volumes as manual travel.
 const step=indoors()?.29:.56;
 
 const sectors=new Map();
 function nearBlocks(x,z){
  const i=Math.floor(x/6),j=Math.floor(z/6),key=i*2048+j;
  if(!sectors.has(key))sectors.set(key,blocks.filter(b=>Math.abs(b.x-i*6-3)<b.w+b.d+b.r+3.55&&Math.abs(b.z-j*6-3)<b.w+b.d+b.r+3.55));
  return sectors.get(key)
 }
 const allowed=(x,z)=>{const p=indoors()?walkable(x,z):displace(x,z,nearBlocks(x,z));return Math.abs(x-p[0])+Math.abs(z-p[1])<.0001};
 function direct(a,b){
  const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.22);
  for(let i=1;i<=n;i++)if(!allowed(mix(a.x,b.x,i/n),mix(a.z,b.z,i/n)))return false;
  return true
 }
 let points=[s];
 if(!direct(player,s)){
  const dirs=[[0,1],[1,0],[0,-1],[-1,0],[1,1],[1,-1],[-1,-1],[-1,1]];
  const queue=[{x:player.x,z:player.z,g:0,i:0,j:0,score:0}],seen=new Map([[0,0]]);
  let goal=null; const explored=new Set();
  for(let count=0;queue.length&&count<10500;count++){
   let k=0;for(let j=1;j<queue.length;j++)if(queue[j].score<queue[k].score)k=j;
   const p=queue[k];queue[k]=queue[queue.length-1];queue.pop(); const cur=p.i*2048+p.j; if(explored.has(cur))continue; explored.add(cur);
   if(Math.hypot(p.x-s.x,p.z-s.z)<step*2&&direct(p,s)){goal=p;break}
   for(const [a,b] of dirs){
    const i=p.i+a,j=p.j+b,key=i*2048+j,g=p.g+step*(a*b?1.414:1);
    if(explored.has(key)||seen.has(key)&&seen.get(key)<=g)continue;
    const x=player.x+i*step,z=player.z+j*step;
    if(!allowed(x,z)||a*b&&!allowed(.5*(x+p.x),.5*(z+p.z)))continue;
    seen.set(key,g);queue.push({x,z,i,j,g,p,score:g+1.22*Math.hypot(x-s.x,z-s.z)})
   }
  }
  if(!goal){if(gapTo(s)<1.25){interact(s);return}say('路被挡住了，靠近些再试');return}
  while(goal.p){points.unshift(goal);goal=goal.p}
  let short=[],from=player;
  for(let i=0;i<points.length;){
   let j=i;
   while(j+1<points.length&&direct(from,points[j+1]))j++;
   short.push(points[j]);from=points[j];i=j+1
  }
  points=short
 }
 params.crouch=false;updateToggles();
 routePlan={points,stop:s,stuck:0};if(gapTo(s)<.15)finishRoute()
}
function finishRoute(){
 const s=routePlan.stop;routePlan=null;still();interact(s)
}
function taskStart(kind,seconds,text,stop,item,done,more={}){
 if((kind==='wait'||kind==='sleep')&&fieldDanger31()){
  panelClose();say('附近有追兵，脱离搜索后才能休息或等待。');return
 }
 endSurvey33();
 const fromBag=panel==='bag';
 panelClose();routePlan=null;still();awake();
 // First aid keeps the stance chosen by the player, including on interruption.
 // Other interactions still stand up for their authored animation.
 if(kind!=='bandage'||ridge41.status!=='play')params.crouch=false;
 updateToggles();
 task={kind,seconds,text,stop,item,done,t:0,u:0,fromBag,...more};
 if(stop)task.bearing=Math.atan2(stop.fx-player.x,stop.fz-player.z);
 document.body.classList.add('busy');
 $('#doing').textContent=text;$('#progress').style.width='0%';
 $('#message').hidden=true;
 if(kind==='sleep'||kind==='door')$('#fade').style.opacity=1;
}
function changeRoom(s){
 const goingIn=s.kind==='door';
 taskStart('door',.87,goingIn?'推开木门':'走出农舍',s,null,null,{transition:()=>{
  if(goingIn){
   life.home={x:s.x,z:s.z,heading:Math.atan2(s.x-s.fx,s.z-s.fz),rot:rig.rot,pitch:rig.pitch};
   life.room=s.index;life.visits[life.room]=1;life.flags.inside=true;
   Object.assign(player,{x:0,z:3.06,heading:PI,y:0});
   rig.rot=rig.targetRot=0;rig.pitch=rig.targetPitch=.49;
   noteHome34();
  }else{
   noteHome34();
   const h=life.home;
   body34().rack=null;
   life.room=-1;Object.assign(player,{x:h.x,z:h.z,heading:h.heading,y:floorAt(h.x,h.z)});
   rig.rot=rig.targetRot=h.heading-PI;rig.pitch=rig.targetPitch=.135;rig.rise=0;
  }
  motion.p=0;rig.zoom=rig.wanted=1;refreshScene();remember();
 }})
}
function stepTask(dt){
 if(!task)return;
 const a=task;
 a.t+=dt;a.u=Math.min(1,a.t/a.seconds);
 if(a.kind==='door'||a.kind==='sleep'){
  $('#fade').style.opacity=a.kind==='door'?String(sm(.04,.39,a.u)*(1-sm(.55,1,a.u))):String(1-sm(.07,.21,a.u)+sm(.83,.94,a.u));
  if(a.u>.39&&a.transition){a.transition();a.transition=null}
 }
 if(a.hours){
  a.startHour??=life.time;
  const q=sm(.14,.87,a.u),prev=a.moved||0;
  if(!tickLife(a.hours*(q-prev),a.kind==='sleep'?'sleep':'idle')){
   if(a.interrupt&&!isDead32()){
    task=null;rate=1;document.body.classList.remove('busy');
    $('#fade').style.opacity=0;$('#actionBar').hidden=true;
    say(a.interrupt,4);remember()
   }
   return
  }
  if(q===1)life.time=Math.round((a.startHour+a.hours)*1e9)/1e9;
  a.moved=q;$('#doing').textContent=a.text+'  ·  '+timeStr(life.time)
 }
 $('#progress').style.width=(a.u*100)+'%';
 if(a.u>=1){
  $('#fade').style.opacity=0;document.body.classList.remove('busy');task=null;
  a.done?.();remember()
 }
}
function interact(s){
 if(!s||locked())return;
 if(life.field31?.captive)return s.kind==='escape32'&&act32(s);
 const k=s.kind;
 if(k==='sign35')return read35(s);
 if(k==='salute35')return meet35();
 if(k==='door'||k==='exit')return changeRoom(s);
 if(k==='well'){
  if(loadOf()>=capacity)return say('背包已满，先腾出一些空间');
  taskStart('water',1.95,'打井水',s,'water',()=>{
   const n=Math.min(2,capacity-loadOf());changeQty('water',n);say('装入清水 ×'+n);
  });return
 }
 if(k==='hearth'||k==='camp')return cookMenu(s);
 if(k==='bed')return bedMenu(s);
 const n=loadOf(contents(s));
 if(!n)return say(s.daily?'明天再来看看吧':'这里已经搜空了');
 if(s.daily||k==='rack'){
  if(loadOf()+units(Object.keys(contents(s))[0])>capacity)return say('背包放不下了，先整理物品');
  taskStart('pick',1.5,'收集'+s.label,s,Object.keys(contents(s))[0],()=>say('获得 '+collect(s).join('、')));
 }else taskStart('search',2.15,'搜寻'+s.label,s,Object.keys(contents(s))[0],()=>lootMenu(s))
}
function handleAction(){
 if(!locked()&&!recover31())showMap41()
}
// Present the rabbit in the open part of the room even beside a wall.
const roomLook=()=>clamp(-player.x*.115,-.62,.62);
let bagOpened352;
function animateCharacter(){
 const a=task,k=a?.kind;
 if(k==='sleep'){
  const p=a.stop.sleepPose||{x:a.stop.fx-1.56,z:a.stop.fz+1,y:land(a.stop.fx-1.56,a.stop.fz)+.15,yaw:PI};
  hero.position.set(p.x,p.y,p.z);hero.rotation.y=p.yaw;
 }
 const isBag=panel==='bag';
 if(!isBag)bagOpened352=null;
 else bagOpened352??=clock;
 if(indoors()){
  if(dressing)hero.rotation.y=player.heading+roomLook()-rig.rot;
  else if(isBag||['eat','drink','bandage'].includes(k)){
   const turn=isBag?1:(a.fromBag?1:sm(0,.19,a.u))*(1-sm(.81,1,a.u));
   hero.rotation.y=player.heading+vAngle(roomLook()+.47-player.heading)*turn
  }
 }
 // Account for the slope under the outdoor stove and the raised hearth.
 const cooking=k==='cook'&&a.stop;
 const height=cooking?a.stop.y-player.y:indoors()&&a?.stop?.kind==='hearth'?.21:0;
 const distance=cooking?Math.hypot(a.stop.fx-player.x,a.stop.fz-player.z):indoors()?1.55:1.6;
 gesture(isBag?'bag':k==='sleep'?'sleep':k==='wait'||k==='door'||k==='plot33'||k==='read35'||k?.endsWith('34')?null:k,isBag?Math.min(.5,(clock-bagOpened352)/2.87):k==='sleep'?.5:a?.u||0,a?.item,clock,height,distance)
}
const viewEye=V(),lookAt=V();
function followView(dt,instant=false){
 // A pause is not a camera-mode change. Keep the last optical axis and
 // helmet cutaway, even when the rear boom was compressed against cover.
 if(panel==='review41'&&ridge41.status==='play')return;
 hero.visible=true;
 if(task?.kind==='bandage'&&!indoors()&&params.carry){gunCamera(dt,instant);frameAid412(rig.dist);return}
 if(gunReady()&&!routePlan){gunCamera(dt,instant);return}
 combat.smoothEye=false;
 const home=indoors(),a=task,poseShot=a&&a.kind!=='bandage'&&a.kind!=='door'&&a.kind!=='wait',bag=panel==='bag';
 if(!home&&!bag&&!poseShot&&!cameo){useCamera(dt,instant);return}
 const sleep=a?.kind==='sleep';
 const prev=camera.position.clone(),previousQ=camera.quaternion.clone(),oldFov=camera.fov;
 const blend=instant||a?.kind==='door'||sleep?1:1-Math.exp(-dt*7.6);
 if(!home&&!poseShot&&!bag){
  useCamera(dt,instant);cameo=prev.distanceToSquared(camera.position)>.005;
 }else{
  const close=poseShot||dressing||bag;
  camera.projectionMatrix.elements[8]=camera.projectionMatrix.elements[9]=0;
  rig.rot+=vAngle(rig.targetRot-rig.rot)*(1-Math.exp(-dt*11));
  rig.zoom=mix(rig.zoom,rig.wanted,1-Math.exp(-dt*9));
  rig.pitch=mix(rig.pitch,rig.targetPitch,1-Math.exp(-dt*9));
  const x=player.x,z=player.z,y=player.y;
  if(sleep){
   const p=hero.position;lookAt.set(p.x,p.y+.49,p.z-1.35);
   viewEye.copy(lookAt).add(V(home?-3.85:4.6,4.25,portrait?5.5:2.7));
   camera.fov=portrait?53:40;
  }else if(close){
   const drawing=a?.kind==='plot33'||a?.kind==='read35';
   const self=bag||dressing||['eat','drink','bandage','change34','wrap34'].includes(a?.kind);
   let theta=drawing?player.heading-1.18:home&&self?roomLook():dressing?rig.rot:self?player.heading-.61:player.heading+(home&&x<-.1?-2.04:2.04);
   const dist=drawing?(portrait?5.7:4.55):(portrait?6.1:5.18)*(dressing?rig.zoom:1);
   if(drawing&&!home){
    // Choose the clearest view of the page, avoiding a turn through nearby walls.
    const anchor=V(x,y+1.2,z);
    for(const offset of [-1.18,1.18,-.72,.72,1.63,-1.63]){
     const t=player.heading+offset;
     if(segmentObstruction(anchor,V(x+sin(t)*dist,y+3.4,z+cos(t)*dist))>=1){theta=t;break}
    }
   }
   const ux=self?0:.48*sin(player.heading),uz=self?0:.48*cos(player.heading);
   lookAt.set(x+ux,y+(self?1.42:1.1),z+uz);
   if(drawing)lookAt.set(x+.18*sin(player.heading),y+1.28,z+.18*cos(player.heading));
   viewEye.copy(lookAt).add(V(sin(theta)*dist,self?(home?1.17:.76):2.22,cos(theta)*dist));
   if(home)roomDetail351(viewEye,lookAt,dist,drawing?-.92:theta,self);
   camera.fov=portrait?54:43;
  }else{
   frameRoom351(viewEye,lookAt,x,z)
  }
  camera.position.copy(viewEye);camera.lookAt(lookAt);
  if(!home)cameo=true
 }
 camera.position.lerpVectors(prev,camera.position,blend);
 camera.quaternion.slerpQuaternions(previousQ,camera.quaternion.clone(),blend);
 camera.fov=mix(oldFov,camera.fov,blend);camera.updateProjectionMatrix();
 if(dressing&&home){
  if(innerWidth>=960||innerHeight<=570)camera.projectionMatrix.elements[8]=-Math.min(.33,205/innerWidth);
  else camera.projectionMatrix.elements[9]=-.27;
 }
 if(bag&&portrait)camera.projectionMatrix.elements[9]=.59;
 if(bag&&innerWidth>=830)camera.projectionMatrix.elements[8]=Math.min(.52,424/innerWidth);
 camera.updateMatrixWorld()
}
let cameo=false;
