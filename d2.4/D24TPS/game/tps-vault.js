// 柴房翻窗只驱动骨架和镜头。起跳许可、计时、落点、噪声与碰撞仍由 useSX / stepSX 决定。
let vaultTPS=null;
function tpsBeginVault(p,destX){
 const sill=solidsSX.find(b=>b.id==='sill'&&(p.x-b.x)*(destX-b.x)<0);
 if(!sill){vaultTPS=null;return}
 const facing=Math.abs(sin(p.view))>.35?sin(p.view):sill.x-camera.position.x;
 vaultTPS={owner:sx,sill,sign:Math.sign(destX-p.x),start:hero.rotation.y,
  normal:facing>=0?PI/2:-PI/2,hands:arms.map(a=>a.paw.position.clone()),
  eye:camera.position.clone(),look:camera.quaternion.clone(),fov:camera.fov,release:0}
}
function tpsVaultFacing(p,dt){
 const v=vaultTPS;
 if(!p.vault||v?.owner!==sx)return;
 // Fill the 30 Hz simulation interval from the existing analytic arc.
 // No inputs, collision queries or saves see this sub-frame pose.
 const t=v.time=Math.min(1,p.vault+clamp(sxAcc,0,SX_STEP)/.96);
 hero.rotation.y=v.start+vAngle(v.sign*PI/2-v.start)*sm(0,.29,t);
 // The trigger spans nearly two metres. Take a short preparation step
 // before contact so both edge approaches clear the same aperture.
 const align=sm(.04,.31,t),k=sm(0,1,t);
 hero.position.x=mix(mix(p.srcX,v.sill.x-v.sign*1.28,align),p.destX,k);
 hero.position.z=mix(p.srcZ,v.sill.z,1-(1-k)*(1-align));
 v.lift=.96*sin(PI*k);
 hero.position.y+=v.lift-p.lift
}
function tpsVaultPose(p,dt){
 const v=vaultTPS;
 if(!p.vault||v?.owner!==sx)return;
 const {sill,sign,time:t}=v;
 const pulse=(a,b,c,d)=>sm(a,b,t)*(1-sm(c,d,t));
 const weight=pulse(0,.28,.83,.99),load=pulse(.12,.43,.57,.87);
 const tuck=pulse(.04,.26,.65,.95),land=pulse(.71,.85,.86,.97);
 const q=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
 // Lift the hips while folding at the waist. Keep the helmet below the
 // lintel and look through the opening independently of the torso pitch.
 const hipY=sill.t-.389+.77*load-.102*land;
 const lean=Math.acos(clamp((sill.t+.856-hipY)/1.15,.32,.83));
 torso.position.lerp(V(-.074*load,hipY-hero.position.y,-.058+.044*land),weight);
 torso.quaternion.slerp(q(lean,-.19*load,.15*load),weight);
 const gaze=q(.18+.12*land,0,.064*load);
 head.quaternion.slerp(torso.quaternion.clone().invert().multiply(gaze),weight);
 for(let i=0;i<ears.length;i++){
  const s=2*i-1;
  ears[i].quaternion.slerp(q(-1.56,.09*s,-.48*s),tuck);
  ears[i].position.lerp(V(s*.21,.36,-.14),tuck)
 }
 // Plant on the actual sill in world coordinates. The injured left arm
 // unloads first. The elbow solver preserves both anatomical lengths.
 torso.updateWorldMatrix(true,false);
 for(const [i,a] of arms.entries()){
  const s=a.side,w=s<0?pulse(.04,.28,.49,.69):pulse(.1,.33,.43,.61);
  const point=V(sill.x+sign*(s<0?.081:-.043),sill.t+.132,sill.z-sign*s*.47);
  const reach=V(s*.43,.57,.48).lerp(torso.worldToLocal(point),sm(.17,.31,t));
  const goal=a.paw.position.clone().lerp(reach,w);
  const prev=v.hands[i];
  goal.sub(prev).clampLength(0,6.7*dt).add(prev);
  const pole=a.elbow.clone().sub(a.shoulder).normalize().lerp(V(s,-.54,-.34),w);
  solveArm352(a,a.shoulder,goal,pole);
  prev.copy(a.paw.position)
 }
 dressWoundSX(p,p.pain);
 // Lead with the left knee, then fold the trailing heel over the board.
 // Only raise the sole when the boot actually overlaps the timber.
 for(const {side:s,foot,thigh,calf} of legs){
  const lead=s>0,up=lead?pulse(.12,.34,.55,.82):pulse(.22,.47,.68,.9);
  const tilt=(lead?-.29:.68)*up;
  const hip=V(.169*s,0,0).applyQuaternion(torso.quaternion).add(torso.position);
  const z=hip.z+(lead?.267:-.289)*up;
  const over=Math.abs(sign*(hero.position.x-sill.x)+z);
  const floor=sill.t*(1-sm(.52,.78,over));
  const rise=Math.max(floor,up*(lead?1.166:.878));
  const target=V(hip.x+s*(.06+.08*up),rise+soleHeight352(tilt)-hero.position.y,z);
  const len=.255*(1-.222*body.amount),span=2*sqrt(len*len-.0005);
  const delta=foot.position.lerp(target,weight).sub(hip).clampLength(0,span+.19);
  const d=delta.length();
  foot.position.add(hip);
  if(d>span)hip.lerp(foot.position,(d-span)/d);
  foot.quaternion.slerp(q(tilt,.19*s,.082*s*up),weight);
  const knee=bend(hip,foot.position,V(s*(.22+.8*up),.4*up-p.prone,1),len);
  joint(thigh,hip,knee,.112);joint(calf,knee,foot.position,.081)
 }
}
function tpsVaultCamera(p,dt,anchor,dir,side){
 const v=vaultTPS;
 if(!v)return;
 if(v.owner!==sx||(!p.vault&&(p.aim>0||p.recoil>0))){vaultTPS=null;return}
 if(!p.vault)v.release+=dt;
 const w=p.vault?sm(0,.28,v.time):1-sm(0,.32,v.release);
 const pivot=V(hero.position.x,v.sill.t+.46+.23*(p.vault?v.lift:0),hero.position.z);
 let target;
 if(w){
  // Frame through the open bay instead of tracing from the top of the
  // jump into the lintel. A shallow three-quarter view shows both legs.
  const yaw=v.normal+clamp(vAngle(p.view-v.normal)-.32,-.39,.39);
  const pitch=clamp(p.pitch+.07,-.06,.23);
  const back=V(-sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch));
  const shoulder=V(-cos(yaw),0,sin(yaw));
  const eye=pivot.clone().addScaledVector(back,4.9);
  const hit=traceSX(pivot,eye,.14);
  if(hit.id)eye.lerpVectors(pivot,eye,Math.max(.01,hit.f-.02));
  target=pivot.clone().addScaledVector(shoulder,.34);
  camera.position.lerp(eye,w);
  camera.fov=mix(camera.fov,portrait?68:51,w)
 }
 // Bound motion at both handoffs, including a reverse vault entered
 // with the camera looking back into the room. Never write p.view.
 const to=camera.position.clone();
 if(v.release<.56&&(traceSX(v.eye,to,.13).id||traceSX(pivot,to,.34).id==='trunk')){
  // Pass the opening in two segments so the interpolated boom also
  // respects the jambs when a side-on view changes sides of the wall.
  const x=v.eye.x-v.sill.x;
  const gate=Math.abs(v.eye.z)>.94||v.eye.y>2.4||v.eye.y<1.12?Math.sign(x):Math.sign(to.x-v.sill.x);
  to.set(v.sill.x+gate*.36,2.18,clamp(to.z,-.9,.9))
 }
 v.eye.add(to.sub(v.eye).clampLength(0,18*dt));
 if(w){
  const look=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(v.eye,target,Y));
  camera.quaternion.slerp(look,w)
 }
 v.look.rotateTowards(camera.quaternion,5.2*dt);
 v.fov+=clamp(camera.fov-v.fov,-80*dt,80*dt);
 if(!w&&!p.vault&&camera.position.distanceTo(v.eye)<.001&&
   camera.quaternion.angleTo(v.look)<.001&&Math.abs(camera.fov-v.fov)<.01){
  vaultTPS=null;return
 }
 camera.position.copy(v.eye);camera.quaternion.copy(v.look);
 camera.fov=v.fov;camera.updateProjectionMatrix();
 if(p.vault)hero.visible=true
}
