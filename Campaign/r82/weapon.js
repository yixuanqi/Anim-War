// A resting grip on the bank, in hero space (+Z forward). Roll the wrist
// onto its side and follow the slope under both grip and muzzle. This pass
// fades out before the gun is sighted and never runs in the shot solver.
function restPistol82(p,weight,inv,grip){
 const floor=D24BANK?riverFloor24(p):heightSX;
 const sn=sin(hero.rotation.y),cs=cos(hero.rotation.y),scale=hero.scale.y;
 const ground=(x,z)=>(visualFloorSX(hero.position.x+scale*(x*cs+z*sn),
   hero.position.z+scale*(z*cs-x*sn),floor)-hero.position.y)/scale;
 // On a climb bring the grip in under the shoulder instead of planting it
 // out on the high side of the bank. Point along the incline, clear of dirt.
 const uphill=sm(.05,.86,(ground(-.5,.32)-ground(-.5,-.32))/.64);
 const x=-.56-.038*uphill,z=.12-.29*uphill;
 const height=ground(x,z);
 const yaw=.05-.13*uphill;
 const pitch=Math.atan2(ground(x+.21+.42*sin(yaw),z+.42*cos(yaw)-.21*sin(yaw))-height,.42);
 const rotation=new T.Quaternion().setFromEuler(new T.Euler(-pitch,yaw,-1.31,'YXZ'));
 const rest=V(x,height+.225,z).sub(grip.clone().applyQuaternion(rotation));
 gun.position.lerp(rest.sub(torso.position).applyQuaternion(inv),weight);
 gun.quaternion.slerp(rotation.premultiply(inv),weight);
}

function tailorR8(p){
 for(const leg of legs)leg.calf.userData.tuck(leg.foot);
 const holding=gun.visible&&fieldKit.models[0].visible&&!p.vault&&!p.reload;
 const aim=holding?sm(.08,.95,p.aim):0;
 const prone=holding?sm(.03,.94,p.prone):0;
 const sight=aim*(1-prone),kick=sight*p.recoil;
 const brace=sm(.2,1,prone)*(1-.58*motion.move)*sm(0,.92,motion.armed);
 const low=brace*(1-sm(0,.6,p.aim));
 const grip=V(-.126,-.05,-.008);
 const before=torso.quaternion.clone();
 if(brace){
  // Press the free forearm into the bank. On steep ground the old terrain
  // solve has already raised the chest, leaving less travel at the waist.
  const spine=V(0,1,0).applyQuaternion(before);
  const pitch=Math.asin(clamp(spine.y,-1,1));
  const lift=brace*clamp(.29+.12*pitch,0,.4)*(1-.85*aim);
  const counter=brace*clamp(Math.atan2(spine.x,Math.max(.4,spine.y)),0,.29);
  torso.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),counter));
  torso.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),-lift));
 }
 const inv=torso.quaternion.clone().invert();
 const frame=inv.clone().multiply(before);
 if(brace){
  gun.position.applyQuaternion(frame);
  gun.quaternion.premultiply(frame);
  head.quaternion.premultiply(frame);
 }
 // Tuck the chin back over the scarf instead of reaching over the pistol.
 // The collar keeps its local Y, and gaze stays level as the ribcage rises.
 head.position.x+=.196*sight+.158*prone+.028*kick;
 head.position.y+=.038*sight+.024*kick;
 head.rotation.z-=.166*sight+.04*kick;
 scarf.position.x=.105*sight+.074*prone;
 if(brace){
  const neck=V(-.105+.19*sm(0,.4,p.aim),.505+.008*sin(motion.t*2.65),.084+.133*aim).applyQuaternion(inv);
  head.position.lerp(neck.add(scarf.position),brace);
 }
 if(low)restPistol82(p,low,inv,grip);
 for(const arm of arms){
  const main=arm.side<0;
  const point=(main?grip:V(.13,-.108,.052))
    .applyQuaternion(gun.quaternion).add(gun.position);
  const paw=arm.paw.position.clone().applyQuaternion(frame);
  const closed=holding&&(main||paw.distanceTo(point)<.076);
  arm.paw.userData.grip(closed,'weapon');
  if(!closed&&!brace)continue;
  const pole=arm.elbow.clone().sub(arm.shoulder).applyQuaternion(frame);
  const shoulder=arm.shoulder.clone();
  if(main){
   shoulder.y-=.104*sight;
   pole.y-=.32*sight;
  }
  solveArm352(arm,shoulder,closed?point:paw,pole,.145+.035*brace);
  if(closed){
   arm.paw.quaternion.copy(gun.quaternion);
   arm.paw.rotateX(.254);
  }
 }
 if(holding)dressWoundSX(p,p.pain);
}
