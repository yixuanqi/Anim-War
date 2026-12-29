'use strict';

// Units are metres, seconds and radians. Samples from different feet, swing
// phases or airborne actors cannot constitute continuous ground support.
function supportSpeed(a,b,dt) {
  if (a.airborne || b.airborne) return null;
  const speeds=[];
  for (const f of b.feet) {
    const before=a.feet.find(p=>p.id===f.id);
    if (before?.support && f.support) speeds.push(Math.hypot(f.x-before.x,f.z-before.z)/dt);
  }
  return speeds.length?Math.min(...speeds):null;
}
function facingError(a,b) {
  const dx=b.x-a.x,dz=b.z-a.z;
  if (Math.hypot(dx,dz)<1e-6 || b.airborne) return null;
  // In aim mode facing the view is intentional, including lateral movement.
  const delta=b.yaw-(b.aiming?b.view:Math.atan2(dx,dz));
  return Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))*180/Math.PI;
}
function settledMotion({supportLimit,minStable,window,angleLimit}) {
  return function judge({step,state:s,previous:p,history,dt}) {
    if (step<window[0] || step>window[1]) return [];
    const obs=[], angle=facingError(p,s);
    if (angle!=null) obs.push({id:'locomotion/facing',ok:angle<angleLimit,score:angle,detail:angle,message:'稳定移动时朝向错误'});
    if (step===window[1]) {
      const segment=history.slice(window[0]-2).concat(s);
      const speeds=segment.slice(1).map((f,i)=>supportSpeed(segment[i],f,dt)).filter(v=>v!=null);
      const n=speeds.filter(v=>v<supportLimit).length;
      // Compare to the total stable-motion interval, as in the animation gate.
      const fraction=n/(segment.length-1);
      obs.push({id:'locomotion/support',ok:fraction>=minStable,detail:{连续支撑:speeds.length,稳定:n,占比:fraction,速度:speeds},
        message:'稳定期内未观察到足够的支撑锁定'});
    }
    return obs;
  };
}
module.exports={settledMotion,supportSpeed,facingError};
