// Low clearances in the north drain. The deck remains a physical, visible
// surface. Lower both camera modes and keep the barrel's independent trace.
let roof412=null;
const roofRay412=new T.Raycaster();
function insideLens412(yaw=rig.rot){
 if(combat.range||indoors())return 0;
 const dz=player.z+93;
 // The trailing lens clears the arch later than the avatar. Extend only
 // the exit, avoiding an unnecessary shoulder view on approach.
 const tail=sm(-.5,.9,Math.sign(-dz)*cos(yaw));
 return sm(10.6+5*tail,5.8+3*tail,Math.abs(dz))*sm(4.3,1.92,Math.abs(player.x-59))
}
function lowEye412(pitch=rig.pitch){
 return 1.46-.45*sm(.09,.30,pitch)
}
function levelWeight412(k){
 // Once the trailing lens is beyond the last stone, regain height first.
 // Waiting for full boom recovery would put the reticle inside a standing head.
 return k*sm(10.38,8.82,Math.abs(player.z+93))
}
function height412(level=sightHeight){
 return mix(level,lowEye412(),levelWeight412(insideLens412()))
}
function shoulder412(level,yaw,pitch=rig.pitch){
 const k=insideLens412(yaw);
 const p=V(player.x,player.y+mix(level,lowEye412(pitch),levelWeight412(k)),player.z);
 if(k<=0)return p;
 // Never push an eye through a side wall when hugging the entrance.
 const shift=1.18*sm(0,.50,k);
 const side=clamp(59+1.18-player.x,0,shift);
 const x=player.x+clamp(shift*cos(yaw),-clamp(player.x-59+1.18,0,shift),side);
 const z=player.z-shift*sin(yaw);
 p.x=x;p.z=z;
 return p
}
function tapInDrain412(at,c){
 // The current shoulder offset may be zero even when the requested turn
 // enters the exit transition. Bound by the footprint, not the old yaw.
 if(combat.range||indoors()||Math.abs(player.z+93)>=15.6||Math.abs(player.x-59)>=4.3||
    Math.hypot(at.x-player.x,at.z-player.z)<2.1)return false;
 // For a target at least 2.1 m away the 1.18 m shoulder cannot reach
 // either edge of this bracket. Bisection remains stable when the
 // shoulder shifts at the rim, including across the yaw wrap.
 const centre=Math.atan2(player.x-at.x,player.z-at.z);
 let left=centre-.8,right=centre+.8;
 for(let j=0;j<16;j++){
  const test=(left+right)*.5,origin=shoulder412(sightHeight,test);
  const error=vAngle(Math.atan2(origin.x-at.x,origin.z-at.z)-test);
  if(error>0)left=test;else right=test
 }
 const yaw=(left+right)*.5;
 const p=shoulder412(sightHeight,yaw);
 const d=Math.hypot(p.x-at.x,p.z-at.z);
 let a=sightPitch(-PI/2),b=sightPitch(PI/2);
 for(let j=0;j<16;j++){
  const mid=(a+b)*.5;
  if(shoulder412(sightHeight,yaw,mid).y-at.y>d*Math.tan(mid))a=mid;else b=mid
 }
 rig.targetRot=yaw;rig.targetPitch=(a+b)*.5;
 c.focusDepth=clamp(d/cos(rig.targetPitch),3,70);
 return true
}
function limitLens412(anchor,axis,span){
 const k=insideLens412();
 if(!roof412||Math.abs(player.x-59)>span+4||Math.abs(player.z+93)>span+4)return span;
 // Ease down in advance instead of cutting on the first protruding stone.
 const short=Math.min(5.15, Math.max(.05,(1.98-lowEye412())/Math.max(.001,axis.y)));
 // At the right lip the wall clips the shoulder offset. When looking
 // across the shelf, shorten the boom along the existing sight axis.
 // Keep the pivot, player input and physical ray stops unchanged.
 const rim=sm(59.75,60.40,player.x)*sm(-99,-100.9,player.z)*sm(-104,-102,player.z);
 const across=sm(.84,.92,-sin(rig.rot))*sm(.05,.3,cos(rig.rot));
 const requested=mix(span,Math.min(span,short,5.15-1.68*rim*across),k);
 // Use the real overhang, including the individual voussoirs, as camera stops.
 // This does not add a box to navigation, line-of-sight or projectile tests.
 roofRay412.set(anchor,axis);roofRay412.near=.001;roofRay412.far=requested+.13;
 const hit=roofRay412.intersectObjects(roof412,false)[0];
 return hit?Math.max(.05,Math.min(requested,hit.distance-.14)):requested
}
function heroInFrame412(distance,scoped,snap){
 if(scoped||distance<=1.15)return false;
 if(combat.range)return true;
 // A shortened boom can frame only the ears. Read the posed helmet centre,
 // not the standing height, so crouching, slopes and zoom behave consistently.
 const local=head.getWorldPosition(V()).applyMatrix4(camera.matrixWorldInverse);
 const width=-local.z*Math.tan(camera.fov*PI/360)*camera.aspect;
 const p=local.clone().applyMatrix4(camera.projectionMatrix);
 const was=!!combat.cutNear412&&!snap;
 const fringe=was?.87:.975;
 // At a low wall a crouched helmet can still be a useful body reference
 // when its centre sits exactly at the bottom of the frame. Do not
 // reframe the camera or change what is under the reticle.
 const crouched=!snap&&!task&&!panel&&!dressing&&!routePlan&&!indoors()&&!portrait&&
  distance>=4&&distance<5.8&&params.crouch&&motion.low>.95&&motion.run<.1&&
  !combat.aim&&!combat.zoom&&!combat.glass&&!combat.queued&&
  combat.drawU<0&&combat.reloadU<0&&combat.boltU<0&&insideLens412()<=.01&&
  Math.abs(camera.fov-fieldFov())<.001;
 const bottom=crouched?(was?1:1.035):fringe;
 const out=p.z<0||p.z>=1||p.y>fringe||p.y< -bottom||Math.abs(p.x)>1.08;
 const near=distance<5.8||insideLens412()>.01;
 const covers=near&&Math.hypot(local.x,local.y)<(was?.85:.74);
 const steep=rig.pitch>(was?.73:.81);
 const tooWide=width<(was?1.18:1.08);
 combat.cutNear412=out||covers||steep||tooWide;
 return !combat.cutNear412
}

