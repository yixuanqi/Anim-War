// Only the render actor owns these transforms. Gameplay uses muzzleGuardSX and solidSX.
function fitSegmentSX(node,start,end,radius){
 const v=end.clone().sub(start);
 node.position.lerpVectors(start,end,.5);
 node.scale.y=(v.length()*.5+.085)/radius;
 node.quaternion.setFromUnitVectors(Y,v.normalize())
}
function workerToolSX(a,e){
 const enabled=useMotionFix&&motionPassSX.worker;
 if(!enabled&&a.sling71)a.sling71.visible=false;
 if(!enabled||!a.root.visible)actorTrailSX.delete(a);
 if(!enabled&&a.loanHammerSX){
  a.root.remove(a.loanHammerSX);
  delete a.hammer;delete a.loanHammerSX
 }
 // An assigned hammer pose conveys the capability, including a replacement worker.
 if(enabled&&!a.hammer&&e.pose==='hammer'){
  a.loanHammerSX=a.hammer=hammerDutySX(a.root);
  a.hammer.visible=false
 }
}
// A stowed carbine rides on the pack. Share only the painted rifle meshes.
// The live rifle also contains two paws and owns the muzzle and wrist sockets.
// Cloning that entire subtree would give an off-duty guard four hands.
function stowRifle71(a,stow){
 if(stow&&!a.sling71){
  const sling=a.sling71=group(a.body,-.148,.22,-.655);
  sling.name='斜挂背囊的步枪';
  sling.rotation.set(0,PI/2,.68,'ZYX');
  for(const mesh of a.rifle.children)if(mesh.isMesh)sling.add(mesh.clone(false));
  pieceDutySX(sling,'背囊皮扣',p=>{
   for(const z of [-.065,.39]){
    box(p,0x633820,-.029,.016,z,.193,.176,.059,.016,.004);
    box(p,0xe7af58,.071,.016,z,.019,.052,.035,.005,.002)
   }
  })
 }
 if(a.sling71)a.sling71.visible=stow
}
function sameWorkerFrameSX(d,e,a,dt){
 const old=actorTrailSX.get(a);
 if(!old)return false;
 const elapsed=d.sec-old.time;
 if(old.d!==d||old.e!==e||elapsed<0||elapsed>Math.max(dt+1/30,.067)||dt>.2){
  actorTrailSX.delete(a);
  return false
 }
 // Resizing and paused redraws must not advance the original gait or smooth twice.
 return dt===0&&elapsed===0&&old.pose===e.pose&&old.mode===e.mode&&old.hp===e.hp&&
  old.riding===e.riding&&a.x===e.x&&a.z===e.z&&a.yaw===e.yaw&&old.flash===e.flash
}
function workerRifleSX(rifle,sockets,old,scale){
 // Use the sentry model's two wrist offsets. Bring the stock up as a rigid body
 // from the last hand line, including a direct switch from hammering to firing.
 const grips=[V(-.026,-.058,0),V(.045,-.065,.363)];
 const center=V().lerpVectors(...grips,.5),q=rifle.quaternion;
 const mid=center.clone().applyQuaternion(q).add(rifle.position);
 if(old){
  const prev=V().lerpVectors(...old.hands,.5);
  const span=grips[1].clone().sub(grips[0]),width=span.length();
  const axis=old.hands[1].clone().sub(old.hands[0]);
  const reserve=Math.abs(axis.length()-width)*.5;
  const start=old.rifle?.clone()||new T.Quaternion()
   .setFromUnitVectors(span.normalize().applyQuaternion(q),axis.normalize()).multiply(q);
  const distance=prev.distanceTo(mid)+width*.5*start.angleTo(q);
  // Leave room for the shoulder reach projection below during rapid reversals.
  const u=clamp((.135*scale-reserve)/Math.max(distance,1e-7),0,1);
  mid.lerp(prev,1-u);q.copy(start.slerp(q,u))
 }
 rifle.position.copy(mid).sub(center.applyQuaternion(q));
 const centers=grips.map((g,i)=>sockets[i].clone().sub(g.applyQuaternion(q)));
 // Intersect the two arms' reach spheres by alternating projections.
 for(let pass=0;pass<8;pass++){
  if(centers.every(c=>c.distanceToSquared(rifle.position)<=.644**2))break;
  for(const c of centers)chasePointSX(rifle.position,c,.644)
 }
 return grips.map(g=>g.add(rifle.position))
}
// Physics owns the patrol, its perception cone and the bullet path. Keep the
// prior tick separate from the previous rendered frame, including at 120 Hz.
const wolfSamplesSX=new WeakMap();
function sampleWolvesSX(d){
 for(const e of d.units){
  let p=wolfSamplesSX.get(e);
  if(!p){p={};wolfSamplesSX.set(e,p)}
  p.tick=d.tick;p.x=e.x;p.z=e.z;p.layer=e.layer;p.riding=e.riding;p.gone=e.gone
 }
}
// Predict a near pass from the last simulation interval. Give the two
// porters a lateral step and a shoulder lean without steering the AI, moving
// a shared load or changing a sentry's aim. Ease out when a job is interrupted.
function passBySX(d,e,prev,x,z,old,dt){
 let pushX=0,pushZ=0;
 if(e.mode==='duty'&&e.pose!=='bear'&&prev?.tick===d.tick-1){
  for(const b of d.units){
   if(b===e||b.gone||b.riding||b.hp<=0||b.id==='patient'||b.pose==='bear'||b.mode!=='duty')continue;
   if(Math.abs(x-b.x)>2.25||Math.abs(z-b.z)>2.25)continue;
   const p=wolfSamplesSX.get(b);
   if(!p||p.tick!==prev.tick||p.riding)continue;
   const vx=(e.x-prev.x-b.x+p.x)/SX_STEP,vz=(e.z-prev.z-b.z+p.z)/SX_STEP;
   const f=clamp(sxAcc/SX_STEP,0,1);
   const dx=x-mix(p.x,b.x,f),dz=z-mix(p.z,b.z,f),dist=Math.hypot(dx,dz);
   const along=clamp(-(dx*vx+dz*vz)/Math.max(.1,vx*vx+vz*vz),-.46,.46);
   let nx=dx+vx*along,nz=dz+vz*along;
   const gap=Math.hypot(nx,nz);
   if(gap>1.47||dist>2.2)continue;
   if(gap<.04){nx=-vz;nz=vx}
   const k=Math.min(.53,(1.47-gap)*.52)*(1-sm(.78,2.2,dist))/Math.max(.04,Math.hypot(nx,nz));
   pushX+=nx*k;pushZ+=nz*k
  }
 }
 const mag=Math.max(1,Math.hypot(pushX,pushZ)/.53),blend=old?1-Math.exp(-dt*23):1;
 return {asideX:mix(old?.asideX||0,pushX/mag,blend),asideZ:mix(old?.asideZ||0,pushZ/mag,blend)}
}
function wolfFrameSX(d,e,a,dt){
 if(e.riding||e.id==='patient'||e.hp<=0)return null;
 const prev=wolfSamplesSX.get(e),trail=actorTrailSX.get(a);
 const old=trail?.frame;
 const continuous=prev&&prev.tick===d.tick-1&&prev.layer===e.layer&&!prev.riding&&!prev.gone&&
   !sxHold&&!sxPage&&Math.hypot(e.x-prev.x,e.z-prev.z)<.24;
 const u=continuous?clamp(sxAcc/SX_STEP,0,1):1;
 const x=continuous?mix(prev.x,e.x,u):e.x,z=continuous?mix(prev.z,e.z,u):e.z;
 const last=old&&dt>0&&Math.hypot(old.x-x,old.z-z)<.85?old:null;
 const dx=last?x-last.x:0,dz=last?z-last.z:0;
 const speed=last?mix(last.speed,Math.min(4,Math.hypot(dx,dz)/dt),1-Math.exp(-dt*17)):0;
 const notice=e.mode==='notice',contact=e.mode==='contact',search=e.mode==='search';
 const aware=notice||search||contact;
 const age=last&&last.mode===e.mode?last.age+dt:0;
 const pulse=notice?sin(PI*clamp(age/.32,0,1)):0;
 // During recognition eyes lead, then shoulders and feet catch up. The last
 // recorded position is all a sentry may look at after breaking line of sight.
 const target=e.fact&&aware&&!e.scan?Math.atan2(e.fact.x-e.x,e.fact.z-e.z):e.yaw;
 const gap=last?vAngle(e.yaw-last.yaw):0;
 const rate=contact?9.3:notice?2.1+4.3*sm(.06,.22,age):6.25;
 const turn=last?clamp(gap*(1-Math.exp(-dt*(notice?8:21))),-rate*dt,rate*dt):0;
 const yaw=last?last.yaw+turn:e.yaw;
 const follow=(from,to,k)=>last?mix(from,to,1-Math.exp(-k*dt)):to;
 const focus=follow(last?.focus,Number(aware),14);
 const want=contact?1:notice?.49:search?.35:0;
 const ready=follow(last?.ready,want,contact?13:notice?9:7);
 // An on-post sentry checks a side and holds, then looks back down the road.
 // Short glances on approach stop as soon as sight or the AI's scan takes over.
 // Never turn the logical vision cone or look at a hidden player here.
 const sentry=e.role==='guard',watch=sentry&&e.mode==='duty'&&e.pose==='watch';
 const caution=follow(last?.caution,Number(sentry&&search),12);
 const beat=(d.sec+a.offset)%(watch?8:4.8);
 const glance=(sm(.27,.6,beat)-sm(1.18,1.52,beat))-
              (sm(2.96,3.36,beat)-sm(3.58,4.08,beat));
 const idle=.078*sin(.96*d.sec+a.offset)*(1-focus)*(1-sm(.1,1,speed));
 const check=watch?.34:sentry&&search&&!e.scan?.19:0;
 const look=follow(last?.look,clamp(vAngle(target-yaw)+idle+check*glance,-.82,.82),aware?32:14);
 // Keep the last observed elevation after losing sight. The pose must not
 // reveal a change of stance behind a wall or drive the ballistic test.
 let elevation=contact?last?.pitch||0:0;
 if(sentry&&contact&&e.fact?.why==='see'&&e.fact.at===d.sec){
  const aim=targetSX(d.player,!!e.highShot).sub(muzzleGuardSX(e));
  elevation=Math.atan2(aim.y,Math.hypot(aim.x,aim.z))
 }
 const pitch=follow(last?.pitch,elevation,16);
 return {x,z,dx,dz,turn,yaw,mode:e.mode,age,speed,look,focus,ready,caution,pitch,
  ...passBySX(d,e,prev,x,z,last,dt),
  listen:follow(last?.listen,notice?1:search?.56:0,16),
  brace:follow(last?.brace,sentry&&contact?1:0,12),
  lean:follow(last?.lean,dt?clamp(turn/dt/6,-1,1):0,10),
  startle:follow(last?.startle,pulse,28),signal:contact?sin(PI*clamp(age/.72,0,1)):0}
}

