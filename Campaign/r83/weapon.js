// Pose only the visible rig, after the normal gait, shot hint and vault.
// +Z is forward and +X is the rabbit's left. Use one tangent frame for the
// whole body, then sample the actual bank under each point of support.
function bank83(p){
 const floor=D24BANK?riverFloor24(p):heightSX;
 const sn=sin(hero.rotation.y),cs=cos(hero.rotation.y),scale=hero.scale.y;
 const ground=(x,z)=>(visualFloorSX(hero.position.x+scale*(x*cs+z*sn),
   hero.position.z+scale*(z*cs-x*sn),floor)-hero.position.y)/scale;
 const rear=ground(0,-.56);
 const rise=(ground(0,.18)-rear)/.74;
 const cross=(ground(.4,-.2)-ground(-.4,-.2))/.8;
 const up=V(-cross,1,-rise).normalize(),front=V(0,rise,1).normalize();
 const side=up.clone().cross(front);
 const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(side,up,front));
 const point=(x,y,z)=>V(x,y,z).applyQuaternion(q).add(V(0,rear,-.56));
 function seat(v,h){
  const d=ground(v.x,v.z)+h/up.y-v.y;
  v.y+=clamp(d,-.14,.24);
  return v;
 }
 return {q,point,seat,rise,ground};
}

function stretch83(leg,bank,weight,drive){
 const {foot,side}=leg;
 const phase=sxAct.phase+(side<0?PI:0);
 const draw=(.5+.5*cos(phase))*drive;
 const lift=Math.max(0,sin(phase))*drive;
 const end=bank.point(side*(.26+.06*draw),.27,-.37+.10*draw);
 foot.position.lerp(bank.seat(end,.27+.054*lift),weight);
 const toe=new T.Quaternion().setFromEuler(new T.Euler(1.45-.18*draw,.29*side,.46*side,'YXZ'));
 foot.quaternion.slerp(toe.premultiply(bank.q),weight);
 const hip=V(.169*side,0,0).applyQuaternion(torso.quaternion).add(torso.position);
 const len=.255*(1-.222*body.amount);
 const reach=2*sqrt(len*len-.0005);
 hip.sub(foot.position).clampLength(0,reach).add(foot.position);
 const pole=V(side*.81,-1,.06).applyQuaternion(bank.q);
 const knee=bend(hip,foot.position,pole,len);
 joint(leg.thigh,hip,knee,.112);
 joint(leg.calf,knee,foot.position,.081);
}

function tailorR8(p){
 const holding=gun.visible&&fieldKit.models[0].visible&&!p.vault&&!p.reload;
 const aim=holding?sm(.08,.95,p.aim):0;
 const prone=sm(.03,.94,p.prone);
 const sight=aim*(1-prone),kick=sight*p.recoil;
 const brace=p.vault||p.wrap||p.press||p.reload?0:sm(.2,.98,p.prone);
 const drive=clamp(Math.max(p.move,Math.abs(sxAct.turn)*.56),0,1);
 const grip=V(-.126,-.05,-.008);
 const before=torso.quaternion.clone(),pos=torso.position.clone();
 const bank=brace?bank83(p):null;
 const breath=.008*sin(motion.t*2.65);
 const pull=sin(sxAct.phase)*drive,stroke=cos(sxAct.phase)*drive;
 if(brace){
  // Keep the coat against the bank. Elevate the shoulders a little to
  // sight the gun, without levering the entire body up on a straight arm.
  const spine=new T.Quaternion().setFromEuler(new T.Euler(
   PI/2-.145-.09*aim-breath,-.077*stroke+.11*sxAct.turn,.05*pull,'YXZ'));
  torso.position.lerp(bank.point(.033*pull-.067*aim,.334+.48*breath,.024*stroke+.12*aim),brace);
  torso.quaternion.slerp(spine.premultiply(bank.q),brace);
 }
 for(const leg of legs){
  if(brace)stretch83(leg,bank,brace,drive);
  leg.calf.userData.tuck(leg.foot);
 }
 const inv=torso.quaternion.clone().invert();
 const frame=inv.clone().multiply(before);
 const local=v=>v.sub(torso.position).applyQuaternion(inv);
 const prior=v=>local(v.clone().applyQuaternion(before).add(pos));
 if(brace){
  gun.position.copy(prior(gun.position));
  gun.quaternion.premultiply(frame);
  head.quaternion.premultiply(frame);
 }
 head.position.x+=.196*sight+.028*kick;
 head.position.y+=.038*sight+.024*kick;
 head.rotation.z-=.166*sight+.04*kick;
 scarf.position.x=.105*sight+.039*brace;
 if(brace){
  const neck=V(.001+.113*aim,.472-.034*aim+breath,.12+.091*aim+.032*stroke)
    .applyQuaternion(bank.q).applyQuaternion(inv);
  head.position.lerp(neck.add(scarf.position),brace);
 }
 const low=holding?brace*(1-sm(.02,.93,p.aim)):0;
 if(low){
  const climb=sm(.05,.85,bank.rise);
  const wrist=bank.point(-.537-.176*climb,.176,.982-.039*climb-.068*stroke);
  bank.seat(wrist,.176+.071*Math.max(0,pull));
  // Cant the stock, sweep the short barrel out past the cheek and keep
  // the wrist seated. Rotate about the grip, not the origin of the prop.
  const rest=new T.Quaternion().setFromEuler(new T.Euler(.05,-.125-.415*climb,-1.3,'YXZ'));
  const target=grip.clone().applyQuaternion(gun.quaternion).add(gun.position).lerp(local(wrist),low);
  target.add(V(-.127,0,0).applyQuaternion(inv).multiplyScalar(sin(PI*low)));
  gun.quaternion.slerp(rest.premultiply(bank.q).premultiply(inv),low);
  gun.position.copy(target.sub(grip.clone().applyQuaternion(gun.quaternion)));
 }
 for(const arm of arms){
  const main=arm.side<0;
  const point=(main?grip:V(.13,-.108,.052))
    .applyQuaternion(gun.quaternion).add(gun.position);
  const paw=prior(arm.paw.position);
  const closed=holding&&(main||paw.distanceTo(point)<.076);
  arm.paw.userData.grip(closed,'weapon');
  if(!closed&&!brace)continue;
  const pole=arm.elbow.clone().sub(arm.shoulder).applyQuaternion(frame);
  const shoulder=arm.shoulder.clone();
  if(main){shoulder.y-=.104*sight;pole.y-=.32*sight}
  if(brace){
   const side=arm.side;
   shoulder.lerp(main?V(-.41,.638,.082):V(.363,.552,.052),brace);
   pole.lerp(V(.47*side,-1,-.57).applyQuaternion(bank.q).applyQuaternion(inv),brace);
   if(!closed){
    const pad=bank.point(.522*side,.132,.84+.098*stroke*side);
    bank.seat(pad,.132+.083*Math.max(0,-side*pull));
    paw.lerp(local(pad),brace);
   }
  }
  solveArm352(arm,shoulder,closed?point:paw,pole,.145+.035*brace);
  if(closed){
   if(main&&brace)gun.position.add(arm.paw.position.clone().sub(point));
   arm.paw.quaternion.copy(gun.quaternion);
   arm.paw.rotateX(.254);
  }
 }
 if(holding||brace)dressWoundSX(p,p.pain);
}
