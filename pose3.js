// Two-link posing for elbows and knees. Keep the supporting paw attached to the prop.
const Y=V(0,1,0);
function bend(a,b,guide,len){
  const line=b.clone().sub(a),d=line.length();line.normalize();
  guide.addScaledVector(line,-guide.dot(line)).normalize();
  return a.clone().lerp(b,.5).addScaledVector(guide,sqrt(Math.max(.0005,len*len-d*d*.25)));
}
function joint(m,a,b,overlap){
  m.position.copy(a).lerp(b,.5);
  const line=b.clone().sub(a);
  if(!m.userData.rad){m.geometry.computeBoundingBox();m.userData.rad=m.geometry.boundingBox.max.y}
  m.scale.y=(line.length()*.5+overlap)/m.userData.rad;
  m.quaternion.setFromUnitVectors(Y,line.normalize());
}
const motion={t:0,p:0,run:0,move:0,aim:0,armed:0,low:0,x:0,z:0};
function pose(dt,state){
  const m=motion;
  for(const k of ['move','run','aim','armed','low']){
    m[k]=mix(m[k],state[k],1-Math.exp(-dt*(k==='move'?13:10)));
  }
  const {run,move,aim,armed,low}=m;
  const c=fieldKit&&typeof combat!=='undefined'?combat:null;
  const carry=!!state.carry,kind=c?.weapon??1,pistol=kind===0;
  const phaseOf=k=>carry&&c&&c[k]>=0?clamp(c[k],0,1):-1;
  const reload=phaseOf('reloadU'),bolt=phaseOf('boltU'),draw=phaseOf('drawU');
  const ramp=(t,a,b)=>{const q=clamp((t-a)/(b-a),0,1);return q*q*(3-2*q)};
  const peak=(t,a,b,x,y)=>ramp(t,a,b)*(1-ramp(t,x,y));
  const change=peak(draw,0,.48,.52,1),loading=peak(reload,0,.17,.87,1);
  const cycling=peak(bolt,.01,.18,.82,1),work=Math.max(change,loading,cycling);
  const kick=carry&&c?clamp(c.kick||0,0,1):0;
  const elev=carry&&c?clamp(c.elevation||0,-1.06,.93):0;
  const ready=aim*(1-work);
  const strafe=clamp(state.strafe||0,-1,1),forward=clamp(state.forward??1,-1,1);
  const sideStep=Math.min(1,Math.abs(strafe));
  const q=body.amount, L=1-.222*q, H=1-.183*q, W=1+.086*q;
  const stride=mix(1.36,2.84,run)*(1-.32*low)*L,hz=mix(1.27,1.92,run)*(1-.18*low)*(1+.072*q);
  m.p=(m.p+dt*hz*move)%1;m.t+=dt;
  const advance=stride*dt*hz*move; m.advance=advance;
  m.x+=(sin(hero.rotation.y)*forward-cos(hero.rotation.y)*strafe)*advance;
  m.z+=(cos(hero.rotation.y)*forward+sin(hero.rotation.y)*strafe)*advance;
  const t=m.t,phase=m.p*TAU,beat=sin(phase),swing=cos(phase),breath=sin(t*2.72);
  const shift=.02*move*beat, dip=cos(phase*2-.95);
  const hips=.22+L*(.466-.308*low+move*((-.03-.029*dip)+run*(.052-.074*cos(phase*2-1.61))));
  const lean=.012+move*(.07+.235*run)+low*.275+aim*.086;
  torso.position.set(shift,hips+.009*breath,-.045*low-.055*kick);
  torso.rotation.order='YXZ';
  torso.rotation.set(lean-.082*kick-.26*ready*elev+.05*loading,
    -.16*move*swing*(1-.76*armed)-(kind===2?.402:.277)*aim-.08*armed-.18*low+.19*change-.06*loading,
    -.045*move*beat-.008*breath+.064*state.turn+.052*move*strafe);
  jacket.scale.y=1 + .008*breath;
  gear.tail.position.y=.028-.018*q+.014*breath+.019*dip*move;
  gear.pack.position.y=.365+.007*breath+.018*move*sin(phase*2);
  gear.pack.rotation.x=-.047*move*(1+sin(phase*2+.5));
  head.position.set(-.009*ready,.829*H+.393*(1+.196*q)-.002*aim+.009*breath,.024*aim);
  scarf.position.y=.829*H;
  head.rotation.order='YXZ';
  head.rotation.set(-.66*lean+.021*sin(2.72*t-.5)+aim*.088+.023*move*dip-.64*ready*elev+.204*loading-.044*kick,
    .13*sin(t*.96)*(1-move)*(1-aim)+.093*move*swing+(kind===2?.387:.262)*aim+.063*armed+.17*state.turn,
    -.035*cos(t*1.3)*(1-move)+.027*beat*move+.13*aim-.08*loading);
  for(let i=0;i<2;i++){
    const s=i*2-1;
    const flick=Math.pow(Math.max(0,cos(t*1.73+1.4*i)),40)*sin(t*22);
    ears[i].rotation.order='ZXY';
    ears[i].rotation.set(-.055-.039*breath-move*(.18+.47*run+.12*sin(phase*2-.8+i*.55))-.25*low+.11*flick-.19*kick-.059*cycling-.085*state.turn*s, .12*s,
       -s*(.346+.079*kick+.037*sin(t*2.8+i)+.06*flick+.035*move*beat));
    eyes[i].scale.y=(1+.102*q)*(1-.47*kick)*(1-.985*Math.pow(Math.max(0,cos(1.6*t+1.25+.32*sin(t))),95));
    const r=ribbons[i];
    r.rotation.order='YXZ';
    r.rotation.set(-.83+i*.34+.09*sin(t*3+i)+move*(.29+run*.35+.15*sin(phase*2+i*.6)),.97-i*.39+.12*sin(t*2+i)+.09*move*beat,.55-i*.41+.21*sin(t*3.1+i));
  }
  // Support interval moves at precisely the same speed as the floor.
  for(const {side:s,thigh,calf,foot} of legs){
    const u=(m.p+(s===1?.5:0))%1, support=.53-run*.24;
    const f=clamp((u-support)/(1-support),0,1), lift=sin(PI*f);
    const z= u<support ? stride*(support*.5-u) : stride*(-.5*support*cos(PI*f)-(.051+.036*run)*sin(TAU*f));
    const tilt=move*lift*(.32+.81*run+.43*cos(PI*f)) + low*(s<0?.82:0)*(1-move);
    const ankle=V(s*(.167*W+.039*low+.027*aim+.032*sideStep*move)-.49*z*strafe,.207+move*lift*L*(.124+run*(.14+.087*cos(PI*f)))+.109*low*(s<0?1:0)*(1-move),
      .069*s*aim+z*forward+low*L*(1-move)*(s>0?.308:-.265));
    const soleLimit=.168*cos(tilt)+.054*sin(tilt)+.1735*Math.abs(sin(tilt))+.049;
    ankle.y=Math.max(ankle.y,soleLimit);
    const step=state.step(ankle.x,ankle.z);
    ankle.y+=step.lift;
    const hip=V(shift+s*.156*W,hips,-.044*low);
    const knee=bend(hip,ankle,V(.12*s,0,1),.255*L);
    if(s<0)knee.lerp(V(-.221,.155,.058),low*(1-move));
    foot.position.copy(ankle);foot.rotation.set(tilt*forward-step.slope,s*.092-.215*strafe*move,step.roll+.29*tilt*strafe,'YXZ');
    joint(thigh,hip,knee,.112);joint(calf,knee,ankle,.081);
  }
  const k=fieldKit;
  const fwd=p=>p.applyQuaternion(gun.quaternion).add(gun.position);
  const quat=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
  const magLift=peak(reload,.225,.39,.615,.75);
  const magStow=peak(reload,.335,.49,.552,.68);
  const boltPull=peak(bolt,.28,.46,.56,.75);
  const boltLift=peak(bolt,.12,.27,.741,.867);
  const lockPull=peak(reload,.79,.85,.864,.91);
  if(k){
   const primary=c?.primary===2?2:1, show=!!state.kit;
   k.belt.visible=show;
   k.tucked.visible=show&&(!carry||!pistol);
   k.sling.visible=show&&(!carry||pistol);
   k.sling.position.set(-.187+move*.015*beat,.211+.016*move*dip,wearing.bag===0?-.724:wearing.bag===1?-.665:-.493);
   for(let i=0;i<3;i++){
    k.models[i].visible=kind===i;
    if(i)k.spared[i].visible=i===primary
   }
   k.slide.position.z=-.094*Math.max(kick,lockPull);
   if(!pistol){
    const lever=k.bolts[kind];
    lever.rotation.z=-.974*boltLift;
    lever.position.z=.114-.139*Math.max(boltPull,lockPull,kind===1?kick:0)
   }
  }
  gun.visible=carry;gun.scale.setScalar(1);
  const readyPos=pistol?V(-.171,.441,.451):V(-.229+.038*low,H*(.377+.11*low+.034*run),.472+.051*low);
  readyPos.y+=.012*move*dip;
  gun.position.set(-.575-.029*W,.178+.039*breath+move*(.053+.046*run),.101-.156*move*swing).lerp(readyPos,armed);
  gun.quaternion.copy(quat(pistol?.61:-.572-.12*swing*move,.16,-.16))
    .slerp(quat(pistol?.12:-.262-.054*move*swing-lean*.38+.083*low+.21*run,pistol?.578:1.283-.13*move-.84*low+.091*low*move,-.097),armed);
  // Seat the scoped stock below the cheek. Tilting the barrel steeply
  // swings its butt outboard to stay clear of the oversized round head.
  const aiming=pistol?V(-.125,.503,.637):kind===2?V(-.434,.426,.408):V(-.309,.555,.366);
  aiming.x-=(pistol?.084:.213)*Math.max(0,elev)+.082*Math.max(0,-elev);
  aiming.y+=.072*sin(elev);
  aiming.z-=.168*(1-cos(elev));
  gun.position.lerp(aiming,aim);
  // Remove the chest's movement from the sight. Aiming down local +Z now
  // stays aligned at any yaw, stance or stride, without rolling the barrel.
  const sight=torso.quaternion.clone().invert().multiply(quat(-elev,0,0));
  gun.quaternion.slerp(sight,aim);
  if(c?.range&&carry){
    const relax=1-ramp(aim,.9,1);
    gun.rotation.x+=.115*relax;
    gun.rotation.y-=(pistol?.065:.178)*relax
  }
  if(cycling){
   gun.position.lerp(V(-.263,.488,.412),cycling);
   gun.quaternion.slerp(quat(-.156,.515,-.19),cycling)
  }
  if(loading){
   gun.position.lerp(V(pistol?-.114:-.182,.526+.036*lockPull,.537),loading);
   gun.quaternion.slerp(quat(-.34-.109*lockPull,pistol?.425:.655,.453),loading)
  }
  if(change){
   const at=pistol?k.tucked.position:V(-.553,.29,-.227);
   gun.position.lerp(at,change);
   if(!pistol){
    gun.position.x-=.186*sin(change*PI);
    gun.quaternion.slerp(quat(-1.26,.395,-.107),change);
   }else gun.quaternion.slerp(k.tucked.quaternion,change)
  }
  gun.position.z-=kick*(pistol?.072:.095);
  gun.rotation.x-=kick*(pistol?.235:kind===2?.133:.092);
  if(k){
   const {mag,slot}=k.mags[kind];
   mag.position.copy(slot);mag.rotation.set(pistol?.254:0,0,0);
   if(loading){
    mag.position.y-=magLift*.195;
    mag.position.x+=magLift*.063;
    const at=V(.356,.102,.311).sub(gun.position).applyQuaternion(gun.quaternion.clone().invert());
    const scale=k.models[kind].scale;
    mag.position.lerp(at.divide(scale),magStow);
    mag.rotation.z-=magLift*.126;
    mag.rotation.x+=magStow*.48
   }
  }
  for(const {side:s,upper,fore,cuff,paw} of arms){
    const shoulder=V(.309*s*W,.658*H-(s<0?.062*aim:0),.006);
    const trigger=s<0;
    const grip=fwd(trigger?V(-.049,pistol?-.046:-.034,0):pistol?V(.095,-.043,.078):V(.059,-.047,kind===2?.295:.337));
    const swingZ=s*move*swing*(.241+.178*run);
    const hand=V(s*(.473-.03*run)*W,.14*H+move*(.084+.12*run)+Math.abs(swingZ)*.37,.064+swingZ+.17*move*run);
    hand.lerp(grip,!carry?0:trigger?1:Math.max(armed,aim)*(1-change));
    if(!trigger&&reload>=0){
     const mag=k.mags[kind].mag;
     const gripMag=mag.position.clone().multiply(k.models[kind].scale).add(V(.082,-.055,0));
     hand.lerp(fwd(gripMag),peak(reload,.094,.219,.764,.831));
     hand.lerp(fwd(V(.061,.198,.109-lockPull*.099)),peak(reload,.752,.816,.887,.98));
    }
    if(trigger&&cycling){
     const pull=V(-.203,.091+.1*boltLift,.114-.139*boltPull);
     hand.lerp(fwd(pull),peak(bolt,0,.136,.868,1))
    }
    if(panel==='captured31')hand.lerp(V(s*.723,.91,-.045),sm(0,.78,low));
    const elbow=bend(shoulder,hand,V(s*(.59+.43*armed),-.95-.63*armed,-.63+.57*armed),.285*(1-.12*q));
    if(trigger&&!pistol)elbow.lerp(V(-.48*W,.26*H,.145),ready);
    const wrist=hand.clone().lerp(elbow,.35);
    joint(upper,shoulder,elbow,.111);joint(fore,elbow,wrist,.088);
    cuff.position.copy(wrist);cuff.quaternion.copy(fore.quaternion);
    paw.position.copy(hand);paw.quaternion.copy(fore.quaternion);
  }
}
