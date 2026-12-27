// All distances are metres in the village. Fire and reload timers run on the character clock.
const gunBook=[
 {name:'手枪',tag:'近距 · 快拔',power:28,range:15,cap:8,reload:1.5,gap:.25,mag:1.2,raise:.16,recoil:.039,draw:.43},
 {name:'步枪',tag:'中距 · 均衡',power:55,range:40,cap:10,reload:2.4,gap:.65,mag:1.6,raise:.24,recoil:.033,draw:.64},
 {name:'狙击步枪',tag:'远距 · 4 倍镜',power:85,range:65,cap:5,reload:3.2,gap:1.5,mag:4,raise:.36,recoil:.051,draw:.80}
];
const boxIds=['pistolBox','rifleBox','scopeBox'];
const combat={range:false,sleepingRolls:[],primary:1,weapon:1,rounds:[],aim:false,steady:false,breath:1,winded:false,
 shoulderPose:0,shoulder:1,side:1,zoom:0,elevation:0,kick:0,recoil:0,offset:0,
 reloadU:-1,drawU:-1,boltU:-1,boltDelay:0,wait:0,opening:0,queued:null,smoothEye:false,
 calm:0,cool:0,fatigue:0,marks:[],challenge:null,lastShot:null,best:0,bestSaved:true,elapsed:0,folded:false};
