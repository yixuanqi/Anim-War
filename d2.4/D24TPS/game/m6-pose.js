// M6.4. Presentation only. Positions are in metres; never assign player collision,
// facing, inventory or time here. Each pass starts from the ordinary SX pose.
// Use the original 0.255/0.266 m elbow solver and the actual Sculta pivots.
function m6Pose(p,j){
 if(!j||j.npc||p.aim>.05||p.wrap||p.press||p.vault||p.dive||!j.dur)return;
 const t=clamp(j.t/j.dur,0,1),k=j.k,gate=k==='gate',paper=k==='ledger';
 if(!gate&&!paper&&k!=='meds'&&k!=='parts')return;
 const phase=!gate&&!j.search&&!j.to?1-t:t;
 const low=p.stance===2?1:sm(.1,.95,p.prone),w=sm(0,j.search?.21:.235,phase)*(1-sm(j.search?.84:.68,1,phase));
 const attended=1-low,reach=w*attended;
 // Let go of brass as the doors gain momentum. The hanging catch starts the
 // return stroke, so the rabbit never tries to span both open leaves.
 const side=p.z>4.61?1:-1,latch=p.x<18?16.33:19.67;
 const chest=!gate&&!paper?m6Nodes[k]:null;
 const lid=chest&&m6Nodes[k+'_lid'];
 const pin=gate?(j.to?V(18,1.33,4.61+side*.265):V(latch,1.36,side>0?4.96:3.74)):
  paper?V(22,1.48,2.55):chest.getWorldPosition(V());
 const dx=pin.x-p.x,dz=pin.z-p.z,dist=Math.hypot(dx,dz);
 const diff=vAngle(Math.atan2(dx,dz)-p.yaw);
 // No steering of the controller or camera here. Lean from a planted back
 // foot and slide the leading boot only as far as the current solids allow.
 const angle=p.yaw+clamp(diff,-.64,.64)*reach;
 const dir=V(sin(angle),0,cos(angle)),bias=gate?.605:paper?1.56:1.12;
 let step=clamp(dist-bias,0,.293)*reach;
 if(lid&&!j.search)step*=.325*(1-sm(.16,.36,j.to?t:1-t));
 while(step>.0001&&bodyBlockedSX(p,p.x+step*dir.x,p.z+step*dir.z,p.prone,p.crouch,angle))step=Math.max(0,step-.022);
 hero.rotation.y=angle;
 hero.position.addScaledVector(dir,step);
 const lean=gate?.105:paper?.105:j.search?.565-.19*j.curve.pick:.184;
 const tilt=lean*reach*(1-.56*p.crouch)-(paper?.242:gate?.14:!j.search?.107:.097)*p.crouch*reach;
 torso.rotation.x+=tilt-.155*low*w;
 torso.rotation.y+=clamp(diff,-.42,.42)*.5*w;
 head.rotation.x+=w*(gate?-.055:paper?.158:.17)-.65*tilt;
 head.rotation.y+=w*clamp(diff,-.55,.55)*.53;
 // Compensate the large helmet when bending over the lid. The neck socket
 // stays in the collar. Downed hands keep their elbow support.
 head.position.z-=.22*tilt;
 if(lid&&!j.search)head.position.z-=(.192+.079*p.crouch)*reach;
 if(paper)head.position.z-=(.197+.067*p.crouch)*reach;
 if(gate)head.position.z-=(.067+.103*p.crouch)*reach;
 for(const leg of legs){
  if(leg.side!==1||p.prone>.05)continue;
  const foot=leg.foot,fade=sm(.05,.26,t)*(1-sm(.68,.98,t));
  foot.position.z+=.071*fade;
  foot.position.y+=.036*sin(PI*fade);
  const hip=V(leg.side*.169,0,0).applyQuaternion(torso.quaternion).add(torso.position);
  const knee=bend(hip,foot.position,V(leg.side*.18,0,1),.255*(1-.222*body.amount));
  joint(leg.thigh,hip,knee,.112);joint(leg.calf,knee,foot.position,.081)
 }
 hero.updateMatrixWorld(true);
 const carried=paper?m6Nodes.waybill:null;
 if(carried){
  if(low>.001){
   // From cover, read the exposed corner without removing the sheet.
   const glance=low*w;
   carried.position.lerp(V(22,m6Nodes.house?1.311:1.341,2.8),low);
   carried.quaternion.slerp(new T.Quaternion(),low);
   head.rotation.y+=glance*(.19+.048*sin(t*PI*7));
   head.rotation.x+=glance*(.076*sin(t*PI*5)-.306)
  }
  // Tilt the actual page into the space between the two paws. The ledger
  // stays on the table. m6ArtView restores the sheet on cancellation.
  const lift=sm(.036,.295,t)*(1-sm(.71,.95,t)),held=lift*attended;
  const dst=hero.localToWorld(V(.209,1.703-.108*p.crouch,1.095+.031*p.crouch));
  carried.position.lerp(dst,held);
  const grip=new T.Quaternion().setFromEuler(new T.Euler(-.535+.21*p.crouch+.032*sin(t*4*PI),angle,.027*sin(PI*t*5),'YXZ'));
  carried.quaternion.slerp(grip,held);
  carried.updateMatrixWorld(true)
 }
 for(const arm of arms){
  const s=arm.side,hand=arm.paw.position.clone();
  let point,weight=reach,high=false;
  if(gate){
   const leaf=s*(side>0?-1:1);
   if(j.to){
    point=m6Nodes[leaf<0?'gate_left':'gate_right'].localToWorld(V(-leaf*.583,1.38,.355*side));
    weight*=1-sm(.305,.54,t)
   }else{
    const pull=(latch-18)*leaf>0;
    point=pin.clone();point.y-=.096*sm(.21,.54,t);
    weight*=pull?1-sm(.59,.78,t):0
   }
   high=true
  }else if(paper){
   point=carried.localToWorld(V(s*.391,.095,-.459-.028*p.crouch));
   weight*=sm(.08,.31,t)*(1-sm(.69,.935,t));
   high=true
  }else if(!j.search){
   // Fingers push the underside of the moving front lip. Release early as
   // the lid swings beyond reach. Reverse after a light pull to shut it.
   const a=j.to?t:1-t;
   point=lid.localToWorld(V(-s*.376,.02,1.248));
   weight*=1-sm(.30,.54,a)
  }else{
   // Scoop alternately at the near edge of each bundle. The injured left
   // arm supports rather than lifting a second item.
   const goods=m6Nodes[k+'_goods'],left=s>0;
   const retrieve=sm(.68,.904,t);
   point=goods.localToWorld(V(-s*(.392+.071*sin(PI*4*t+s)),(k==='meds'?1.09:1.01)+.026*sin(PI*6*t+s),.33+.049*sin(PI*5*t+s)));
   point.y+=.101*sin(PI*sm(.035,.32,t));
   if(left)point.lerp(chest.localToWorld(V(-.418,1.035,.563)),retrieve);
   else point.lerp(hero.localToWorld(V(-.37,1.16,.595)),sm(.811,.93,t));
   weight*=1-sm(.905,.995,t)
  }
  // Convert world contact to the current torso frame after applying the
  // bend. The reach clamp is anatomical; no scaling or unlocked shoulders.
  const local=torso.worldToLocal(point.clone());
  hand.lerp(local,weight);
  if(low>.001){
   const motion=s<0?(paper?V(-.472+.083*sin(t*PI*10),.123,.39+.029*sin(t*PI*19)):V(-.43,.814,.742+.12*sin(PI*t))):V(.50,.119,.26);
   hand.lerp(torso.worldToLocal(hero.localToWorld(motion)),low*w*(s<0?.96:.23))
  }
  const pole=arm.elbow.clone().sub(arm.shoulder).normalize().lerp(V(s*.78,high?-.82:-.52,-.34),w);
  solveArm352(arm,arm.shoulder,hand,pole)
 }
 dressWoundSX(p,p.pain)
}

