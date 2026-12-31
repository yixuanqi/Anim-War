// The actor's parent is the field coordinate system, in metres. Feet keep
// their contact points in this frame, even while the actor is turning.
const states=new WeakMap();
const {sin,cos,abs,max,min,hypot,PI,sqrt}=Math;
const clamp=(x,lo,hi)=>max(lo,min(hi,x));
const angle=x=>Math.atan2(sin(x),cos(x));
const ease=u=>u*u*(3-2*u);

function stance(a,legs,low){
  const {x,z}=a.position,yaw=a.rotation.y;
  const feet=legs.map(({side})=>{
    const offset=side*(.107+.016*low);
    return {side,x:x+cos(yaw)*offset,z:z-sin(yaw)*offset,yaw:yaw+side*.067,lift:0,tilt:0};
  });
  return {x,z,feet,wait:0};
}

// Plan the next support interval from the travelled distance. A side-step
// alternately opens and closes the stance. Shorten support when sprinting
// so the trailing leg leaves the ground before the pelvis outruns it.
function advance(state,a,dt,low,info){
  const {x,z}=a.position,yaw=a.rotation.y,cs=cos(yaw),sn=sin(yaw);
  const vx=(x-state.x)/dt,vz=(z-state.z)/dt,speed=hypot(vx,vz);
  const lateral=vx*cs-vz*sn,forward=vx*sn+vz*cs;
  const moving=speed>.02,sideways=abs(lateral)/max(.02,speed);
  const running=info.mode==='run',pain=clamp(info.pain||0,0,1);
  const width=.107+.016*low;
  const stepLength=running?.82:info.load?.36:info.mode==='low'?.33:.51;
  const frames=t=>max(1,Math.round(t/dt))*dt;
  const step=frames(clamp((stepLength*(1-.38*sideways))/max(speed,.1),.13,.32));
  const hold=min(step,frames(.38/max(.1,speed)));
  const reach=min(.19,speed*hold*.5,.208/(1+sideways))/max(.1,speed);
  const {feet}=state;
  function error(f){
    const dx=x+cs*width*f.side-f.x,dz=z-sn*width*f.side-f.z;
    return hypot(dx,dz)+abs(angle(yaw+f.side*.067-f.yaw))*.075;
  }
  const idle=feet.every(f=>!f.swing);
  if(!moving&&idle){
    state.wait=0;
    if(max(...feet.map(error))<.04){
      state.next=0;state.x=x;state.z=z;
      return;
    }
  }
  // A sudden turn or acceleration may exhaust one leg's reach before
  // its scheduled toe-off. Shorten this step, never stretch the leg.
  for(const f of feet){
    if(f.swing)continue;
    const dx=f.x-x,dz=f.z-z,across=(dx*cs-dz*sn)*f.side;
    const distance=hypot(across-.095,dx*sn+dz*cs);
    if(distance>(info.mode==='low'?.305:.245)||across<-.018){
      state.wait=0;state.next=f.side;
      break;
    }
  }
  if(state.wait<1e-5&&(moving||idle)){
    const first=!state.next;
    const open=abs(lateral)>.2?Math.sign(lateral):info.front?1:-1;
    const side=moving?(state.next||open):(error(feet[0])>error(feet[1])?-1:1);
    const f=feet.find(k=>k.side===side);
    if(!f.swing){
      // Transfer weight before releasing the support foot. A sprint has
      // a brief flight phase, even while changing direction.
      const other=feet.find(k=>k!==f).swing;
      if(other)other.duration=min(other.duration,other.elapsed+(running?3:1)*dt);
      const start=frames(min(step,.17/max(.1,speed)));
      const interval=moving?(first?start:step):frames(.18);
      const duration=interval+(moving?step-hold:0);
      const clearance=running?.15:info.load?.076:info.mode==='low'?.059:.1;
      const up=min(clearance,.035+duration*speed*.22)*(1-(side<0?.2:0)*pain);
      f.swing={elapsed:0,duration,up};f.height=null;
      state.wait=interval;state.next=-side;
    }
  }
  for(const f of feet){
    const sw=f.swing;
    if(!sw)continue;
    const u0=sw.elapsed/sw.duration;
    sw.elapsed=min(sw.duration,sw.elapsed+dt);
    const u=sw.elapsed/sw.duration,remaining=sw.duration-sw.elapsed;
    // Move towards the current predicted landing using the unspent portion
    // of the easing curve. A turn redirects only the airborne foot.
    const k=(ease(u)-ease(u0))/max(1e-8,1-ease(u0));
    const offset=f.side*(width+abs(lateral)*reach);
    const tx=x+vx*(remaining+reach)+cs*offset;
    const tz=z+vz*(remaining+reach)-sn*offset;
    const speedLimit=info.load?4.9:running?10.8:info.mode==='low'?4.9:7.8;
    const gain=min(k,speedLimit*dt/max(.001,hypot(tx-f.x,tz-f.z)));
    f.x+=(tx-f.x)*gain;f.z+=(tz-f.z)*gain;
    f.yaw+=angle(yaw+f.side*.067-f.yaw)*k;
    f.lift=sin(PI*u);
    f.tilt=.245*sin(2*PI*u)*forward/max(speed,.1);
    if(remaining<1e-5)f.lift=f.tilt=0;
  }
  // Project a capsule around the long toe and the short heel onto the
  // lateral axis. In a turn a planted boot can point across the other lane.
  function inside(f){
    const s=-sin(f.yaw-yaw)*f.side;
    return .09+max(.079*s,-.015*s)+abs(s*sin(f.tilt))*.128;
  }
  const gap=max(.19,inside(feet[0])+inside(feet[1]));
  for(const f of feet){
    if(!f.swing)continue;
    let across=((f.x-x)*cs-(f.z-z)*sn)*f.side;
    let along=(f.x-x)*sn+(f.z-z)*cs;
    const length=hypot(across-.095,along);
    const limit=(info.mode==='low'?.29:.216)+.094*f.lift;
    if(length>limit){
      across=.095+(across-.095)*limit/length;
      along*=limit/length;
    }
    const other=feet.find(b=>b!==f);
    const lane=other.swing?gap*.5:gap+((other.x-x)*cs-(other.z-z)*sn)*f.side;
    across=max(across,lane);
    const depth=sqrt(max(0,limit*limit-(across-.095)**2));
    along=clamp(along,-depth,depth);
    f.x=x+sn*along+cs*f.side*across;
    f.z=z+cs*along-sn*f.side*across;
    if(f.swing.duration-f.swing.elapsed<1e-5)f.swing=null;
  }
  Object.assign(state,{x,z,wait:max(0,state.wait-dt)});
}