const practiceKey='homebound.range.3',gunData=()=>gunBook[combat.weapon];
const gunReady=()=>!indoors()&&!locked()&&params.carry;
const opticPower=()=>mix(1,gunData().mag,combat.zoom);
function thirdOffset(){
 // Keep room for a wide helmet in the landscape shot.
 const aspect=innerWidth/innerHeight;
 return portrait?Math.min(1.6,aspect*3.03):clamp(1.68*aspect,1.49,2.32)
}
function standHeight(){return portrait?3.96:2.27}
function lineX(){return .95-thirdOffset()}
const freshStats=()=>({hits:0,count:0,ten:0,sum:0,targets:0});
function storeAmmo(){
 if(!combat.range&&combat.rounds.length)life.loadout={rounds:combat.rounds,weapon:combat.weapon,primary:combat.primary};
}
function restoreAmmo(){
 const game=life.loadout||{};
 combat.primary=game.primary===2?2:1;
 combat.weapon=game.weapon===0?0:combat.primary;
 combat.rounds=gunBook.map((w,i)=>{
  const v=game.rounds?.[i];
  return v&&v.every(n=>Number.isInteger(n)&&n>=0)&&v.length===2&&v[0]<=w.cap?[...v]:[w.cap,[16,20,5][i]]
 });
}
function resetGunTimers(){
 Object.assign(combat,{kick:0,recoil:0,offset:0,wait:0,calm:0,boltDelay:0,zoom:0,shoulderPose:0,breath:1,winded:false,aim:false,steady:false,queued:null,drawU:-1,reloadU:-1,boltU:-1,opening:0,smoothEye:false,elapsed:0,fatigue:0});
}
function rangeAmmo(){combat.rounds=gunBook.map(w=>[w.cap,w.cap*4])}
function leaveHoles(){
 for(const h of combat.marks)h.visible=false;
 combat.holeIndex=0;
}
function resetLine(refill=true){
 clearSight();still();resetGunTimers();
 if(refill){rangeAmmo();leaveHoles();combat.stats=freshStats()}
 const c=combat;
 params.carry=true;params.run=false;params.crouch=false;
 c.shoulder=c.side=1;
 Object.assign(player,{x:lineX(),z:16,y:floorAt(lineX(),16),heading:PI});
 hero.position.set(player.x,player.y,player.z);hero.rotation.y=PI;
 const goal=c.course.targets[2].center;
 const slope=(player.y+standHeight()-goal.y)/(player.z-goal.z);
 rig.rot=rig.targetRot=0;rig.pitch=rig.targetPitch=Math.atan(slope);
 rig.zoom=rig.wanted=1;rig.rise=0;
 motion.move=motion.run=motion.p=motion.low=motion.aim=0;motion.armed=.93;
 c.lastShot=null;c.notice=0;$('#message').hidden=true;
 updateToggles()
}
function switchWorld(toRange){
 const c=combat;
 if(toRange===c.range||task)return;
 if(panel)panelClose();if(guideUp)closeGuide();
 still();clearSight();routePlan=null;
 document.body.classList.remove('clean','sniping');
 $('#message').hidden=true;$('#actionBar').hidden=true;
 if(toRange){
  remember();
  c.village={life,player:{...player},rig:{...rig},params:{...params},rate,active};
  c.range=true;life=freshLife();life.time=14.68;
  life.health=life.energy=life.food=life.water=life.hp=100;
  c.weapon=1;c.primary=1;c.challenge=null;rate=1;
  resetLine();refreshScene()
 }else{
  const saved=c.village;
  c.range=false;life=saved.life;rate=saved.rate;active=saved.active;
  Object.assign(player,saved.player);Object.assign(rig,saved.rig);
  Object.assign(params,saved.params,{sound:params.sound});
  c.village=null;restoreAmmo();resetGunTimers();c.challenge=null;c.lastShot=null;
  hero.position.set(player.x,player.y,player.z);hero.rotation.y=player.heading;
  motion.move=motion.run=motion.p=motion.low=motion.aim=0;
  refreshScene();updateToggles();remember();say('回到旅程　·　靠近物资可搜寻弹药');
 }
 for(const m of c.sleepingRolls)m.visible=!c.range&&!indoors();
 c.course.root.visible=c.range;
 document.body.classList.toggle('training',c.range);
 document.body.classList.remove('armedPlay','glass','trial');
 scenePinStamp='force';c.panelStamp='';c.smoothEye=false;nearSite=null;missionStamp='';
 $('#toField').setAttribute('aria-label',c.range?'返回旅程':'进入靶场');
 $('#toField span').textContent=c.range?'返回旅程':'去靶场';
 c.range?$('#toField').classList.remove('fieldEntry'):$('#toField').classList.add('fieldEntry');
 $('#report').hidden=true;$('#notice3').hidden=true;
}
function selectGun(i){
 const c=combat;
 if(indoors()||locked()||i<0||i>2||c.drawU>=0)return;
 routePlan=null;
 if(!params.carry){params.carry=true;updateToggles();rig.targetPitch=clamp(rig.targetPitch,-.6,.55)}
 else if(i===c.weapon)return;
 awake();clearSight();c.reloadU=-1;c.boltU=-1;c.boltDelay=0;
 c.drawU=0;c.dest=i;c.drawSeconds=gunBook[i].draw;
 gunSfx('switch',i);
}
function loadGun(){
 const c=combat;
 if(!gunReady()||c.drawU>=0||c.reloadU>=0)return;
 const [mag,n]=c.rounds[c.weapon];awake();
 if(mag>=gunData().cap){note3('弹匣已满');return}
 if(n<1){note3(c.range?'点补给领取练习弹':'备弹不足，去背包拆开弹盒');return}
 if(c.boltU>=0||c.boltDelay>0){c.reloadNext=true;return}
 c.queued=null;c.reloadNext=false;c.aim=false;c.steady=false;c.reloadU=0;c.shoulderPose=0;
}
function clearSight(){
 const c=combat;c.aim=false;c.steady=false;c.queued=null;c.pendingAim=false;c.taps?.clear();
 c.heldRight=false;c.mouseHold=false;c.reloadNext=false;
}
function setAim(on){
 const c=combat;
 if(!gunReady()||c.drawU>=0||c.reloadU>=0)return;
 awake();routePlan=null;
 if(on&&!c.aim){
  const hit=trace3(camera.position,camera.getWorldDirection(V()),88);
  c.focusDepth=clamp(hit.d-(portrait?6.6:5.53),6,60)
 }
 c.aim=on;if(!on)c.steady=false;
}
function requestShot(){
 const c=combat;
 if(!gunReady()||c.drawU>=0||c.reloadU>=0||c.challenge?.done)return;
 awake();routePlan=null;
 if(c.wait>.085||c.queued)return;
 if(!c.rounds[c.weapon][0]){
  gunSfx('empty',c.weapon);
  if(c.rounds[c.weapon][1])loadGun();
  else note3(c.range?'练习弹用完了，点击补给':'没有子弹，打开背包补充');
  return
 }
 // Capture the visible sight line once, before the presentation pose and recoil.
 const dir=camera.getWorldDirection(V());
 c.queued={eye:camera.position.clone(),dir,delay:c.zoom>.45||c.shoulderPose>.4?0:gunData().raise*.47};
 c.shoulderPose=1;c.calm=.48;c.pendingAim=false
}
function updateGuns(dt){
 const c=combat,w=gunData();
 if(!gunReady()||routePlan){
  if(c.aim||c.steady||c.queued)clearSight();
  c.drawU=c.reloadU=c.boltU=-1;c.reloadNext=false;c.boltDelay=0;
  c.zoom=c.kick=c.shoulderPose=c.recoil=c.offset=c.calm=0;c.wait=Math.max(0,c.wait-dt);return
 }
 c.elapsed+=dt;
 c.wait=Math.max(0,c.wait-dt);c.calm=Math.max(0,c.calm-dt);
 c.kick*=Math.exp(-dt*13);c.recoil*=Math.exp(-dt*(c.weapon===2?4.8:8.4));c.offset*=Math.exp(-dt*8);
 if(c.queued)c.queued.delay-=dt;
 if(c.drawU>=0){
  const prev=c.drawU;c.drawU+=dt/c.drawSeconds;
  if(prev<.5&&c.drawU>=.5){
   c.weapon=c.dest;if(c.dest!==0)c.primary=c.dest;
   c.wait=0;c.calm=0;remember()
  }
  if(c.drawU>=1)c.drawU=-1
 }
 if(c.reloadU>=0){
  const prev=c.reloadU;c.reloadU+=dt/w.reload;
  if(prev<.246&&c.reloadU>=.246)gunSfx('out',c.weapon);
  if(prev<.676&&c.reloadU>=.676)gunSfx('in',c.weapon);
  if(prev<.873&&c.reloadU>=.873)gunSfx('bolt',c.weapon);
  if(c.reloadU>=1){
   const box=c.rounds[c.weapon],take=Math.min(w.cap-box[0],box[1]);
   box[0]+=take;box[1]-=take;c.reloadU=-1;remember()
  }
 }
 if(c.boltDelay>0&&(c.boltDelay-=dt)<=0){c.boltU=0;gunSfx('bolt',c.weapon)}
 if(c.boltU>=0&&(c.boltU+=dt/.76)>=1){c.boltU=-1;if(c.reloadNext)loadGun()}
 const steady=c.aim&&!c.winded&&(c.steady||down.has('ShiftLeft')||down.has('ShiftRight'))&&motion.move<.24;
 c.breath=clamp(c.breath+dt*(steady?-1/(2.25+life.energy*.027):.28),0,1);
 if(!c.breath)c.winded=true;else if(c.breath>.53)c.winded=false;
 c.hold=!!steady;
 c.fatigue=mix(c.fatigue,motion.run*motion.move,1-Math.exp(-dt*(motion.run>.35?3:1.26)));
 const show=c.aim&&c.boltU<0&&c.reloadU<0&&c.drawU<0;
 c.zoom=clamp(c.zoom+(show?1:-1)*dt/(show?w.raise:.16),0,1);
 c.shoulderPose= Math.max(0,Math.min(1,c.shoulderPose+(c.calm>0?dt*16:-dt*5)));
 c.side=mix(c.side,c.shoulder,1-Math.exp(-dt*13));
 c.elevation=-rig.pitch+c.recoil+.027
}
function gunCamera(dt,snap){
 const c=combat;
 const s=snap||!c.smoothEye?1:1-Math.exp(-dt*25);
 rig.rot+=vAngle(rig.targetRot-rig.rot)*s;
 rig.pitch=mix(rig.pitch,rig.targetPitch,s);
 const a=sm(0,1,c.zoom),sc=c.weapon===2?sm(.57,1,c.zoom):0;
 const fromY=c.range?standHeight():2.34;
 const viewHeight=mix(fromY,1.87,a)-.32*motion.low;
 const fromSide=c.range?thirdOffset():(portrait?.92:1.49);
 const toSide=portrait?.96:clamp(.95*camera.aspect,1.23,1.57);
 const correction=c.focusDepth||24;
 const viewYaw=rig.rot+Math.atan2((toSide-fromSide)*a*c.side,correction);
 const viewPitch=rig.pitch+Math.atan2(viewHeight-fromY+.32*motion.low,correction);
 const anchor=V(player.x,player.y+viewHeight,player.z);
 const power=mix(1,gunData().mag,a);
 const axis=V(sin(viewYaw)*cos(viewPitch),sin(viewPitch),cos(viewYaw)*cos(viewPitch));
 const lateral=mix(fromSide,toSide,a);
 c.sightFrame={side:lateral*c.side,yaw:viewYaw-rig.rot,tilt:viewPitch-rig.pitch,y:anchor.y};
 const offset=V(cos(rig.rot),0,-sin(rig.rot)).multiplyScalar(lateral*c.side);
 const baseFov=portrait?70:47;
 camera.fov=360/PI*Math.atan(Math.tan(baseFov*PI/360)/power);
 const span=mix(portrait?6.6:5.53,portrait?4.68:4.46,a)-.04*c.kick;
 const desired=anchor.clone().add(offset).addScaledVector(axis,span);
 if(!c.range){
  const free=segmentObstruction(anchor,desired);
  if(free<1)desired.lerpVectors(anchor,desired,Math.max(0,free-.024))
 }
 const k=c.range||snap||!c.smoothEye?1:1-Math.exp(-dt*24);
 camera.position.lerp(desired,k);
 camera.position.y=Math.max(camera.position.y,floorAt(camera.position.x,camera.position.z)+.46);
 c.smoothEye=true;
 const deficit=(100-life.health)*.009+Math.max(0,36-life.energy)*.016+Math.max(0,24-life.water)*.018;
 const breath=(1+.58*deficit+c.fatigue*3.3+motion.move*2.9)*(1-.54*motion.low)*(c.hold?.125:1);
 const wide=[.0023,.00155,.00235][c.weapon];
 const sway=(wide+.00065*(1-a))*breath;
 c.wobble=sway;
 const pitch=viewPitch+sin(clock*2.72)*sway+.0015*motion.move*sin(motion.p*TAU*2)-c.recoil;
 const yaw=viewYaw+sin(clock*1.68+.4)*sway*.76+c.offset;
 camera.rotation.set(-pitch,yaw,0,'YXZ');
 camera.updateProjectionMatrix();camera.updateMatrixWorld();
 hero.visible=sc<.42&&camera.position.distanceTo(anchor)>1.15;
 c.glass=sc>.42;
}
// Resolve the sight first, then trace the barrel to that point to catch near cover.
const shotRay=new T.Raycaster();
function trace3(origin,dir,limit){
 const c=combat;
 let d=limit,tg=null,norm=0,kind='air';
 if(c.range&&dir.z<-.001){
  for(const t of c.course.targets){
   const v=(t.center.z-origin.z)/dir.z;
   if(v<=.01||v>d)continue;
   const r=Math.hypot(origin.x+v*dir.x-t.center.x,origin.y+v*dir.y-t.center.y)/t.radius;
   if(r>1.095)continue;
   d=v;norm=r;tg=r<=1?t:null;kind=tg?'target':'wood';
  }
 }
 shotRay.set(origin,dir);shotRay.near=.022;shotRay.far=d;
 const hit=shotRay.intersectObjects(c.range?c.scenery:c.physical,false)[0];
 if(hit&&hit.distance<d-.001){
  d=hit.distance;tg=null;kind=hit.object.userData.impact||'wood';
  if(hit.object===c.landMesh)kind='dirt';
 }
 return {d,tg,norm,kind,p:origin.clone().addScaledVector(dir,d)}
}
function releaseShot(){
 const c=combat,w=gunData(),pending=c.queued;
 c.queued=null;
 if(!pending||!gunReady()||!c.rounds[c.weapon][0]||c.challenge?.done)return;
 const muzzle=muzzleWorld(),shell=ejectWorld(),eye=pending.eye,dir=pending.dir;
 const desired=trace3(eye,dir,115);
 const start=hero.position.clone();start.y+=1.13-.26*motion.low;
 const a=muzzle.clone().sub(start),block=c.range?null:trace3(start,a.clone().normalize(),a.length());
 const f=desired.p.clone().sub(muzzle);
 const result=block&&block.kind!=='air'?block:f.dot(dir)<0?desired:trace3(muzzle,f.clone().normalize(),f.length()+.035);
 const dist=muzzle.distanceTo(result.p);
 c.rounds[c.weapon][0]--;c.wait=w.gap;c.kick=1;c.recoil=w.recoil*(params.crouch?.66:1)*(c.aim?.68:1);
 c.offset=(Math.random()-.5)*c.recoil*.38;c.calm=.55;
 if(c.weapon===2)c.boltDelay=.345;
 let ring=result.tg?clamp(Math.ceil(10-10*result.norm),1,10):0;
 if(result.tg){
  const target=result.tg;
  target.hit(ring===10);
  const hole=c.marks[c.holeIndex++%c.marks.length];target.face.add(hole);hole.visible=true;
  hole.position.copy(result.p).sub(target.center);hole.position.z=.018
 }
 playShotFx(c.weapon,muzzle,shell,result.p,result.kind,ring===10);
 const damage=Math.round(w.power*clamp(1-.6*Math.max(0,dist/w.range-1),.35,1));
 const id=c.course.targets.indexOf(result.tg);
 const correct=!c.challenge||id===c.challenge.order[c.challenge.seq.length];
 c.lastShot={index:id,ring,dist,pt:result.p,damage,correct};c.shotTime=1.32;
 if(c.range)registerRound(id,ring,correct);
 else remember()
}
function prepBarrel(){
 const c=combat;
 c.physical=[];world.traverse(m=>{
   if(!m.isMesh||m.material===contourMat||m.material===outline)return;
   m.userData.impact='wood';c.physical.push(m)
 });
 c.landMesh=scene.children.find(o=>o.isMesh&&o.material.map?.image===linen);
 if(c.landMesh)c.physical.push(c.landMesh);
 c.scenery=c.physical.slice();
 c.course.root.traverse(m=>{
  if(!m.isMesh||m.material===contourMat||c.course.targets.some(t=>t.face===m.parent))return;
  c.scenery.push(m)
 });
 // One reusable pool of dark punctures with a torn paper rim.
 const edge=new T.CircleGeometry(.039,12),center=new T.CircleGeometry(.028,12);
 const a=new T.MeshBasicMaterial({color:0xffe7a8}),b=new T.MeshBasicMaterial({color:0x43261f});
 for(let j=0;j<32;j++){
  const hole=new T.Mesh(edge,a),dot=new T.Mesh(center,b);dot.position.z=.002;
  hole.add(dot);hole.visible=false;c.marks.push(hole)
 }
 c.holeIndex=0;scene.updateMatrixWorld(true)
}
