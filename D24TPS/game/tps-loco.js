// Rendering only. The simulation owns p.yaw (including the prone footprint),
// p.view, noise, speed and collision. The visible body has its own turn radius.
let gaitTPS=null;
function tpsLocomotion(p,dt){
 if(!D24BANK)return {};
 const pos=hero.position;
 let g=gaitTPS;
 if(!g||g.owner!==sx||sx.tick<g.tick||sx.tick-g.tick>Math.ceil(30*dt)+2||
    Math.hypot(pos.x-g.x,pos.z-g.z)>1.4){
  g=gaitTPS={owner:sx,tick:sx.tick,x:pos.x,z:pos.z,yaw:p.yaw,goal:p.yaw,
    travel:p.yaw,phase:.25,feet:[],rest:1,active:false};
  sxAct.yaw=p.yaw;sxAct.turn=0
 }
 const dx=pos.x-g.x,dz=pos.z-g.z,d=Math.hypot(dx,dz);
 g.x=pos.x;g.z=pos.z;g.tick=sx.tick;
 if(p.vault){
  g.goal=g.yaw=Math.sign(p.destX-p.srcX)*PI/2;
  g.active=false;g.rest=1;g.feet=[];g.landing=true;return {}
 }
 // The last centimetres to the sill are still part of the vault.
 if(g.landing){g.landing=false;hero.rotation.y=g.yaw;return {}}
 const before=g.yaw,low=p.prone>0||p.stance===2,job=m6Job&&!m6Job.npc;
 if(d>.00001)g.travel=Math.atan2(dx,dz);
 if(low||job)g.goal=p.yaw;
 else if(p.aim>.001||p.recoil>0)g.goal=p.view;
 else if(d>.00001)g.goal=g.travel;
 else if(!p.move)g.goal=g.yaw;
 // Always take the short arc. A moving aim should settle before the sights
 // finish rising, with no residual yaw on the actual shot.
 const step=dt*(p.aim>0?21:low?13:10.8);
 g.yaw+=p.recoil>0||p.prone>.5||job?vAngle(g.goal-before):clamp(vAngle(g.goal-before),-step,step);
 hero.rotation.y=g.yaw;
 if(low||job){
  g.active=false;g.rest=1;g.feet=[];return {}
 }
 const pivot=Math.abs(g.yaw-before);
 // A rapid pivot needs a step. Small corrections to the sights should not
 // lift either boot. Aim tracking itself stays exact on those frames.
 if(d>.00001||pivot>Math.max(.024,.9*dt)){
  if(!g.active){
   g.phase=.25;g.active=true;g.start=0;
   g.feet=legs.map(l=>({local:l.foot.position.clone(),q:l.foot.quaternion.clone()}))
  }
  g.rest=0
 }else g.rest+=dt;
 if(g.rest>.24){g.active=false;g.feet=[]}
 if(!g.active)return {};
 g.start+=dt;
 const angle=vAngle(g.travel-g.yaw);
 g.forward=cos(angle);g.strafe=-sin(angle);
 g.stride=mix(1.34-.40*Math.abs(g.strafe),2.32,motion.run)*(1-.26*p.crouch);
 g.phase=(g.phase+(d||.19*pivot)/g.stride)%1;
 return {forward:g.forward,strafe:g.strafe,gaitPhase:g.phase}
}

function tpsFeet(p,dt){
 const g=gaitTPS;
 if(!D24BANK||!g?.active||p.vault)return;
 const pos=hero.position,c=cos(g.yaw),s=sin(g.yaw),scale=hero.scale.y;
 const floor=riverFloor24(p),span=stepSupport352(motion.run);
 const side=Math.abs(g.strafe),stride=g.stride/scale;
 const surface=(x,z)=>floor(pos.x+scale*(x*c+z*s),pos.z+scale*(z*c-x*s));
 for(const [i,leg] of legs.entries()){
  const sign=leg.side,foot=leg.foot,prev=g.feet[i];
  const u=(g.phase+(sign===1?.5:0))%1,f=clamp((u-span)/(1-span),0,1);
  const planted=u<span,lift=sin(PI*f);
  const along=stride*(planted?span*.5-u:-.5*span*cos(PI*f));
  // Stagger the boots when sidestepping so the trailing leg has clearance.
  let x=sign*(.18+.053*side)-along*g.strafe,z=along*g.forward+sign*.19*side;
  let toe=sign*.09-.25*g.strafe;
  if(planted&&prev?.plant&&u>=prev.u){
   // Invert the full world transform, not merely the ideal forward stride.
   const dx=(prev.wx-pos.x)/scale,dz=(prev.wz-pos.z)/scale;
   const ax=dx*c-dz*s,az=dx*s+dz*c;
   if(Math.hypot(ax-sign*.17,az)<.365&&sign*ax>.155){
    x=ax;z=az;toe=clamp(vAngle(prev.yaw-g.yaw),-.65,.65)
   }
  }
  // Leave room for the .268-wide boot and its outline on diagonal cuts.
  x=sign*Math.max(.155,sign*x);
  const hip=V(sign*.169,0,0).applyQuaternion(torso.quaternion).add(torso.position);
  const height=clamp((surface(x,z)-pos.y)/scale,-.36,.36);
  const slope=Math.atan2(surface(x,z+.16)-surface(x,z-.16),.32*scale);
  const roll=Math.atan2(surface(x+.11,z)-surface(x-.11,z),.22*scale);
  // Keep the ankle below the hip as it passes the supporting leg. A higher
  // heel at mid-stride reverses the bend pole of this short-legged rig.
  const clearance=Math.max(0,hip.y-height-.323);
  const tilt=Math.min(.17+.27*motion.run,clearance/.24)*lift*g.forward-slope;
  const rise=soleHeight352(tilt)+(.083+.065*motion.run)*lift+.08*Math.abs(sin(roll));
  const target=V(x,height+rise,z);
  const q=new T.Quaternion().setFromEuler(new T.Euler(tilt,toe,roll,'YXZ'));
  // Release the feet separately on braking. Bound only the transition into
  // a new stride or turn, never pull the simulation towards an old footprint.
  const stop=sm(.035+.045*i,.185+.045*i,g.rest);
  target.lerp(foot.position,stop);q.slerp(foot.quaternion,stop);
  target.y+=.053*sin(PI*stop);
  if(prev){
   const speed=mix(2.3,5+1.9*motion.run,sm(.055,.15,g.start));
   target.sub(prev.local).clampLength(0,dt*speed).add(prev.local);
   q.copy(prev.q.clone().rotateTowards(q,dt*12))
  }
  target.y=Math.min(target.y,Math.max(height+soleHeight352(tilt),hip.y-.112));
  foot.position.copy(target);foot.quaternion.copy(q);
  solveLeg352(leg,hip);
  g.feet[i]={u,plant:planted,local:target,q,yaw:g.yaw+toe,
    wx:pos.x+scale*(target.x*c+target.z*s),wz:pos.z+scale*(target.z*c-target.x*s)}
 }
}