// Evaluate the lower rings of the real sole against the platform and its
// raised strips. The dark outline projects about 5 mm beyond the leather.
function ankleHeight(f,foot,scale,root,floor){
  if(f.height!=null)return f.height;
  const pos=foot.getObjectByName('sole').geometry.attributes.position;
  const cs=cos(f.yaw),sn=sin(f.yaw),s=sin(f.tilt),c=cos(f.tilt);
  let h=0;
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i);
    if(y>-.18)continue;
    const x=pos.getX(i)*scale,z=(pos.getZ(i)*c+y*s)*scale;
    const ground=floor(root,{x:f.x+cs*x+sn*z,z:f.z+cs*z-sn*x},true);
    h=max(h,ground-(y*c-pos.getZ(i)*s)*scale);
  }
  h+=.0045;
  if(!f.swing)f.height=h;
  return h+f.lift*(f.swing?.up||0);
}

export function plant({a,root,skin,torso,legs,scale,hip,low,phase,amount,info,floor,hinge,span,v}){
  const {x,z}=a.position,yaw=a.rotation.y,cs=cos(yaw),sn=sin(yaw);
  const dt=info.dt,animated=info.load||info.mode;
  // A scripted pose may be sampled between simulation ticks. It must
  // neither consume time nor replace the carrier's existing foot plants.
  let state=animated&&states.get(a);
  if(!state||state.load!==!!info.load||!(dt>0&&dt<.2)||hypot(x-state.x,z-state.z)>.6){
    state=stance(a,legs,low);state.load=!!info.load;
    if(animated)states.set(a,state);
  }else advance(state,a,dt,low,info);
  const [left,right]=state.feet.map(f=>f.lift);
  a.userData.support={left,right,weight:left-right};
  // Rise on the supporting leg, with the pelvis lowest at heel-strike.
  let pelvis=hip+(animated?.038*(max(left,right)-abs(cos(phase)))*amount:0);
  for(const [i,{side,foot}] of legs.entries()){
    const f=state.feet[i],dx=f.x-x,dz=f.z-z;
    const height=ankleHeight(f,foot,scale,root,floor);
    const ankle=foot.position.set((cs*dx-sn*dz)/scale,(height-skin.position.y)/scale,(sn*dx+cs*dz)/scale);
    foot.rotation.set(f.tilt,f.yaw-yaw,0,'YXZ');
    const horizontal=hypot(ankle.x-side*.155,ankle.z+.033*low);
    pelvis=min(pelvis,ankle.y+.01+sqrt(max(0,.616**2-horizontal**2)));
  }
  torso.position.y=pelvis=max(hip-.105,pelvis);
  for(const {side,foot,thigh,calf} of legs){
    const start=v(side*.155,pelvis-.01,-.033*low),ankle=foot.position;
    const knee=hinge(start,ankle,.309,.306,v(.24*side,0,1));
    span(thigh,start,knee,.102);span(calf,knee,ankle,.077);
    calf.userData.tuck?.(foot);
  }
}
