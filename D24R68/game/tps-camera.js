// Sample each completed simulation interval independently of the render rate.
// Never feed an interpolated transform back into collision, AI, saves or shots.
let tpsPrevious=null,tpsRig=null;
function tpsSampleStep(p){
 if(D24BANK&&useMotionFix&&motionPassSX.worker)sampleWolvesSX(sx);
 tpsPrevious={owner:sx,tick:sx.tick,x:p.x,z:p.z,layer:p.layer,
  y:riverFoot24(p),skip:p.tuck||p.vault||p.dive};
}
function tpsInterpolate(p,dt){
 const a=tpsPrevious;
 if(!a||a.owner!==sx||a.tick+1!==sx.tick||sxPage||sxHold||a.skip||
    p.vault||p.dive||p.tuck||a.layer!==p.layer||Math.hypot(a.x-p.x,a.z-p.z)>.26)return;
 // No parallax lag when sighted. Keep the world crosshair on the ballistics ray.
 const f=mix(clamp(sxAcc/SX_STEP,0,1),1,p.aim);
 // Prone elbows and the torso use the exact collision floor on sloped banks.
 const support=Math.max(p.prone,p.stance===2?1:0);
 hero.position.set(mix(a.x,p.x,f),mix(a.y,hero.position.y,mix(f,1,support)),mix(a.z,p.z,f))
}
// One pose per draw. Neither animation nor combat can rewrite the lens.
// 95% response times are expressed in ms; the mouse is never filtered.
function r6Camera(p,dt,intro){
 const pref=r6Prefs,aim=+(!!(sxMouse||sxAim)&&!p.wrap&&!p.press&&!p.dive&&!p.vault);
 const read=+(sxFocus&&!aim&&!p.vault&&!p.dive&&!p.wrap&&!p.press);
 const yaw=intro?PI+1.01:p.view,pitch=intro?-.08:p.pitch;
 const side=V(-cos(yaw),0,sin(yaw)),dir=V(sin(yaw)*cos(pitch),-sin(pitch),cos(yaw)*cos(pitch));
 const stance=1.89-.42*p.crouch-.54*p.prone;
 let r=tpsRig;
 if(!r||r.owner!==sx||r.intro!==intro||r.tick===sx.tick&&aim&&p.aim===1&&!r.sight&&!p.recoil||sx.tick<r.tick||Math.hypot(r.x-p.x,r.z-p.z)>2.5){
  r=tpsRig={owner:sx,intro,sight:p.recoil?aim:Math.max(aim,p.aim),focus:read,height:stance,visible:true,release:0}
 }
 r.tick=sx.tick;r.x=p.x;r.z=p.z;
 // A missed paint must not spend a whole aim, focus or posture transition
 // in one draw. Limit only composition time, never the view ray, collision
 // sweep or simulation. There is no backlog to play after a reversal.
 const blendTime=Math.min(dt,.05);
 const smooth=(a,b,ms)=>mix(a,b,1-Math.exp(-Math.log(20)*blendTime*1000/ms));
 r.sight=smooth(r.sight,aim,aim?pref.aimIn:pref.aimOut);
 r.focus=smooth(r.focus,read,pref.focusTime);
 focusLensSX=r.focus;
 r.height=smooth(r.height,stance,155);
 r.side=mix(pref.shoulder,pref.aimShoulder,r.sight);
 r.arm=mix(pref.arm,pref.fixed?pref.arm:pref.aimArm,r.sight);
 const fov=pref.fov+(portrait?15:0)-r.sight*pref.zoom-r.focus*pref.focusZoom;
 const pivot=r.height-.42*p.prone*r.sight;
 const baseY=p.vault?floorAtSX(p):hero.position.y-p.lift;
 const anchor=V(hero.position.x,baseY+pivot,hero.position.z);
 const end=anchor.clone().addScaledVector(dir,-r.arm).addScaledVector(side,r.side);
 const {eye,h}=r6Resolve(r,anchor,end,dt,fov,p,side);
 r.anchor=anchor;r.eye=eye;r.length=eye.distanceTo(anchor);r.hit=h.id;
 const depth=anchor.clone().sub(eye).dot(dir);
 // At arm's length keep a faint silhouette as an orientation cue. A lens
 // inside the torso still needs to hide the model, with hysteresis at exit.
 r.visible=depth>(r.visible?.48:.62);hero.visible=r.visible;
 const compressed=sm(0,.8,r.arm-depth);
 r.cover=mix(1,.16+.84*sm(2.10-.55*p.prone,3.55-.55*p.prone,depth),compressed);
 bankLensBlocked24=!!(read&&traceSX(eye,eye.clone().addScaledVector(dir,2.32),.04).id);
 camera.position.copy(eye);camera.far=350;camera.fov=fov;
 camera.updateProjectionMatrix();camera.lookAt(eye.clone().add(dir));
 return {anchor,end,h}
}
// The near-plane corners lie inside this swept sphere. The angular fan
// anticipates silhouettes on both sides, including on the very first frame.
// Fixed world directions avoid sampling chatter when the mouse slows down.
function r6Resolve(r,a,end,dt,fov,p,side){
 const boom=end.clone().sub(a),total=boom.length();
 const radius=Math.max(.105,camera.near*Math.hypot(1,Math.tan(fov*PI/360)*Math.hypot(1,camera.aspect))+.027);
 const close=[],leaves=[];
 const collect=(list,dest)=>{
  for(const b of list){
   if(b.r<a.x-total-.4||b.l>a.x+total+.4||b.k<a.z-total-.4||b.f>a.z+total+.4)continue;
   // The stove collision volume ends at its top plate. Add the visible
   // pipe and bands only to this camera query, never to actor or shot solids.
   if(b.id==='stove')dest.push(r68PipeSX(b));
   if(b.t<Math.min(a.y,end.y)-.4||b.b>Math.max(a.y,end.y)+.4)continue;
   dest.push(b)
  }
 };
 collect(solidsSX,close);collect(transientSX,close);
 for(const tree of canopyArmSX)if(Math.hypot(a.x-tree.x,a.z-tree.z)<total+6)collect(tree.leaves,leaves);
 const sets=[close,leaves],occupied=close.length||leaves.length;
 // A low ceiling can meet the notional standing pivot before the feet.
 // Find the highest reachable torso point without ever crossing the roof.
 const foot=floorAtSX(p),start=V(a.x,foot+.45,a.z);
 // A low crown can contain the standing pivot itself. Retracting toward
 // that point would trap the lens inside the opaque back of a bough.
 // Approach the underside gradually, using horizontal distance to the
 // nearest box edge. Trunks remain in the solid sweep below.
 if(!p.vault&&leaves.length){
  let top=a.y;
  for(const b of leaves){
   if(b.b<foot+.58||b.b>a.y+radius+.14+Math.min(.31,Math.max(0,boom.y*.55))||b.t<foot+.75)continue;
   const gap=Math.hypot(Math.max(0,b.l-a.x,a.x-b.r),Math.max(0,b.f-a.z,a.z-b.k));
   const under=Math.min(.31,Math.max(0,boom.y*.55));
   top=Math.min(top,b.b-radius-.12-under+.58*Math.max(0,gap-radius-1.85))
  }
  if(top<a.y){a.y=Math.max(foot+.79,top);end.y=a.y+boom.y;close.length=0;collect(solidsSX,close);collect(transientSX,close)}
 }
 if(!p.vault){
  const ceiling=traceSX(start,a,radius,[close],false);
  if(ceiling.id&&ceiling.f>0){a.y=ceiling.point.y-.015;end.y=a.y+boom.y}
 }
 const az=Math.atan2(boom.x,boom.z),span=Math.hypot(boom.x,boom.z);
 const h=traceSX(a,end,radius,sets,false);
 const hard=h.id?Math.max(.001,h.f*total-.025):total;
 let limit=hard;
 const slope=2.90,step=PI/72,idx=Math.round(az/step);
 const q=V();
 for(let i=0;occupied&&(i-.5)*step*slope<limit;i++){
  for(let j=i?-1:1;j<=1;j+=2){
   const angle=(idx+i*j)*step,penalty=slope*Math.max(0,Math.abs(angle-az)-step*.6);
   if(penalty>=limit)continue;
   q.set(a.x+span*sin(angle),end.y,a.z+span*cos(angle));
   for(const list of sets)for(const b of list){
    const t=acrossSX(a,q,b,radius+.036);
    if(t>=1)continue;
    const reach=Math.max(.001,total*t-.03)+penalty;
    if(reach<limit){limit=reach;h.id=b.id;h.f=t}
   }
  }
 }
 // Sample the terrain through the endpoint as well as along the boom.
 const groundLimit=(from,to,pad)=>{
  const n=Math.max(1,Math.ceil(from.distanceTo(to)/.11));
  for(let i=1;i<=n;i++){
   q.lerpVectors(from,to,i/n);
   if(q.y<heightSX(q.x,q.z)+pad)return (i-1)/n
  }
  return 1
 };
 // Predict the recession of the terrain along a rising sight line.
 // Limit the vertical motion of the arm even before it grazes the slope.
 let ground=total;
 for(let u=.20;u<1.005;u+=.02){
  q.lerpVectors(a,end,u);
  const gap=q.y-heightSX(q.x,q.z)-radius-.045;
  ground=Math.min(ground,total*u+Math.max(0,gap)*3.18)
 }
 // On a steep uphill look, reserve clearance before spending the
 // remaining clearance in one frame. The final sphere is still checked.
 const hardGround=groundLimit(a,end,radius+.025)*total;
 ground=Math.min(ground,hardGround);
 if(ground<limit){limit=ground;h.id='bank';h.f=ground/total}
 // The fan checks radial visibility, but a fast orbit can pass both endpoint
 // tests while its chord crosses a nearby trunk. Reserve the swept quadrant
 // in already confined spaces, before a sudden free-look change is requested.
 const ordinary=total-limit,reserveRate=3.6;
 if(limit<total*.95&&span>.1&&r.sight<1){
  const ux=boom.x/span,uz=boom.z/span;
  // During release a brief gap between two silhouettes can otherwise
  // re-extend the arm and immediately retract it again. Keep the entry
  // window unchanged for a new orbit or a fresh ordinary obstruction.
  const recovering=r.reserved&&ordinary<r.loss-.001&&r.sight<.001;
  const tight=sm(.95,recovering?.90:.80,limit/total)*(1-r.sight);
  let cap=limit;
  for(const b of close){
   if(b.id!=='trunk')continue;
   const dx=b.x-a.x,dz=b.z-a.z,p=ux*dx+uz*dz;
   const alignment=p/Math.max(.001,Math.hypot(dx,dz));
   if(alignment<-.70)continue;
   // The disk inscribed up to the nearest corner also contains the chord
   // of every shorter orbit. Use this as a soft target, keeping half a
   // lens radius for the exact tangent solve and avoiding an unnecessary
   // collapse into the torso. Hard ray and chord tests still take priority.
   const gap=Math.hypot(Math.max(0,b.l-a.x,a.x-b.r),Math.max(0,b.f-a.z,a.z-b.k));
   const reach=Math.max(.90,(gap-.5*radius)*total/span);
   cap=Math.min(cap,mix(limit,reach,tight*sm(-.70,-.48,alignment)))
  }
  // Predictive shortening has a slower approach than a real obstruction.
  // A required hard hit (or the first frame in a new world) never waits.
  if(r.loss!=null)cap=Math.max(cap,total-r.loss-dt*reserveRate);
  if(cap<limit){limit=cap;h.id='trunk';h.f=cap/total}
 }
 // Damp the correction, not the orbit, so free aim/stance transitions have
 // their own exact timing. A new obstruction always wins over release.
 const required=total-limit;
 let loss=r.loss??required;
 // Keep the same speed bound while paying back a predictive correction.
 // A fresh ordinary obstruction cancels the bound. Aiming keeps the usual
 // release, and the user's half-life still governs the entire final approach.
 if(required>ordinary||required>=loss-.001)r.reserved=required>ordinary;
 if(required>=loss-.001){
  loss=Math.max(total-hard,total-hardGround,Math.min(required,loss+dt*11.5));r.release=0
 }
 else{
  r.release+=dt;
  const advance=r.reserved&&r.sight<.001?dt*reserveRate:.22*dt/.0167;
  if(r.release>.08)loss-=Math.min(advance,(loss-required)*(1-2**(-dt*1000/r6Prefs.release)))
 }
 let eye=a.clone().lerp(end,Math.max(0,1-loss/total));
 // Preserve the sight line when retracting: try a shorter parallel
 // shoulder ray first. A corner still takes priority over the composition.
 if(r.sight>0&&loss>0){
  const target=r.side*r.sight*loss/total;
  const offset=r.bias==null?target:r.bias+clamp(target-r.bias,-dt*6,dt*6);
  const parallel=eye.clone().addScaledVector(side,offset);
  const correction=traceSX(eye,parallel,radius,sets,false);
  parallel.lerpVectors(eye,parallel,Math.max(0,correction.f-.005));
  if(!traceSX(a,parallel,radius,sets,false).id&&groundLimit(a,parallel,radius)===1)eye.copy(parallel)
 }
 r.bias=eye.clone().sub(a).dot(side)-r.side*(1-loss/total);
 // Bound the change of the 3-D correction in the orbit frame. When the
 // preferred shoulder runs into a trunk, try a connected, shorter arm.
 const forward=boom.clone().addScaledVector(side,-r.side).normalize();
 const up=side.clone().cross(forward);
 if(r.error&&dt>0){
  const prev=end.clone().addScaledVector(side,r.error.x).addScaledVector(up,r.error.y).addScaledVector(forward,r.error.z);
  const delta=eye.clone().sub(prev),budget=dt*12.4;
  if(delta.length()>budget||traceSX(r.eye,eye,radius,[close],false).id||groundLimit(r.eye,eye,radius)!==1||traceSX(a,eye,radius,sets,false).id){
   const v=prev.clone().add(delta.setLength(Math.min(budget,delta.length())));
   const connected=q=>!traceSX(a,q,radius,sets,false).id&&!traceSX(r.eye,q,radius,[close],false).id&&groundLimit(a,q,radius)===1&&groundLimit(r.eye,q,radius)===1;
   if(connected(v))eye.copy(v);
   else{
    const slide=prev.clone().addScaledVector(forward,-budget);
    if(connected(slide))eye.copy(slide);
    else{
     // At the underside of a roof or the edge of a trunk, the radial
     // solution can move much faster than the surface. Seek the closest
     // connected tangent on the correction sphere, keeping the input ray.
     let best=null,cost=Infinity;
     const towards=eye.clone().sub(prev);
     for(const axis of [up,side,forward])for(const sign of [-1,1]){
      for(const bend of [.3,.65,1.3,3]){
       const step=towards.clone().normalize().addScaledVector(axis,sign*bend);
       const trial=prev.clone().add(step.setLength(budget));
       const z=trial.clone().sub(a),score=trial.distanceToSquared(eye);
       if(score>=cost||z.dot(side)<-.001||z.dot(forward)<.05||z.length()>total||!connected(trial))continue;
       best=trial;cost=score
      }
     }
     if(best)eye.copy(best)
    }
   }
  }
 }
 // Also test the swept chord from the previous safe position. Clip to a
 // connected point of the new ray, avoiding shoulder swaps at corners.
 if(r.eye){
  const safe=v=>!traceSX(r.eye,v,radius,[close],false).id&&groundLimit(r.eye,v,radius)===1;
  if(!safe(eye)){
   let candidate=eye.clone(),found=false;
   for(let i=1;i<=24;i++){
    candidate.lerpVectors(eye,a,i/24);
    if(safe(candidate)){eye.copy(candidate);found=true;break}
   }
   if(!found&&!traceSX(a,r.eye,radius,[close],false).id&&groundLimit(a,r.eye,radius)===1)eye.copy(r.eye);
   h.id=h.id||'sweep'
  }
 }
 const finalHit=traceSX(a,eye,radius,[close],false);
 if(finalHit.id){eye.lerpVectors(a,eye,Math.max(0,finalHit.f-.01));h.id=finalHit.id}
 const error=eye.clone().sub(end);
 r.error=V(error.dot(side),error.dot(up),error.dot(forward));
 r.loss=loss;
 return {eye,h}
}