// Close framing grows continuously with approach instead of snapping on F.
// Never bypass the SX spring arm and never rotate an aimed weapon.
function m6Camera(p,j,anchor,side,dir){
 if(sxPage||sxFocus||p.aim>.01||p.prone>.7||p.wrap||p.press||p.vault||p.dive||p.armed||p.recoil)return;
 let best=0,where=null;
 for(const k of ['meds','parts','ledger']){
  const desk=k==='ledger',o=m6Nodes[desk?'waybill':k];
  if(!o)continue;
  const x=desk?22:o.position.x,z=desk?2.6:o.position.z;
  const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
  if(d>3.48||d<.47)continue;
  const facing=(dx*dir.x+dz*dir.z)/d;
  const strength=sm(.59,.94,facing)*(1-sm(desk?2.16:1.71,3.48,d))*(1-p.prone);
  if(strength<=best)continue;
  const target=V(x,desk?1.57:1.2,z);
  const obs=traceSX(anchor,target,0);
  if(obs.id&&obs.id!=='lid'&&obs.f<.64)continue;
  where={target,d,desk};best=strength
 }
 if(j?.k==='gate'&&!j.npc){
  const t=j.t/j.dur;
  best=.49*sm(0,.33,t)*(1-sm(.62,1,t));
  where={target:V(p.x,1.53,4.61),desk:false}
 }
 if(!where||best<.005)return;
 const {target,d,desk}=where;
 const goal=anchor.clone().addScaledVector(side,desk?-2.45:2.1).addScaledVector(dir,desk?.598:-1.35);
 goal.y=heightSX(p.x,p.z)+(desk?3.4:3.14)-.38*p.crouch;
 const h=traceSX(anchor,goal,.155);
 if(h.f<.67)return;
 goal.lerp(anchor,Math.max(0,1.03-h.f));
 const mixPos=camera.position.clone().lerp(goal,best);
 if(traceSX(anchor,mixPos,.145).id)return;
 const old=camera.quaternion.clone();
 camera.position.copy(mixPos);
 const focus=target.clone().addScaledVector(side,desk?.09:-.32);
 if(desk)focus.addScaledVector(dir,.97-d);
 focus.y+=.085;
 camera.lookAt(focus);
 camera.quaternion.slerp(old,1-best);
 if(best>.75)hero.visible=mixPos.distanceTo(anchor)>1.84
}
