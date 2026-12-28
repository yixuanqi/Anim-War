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
// Torso-space two-bone IK. A slight clavicle roll is allowed, but never
// lengthen the upper arm/forearm to close an impossible grip.
function solveArm352(a,base,goal,pole,roll=.145){
 const home=V(.309*a.side*(1+.086*body.amount),.658*(1-.183*body.amount),.006);
 const origin=base.clone().sub(home).clampLength(0,roll).add(home);
 const upper=.255,lower=.266;
 const dir=goal.clone().sub(origin);
 if(dir.lengthSq()<1e-10)dir.set(0,-1,0);
 dir.normalize();
 const distance=origin.distanceTo(goal);
 const minLen=.19,maxLen=.519;
 origin.addScaledVector(dir,distance-clamp(distance,minLen,maxLen)).sub(home).clampLength(0,roll).add(home);
 dir.subVectors(goal,origin);
 let length=dir.length();
 if(length<1e-6)dir.set(0,-1,0);else dir.divideScalar(length);
 length=clamp(length,minLen,maxLen);
 const axis=(upper*upper-lower*lower+length*length)/(2*length);
 const guide=pole.clone().addScaledVector(dir,-pole.dot(dir));
 if(guide.lengthSq()<1e-9)guide.crossVectors(dir,Math.abs(dir.y)<.95?Y:V(0,0,1));
 const elbow=origin.clone().addScaledVector(dir,axis).addScaledVector(guide.normalize(),sqrt(Math.max(0,upper*upper-axis*axis)));
 dressArm(a,origin,elbow,origin.clone().addScaledVector(dir,length))
}
function dressArm(arm,shoulder,elbow,hand){
  if(Math.abs(shoulder.distanceTo(elbow)-.255)>1e-5||Math.abs(elbow.distanceTo(hand)-.266)>1e-5){
   return solveArm352(arm,shoulder,hand,elbow.clone().sub(shoulder))
  }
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
// The sole stays fixed on the floor. On a slope the hidden hip socket
// takes up any residual reach instead of lengthening either bone. The
// sagittal bend pole rotates with the shin through kneeling and toe-off.
function solveLeg352(leg,hip){
 const ankle=leg.foot.position,len=.255*(1-.222*body.amount);
 const dir=ankle.clone().sub(hip),span=dir.length();
 const reach=2*sqrt(len*len-.0005);
 if(span>reach)hip.addScaledVector(dir,(span-reach)/span);
 const pole=V(0,dir.z,-dir.y);
 if(pole.lengthSq()<1e-7)pole.set(0,0,1);
 pole.normalize();pole.x=.135*leg.side;
 const knee=bend(hip,ankle,pole,len);
 joint(leg.thigh,hip,knee,.112);joint(leg.calf,knee,ankle,.081)
}
function soleHeight352(tilt){
 return .168*cos(tilt)+.054*sin(tilt)+.1735*Math.abs(sin(tilt))+.049
}
// The left boot bears the weight. Lift the right heel before drawing the
// foot back and set the toe down only when horizontal travel has finished.
function trailStep352(w){
 const travel=sm(.18,.79,w),tilt=.84*sm(.1,.87,w);
 return {travel,tilt,rise:soleHeight352(tilt)+.065*sin(PI*w)}
}
const motion={t:0,p:0,run:0,move:0,aim:0,armed:0,low:0,x:0,z:0};
function pose(dt,state){
  const m=motion;
  if(!m.t&&state.carry&&state.armed>=.69){m.armed=state.armed;m.aim=state.aim}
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
  // Start the first step under the centre of mass rather than sliding
  // a resting boot straight out to the long-stride landing position.
  if(dt&&state.move&&move&&!m.stepping&&move<.84)m.p=.25;
  m.stepping=!!state.move;
  m.p=state.gaitPhase??((m.p+dt*hz*move)%1);m.t+=dt;
  const advance=stride*dt*hz*move; m.advance=advance;
  m.x+=(sin(hero.rotation.y)*forward-cos(hero.rotation.y)*strafe)*advance;
  m.z+=(cos(hero.rotation.y)*forward+sin(hero.rotation.y)*strafe)*advance;
  const t=m.t,phase=m.p*TAU,beat=sin(phase),swing=cos(phase);
  // During cyclic studio shots close each secondary oscillator as well.
  // Gameplay keeps its natural frequencies and never resets at step zero.
  const wave=(rate,cycles=1)=>state.loopPhase==null?t*rate:state.loopPhase*cycles;
  const quiet=state.tps?(1-.66*(1-move)):1;
  const breath=quiet*sin(wave(2.72)),plantSpan=stepSupport352(run);
  const armPhase=phase+TAU*(.26-.5*plantSpan),counterSwing=cos(armPhase);
  const shift=.02*move*beat,dip=cos(phase*2-.95);
  const standing=.466-.308*low;
  const walking=.378-.044*cos(phase*2),running=.364-.054*cos(phase*2-1.38);
  const hips=.217+L*mix(standing,mix(mix(walking,running,run),.224-.01*dip,low),move);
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
  head.rotation.set(-.66*lean+.021*sin(wave(2.72)-.5)+aim*.088+.023*move*dip-.64*ready*elev+.204*loading-.044*kick,
    .13*quiet*sin(wave(.96))*(1-move)*(1-aim)+.093*move*counterSwing+(kind===2?.387:.262)*aim+(carry?.063*armed:0)+.17*state.turn,
    -.035*quiet*cos(wave(1.3))*(1-move)+.027*beat*move+.13*aim-.08*loading);
  for(let i=0;i<2;i++){
    const s=i*2-1;
    const flick=quiet*Math.pow(Math.max(0,cos(wave(1.73)+1.4*i+.77)),40)*sin(wave(22,9));
    ears[i].rotation.order='ZXY';
    ears[i].rotation.set(-.055-.039*breath-move*(.18+.47*run+.12*sin(phase*2-.8+i*.55))-.25*low+.11*flick-.19*kick-.059*cycling-.085*state.turn*s, .12*s,
       -s*(.346+.079*kick+.037*sin(wave(2.8)+i)+.06*flick+.035*move*beat));
    eyes[i].scale.y=(1+.102*q)*(1-.47*kick)*(1-.985*Math.pow(Math.max(0,cos(wave(1.6)+1.25+.32*sin(wave(1)))),95));
    const r=ribbons[i];
    r.rotation.order='YXZ';
    r.rotation.set(-.83+i*.34+.09*sin(wave(3)+i)+move*(.29+run*.35+.15*sin(phase*2+i*.6)),.97-i*.39+.12*sin(wave(2)+i)+.09*move*beat,.55-i*.41+.21*sin(wave(3.1)+i));
  }
  // The boot travels backwards at floor speed while planted. Lift only
  // during swing. A stationary aim changes the torso, not either foot.
  for(const leg of legs){
    const {side:s,foot}=leg;
    const u=(m.p+(s===1?.5:0))%1;
    const f=clamp((u-plantSpan)/(1-plantSpan),0,1),lift=sin(PI*f);
    const z=move*(u<plantSpan?stride*(plantSpan*.5-u):
      -.5*stride*plantSpan*cos(PI*f)-.041*L*sin(TAU*f));
    const down=trailStep352(s<0?low*(1-sqrt(move)):0);
    const rollBack=move*lift*(.24+.54*run+.27*cos(PI*f));
    let tilt=rollBack*forward+down.tilt;
    const ankle=V(s*(.167*W+.032*sideStep*move)-.49*z*strafe,
      Math.max(down.rise+move*lift*L*(.09+.081*run),soleHeight352(tilt)),
      z*forward-.232*down.travel);
    // A changing stride must not re-scale an existing footprint. Integrate
    // displacement until toe-off, then relax the residual through swing.
    // Sampling a single clip frame with dt=0 has no temporal state.
    const prev=dt&&m.t>dt?leg.contact352:null;
    const sameStep=prev&&u>=prev.u;
    let offset=0,released=false;
    if(sameStep&&move>.001){
      const planted=prev.planted&&u<plantSpan;
      const grounded=prev.z-advance*forward;
      released=prev.released||!state.move||Math.abs(grounded)>.29;
      if(planted&&!released){
        offset=grounded-ankle.z;
        ankle.z=grounded
      }else{
        offset=prev.offset;
        ankle.z+=offset*(1-sm(0,.64,f))*move;
        if(released&&Math.abs(ankle.z-grounded)>.005)ankle.y+=.046*sm(0,.15,move)*(1-sm(0,.3,f))
      }
    }
    // During a braking crouch, carry the heel *below* the hips while
    // the ankle crosses under them. Otherwise the knee can flip backwards.
    const cross=1-sm(.018,.185,Math.abs(ankle.z+.044*low));
    const ceiling=hips-.1*cross;
    if(ankle.y>ceiling){
      ankle.y=ceiling;
      tilt=clamp(tilt,-1.2,Math.max(0,(ceiling-.217)/.225))
    }
    leg.contact352={u,planted:u<plantSpan&&!released,z:ankle.z,offset,released};
    const step=state.step(ankle.x,ankle.z);
    ankle.y+=step.lift;
    foot.position.copy(ankle);
    foot.rotation.set(tilt-step.slope,s*.092-.215*strafe*move,step.roll+.29*rollBack*strafe,'YXZ');
    solveLeg352(leg,V(shift+s*.156*W,hips,-.044*low))
  }
  const k=fieldKit;
  const fwd=p=>p.applyQuaternion(gun.quaternion).add(gun.position);
  const quat=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
  if(carry&&ready>0&&!pistol){
   // Pivot from the waist when pitching. Otherwise the rifle is levelled
   // through the jacket on descents and outside arm reach on ascents.
   const shoulder=quat(-elev,0,0).multiply(quat(.105,kind===2?-.417:-.311,.01));
   const fit=ready*(kind===2?.96:.75);
   torso.quaternion.slerp(shoulder,fit);
   head.quaternion.slerp(quat(.024,kind===2?.402:.285,.128),fit)
  }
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
  const readyPos=pistol?(state.tps?V(-.087,.321-.086*run,.499):V(-.065,.492,.517)):V(-.229+.038*low,H*(.377+.11*low+.034*run),.472+.051*low);
  readyPos.y+=.012*move*dip;
  gun.position.set(-.575-.029*W,.178+.039*breath+move*(.053+.046*run),.101-.156*move*swing).lerp(readyPos,armed);
  gun.quaternion.copy(quat(pistol?.61:-.572-.12*swing*move,.16,-.16))
    .slerp(quat(pistol?(state.tps?.38+.17*run:.12):(kind===2?-.058:-.262)-.054*move*swing-lean*.38+.083*low+.21*run,pistol?(state.tps?.12:.578):1.283-.13*move-.84*low+.091*low*move,-.097),armed);
  // Seat the scoped stock below the cheek. Tilting the barrel steeply
  // swings its butt outboard to stay clear of the oversized round head.
  const sight=torso.quaternion.clone().invert().multiply(quat(-elev,0,0));
  const aiming=pistol?V(-.097,.47,.54):V(-.244,.514,.336);
  aiming.x-=(pistol?.084:.213)*Math.max(0,elev)+.082*Math.max(0,-elev);
  aiming.y+=.072*sin(elev);
  aiming.z-=.168*(1-cos(elev));
  if(kind===2&&k){
   // Fit the eye box to the actual moving head. Maintain eye relief through
   // the sight picture, allowing for the non-uniform scale of the rifle.
   const eye=eyes[0].position.clone().multiply(head.scale).applyQuaternion(head.quaternion).add(head.position);
   const localEye=k.ocular.clone().add(V(0,.054,-.079)).multiply(k.models[2].scale);
   aiming.copy(eye).sub(localEye.applyQuaternion(sight))
  }
  gun.position.lerp(aiming,aim);
  // Remove the chest's movement from the sight. Aiming down local +Z now
  // stays aligned at any yaw, stance or stride, without rolling the barrel.
  gun.quaternion.slerp(sight,aim);
  if(c?.range&&carry){
    const relax=1-ramp(aim,.9,1);
    gun.rotation.x+=.115*relax;
    gun.rotation.y-=(pistol?.065:.178)*relax
  }
  if(cycling){
   gun.position.lerp(V(-.191,.365,.407),cycling);
   gun.quaternion.slerp(quat(-.156,.515,-.19),cycling)
  }
  if(loading){
   gun.position.lerp(V(pistol?-.103:-.172,.463-.035*lockPull,.469),loading);
   gun.quaternion.slerp(quat(-.112-.065*lockPull,pistol?.425:.655,.181),loading)
  }
  if(change){
   // All weapons pass through one hand-off point outside the belt. The
   // receiver stays low through the frame when the equipped model changes.
   gun.position.lerp(V(-.493,.263,.126),change);
   gun.position.x-=.049*sin(PI*change);
   gun.quaternion.slerp(quat(.547,.226,-.18),change)
  }
  gun.position.z-=kick*(pistol?.072:kind===2?.028:.095);
  gun.rotation.x-=kick*(pistol?.235:kind===2?.063:.092);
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
  // Solve the rigid weapon and both grips together. Project the weapon
  // into reach first, keeping the fore-end in the supporting paw even on a
  // running stride. Resolve the elbows only after both grips have settled.
  const grips=[V(-.049,pistol?-.046:-.034,0),pistol?V(.158,-.106,.081):V(.117,-.066,kind===2?.181:.212)];
  const origins=arms.map(a=>V(.309*a.side*W,.658*H,.006));
  if(reload>=0){
   const mag=k.mags[kind].mag;
   const gripMag=mag.position.clone().multiply(k.models[kind].scale).add(pistol?V(.129,-.092,0):V(.082,-.055,0));
   grips[1].lerp(gripMag,peak(reload,.094,.219,.703,.8));
   if(pistol)grips[1].lerp(V(.153,.16,.046+k.slide.position.z),peak(reload,.755,.82,.89,.98))
  }
  if(!pistol&&(bolt>=0||reload>=0)){
   // The bolt throw is on the right. The left paw returns under the
   // fore-end before the trigger paw leaves the stock to work the knob.
   const lever=k.bolts[kind];
   const grip=V(-.117,0,0).applyQuaternion(lever.quaternion).add(lever.position)
                .multiply(k.models[kind].scale).add(V(-.052,.018,.035));
   grips[0].lerp(grip,Math.max(peak(bolt,0,.17,.829,1),peak(reload,.742,.82,.89,.992)))
  }
  const folded=1-change;
  const support=ramp(Math.max(armed,aim),.1,.69)*folded*(pistol?1-run:1);
  if(carry){
   for(let j=0;j<2;j++){
    if(j&&!support)continue;
    const dir=fwd(grips[j].clone()).sub(origins[j]),d=dir.length();
    if(d>.648)gun.position.addScaledVector(dir,(.648-d)*(j?support:1)/d)
   }
  }
  for(const [j,arm] of arms.entries()){
   const s=arm.side,contact=!carry?0:j?support:1;
   if(contact<1)swingArm(arm,origins[j],armPhase,move,run,low,breath);
   if(!contact&&(!change||!j))continue;
   const hand=fwd(grips[j]);
   const pole=V(s*1.17,-1.18,.32);
   if(contact<1){
    hand.lerp(arm.paw.position,1-contact);
    pole.lerp(arm.elbow.clone().sub(origins[j]).normalize(),1-contact)
   }
   if(change){
    // Free the support hand before lowering the rifle. Follow a curved path
    // across the front of the jacket rather than the chord through it.
    if(j){
     const parked=V(.417,.263,.335);
     hand.lerp(parked,change);
     hand.z+=.176*sin(PI*change)
    }else pole.lerp(V(-1,.24,.28),change)
   }
   solveArm352(arm,origins[j],hand,pole)
  }
}
