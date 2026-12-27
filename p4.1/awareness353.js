// Perception only reads what a guard could see or hear. Metres, radians,
// seconds. Actual movement, evidence retention and permissions live in patrol31.
function sight353(e,dt,day,light,dx,dz,range,angle,warden){
 const low=motion.low>.55,run=motion.run>.5&&motion.move>.32;
 const hidden=inPlot(player.x,player.z)&&!light;
 const weather=watchDistance34();
 const visibility=weather*(wearing.coat===2&&day>.35&&!hidden?1.08:1)*
   (low?.58:1)*(hidden?(low?.59:.82):1);
 const focused=e.mode!=='patrol',side=sm(.61,PI/2,angle);
 // Preserve peripheral vision and the prison yard's shorter watch radius.
 const r=e.duty41;
 const base=warden?mix(6.5,11.5,day):mix(8.2,r?r.eye:24,day);
 const peripheral=warden?.70:mix(.70,.4375,day);
 const radius=e.lure?6*visibility:(base+(run?3.4:0))*visibility+
   (light?7:0)+(e.hot?4:focused?1:0);
 const edge=e.hot?2.28:focused?2.06:1.91;
 let reach=radius*mix(1,peripheral,side)*(1-sm(PI/2,edge,angle));
 if(r&&e.mode==='patrol'){
  // Peripheral cues still matter up close. At distance a guard has to
  // turn to look before the far side of its post can be positively ID'd.
  const half=r.spread*PI/180;
  reach=Math.min(reach,mix(radius,8,sm(half,half+.38,angle)))
 }
 const close=range<(low?1.65:2.4);
 const steps=motion.move>.32?(low?1.75:e.lure?3.5:run?13:5.6)*(1-.46*weather34().rain):0;
 e.reach=reach;
 let body=false,head=false,shoulder=false;
 if(range<reach||close||range<steps){
  const eye=V(e.x,e.y+1.89,e.z);
  const clearAt=(h,k=0)=>vision353(eye,V(player.x+k*dz,player.y+h,player.z-k*dx));
  body=clearAt(1.35-.39*motion.low);
  head=clearAt(1.94-.52*motion.low);
  if(!body&&range>.1){
   const w=.22/range;
   shoulder=clearAt(1.43-.39*motion.low,w)||clearAt(1.43-.39*motion.low,-w)
  }
 }
 const exposed=body||head||shoulder;
 e.sees=exposed&&(range<reach||close&&angle<edge);
 e.exposure=body?(head?1:.85):head?.64:shoulder?.36:0;
 // Look for a raised weapon pointing toward this guard. Equipping it,
 // switching the camera or zooming behind cover cannot trigger this cue.
 const pointed=e.sees&&params.carry&&combat.aim&&combat.zoom>.6&&motion.aim>.65&&
  combat.drawU<0&&combat.reloadU<0&&combat.boltU<0&&(body||shoulder)&&
  -(sin(player.heading)*dx+cos(player.heading)*dz)>.91*range;
 e.threat=pointed?e.threat+dt:0;
 const seconds=range<2.3?.45:r?.54+.021*range:.81+.067*range+.5*sm(14,18,range)+2.5*sm(18,24,range);
 const recognition=(run?1.45:low?.7:1)*(1-.56*side)*e.exposure*
  (e.threat>=.35?1.27:1)*(.7+.3*weather)/seconds;
 return {recognition,close:close&&exposed,footstep:range<steps*(exposed?1:.4),run}
}
// The estimated point is fixed for this event. It survives a save and never
// changes with the unseen player's position. No calls to the global RNG.
function hearing353(e,x,z,kind){
 const d=Math.hypot(e.x-x,e.z-z);
 const phase=(body34().seed*.017+e.id*2.4+Math.round(x*2)*.65+Math.round(z*2)*1.73);
 const radius=kind==='impact'?.35:d>20?3.1+2.7*Math.abs(sin(phase)):Math.min(1.8,d*.08);
 return [x+radius*cos(phase),z+radius*sin(phase)]
}
const squad353=e=>e.id<4?0:e.id<6?1:2;
