// 双溪河。所有姿态都在同一只兔兵上求解。身体状态只从外部读取，表演不推进伤势。
// Hero space: +Z forward, +X anatomical left. Arm sockets live on torso,
// boots on hero, and the actual muzzle on the pistol, not on the camera.
const sxAct={yaw:null,turn:0,phase:0,band:null};
// Use the existing fitted coat shape. Only this rabbit changes cloth, not the
// global wardrobe, the old campaign, or other meshes sharing the field palette.
function dryCoatSX(on){
 if(sxAct.dryCoat===on)return;
 sxAct.dryCoat=on;
 const cloth=sxAct.coatCloth??=makeStorybookMat(0x667763,true);
 cloth.onBeforeCompile=jacket.material.onBeforeCompile;
 peacoat.material=cloth;
 tunic.visible=jacket.visible=seam.visible=!on;
 winter.visible=on;
 gear.straps.scale.setScalar(on?1.045:1);
 for(const arm of arms){
  arm.upper.material=arm.fore.material=on?cloth:paints.get(green);
  arm.cuff.material=paints.get(on?0xead5a6:0x85802f);
 }
}
function muzzleSX(){
 const p=fieldKit.models[0];
 p.updateWorldMatrix(true,false);
 return p.localToWorld(fieldKit.ends[0].clone())
}
function bandSX(){
 // Separate pivot so the scaled sleeve geometry cannot stretch the gauze.
 const root=group(torso),stain=group(root),tie=group(root);
 root.name='阿穗 · 左前臂';
 const band=turned(root,0xffe6bb,[[.129,-.074],[.144,-.066],[.147,.044],[.144,.069],[.13,.076]],1,.006);
 const fold=turned(root,0xe8c796,[[.14,-.04],[.15,-.037],[.15,-.014],[.143,-.01]],1,.002);
 fold.rotation.z=.14;
 oval(stain,0xb26146,.142,.017,0,.012,.048,.066,0);
 oval(stain,0x9d4337,.151,.026,-.02,.008,.028,.041,0);
 oval(stain,0xad543d,.139,-.017,.042,.011,.014,.018,0);
 for(const side of [-1,1]){
  const end=box(tie,0xffefd4,.153,0,.038*side,.038,.058,.088,.017,.004);
  end.rotation.x=side*.43
 }
 fieldKit.rigid(tie);fieldKit.rigid(stain);
 return {root,stain,tie,band}
}
function dressWoundSX(s,pain){
 const {root,stain,tie}=sxAct.band??=bandSX(),arm=arms[1];
 root.position.copy(arm.elbow).lerp(arm.paw.position,.39);
 // The knot stays on the exposed side of the forearm even on pronation.
 const axis=arm.paw.position.clone().sub(arm.elbow).normalize();
 const outside=V(.66,.12,-.74),back=V().crossVectors(outside,axis);
 if(back.lengthSq()<.01)back.crossVectors(Y,axis);
 back.normalize();outside.crossVectors(axis,back);
 root.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(outside,axis,back));
 const knot=s.bound?1:sm(.57,.91,s.wrap||0);
 tie.visible=knot>0;tie.scale.setScalar(knot);
 stain.visible=knot<.96||pain>.36;
 const spread=(.28+.72*pain)*(1-knot*(1-pain));
 stain.scale.set(1,spread,spread)
}
function poseSX(dt,s){
 if(SX_GOODS)dryCoatSX(!!sx.bag.coat);
 const {prone=0,crouch=0,move=0,run=0,forward=0,strafe=0,aim=0,wrap=0,
  press=0,pain=0,cold=0,fatigue=0,urgency=0,recoil=0,pitch=0,vault=0,listen=0}=s;
 const p=sm(0,1,prone),arc=sin(PI*p),over=sin(PI*vault);
 const aid=Math.max(press,sm(0,.17,wrap)*(1-sm(.86,1,wrap)));
 const carry=!!s.carry&&!press&&!wrap&&!over;
 const yaw=hero.rotation.y,sn=sin(yaw),cs=cos(yaw),scale=hero.scale.y;
 const terrain=s.floor||(typeof heightSX==='function'?heightSX:null);
 const height=(x,z)=>terrain?clamp((terrain(hero.position.x+scale*(x*cs+z*sn),
   hero.position.z+scale*(z*cs-x*sn))-hero.position.y)/scale,-.42,.42):0;
 const step=(x,z)=>({lift:height(x,z),slope:Math.atan2(height(x,z+.16)-height(x,z-.16),.32),
   roll:Math.atan2(height(x+.11,z)-height(x-.11,z),.22)});
 const dy=yaw-(sxAct.yaw??yaw);
 sxAct.yaw=yaw;
 const turnRate=dt?Math.atan2(sin(dy),cos(dy))/dt:0;
 sxAct.turn=mix(sxAct.turn,clamp(turnRate*.37,-1,1),1-Math.exp(-dt*11));
 const turn=sxAct.turn;
 // Original stride, boot support, ear flicks, slide, magazine and recoil.
 // No legacy inventory, overworld movement, or input handlers run here.
 combat.elevation=pitch;combat.kick=recoil;
 pose(dt,{armed:carry?1:0,aim,carry,kit:true,tps:true,gaitPhase:s.gaitPhase,turn,move:move*(1-p),run:run*(1-p),
   low:Math.max(crouch,sm(0,.58,p)),strafe,forward,step});
 fieldKit.sling.visible=false;
 const q=(x,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
 const t=motion.t,drive=Math.max(move,Math.abs(turn)*.56);
 sxAct.phase=(sxAct.phase+dt*TAU*(1.06*drive+.12*Math.abs(strafe))*p)%TAU;
 const a=sxAct.phase,stroke=cos(a)*drive,pull=sin(a)*drive;
 const rests=(1-move)*(1-aim)*(1-over),winded=fatigue*rests;
 const pant=sin(t*6.3-.5*sin(2.7*t))*fatigue;
 const shiver=sm(.56,.94,cold)*sm(.32,.91,sin(t*1.34+.25*sin(t*.9)))*(.32+.68*(1-aim))*(.29+.71*sm(-.4,.84,cos(t*3.72)))*sin(35*t+.48*sin(9*t));
 const clutch=sm(.62,.99,sin(t*.81-.66))*(1-aim)*(1-.82*move);
 const wince=pain*(.24+.35*clutch);
 // Let the elbow drop between spasms so the outer stain remains legible
 // in the usual rear view. Active pressure overrides the recovery.
 const guard=Math.max(aid,(carry?0:pain)*(1-aim)*(1-over)*(.98-.3*move)*(.16+.84*clutch));
 const heave=.009*sin(t*2.65)+.023*pant;
 // Winded soldiers bear weight on bent knees. Cold draws both shoulders
 // in, a sore arm tilts one shoulder only. Neither injury changes stride.
 torso.rotation.x+=.39*winded+.083*cold+.073*wince+.21*aid+.48*over;
 torso.rotation.z+=-.069*wince+.02*shiver-.23*over;
 torso.position.y+=.012*pant-.038*winded+.009*shiver;
 head.rotation.x+=.13*winded+.063*cold+.18*aid+.075*wince;
 head.rotation.y+=.22*wince*(1-aim)+.35*aid+.18*listen*(1-aim);
 head.rotation.z+=-.159*wince+.015*shiver;
 gear.pack.position.y+=.048*pant+.011*shiver;
 gear.pack.rotation.x+=.077*pant;
 // Weight passes through the sound right elbow. On a dive the shoulders
 // travel first and the pack and feet follow, then settle on the bank.
 const rear=height(0,-.66),front=height(0,.18);
 const grade=Math.atan2(front-rear,.84),bank=Math.atan2(height(.35,-.23)-height(-.35,-.23),.7);
 const drop=clamp(p+.14*urgency*arc,0,1),lean=.096+.085*aim;
 const floorQ=q(0,0,bank).multiply(q(PI/2-lean-grade-.5*heave,-.078*stroke+.13*turn,.073*pull+.075*guard));
 const waist=V(-.029*guard+.048*pull,.363+rear+.48*heave+.015*drive+.024*Math.abs(bank),
   -.66+.021*cos(2*a)*drive);
 torso.position.lerp(waist,p);
 torso.position.z+=.121*urgency*arc;
 torso.position.x-=.082*arc*(.35+.65*pain);
 torso.quaternion.slerp(floorQ,drop);
 const inv=torso.quaternion.clone().invert();
 const local=v=>v.sub(torso.position).applyQuaternion(inv);
 const toHero=v=>v.clone().applyQuaternion(torso.quaternion).add(torso.position);
 // The round jaw must clear the ground. Lift the chin for a sight picture,
 // keeping the helmet and ears below the low passage.
 const look=q(.035+.077*aid-.25*aim*pitch+.025*wince,
   .045*sin(1.7*t)*(1-drive)*(1-aim)+.22*turn+.19*guard+.14*listen,
   -.104*guard+.017*shiver+.05*pull);
 const chin=V(.055*guard+.027*pull,.578+height(0,.46)+.086*aim+.55*heave,
   .44+.025*stroke);
 // Blend socket coordinates, not world coordinates, so that the neck
 // remains seated in the collar in both directions through the transition.
 const proneHead=chin.sub(waist).applyQuaternion(floorQ.clone().invert());
 head.position.lerp(proneHead,p);
 head.quaternion.slerp(inv.clone().multiply(look),drop);
 // The HUD and the bullet must continue to see the original physical muzzle.
 // Solve only the arms here. Never advance the stride, recoil, job or camera twice.
 const sampleHint=useMotionFix&&!s.ballistic&&s.armed&&aim>.6&&!vault;
 let hintMuzzle=null;
 if(useMotionFix&&motionPassSX.terrain&&p>0&&!s.ballistic){
  if(sampleHint){
   const rest=arms.flatMap(a=>[a.paw.position,a.shoulder,a.elbow]).concat(gun.position,gun.quaternion);
   const before=rest.map(v=>v.clone());
   solveWristSX();hintMuzzle=muzzleSX();
   rest.forEach((v,i)=>v.copy(before[i]))
  }
  seatCrawlSX(p,terrain,scale,sn,cs);
  inv.copy(torso.quaternion).invert()
 }
 for(let i=0;i<2;i++){
  const side=2*i-1,ear=ears[i],hurt=i?wince:0;
  ear.rotation.x+=-.88*cold-.26*fatigue-.86*hurt-.25*aid+.089*shiver;
  ear.rotation.z-=side*(.51*cold+.14*winded+.71*hurt);
  ear.rotation.y+=.29*listen;
  ear.rotation.x=mix(ear.rotation.x,-1.39-.11*cold-.075*hurt+.046*shiver+.064*stroke*side+.25*aim*pitch-Math.max(0,grade),p);
  ear.rotation.z=mix(ear.rotation.z,-side*(.6+.32*cold+.19*hurt+.095*pull),p);
  const fold=sm(.46,1.24,-ear.rotation.x);
  ear.position.set(side*(.17+.055*fold),.307+.117*(1-p)*fold,-.056-(.12-.085*p)*fold);
  eyes[i].scale.y*=Math.max(.087,1-.56*wince-.20*hurt-.34*cold-.18*fatigue-.3*aid);
  eyes[i].rotation.z=side*(.27*wince+.14*aid);
  ribbons[i].rotation.x-=p*(.85+.16*sin(t*4+i))+.41*urgency*arc
 }
 // Fold the knees outward before extending the toes behind the body.
 // Opposite knee and forearm push together, including on a retreat.
 for(const leg of legs){
  const {side,foot}=leg;
  if(!p&&!over)continue;
  const sweep=side*(stroke*forward+turn*.54+strafe*drive*.5);
  const lift=Math.max(0,side*pull),tilt=1.13+.167*lift;
  const x=side*(.252+.052*lift)-.069*strafe*stroke*side;
  const z=-.972-.071*sweep+.035*lift;
  const contact=step(x,z);
  const bankLift=.065*(Math.abs(contact.roll)+Math.abs(contact.slope));
  foot.position.lerp(V(x,contact.lift+soleHeight352(tilt)+.055*lift+bankLift,z),p);
  foot.position.y+=.058*arc+.126*over*(side===1?1:.48);
  foot.position.z-=.096*over;
  foot.quaternion.slerp(q(tilt-contact.slope,.2*side+.19*turn,contact.roll),p);
  const hip=toHero(V(side*.169,0,0)),line=foot.position.clone().sub(hip);
  const len=.255*(1-.222*body.amount),reach=2*sqrt(len*len-.0005);
  if(line.length()>reach)hip.addScaledVector(line,1-reach/line.length());
  const guide=V(side*(.16+1.14*p),-.94*p,1-p);
  const knee=bend(hip,foot.position,guide,len);
  joint(leg.thigh,hip,knee,.112);joint(leg.calf,knee,foot.position,.081)
 }
 solveWristSX();
 dressWoundSX(s,pain);
 return hintMuzzle || (sampleHint?muzzleSX():null);
 function solveWristSX(){
  // The wrist is authoritative. Settle the rigid pistol back on it after
  // projecting the arm into reach, including against an uphill crawl.
  const grip=V(-.049,-.046,0);
  if(carry){
   const sight=q(-pitch-.205*recoil,0,0);
   const low=q(.02-.069*pull,.045,-.26);
   gun.quaternion.slerp(inv.clone().multiply(low),p);
   gun.quaternion.slerp(inv.clone().multiply(sight),aim)
  }
  for(const i of (carry?[0,1]:[1,0])){
   const arm=arms[i],side=arm.side;
   const supporting=!i&&carry;
   const hand=arm.paw.position.clone(),base=arm.shoulder.clone();
   const shrug=cold*.048+.022*shiver;
   const pole=arm.elbow.clone().sub(base).normalize();
   base.y+=shrug-side*.045*wince;
   if(!supporting&&!(carry&&i===1&&p<.01)){
    hand.lerp(V(side*.234,-.002,.253),winded);
    hand.lerp(V(side*.087,.422,.405),cold*(1-aim)*(1-over));
    hand.lerp(V(side*.449,.121,.374),over);
    hand.lerp(i?V(.164,.35,.413):V(.026,.269,.503),guard);
    pole.lerp(V(side,-.76,.29),Math.max(winded,cold,guard,over))
   }
   const sweep=side*(stroke*forward+.67*turn);
   const lift=Math.max(0,-side*pull);
   const x=side*(.567+.047*lift)-.065*strafe*side*stroke;
   const z=.172+.102*sweep+.035*lift;
   const paw=V(x,.167+height(x,z)+.103*lift+.031*Math.abs(bank),z);
   if(supporting){
    paw.x=Math.min(paw.x,-.757-.022*aim);
    paw.y+=.063+.104*aim+.389*Math.max(0,-pitch)*aim;
    paw.z+=.046+.048*aim-.066*recoil
   }else{
    const protect=i?guard:Math.max(aid,guard*rests);
    paw.lerp(V(i?.158:-.141,.168+height(0,-.046),i?-.047:.026),protect);
    if(i)paw.y+=.044*guard
   }
   hand.lerp(local(paw),p);
   hand.x+=side*.11*arc;
   hand.z+=.114*arc;
   const guide=V(side*.95,-1.12,-.56).applyQuaternion(inv);
   pole.lerp(guide,drop);
   if(!i&&aid){
    // Press, wind twice, then pinch the end down. Follow the solved left
    // wrist so interruption or aim changes never detach the bandage.
    const wind=TAU*2*sm(.19,.8,wrap);
    const under=arms[1].elbow.clone().lerp(arms[1].paw.position,.42);
    under.add(V(-.155,.06*sin(wind),.115*cos(wind)*(1-p)));
    hand.lerp(under,aid)
   }
   if(p){
    const world=toHero(hand);
    world.y=Math.max(world.y,height(world.x,world.z)+.164);
    hand.copy(local(world))
   }
   // Both contacts share one rigid frame. The wounded arm lets go during
   // a running carry and during bandaging, with no constraint on the muzzle.
   if(carry&&i===1&&p<.98){
    const contact=V(.158,-.106,.081).applyQuaternion(gun.quaternion).add(gun.position);
    hand.lerp(contact,sm(.1,.88,motion.armed)*(1-p)*(1-motion.run));
   }
   solveArm352(arm,base,hand,pole);
   if(supporting)gun.position.copy(arm.paw.position).sub(grip.clone().applyQuaternion(gun.quaternion))
  }
 }
}
