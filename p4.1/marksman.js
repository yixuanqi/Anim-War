// All distances are metres in the village. Fire and reload timers run on the character clock.
const gunBook=[
 {name:'手枪',tag:'近距 · 快拔',power:28,range:15,cap:8,reload:1.5,gap:.25,mag:1.2,raise:.16,recoil:.039,draw:.43},
 {name:'步枪',tag:'中距 · 均衡',power:55,range:40,cap:10,reload:2.4,gap:.65,mag:1.6,raise:.24,recoil:.033,draw:.64},
 {name:'狙击步枪',tag:'远距 · 4 倍镜',power:85,range:65,cap:5,reload:3.2,gap:1.5,mag:4,raise:.36,recoil:.051,draw:.80}
];
const boxIds=['pistolBox','rifleBox','scopeBox'];
const combat={range:false,sleepingRolls:[],primary:1,weapon:1,rounds:[],aim:false,steady:false,breath:1,winded:false,
 raisePose:0,zoom:0,elevation:0,kick:0,recoil:0,offset:0,
 reloadU:-1,drawU:-1,boltU:-1,boltDelay:0,wait:0,opening:0,queued:null,smoothEye:false,eyeDistance:0,
 calm:0,cool:0,fatigue:0,marks:[],challenge:null,lastShot:null,best:0,bestSaved:true,elapsed:0,folded:false};
