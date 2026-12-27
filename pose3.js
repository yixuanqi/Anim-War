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
function dressArm(arm,shoulder,elbow,hand){
  const {upper,fore,cuff,paw}=arm;
  arm.shoulder.copy(shoulder);arm.elbow.copy(elbow);
  // Keep the sleeve hem a paw's breadth behind the grip even on long reaches.
  const wrist=hand.clone().lerp(elbow,Math.min(.5,.104/Math.max(.001,hand.distanceTo(elbow))));
  joint(upper,shoulder,elbow,.111);joint(fore,elbow,wrist,.088);
  cuff.position.copy(wrist);cuff.quaternion.copy(fore.quaternion);
  paw.position.copy(hand);paw.quaternion.copy(fore.quaternion);
}
// The soft uniform can roll with the shoulder, but an action should never
// resize the two arm segments. Solve on the moving target, not on a lerp
// between two elbow positions. The lengths match swingArm in pose3.js.
function reachArm351(a,goal,w,high=false){
 const s=a.side,arc=sin(PI*w);
 const point=a.paw.position.clone().lerp(goal,w);
 point.x+=s*(high?.126:.076)*arc;
 point.z+=(high?.078:.035)*arc;
 const base=a.shoulder.clone(),line=point.clone().sub(base),distance=line.length();
 const upper=.255,lower=.266;
 if(distance<1e-6)line.set(0,-1,0);else line.normalize();
 const roll=clamp(distance-.492,0,high?.094:.114);
 const origin=base.clone().addScaledVector(line,roll);
 const span=clamp(distance-roll,.145,upper+lower-.006);
 point.copy(origin).addScaledVector(line,span);
 const axis=(upper*upper-lower*lower+span*span)/(2*span);
 const h=sqrt(Math.max(0,upper*upper-axis*axis));
 const guide=a.elbow.clone().sub(base).normalize();
 const pole=high?V(-.74,-.49,.18):V(s*.87,-.83,-.13);
 // Send the elbow back on a throwing wind-up; otherwise the arm can
 // switch sides as the grip passes through the plane of the shoulder.
 if(!high&&s<0)pole.lerp(V(-.78,-.66,-1.3),sm(.15,-.135,point.z));
 guide.lerp(pole,sm(0,.67,w));
 guide.addScaledVector(line,-guide.dot(line));
 if(guide.lengthSq()<1e-9)guide.crossVectors(line,Math.abs(line.y)<.95?Y:V(0,0,1));
 guide.normalize();
 const elbow=origin.clone().addScaledVector(line,axis).addScaledVector(guide,h);
 dressArm(a,origin,elbow,point);
 if(high)a.paw.rotation.z+=1.04*w
}

// Free arms swing from the shoulder. Driving the paw directly made the elbow
// flip on the backswing and stretched the sleeves on every running stride.
function swingArm(arm,shoulder,phase,move,run,low,breath){
  const s=arm.side;
  const drive=move*(1-.35*low);
  const sweep=s*cos(phase-.08),follow=s*cos(phase-.35);
  const upper=-.155-.24*run-.16*low+drive*sweep*(.43+.34*run);
  const fore=.31+.62*run+.42*low+drive*follow*(.39+.37*run)+.03*breath;
  const outward=.141+.018*run+.004*breath;
  const lower=.082+.012*move-.037*run-.03*low;
  const a=sqrt(.255*.255-outward*outward),b=sqrt(.266*.266-lower*lower);
  const elbow=V(s*outward,-a*cos(upper),a*sin(upper)).add(shoulder);
  const hand=V(s*lower,-b*cos(fore),b*sin(fore)).add(elbow);
  dressArm(arm,shoulder,elbow,hand)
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
  // The planted interval shortens from .53 to .29 of a stride at speed.
  // Advance the chest and arms by half that difference, plus a small lead.
  const armPhase=phase+TAU*(.12*run+.01),counterSwing=cos(armPhase);
  const shift=.02*move*beat, dip=cos(phase*2-.95);
  const hips=.22+L*(.466-.308*low+move*((-.03-.029*dip)+run*(.052-.074*cos(phase*2-1.61))));
  const lean=.012+move*(.07+.235*run)+low*.275+aim*.086;
  torso.position.set(shift,hips+.009*breath,-.045*low-.055*kick);
  torso.rotation.order='YXZ';
  torso.rotation.set(lean-.082*kick-.26*ready*elev+.05*loading,
    -.16*move*counterSwing*(carry?1-.76*armed:1)-(kind===2?.402:.277)*aim-(carry?.08*armed:0)-.18*low+.19*change-.06*loading,
    -.045*move*beat-.008*breath+.064*state.turn+.052*move*strafe);
  jacket.scale.y=1 + .008*breath;
  gear.tail.position.y=.028-.018*q+.014*breath+.019*dip*move;
  gear.pack.position.y=.365+.007*breath+.018*move*sin(phase*2);
  gear.pack.rotation.x=-.047*move*(1+sin(phase*2+.5));
  head.position.set(-.009*ready,.829*H+.393*(1+.196*q)-.002*aim+.009*breath,.024*aim);
  scarf.position.y=.829*H;
  head.rotation.order='YXZ';
  head.rotation.set(-.66*lean+.021*sin(2.72*t-.5)+aim*.088+.023*move*dip-.64*ready*elev+.204*loading-.044*kick,
    .13*sin(t*.96)*(1-move)*(1-aim)+.093*move*counterSwing+(kind===2?.387:.262)*aim+(carry?.063*armed:0)+.17*state.turn,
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
    const z=move*stride*(u<support ? support*.5-u : -.5*support*cos(PI*f)-(.051+.036*run)*sin(TAU*f));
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
  for(const arm of arms){
    const {side:s}=arm;
    const shoulder=V(.309*s*W,.658*H-(s<0?.062*aim:0),.006);
    const trigger=s<0;
    const contact=!carry?0:trigger?1:ramp(Math.max(armed,aim),.1,.69)*(1-change)*(pistol?1-run:1);
    if(contact<1)swingArm(arm,shoulder,armPhase,move,run,low,breath);
    if(!contact)continue;
    // The support paw stays on the stock when moving. Let its shoulder roll
    // forward as the gun comes up, then release only for a draw or reload.
    if(!trigger)shoulder.addScaledVector(V(-.062,-.011,.145),contact);
    const hand=fwd(trigger?V(-.049,pistol?-.046:-.034,0):pistol?V(.158,-.106,.081):V(.117,-.066,kind===2?.181:.212));
    if(contact<1)hand.lerp(arm.paw.position,1-contact);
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
    const elbow=bend(shoulder,hand,V(s*1.17,-1.18,.32),.295);
    if(!trigger){
     // Guide the support sleeve around the bulky jacket instead of through it.
     elbow.z=Math.max(elbow.z,.36*(1-ramp(elbow.x,.14,.46)));
     if(contact<1)elbow.lerp(arm.elbow,1-contact)
    }
    dressArm(arm,shoulder,elbow,hand);
  }
}
