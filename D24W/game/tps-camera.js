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
function tpsLens(p,dt,intro){
 let r=tpsRig;
 if(!r||r.owner!==sx||r.tick>sx.tick||Math.abs(r.tick-sx.tick)>5){
  r=tpsRig={owner:sx,run:0,sight:p.aim,length:null,tick:sx.tick}
 }
 r.tick=sx.tick;
 r.run=mix(r.run,p.run,1-Math.exp(-7*dt));
 // Smooth the transition from free orbit to the shoulder, including a
 // snap shot without holding aim. Full ADS retains the tested shoulder ray.
 r.sight+=clamp(p.aim-r.sight,-dt*7,dt*7);
 const sight=sm(0,1,r.sight);
 const free=(1-intro)*(1-p.prone)*(1-.74*p.crouch)*(1-focusLensSX)*(1-sight);
 return {sight,center:.28*free,extend:(.64+.46*r.run)*free,wide:(2+3*r.run)*free+3*sight}
}
function tpsRecoverCamera(p,dt,anchor,intro){
 const r=tpsRig;
 if(!dt||intro||sxPage||p.aim>0||sxFocus||p.vault||p.dive||m6Job||p.layer==='ford'){
  r.length=null;return
 }
 // Shorten immediately against geometry, then damp only the release. The
 // corrected point stays on the already tested arm, even on a fast orbit.
 const length=camera.position.distanceTo(anchor);
 if(r.length!=null&&r.length<length){
  const actual=mix(r.length,length,1-Math.exp(-9*dt));
  camera.position.lerp(anchor,1-actual/length);
  if(actual<1.67)hero.visible=false;
  r.length=actual
 }else r.length=length
}