const practiceKey='homebound.range.3',gunData=()=>gunBook[combat.weapon];
const gunReady=()=>canArm32()&&!indoors()&&!locked()&&params.carry;
const lens351=gunBook.map(w=>w.mag);
const opticPower=()=>mix(1,lens351[combat.weapon],combat.zoom);
// The camera orbits a point just above the ears. Moving along this same axis
// for zoom keeps the point under the reticle fixed at every target distance.
const sightHeight=3.57;
const sightDistance=()=>portrait?7.95:9.05;
const fieldFov=()=>portrait?64:48;
// The range starts at 11 m. A guard can get much closer than that.
const sightPitch=angle=>clamp(angle,-.32,combat.range?.50:1.05);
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
 Object.assign(combat,{kick:0,recoil:0,offset:0,wait:0,calm:0,boltDelay:0,zoom:0,raisePose:0,breath:1,winded:false,aim:false,steady:false,queued:null,drawU:-1,reloadU:-1,boltU:-1,reloadNext:false,opening:0,smoothEye:false,focusDepth:24,elapsed:0,fatigue:0});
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
 const goal=c.course.targets[2].center;
 Object.assign(player,{x:goal.x,z:16,y:floorAt(goal.x,16),heading:PI});
 hero.position.set(player.x,player.y,player.z);hero.rotation.y=PI;
 const slope=(player.y+sightHeight-goal.y)/(player.z-goal.z);
 rig.rot=rig.targetRot=0;rig.pitch=rig.targetPitch=Math.atan(slope);
 rig.zoom=rig.wanted=1;rig.rise=0;
 motion.move=motion.run=motion.p=motion.low=motion.aim=0;motion.armed=.93;
 c.lastShot=null;c.notice=0;$('#message').hidden=true;
 updateToggles()
}
function switchWorld(toRange){
 const c=combat;
 if(isDead32()||toRange===c.range||task||life.field31?.captive)return;
 releasePointer351();endSurvey33();if(panel)panelClose();if(guideUp)closeGuide();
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
 syncRangeHud();syncCustody32();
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
 if(!canArm32()||indoors()||locked()||i<0||i>2||c.drawU>=0)return;
 routePlan=null;
 if(!params.carry){params.carry=true;updateToggles();rig.targetPitch=sightPitch(rig.targetPitch)}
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
 c.queued=null;c.reloadNext=false;c.aim=!!mouseDrag?.right;c.steady=false;c.reloadU=0;c.raisePose=0;
}
function clearSight(){
 endMouseDrag();
 const c=combat;c.aim=false;c.steady=false;c.queued=null;c.pendingAim=false;c.taps?.clear();
 // R during a bolt cycle belongs to that cycle, not to a held key.
 if(panel!=='review41'||ridge41.status!=='play')c.reloadNext=false;
}
function setAim(on){
 const c=combat;
 if(!on){endMouseDrag();c.aim=c.steady=false;return}
 // Zoom is independently suppressed by draw, reload and bolt animations.
 // Remember X and the touch toggle during a weapon change, just like
 // holding the right button. Zoom and live fire still wait for the draw.
 const switching=ridge41.status==='play'&&!c.range;
 if(!gunReady()||!mouseDrag?.right&&((!switching&&c.drawU>=0)||c.reloadU>=0))return;
 awake();routePlan=null;
 if(!c.aim){
  const hit=sightTrace3(camera.getWorldDirection(V()),88);
  c.focusDepth=clamp(hit.d-c.eyeDistance,3,70)
 }
 c.aim=true;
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
 const sight=sightTrace3(dir,115);
 c.focusDepth=clamp(sight.d-c.eyeDistance,3,70);
 // Freeze both passes on the displayed frame. Raising the gun, strafing or
 // the guard's next step must not change which shot has just been taken.
 const field=c.range?null:fieldShot3(sight,dir);
 c.queued={sight,field,scoped:scopeShot33(field),delay:c.zoom>.45||c.raisePose>.4?0:gunData().raise*.47};
 c.raisePose=1;c.calm=.48;c.pendingAim=false
}
// A paused RAF restarts the timestamp origin. Snap only a roundoff-sized
// distance from an animation event, storing the boundary so it fires once.
function gunEvent415(value,edge){
 return Math.abs(value-edge)<1e-10?edge:value
}
function updateGuns(dt){
 const c=combat,w=gunData();
 // The pause releases the trigger and ADS, not the half-changed magazine.
 // No switch, reload or bolt time can elapse while the map covers the field.
 if(panel==='review41'&&ridge41.status==='play'){
  c.zoom=0;c.hold=c.glass=false;return
 }
 if(!gunReady()||routePlan){
  if(c.aim||c.steady||c.queued||mouseDrag?.right)clearSight();
  c.drawU=c.reloadU=c.boltU=-1;c.reloadNext=false;c.boltDelay=0;
  c.zoom=c.kick=c.raisePose=c.recoil=c.offset=c.calm=0;c.wait=Math.max(0,c.wait-dt);return
 }
 const level=scopeRank33();
 const settle=level>=2&&c.aim&&motion.low>.72&&motion.move<.24?1.2:1;
 c.elapsed+=dt;
 c.wait=Math.max(0,c.wait-dt);c.calm=Math.max(0,c.calm-dt);
 c.kick*=Math.exp(-dt*13);c.recoil*=Math.exp(-dt*(c.weapon===2?4.8*settle:8.4));c.offset*=Math.exp(-dt*8);
 if(c.queued)c.queued.delay-=dt;
 if(c.drawU>=0){
  const prev=c.drawU;
  c.drawU=gunEvent415(gunEvent415(prev+dt/c.drawSeconds,.5),1);
  if(prev<.5&&c.drawU>=.5){
   c.weapon=c.dest;if(c.dest!==0)c.primary=c.dest;
   c.wait=0;c.calm=0;remember()
  }
  if(c.drawU>=1)c.drawU=-1
 }
 if(c.reloadU>=0){
  const prev=c.reloadU;
  const next=gunEvent415(prev+dt/w.reload,1);
  c.reloadU=gunEvent415(gunEvent415(gunEvent415(next,.246),.676),.873);
  if(prev<.246&&c.reloadU>=.246)gunSfx('out',c.weapon);
  if(prev<.676&&c.reloadU>=.676)gunSfx('in',c.weapon);
  if(prev<.873&&c.reloadU>=.873)gunSfx('bolt',c.weapon);
  if(c.reloadU>=1){
   const box=c.rounds[c.weapon],take=Math.min(w.cap-box[0],box[1]);
   box[0]+=take;box[1]-=take;c.reloadU=-1;remember()
  }
 }
 if(c.boltDelay>0&&(c.boltDelay=gunEvent415(c.boltDelay-dt,0))<=0){c.boltU=0;gunSfx('bolt',c.weapon)}
 if(c.boltU>=0&&(c.boltU=gunEvent415(c.boltU+dt/.76,1))>=1){c.boltU=-1;if(c.reloadNext)loadGun()}
 const show=c.aim&&c.boltU<0&&c.reloadU<0&&c.drawU<0;
 const steady=show&&!c.winded&&(c.steady||down.has('ShiftLeft')||down.has('ShiftRight'))&&motion.move<.24;
 c.breath=clamp(c.breath+dt*(steady?-1/holdSeconds34():.28*(level>=3?1.15:1)),0,1);
 if(!c.breath)c.winded=true;else if(c.breath>.53)c.winded=false;
 c.hold=!!steady;
 c.fatigue=mix(c.fatigue,motion.run*motion.move,1-Math.exp(-dt*(motion.run>.35?3:1.26*settle)));
 c.zoom=clamp(c.zoom+(show?1:-1)*dt/(show?w.raise:.16),0,1);
 c.raisePose= Math.max(0,Math.min(1,c.raisePose+(c.calm>0?dt*16:-dt*5)));
 // Raise the muzzle toward the sight line from the rabbit's hand height.
 const lift=height412()-(1.16-.28*motion.low);
 const depth=c.focusDepth||24;
 c.elevation=Math.atan2(lift-depth*sin(rig.pitch),depth*cos(rig.pitch))+c.recoil
}
function gunCamera(dt,snap){
 const c=combat;
 const s=snap||!c.smoothEye?1:1-Math.exp(-dt*25);
 rig.rot+=vAngle(rig.targetRot-rig.rot)*s;
 rig.targetPitch=sightPitch(rig.targetPitch);
 rig.pitch=sightPitch(mix(rig.pitch,rig.targetPitch,s));
 const a=sm(0,1,c.zoom),sc=c.weapon===2?sm(.57,1,c.zoom):0;
 const anchor=shoulder412(sightHeight,rig.rot);
 const power=mix(1,lens351[combat.weapon],a);
 const axis=V(sin(rig.rot)*cos(rig.pitch),sin(rig.pitch),cos(rig.rot)*cos(rig.pitch));
 camera.fov=360/PI*Math.atan(Math.tan(fieldFov()*PI/360)/power);
 if(pointer351.desktop)rig.zoom=mix(rig.zoom,rig.wanted,snap?1:1-Math.exp(-dt*11));
 const span=limitLens412(anchor,axis,sightDistance()*(pointer351.desktop?clamp(rig.zoom,.74,1.33):1)-.24*a-.04*c.kick);
 // Maintain the old ballistic origin while giving the chase camera
 // extra room over a shallow lid. Smooth the two spans independently.
 const ease=(length,prev)=>c.smoothEye&&!snap&&length>prev?mix(prev,length,1-Math.exp(-dt*9)):length;
 let distance=span,shotSpan=span;
 if(!c.range){
  const end=anchor.clone().addScaledVector(axis,span);
  const fromHit=f=>f<1?Math.max(.05,span*f-.12):span;
  const free=segmentObstruction(anchor,end);
  shotSpan=ease(fromHit(free),c.shotSpan415??c.eyeDistance);
  // Preserve a long orbit. Do not cut from a close view to the far
  // side of a box, including at spawn or during a dressing close-up.
  const orbit=!snap&&c.smoothEye&&c.eyeDistance>=5.8&&!task;
  distance=ease(free<1&&axis.y>0&&orbit?fromHit(segmentObstruction(anchor,end,false,true)):fromHit(free),c.eyeDistance);
 }
 c.shotSpan415=shotSpan;
 camera.position.copy(anchor).addScaledVector(axis,shotSpan);
 camera.position.y=Math.max(camera.position.y,floorAt(camera.position.x,camera.position.z)+.46);
 c.smoothEye=true;
 const deficit=(100-life.health)*.009+Math.max(0,36-life.energy)*.016+Math.max(0,24-life.water)*.018;
 const breath=(1+strain34().cold*1.45+.58*deficit+c.fatigue*3.3+motion.move*2.9)*(1-.54*motion.low)*(c.hold?.125:1);
 const wide=[.0023,.00155,.00235][c.weapon];
 const sway=(wide+.00065*(1-a))*breath;
 c.wobble=sway;
 const pitch=rig.pitch+sin(clock*2.72)*sway+.0015*motion.move*sin(motion.p*TAU*2)-c.recoil;
 const yaw=rig.rot+sin(clock*1.68+.4)*sway*.76+c.offset;
 camera.rotation.set(-pitch,yaw,0,'YXZ');
 // Recede along the final optical axis, after sway and recoil. The point
 // under the reticle stays on that ray even when the zoom or arm changes.
 if(distance>shotSpan+1e-7){
  const rear=V(0,0,1).applyQuaternion(camera.quaternion);
  const eye=camera.position.clone().addScaledVector(rear,distance-shotSpan);
  if(eye.y>=floorAt(eye.x,eye.z)+.46&&segmentObstruction(anchor,eye,false,true)===1)
   camera.position.copy(eye);
  else distance=shotSpan
 }else distance=shotSpan;
 c.eyeDistance=rig.dist=distance;
 camera.updateProjectionMatrix();camera.updateMatrixWorld();
 c.glass=sc>=.42;
 hero.visible=heroInFrame412(distance,c.glass,snap);
}
// A branch cut away between the chase camera and the avatar cannot stop a
// shot in front of the avatar. Leave real cover beyond the pivot in place.
function sightTrace3(dir,limit){
 const skip=combat.range?0:Math.min(combat.eyeDistance,limit);
 const eye=camera.position.clone().addScaledVector(dir,skip);
 const extension=combat.range?0:Math.max(0,skip-(combat.shotSpan415??skip));
 const sight=trace3(eye,dir,limit-skip+extension);
 sight.d+=skip;
 return sight
}
// Resolve the sight first, then trace the barrel to that point to catch near cover.
const shotRay=new T.Raycaster();
function trace3(origin,dir,limit,actors=true){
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
 const hit=c.range?shotRay.intersectObjects(c.scenery,false)[0]:c.cast353(origin,dir,d);
 if(hit&&hit.distance<d-.001){
  d=hit.distance;tg=null;kind=hit.object.userData.impact||'wood';
  if(hit.object===c.landMesh)kind='dirt';
 }
 const guard=actors&&!c.range&&soldierRay31(origin,dir,d);
 if(guard){d=guard.d;kind='metal'}
 return {d,tg,norm,kind,enemy:guard?.enemy||null,head:!!guard?.head,p:origin.clone().addScaledVector(dir,d),
  source:!guard&&kind!=='air'?hit?.source:null}
}
function fieldShot3(sight,dir){
 const muzzle=muzzleWorld(),start=hero.position.clone();
 start.y+=1.13-.26*motion.low;
 const point=sight.p;
 // At point-blank range the barrel can protrude beyond the target. Trace
 // directly from the shoulder in that case, still respecting close cover.
 const beyond=point.clone().sub(muzzle).dot(dir)<=0;
 function first(a,b){
  const v=b.clone().sub(a),len=v.length();
  if(len<=.001)return null;
  const hit=trace3(a,v.normalize(),len-.001);
  return hit.kind==='air'?null:hit
 }
 const shoulder=!beyond&&first(start,muzzle);
 const block=beyond?first(start,point):shoulder||first(muzzle,point);
 // A different guard can intercept a shot. If both rays reach the selected
 // guard, use the exact part visible under the reticle for damage.
 const result=block&&(!sight.enemy||block.enemy!==sight.enemy)?block:sight;
 const dist=muzzle.distanceTo(result.p);
 // A deliberate near-wall hit is not obstruction. A nearer surface can
 // intercept a shot at scenery as well as at an actor. This tiny tolerance
 // applies to the hint only; damage always uses the actual first contact.
 const sameSurface=block&&block.source!=null&&block.source===sight.source&&result.p.distanceToSquared(point)<=.02*.02;
 const blocked=!!block&&!result.enemy&&!sameSurface;
 const segment=beyond?'direct':shoulder?'shoulder':'barrel';
 const reason=blocked?(shoulder||beyond||dist<1.6?'muzzle':'cover'):
  result.enemy&&result.enemy!==sight.enemy?'intercept':result.kind==='air'?'miss':'direct';
 return {result,dist,blocked,segment,reason}
}
function releaseShot(){
 const c=combat,w=gunData(),pending=c.queued;
 c.queued=null;
 if(!pending||!gunReady()||!c.rounds[c.weapon][0]||c.challenge?.done)return;
 const muzzle=muzzleWorld(),shell=ejectWorld();
 let {result,dist,blocked=false}=pending.field||{};
 if(c.range){
  const f=pending.sight.p.clone().sub(muzzle);
  result=trace3(muzzle,f.clone().normalize(),f.length()+.035,false);
  dist=muzzle.distanceTo(result.p)
 }
 ridge41.shots++;c.rounds[c.weapon][0]--;c.wait=w.gap;c.kick=1;c.recoil=w.recoil*(params.crouch?.66:1)*(c.aim?.68:1);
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
 c.lastShot={index:id,ring,dist,pt:result.p,damage,correct,blocked,head:result.head,
  reason:pending.field?.reason,segment:pending.field?.segment};c.shotTime=1.32;
 if(c.range)registerRound(id,ring,correct);
 else {playerShot31(result,damage);scopeHit33(pending.scoped);remember()}
}
function prepBarrel(){
 const c=combat;
 c.physical=[];world.traverse(m=>{
   if(!m.isMesh||m.material===contourMat||m.material===outline)return;
   m.geometry.computeBoundingBox();
   m.userData.impact='wood';c.physical.push(m)
 });
 c.landMesh=scene.children.find(o=>o.isMesh&&o.material.map?.image===linen);
 if(c.landMesh)c.physical.push(c.landMesh);
 c.cast353=makeCover353();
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