// Screen-door fade applies only during the hero draw. Materials are shared
// with the world and guards, so restore the exact originals before the HUD.
const r6CloseMaterials=new WeakMap(),r6Opacity={value:1};
const r68ReadWindow={value:V()};
// Use camera-space depth per fragment. Only a bystander between the
// lens and the hero can fade. The rest of the uniform, as well as a
// guard in front of the player, remains opaque. Retain its silhouette.
const r6Foreground=new WeakMap(),r6FadeDepth={value:0};
function r6NearActors(){
 const restoreHero=r6NearHero();
 if(!tpsRig?.anchor||typeof dutyActorsSX==='undefined')return restoreHero;
 const eye=camera.position,dir=camera.getWorldDirection(V());
 const pivot=tpsRig.anchor.clone().sub(eye).dot(dir);
 if(pivot<1.45)return restoreHero;
 r6FadeDepth.value=Math.min(pivot-1,2.1);
 const edits=[];
 for(const actor of dutyActorsSX.values()){
  const node=actor.root;
  if(!node?.visible||!node.traverseVisible)continue;
  const delta=node.position.clone().sub(eye);
  if(delta.dot(dir)>=pivot-.38||Math.hypot(delta.x,delta.z)>4.4)continue;
  node.traverseVisible(o=>{
   const original=o.material;
   if(!o.isMesh||!original?.clone)return;
   let shade=r6Foreground.get(original);
   if(!shade){
    shade=original.clone();
    shade.customProgramCacheKey=()=>original.customProgramCacheKey()+'-r6foreground';
    shade.onBeforeCompile=(shader,render)=>{
     original.onBeforeCompile.call(shade,shader,render);
     shader.uniforms.r6FadeDepth=r6FadeDepth;
     shader.fragmentShader='uniform float r6FadeDepth;\n'+shader.fragmentShader.replace(/void main\s*\(\s*\)\s*\{/,head=>head+
      'float r6Z=1.0/max(gl_FragCoord.w,0.00001);float r6Mask=mix(0.20,1.0,smoothstep(0.20,max(0.25,r6FadeDepth),r6Z));if(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>r6Mask)discard;');
    };
    r6Foreground.set(original,shade)
   }
   edits.push([o,original]);o.material=shade
  })
 }
 return ()=>{for(const [o,m] of edits)o.material=m;if(restoreHero)restoreHero()}
}
function r6NearHero(warm=false){
 // The binocular frame is centred on the view ray. Thin only the hero
 // inside its aperture, without changing shoulder, FOV, muzzle or input.
 const read=warm?0:tpsRig.focus;
 if(!hero.visible||(!warm&&tpsRig.cover>=.999&&read<.001)||typeof hero.traverseVisible!=='function')return;
 const screen=renderer.domElement;
 r68ReadWindow.value.set(screen.width*.5,screen.height*.5,read);
 const changed=[];
 r6Opacity.value=warm?1:tpsRig.cover;
 hero.traverseVisible(o=>{
  const original=o.material;
  if(!o.isMesh||!original?.clone)return;
  let ghost=r6CloseMaterials.get(original);
  if(!ghost){
   ghost=original.clone();
   ghost.customProgramCacheKey=()=>original.customProgramCacheKey()+'-r6fade';
   ghost.onBeforeCompile=(shader,render)=>{
    original.onBeforeCompile.call(ghost,shader,render);
    shader.uniforms.r6Opacity=r6Opacity;shader.uniforms.r68ReadWindow=r68ReadWindow;
    shader.fragmentShader='uniform vec3 r68ReadWindow;uniform float r6Opacity;\n'+shader.fragmentShader.replace(/void main\s*\(\s*\)\s*\{/,match=>match+
     // Near helmet and pack fragments leave more of the path visible.
     // Keep the same per-pixel mask across all shared hero meshes.
     'float r68Depth=1.0/max(gl_FragCoord.w,0.00001);'+
     'float r68Density=mix(r6Opacity,1.0,.70*smoothstep(2.1,3.55,r68Depth));'+
     'if(r6Opacity<.999)r68Density*=smoothstep(.10,.42,r68Depth);'+
     'vec2 r68Unit=(gl_FragCoord.xy-r68ReadWindow.xy)/min(r68ReadWindow.x,r68ReadWindow.y);'+
     'float r68Edge=length(r68Unit*vec2(2.5,3.8));'+
     'r68Density*=1.0-.94*r68ReadWindow.z*(1.0-smoothstep(.60,1.46,r68Edge));'+
     'if(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>r68Density)discard;');
   };
   r6CloseMaterials.set(original,ghost)
  }
  changed.push([o,original]);o.material=ghost
 });
 return ()=>{for(const [o,original] of changed)o.material=original}
}
