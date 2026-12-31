// Positions are world metres. Both carriers face -Z, so a positive local
// hand X lies on the negative-X rail. Only the load pitches about its rear.
const {sin,cos,PI,abs,max,min,exp,hypot}=Math;
const clamp=(v,limit=1)=>max(-limit,min(limit,v));
const ease=u=>(u=max(0,min(1,u)),u*u*(3-2*u));
const follow=(a,b,dt,tau)=>a+(b-a)*(1-exp(-dt/tau));
const spacing=2.63,rearZ=-.08,frontZ=-2.49;

export function handlers(ctx,bed,nurse,knot,note,resting,breathe){
  const {hero,p,d}=ctx;
  if(d.started)knot.position.x=-.4;
  let phase=0,clock=0,vx=0,vz=0,loadX=0,loadZ=0,speed=0,heave=0,pitch=0,xLag=0,zLag=0;
  function reset(t){
    phase=vx=vz=loadX=loadZ=speed=heave=pitch=xLag=zLag=0;
    clock=t;
  }
  function hold(person,front,dip,release=0,approach=0){
    for(const side of [-1,1]){
      const loose=side===1?release:0;
      const height=.059+.126*loose+.113*approach;
      const gripZ=(front?frontZ:rearZ)+.058*loose;
      const x=person.position.x-bed.position.x+side*(.4+.038*loose);
      const y=bed.position.y+height*cos(dip)-gripZ*sin(dip);
      const z=person.position.z-bed.position.z-height*sin(dip)-gripZ*cos(dip);
      person.userData.reach(side,x,y,z,true,dip);
    }
  }
  // The same settled pose closes the lift and opens the walk. A clock local
  // to the team avoids a blink/breath jump when the film returns to the map.
  function brace(person,front,t,pain,blend=1){
    const {torso,head,support}=person.userData;
    const weight=support?.weight??sin(phase)*speed;
    const inhale=sin(t*(front?2.39:2.71)+(front?.86:0));
    const strain=front?0:pain;
    const lean=.055+.036*speed-.042*(vz-loadZ)+.032*strain+.009*inhale;
    // Positive weight plants the +X boot of the rig (world -X). The
    // pelvis moves over that boot while the arms absorb the rail's lag.
    const sway=-.015*weight+.032*vx+.019*(vx-loadX)+.026*strain;
    const twist=-.057*vx+.023*weight+.034*strain;
    torso.position.x+=(.024*weight-.011*strain-torso.position.x)*blend;
    torso.rotation.x+=(lean-torso.rotation.x)*blend;
    torso.rotation.y+=(twist-torso.rotation.y)*blend;
    torso.rotation.z+=(sway-torso.rotation.z)*blend;
    head.rotation.x+=(-lean*.68+.027*strain+.016*inhale-head.rotation.x)*blend;
    head.rotation.y+=(-(front?.42:.29)*vx-.35*twist-head.rotation.y)*blend;
    head.rotation.z+=(-.51*sway+.012*inhale-head.rotation.z)*blend;
    return weight;
  }
  function step(dt,t,amount,dx=0,dz=0,pain=0){
    note.visible=resting()&&!d.carry;
    if(!d.carry){
      reset(t);
      const rest=resting(),z=rest?-10:4.5;
      bed.position.set(-6,rest?.32:.30,z);bed.rotation.x=0;
      nurse.position.set(-5.34,0,z-spacing);nurse.rotation.y=0;
      nurse.userData.walk(0,0,1,t);breathe(t);
      return;
    }
    clock+=dt;
    if(dt>0){
      // The two velocity time scales separate leaning into an acceleration
      // from braking under a still-moving litter. Never delay the game roots.
      vx=follow(vx,clamp(dx/(dt*1.6)),dt,.073);
      vz=follow(vz,clamp(dz/(dt*1.6)),dt,.073);
      loadX=follow(loadX,vx,dt,.16);loadZ=follow(loadZ,vz,dt,.16);
      speed=follow(speed,amount,dt,amount>speed?.087:.135);
      phase+=hypot(dx,dz)*PI/.364;
    }
    nurse.position.set(p.x,0,p.z-spacing);nurse.rotation.y=PI;
    const low=.055*speed;
    hero.userData.walk(phase,amount,low,clock,{load:true,front:false,dt,pain});
    nurse.userData.walk(phase,amount,low,clock,{load:true,front:true,dt,pain});
    const rear=brace(hero,false,clock,pain),front=brace(nurse,true,clock,pain);
    // Relative to upright on the 44 mm washhouse platform.
    const lift=a=>a.userData.skin.position.y-.044+
      (a.userData.torso.position.y-.713)*a.userData.skin.scale.y;
    const back=lift(hero),lead=lift(nurse);
    heave=follow(heave,.33*(back+lead)+.011*(abs(rear)+abs(front))-.009*pain,dt,.062);
    pitch=follow(pitch,clamp((lead-back)*.24+.013*(vz-loadZ)+.004*(pain+speed),.017),dt,.086);
    // The rear carrier bends into the load, bringing the pole closer to
    // the front carrier's back. Ease the side transfer through reversals.
    xLag=follow(xLag,-.010*(rear+front)-.028*(vx-loadX),dt,.043);
    zLag=follow(zLag,-.029*(vz-loadZ)-.029*speed,dt,.044);
    bed.position.set(p.x+xLag,.59+heave,p.z+zLag);bed.rotation.x=pitch;
    hold(nurse,true,pitch);hold(hero,false,pitch);
    breathe(clock);
  }
  async function take(){
    d.started=true;d.carry=true;d.rest=false;
    const x=p.x,z=p.z,pain=hero.userData.pain??0;
    reset(9);note.visible=false;
    hero.visible=true;hero.rotation.y=PI;
    nurse.position.set(x,0,z-spacing);nurse.rotation.y=PI;
    await ctx.film({duration:9,frame(t){
      const approach=1-ease((t-.24)/1.74);
      const slip=ease((t-2.16)/.52)*(1-ease((t-4.53)/.94));
      const rise=ease((t-5.13)/2.14),height=.322+.268*rise-.056*slip;
      const dip=Math.asin((.59-height)/2.49);
      const glance=ease((t-2.4)/1.1)*(1-ease((t-5.07)/1.42));
      const strain=ease((t-4.66)/.54)*(1-ease((t-5.28)/1.33));
      const settle=ease((t-6.61)/1.25);
      bed.position.set(x,height,z);bed.rotation.x=dip;
      nurse.userData.walk(0,0,.24*slip+.42*strain,t);
      nurse.userData.torso.rotation.y-=glance*.31;
      nurse.userData.head.rotation.y-=glance*1.11;
      nurse.userData.head.rotation.x+=glance*.19;
      // Reach the low handle with the knees. The planted arm would
      // otherwise stretch as the other hand lets go.
      const crouch=.17*(1-approach)*(1-rise)*(1-strain);
      hero.userData.walk(0,0,1-rise+.36*slip+.32*strain+crouch,t);
      brace(nurse,true,t,pain,settle);brace(hero,false,t,pain,settle);
      hold(nurse,true,dip);hold(hero,false,dip,slip,approach);
      breathe(t);
      knot.position.x=-.27-.13*ease((t-4.25)/1.18);
      if(t<3){
        ctx.shot([x+1.64,1.21,z+.53],[x+.045,.57,z-.27],43);
        ctx.say('左手一滑，横杆沉了下去。');
      }else if(t<6){
        ctx.shot([x+2.25,1.49,z-1.4],[x,1.02,z-2.28],43);
        ctx.say('阿禾  “你说一声，我才放。”');
      }else{
        ctx.shot([x+3.23,1.33,z-.64],[x,.878,z-1.37],50);
        ctx.say('阿穗把绳结推到一旁。“接住了。”');
      }
    },finish(){knot.position.x=-.4;step(0,9,0,0,0,pain)}});
    ctx.tell('往北抬。遇到返程车，先在干台放下担架。',5);
  }
  return {step,take};
}