// Keep a bulky helmet clear of a narrow door jamb. Only project the displayed
// pose, never the unit's navigation point. Top lintels and low sills stay open.
let wolfWallsSX=null;
function wolfClearanceSX(e,a){
 const root=a.root.position,head=a.head.position.clone().applyQuaternion(a.body.quaternion)
  .add(a.body.position).applyQuaternion(a.root.quaternion).add(root);
 if(!wolfWallsSX)wolfWallsSX=solidsSX.filter(b=>b.id==='wall'||b.id==='sill'||b.id==='scale-window');
 // The stock needs an extra hand width when a guard turns away from a
 // window and draws the rifle. Reserve it even on the preceding work pose.
 const margin=e.role==='guard' ? .91 : .74;
 let x=head.x,z=head.z;
 for(const b of wolfWallsSX){
  if(b.t<head.y-.35||b.b>head.y+.65||!overlapSX(b,x,z,margin))continue;
  const dx=x-clamp(x,b.l,b.r),dz=z-clamp(z,b.f,b.k),len=Math.hypot(dx,dz);
  if(len<1e-6||len>=margin)continue;
  x+=dx*(margin/len-1);z+=dz*(margin/len-1)
 }
 root.x+=x-head.x;root.z+=z-head.z;
 if(x!==head.x||z!==head.z)root.y=riverFloor24(e)(root.x,root.z)
}
function finishWorkerSX(d,e,a,dt,frame){
 const old=actorTrailSX.get(a),scale=clamp(30*dt,0,2);
 const patient=e.id==='patient',dead=e.hp<=0,armed=a.rifle.visible&&!dead;
 stowRifle71(a,!armed&&!dead&&e.role==='guard');
 const {quaternion:rot,position:pos}=a.body;
 if(e.role==='patient'&&dead&&old?.dead){
  pos.copy(old.pos);rot.copy(old.rot);a.head.quaternion.copy(old.head)
 }else if(old&&dt>0){
  // A rigid stock couples the wrists. Limit how fast both sockets can chase it.
  chasePointSX(pos,old.pos,(armed?.052:.078)*scale);
  rot.copy(old.rot.clone().rotateTowards(rot,(armed?.086:.129)*scale));
  a.head.quaternion.copy(old.head.clone().rotateTowards(a.head.quaternion,.178*scale))
 }
 const local=v=>v.applyQuaternion(rot).add(pos);
 if(frame)wolfClearanceSX(e,a);
 const cs=cos(a.root.rotation.y),sn=sin(a.root.rotation.y);
 const floor=v=>(typeof D24BANK!=='undefined'&&D24BANK?riverFloor24(e):heightSX)(a.root.position.x+v.x*cs+v.z*sn,a.root.position.z+v.z*cs-v.x*sn)-a.root.position.y;
 // On a cross-slope the downhill sole must also descend. Sample the local
 // grade once for the pair; the per-corner probes below resolve uneven ground.
 const gx=frame?floor(V(.2,0,0))/.2:0,gz=frame?floor(V(0,0,.2))/.2:0;
 if(!patient&&!e.riding){
  const skull=local(a.head.position.clone());
  pos.y+=Math.max(0,floor(skull)+.525-skull.y)
 }
 const mem={d,e,frame,time:d.sec,pose:e.pose,mode:e.mode,hp:e.hp,riding:e.riding,flash:e.flash,
  dead,pos:pos.clone(),rot:rot.clone(),head:a.head.quaternion.clone(),hands:[]};
 const sockets=a.arms.map(({s})=>local(V(s*.346,.565,0)));
 a.rifle.visible=armed;
 const wrists=armed?workerRifleSX(a.rifle,sockets,dt>0?old:null,scale):null;
 if(wrists)mem.rifle=a.rifle.quaternion.clone();
 for(const [i,arm] of a.arms.entries()){
  const {upper,fore,s,paw}=arm,joint=sockets[i],hand=paw.position;
  paw.visible=!wrists;
  if(wrists)hand.copy(wrists[i]);
  else{
   // The armed relief worker holds 15 mm farther in on each handle. This
   // leaves enough reach to switch directly to the narrower stock at 60 Hz.
   if(e.role==='guard'&&e.pose==='bear')hand.x=s*.287;
   if(dead&&!patient)hand.copy(local(V(s*.29,.106,.277)));
   if(old&&dt>0)chasePointSX(hand,old.hands[i],.171*scale);
   chasePointSX(hand,joint,.647)
  }
  mem.hands.push(hand.clone());
  const elbow=bend(joint,hand,V(s*.66,-1,-.36),.325);
  fitSegmentSX(upper,joint,elbow,.253);fitSegmentSX(fore,elbow,hand,.218);
  const shoe=arm.bootSX,leg=arm.thighSX;
  if(!patient&&!e.riding&&!dead){
   if(Math.abs(gx)+Math.abs(gz)>.001){
    const c=cos(shoe.rotation.y),s=sin(shoe.rotation.y);
    shoe.position.y+=clamp(floor(shoe.position),-.14,.14);
    shoe.rotation.x-=clamp(Math.atan(gz*c+gx*s),-.39,.39);
    shoe.rotation.z+=clamp(Math.atan(gx*c-gz*s),-.31,.31)
   }
   let raise=0;
   for(const x of [-.115,.115])for(const z of [-.135,.25]){
    const v=V(x,.016,z).applyQuaternion(shoe.quaternion).add(shoe.position);
    raise=Math.max(raise,floor(v)-v.y)
   }
   shoe.position.y+=raise
  }
  fitSegmentSX(leg,local(V(s*.156,.014,0)),V(0,.333,-.028).applyQuaternion(shoe.quaternion).add(shoe.position),.247)
 }
 for(const prop of [a.hammer,a.cup,a.stamp])if(prop?.visible)prop.position.copy(mem.hands[1]);
 if(a.book?.visible)a.book.position.copy(mem.hands[0]).add(V(.268,-.014,.05));
 if(a.bag?.visible)a.bag.position.lerpVectors(...mem.hands,.5).add(V(0,.023,.067));
 actorTrailSX.set(a,mem)
}
