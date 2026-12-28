// Animation Checker, production-path extension. Uses the game's scene transforms,
// not a labelled pose or an animation-reported distance. No test commands ship.
function controlCheckSX() {
 const r=n=>+n.toFixed(4),degrees=a=>r(Math.abs(vAngle(a))*180/PI);
 const failures=[],checks=[],details={};
 function check(id,ok,value){checks.push({id,ok,value});if(!ok)failures.push(id)}
 function start(x=-8,z=12,yaw=PI) {
  const d=freshSX();
  Object.assign(d.player,{x,z,yaw,view:yaw,pitch:.10,stance:0,prone:0,crouch:0});
  beginSX(d);return sx.player
 }
 function tap(c){inputSX(c);inputSX(c,false)}
 function render(dt){sxRender(dt);hero.updateWorldMatrix(true,true);camera.updateMatrixWorld(true)}
 function step(){stepSX();render(SX_STEP)}
 const real=renderer.render;
 sxMute=true;
 // Matrix-only pass. Pixel visibility, cursor and clicks use a separate real browser run.
 renderer.render=()=>{};
 try{
  const p=start(),heads=[],tilts=[],cams=[],orig=[];
  for(let i=0;i<240;i++){
   step();if(i<60)continue;
   heads.push(head.getWorldPosition(V()).project(camera).y*360);
   tilts.push(ears[0].rotation.x);cams.push(camera.position.clone());orig.push(hero.position.clone())
  }
  const spread=l=>r(Math.max(...l)-Math.min(...l));
  const drift=l=>r(Math.max(...l.map(v=>v.distanceTo(l[0]))));
  const hf=Math.sqrt(tilts.slice(2).reduce((u,e,i)=>u+(e-2*tilts[i+1]+tilts[i])**2,0)/(tilts.length-2))*180/PI;
  check('idle/root-camera',drift(cams)<.002&&drift(orig)<.002,[drift(cams),drift(orig)]);
  check('idle/ear-high-frequency',hf<.6,r(hf));
  check('idle/head-720p',spread(heads)<=4,spread(heads));
  check('idle/survival-active',p.cold>.35&&p.pain>=.27,[r(p.cold),r(p.pain)]);
  const free=start();for(let i=0;i<12;i++)step();const original=hero.rotation.y;
  lookSX(300,0);for(let i=0;i<28;i++)step();
  check('camera/orbit',degrees(hero.rotation.y-original)<10&&degrees(free.view-original)>55,
    [degrees(hero.rotation.y-original),degrees(free.view-original)]);
  // At least one planted boot should be stationary during part of each stride.
  // At 30/60/120 Hz compare actual projected world travel, including interpolation.
  for(const fps of [30,60,120]){
   for(const key of ['W','A','S','D']){
    let p=start();for(let i=0;i<12;i++)step();
    const old=hero.position.clone(),v=p.view,sub=fps/30,contacts=[],moves=[];
    let boots,previous=old;
    inputSX('ShiftLeft');inputSX('Key'+key);
    for(let i=0;i<fps;i++){
     if(i%sub===0)stepSX();
     sxAcc=(i%sub)/fps;render(1/fps);
     const feet=legs.map(l=>l.foot.getWorldPosition(V()));
     if(i>=fps*.4){
      moves.push(hero.position.distanceTo(previous)*fps);
      contacts.push(Math.min(...feet.map((f,k)=>Math.hypot(f.x-boots[k].x,f.z-boots[k].z)*fps)))
     }
     boots=feet;previous=hero.position.clone()
    }
    const dir=hero.position.clone().sub(old),delta=degrees(hero.rotation.y-Math.atan2(dir.x,dir.z)),label=fps+'/'+key;
    check('direction/'+label,delta<8&&dir.length()>4.8&&degrees(p.view-v)<.1,[delta,r(dir.length())]);
    const locked=contacts.filter(v=>v<.45).length/contacts.length;
    check('foot-plant/'+label,locked>=.2,{fraction:r(locked),best:r(Math.min(...contacts))});
    check('frame-pacing/'+label,Math.max(...moves)<6.2&&Math.min(...moves)>4.5,[r(Math.min(...moves)),r(Math.max(...moves))]);
    inputSX('ShiftLeft',false);inputSX('Key'+key,false);sxAcc=0
   }
  }
  for(const key of ['W','A','S','D','WA','WD','SA','SD']){
   const p=start();tap('KeyX');for(let i=0;i<16;i++)step();
   const init=hero.position.clone();for(const k of key)inputSX('Key'+k);
   for(let i=0;i<23;i++)step();
   const diff=degrees(hero.rotation.y-p.view);
   const delta=hero.position.clone().sub(init);
   const direction=V((+key.includes('D'))-(+key.includes('A')),0,(+key.includes('S'))-(+key.includes('W'))).normalize();
   check('combat/'+key,diff<5&&p.aim>.95&&delta.dot(direction)>1,[diff,r(delta.dot(direction))]);
   if(key==='W'){inputSX('ShiftLeft');for(let i=0;i<16;i++)step();
    check('combat/sprint-exits',p.run>.9&&p.aim<.1,[p.run,p.aim])}
  }
  const gunner=start();tap('KeyV');let primary=0,secondary=0,angle=0,ready=[];
  for(let i=0;i<90;i++){
   if(i===30||i===60)tap('KeyX');step();
   function miss(k,v){return gun.localToWorld(v).distanceTo(arms[k].paw.getWorldPosition(V()))}
   if(i>12)primary=Math.max(primary,miss(0,V(-.049,-.046,0)));
   if(i>=45&&i<60){
    secondary=Math.max(secondary,miss(1,V(.158,-.106,.081)));
    angle=Math.max(angle,degrees(gun.getWorldDirection(V()).angleTo(camera.getWorldDirection(V()))))
   }
   if(i===28||i===89)ready.push({lift:r(gun.position.y),left:r(miss(1,V(.158,-.106,.081)))})
  }
  check('gun/low-ready',gunner.armed&&ready.every(q=>q.left<.22&&q.lift>.23),ready);
  check('gun/grips',primary<.04&&secondary<.05,[r(primary),r(secondary)]);
  check('gun/aim-direction',angle<3,r(angle));
  start(-23.35,0,PI/2);for(let i=0;i<12;i++)step();
  for(const label of ['in','out']){
   let cam=camera.position.clone(),q=camera.quaternion.clone(),travel=0,turn=0,visible=0,n=0,contacts=0,asym=0;
   const p=sx.player,prevView=p.view;
   const before=p.x;tap('KeyF');
   for(let i=0;i<36;i++){
    step();travel=Math.max(travel,cam.distanceTo(camera.position));turn=Math.max(turn,degrees(q.angleTo(camera.quaternion)));
    if(p.vault){
     n++;if(hero.visible)visible++;
     const hands=arms.map(a=>a.paw.getWorldPosition(V()));
     if(hands.some(v=>Math.abs(v.x+22)<.32&&Math.abs(v.z)<1.1&&Math.abs(v.y-1)<.19))contacts++;
     asym=Math.max(asym,Math.abs(legs[0].foot.getWorldPosition(V()).y-legs[1].foot.getWorldPosition(V()).y))
    }
    cam.copy(camera.position);q.copy(camera.quaternion)
   }
   check('vault/landing/'+label,n>=26&&n<=30&&(!p.vault)&&(p.x+22)*(before+22)<0,[n,r(p.x)]);
   check('vault/camera/'+label,travel<.95&&turn<16&&degrees(prevView-p.view)<.1,[r(travel),turn,degrees(prevView-p.view)]);
   check('vault/visible/'+label,visible>=n*.9,[visible,n]);
   check('vault/support/'+label,contacts>=4&&asym>.16,[contacts,r(asym)])
  }
 }finally{renderer.render=real}
 return {checks,failures,details}
}