// During a locked dressing, frame the upper bodies along the current bearing.
// Cover limits the available space behind their shoulders. If they line up,
// favour the injured rabbit instead of revealing a helmet across his face.
function frameAid412(distance){
 if(!task?.aid41||combat.glass||distance>=5.8)return;
 const n=propsAid41.man,face=n.skull.getWorldPosition(V());
 // Looking up can put the face below the frame even when the chase arm
 // is partly extended. Blend by its actual screen position in that case.
 const low=sm(.72,1,-face.clone().project(camera).y);
 const framing=Math.max(sm(3.45,2.3,distance),low*sm(5.8,4.6,distance));
 // At a wall the normal gun view can show only ears. Keep the two-shot
 // to both ends of the locked action, then cut straight back to the gun.
 const fade=sm(0,.30,task.t)*sm(0,.30,task.seconds-task.t);
 const k=framing*Math.max(fade,low*sm(.45,.24,distance));
 if(k<=0)return;

 const chest=n.chest.localToWorld(V(0,.53,0));
 const helper=head.getWorldPosition(V()),back=V(sin(camera.rotation.y),0,cos(camera.rotation.y));
 const apart=Math.abs((player.x-relayMan41.x)*back.z-(player.z-relayMan41.z)*back.x);
 const wide=sm(.6,1.48,camera.aspect),dual=sm(.32,.86,apart)*wide;
 const pivot=face.clone().lerp(chest,.28).lerp(helper,.03+.45*dual);
 pivot.y+=.27*(1-dual)+.05;
 const slide=.44*back.x*(1-dual)*wide;
 pivot.x+=back.z*slide;pivot.z-=back.x*slide;

 // Probe the horizontal clearance first. Also check the actual blended
 // segment and both subjects before lowering the eye beside the crate.
 const limit=segmentObstruction(pivot,pivot.clone().addScaledVector(back,2.7));
 const run=Math.max(.05,limit*2.7-.065);
 const eye=pivot.clone().addScaledVector(back,run);
 eye.y=player.y+mix(4.15,1.63+2.52*dual+.42*sm(1.22,2.70,apart),wide);
 const pos=camera.position.clone().lerp(eye,k);
 if(segmentObstruction(camera.position,pos)<1||segmentObstruction(face,pos)<1||
    segmentObstruction(chest,pos)<1||segmentObstruction(helper,pos)<1)return;

 camera.position.copy(pos);
 camera.rotation.x=mix(camera.rotation.x,-Math.atan2(eye.y-pivot.y,run),k);
 camera.fov=mix(camera.fov,76,k*sm(2.7,1.6,run));
 camera.updateProjectionMatrix();camera.updateMatrixWorld();
 if(k>.08)hero.visible=dual>.75&&helper.distanceTo(pos)>1
}
