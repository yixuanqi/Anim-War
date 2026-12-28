// Preserve speed while keeping the stance inside the short-legged rig's
// reach. At sprint speed a shorter plant leaves a distinct flight interval.
function stepSupport352(run){
 return mix(.68,.625,run)/mix(1.36,2.84,run)
}
const loopClip352=c=>['idle','walk','run','sneak','march'].includes(c.id);
// The rig scales with the body profile. Measure actual centres, not mesh
// extents (knees and boots overlap at their hems). Keep one anchor for
// each uninterrupted plant and one independent snapshot for loop closure.
function checkStride352(c,index,state,prior,report){
 const delta=prior?.id===c.id?index-prior.index:0;
 const contiguous=delta===1;
 const len=.255*(1-.222*body.amount);
 state.knees=[];state.contacts=[];
 for(const [j,leg] of legs.entries()){
  const side=leg.side,label=side<0?'右':'左';
  const foot=state.ankles[j];
  const knee=leg.calf.position.clone().multiplyScalar(2).sub(foot);
  const hip=leg.thigh.position.clone().multiplyScalar(2).sub(knee);
  state.knees.push(knee);
  for(const [end,name] of [[hip,'大腿'],[foot,'小腿']]){
   if(Math.abs(knee.distanceTo(end)-len)>.003)report(2,label+name+'伸缩',side)
  }
  // Use actual sole clearance on both frames. A slowing stride may
  // release its trailing boot before the nominal support interval ends.
  if(delta>0&&delta<=3&&motion.move>.001&&state.plant[j]<.035&&prior.plant[j]<.035){
   const offset=side===1?.5:0,from=(prior.phase+offset)%1,to=(state.phase+offset)%1;
   if(to>from&&to<stepSupport352(motion.run)){
    const stride=mix(1.36,2.84,motion.run)*(1-.32*motion.low)*(1-.222*body.amount);
    const travel=contiguous&&motion.advance>0?motion.advance:stride*(to-from);
    if(Math.abs(foot.z-prior.ankles[j].z+travel)>.012)report(2,label+'支撑脚滑移',side)
   }
  }
  // A stationary planted boot cannot move a fraction each frame until
  // it has slid a full boot length. Reset only after the sole lifts.
  const planted=motion.move<.001&&state.plant[j]<.035;
  const anchor=planted?((contiguous&&prior.contacts?.[j])||foot.clone()):null;
  state.contacts.push(anchor);
  if(anchor&&Math.hypot(anchor.x-foot.x,anchor.z-foot.z)>.018)report(2,label+'脚原地滑移',side);
  if(contiguous&&prior.knees&&prior.knees[j].distanceTo(knee)>.235)report(4,label+'膝跳变',side)
 }
 if(!loopClip352(c))return;
 const gait=c.id!=='idle';
 state.loopStart=index===0?{
  phase:state.phase,eyes:eyes.map(e=>e.scale.y),ears:ears.map(e=>e.quaternion.clone()),
  ankles:state.ankles,head:head.quaternion.clone(),hands:state.hands
 }:contiguous?prior.loopStart:null;
 const first=state.loopStart;
 if(index!==c.frames-1||!first)return;
 if(gait){
  const delta=(first.phase-state.phase+1)%1;
  const normal=(state.phase-prior.phase+1)%1;
  if(delta<.001||first.ankles.every((p,j)=>p.distanceTo(state.ankles[j])<.001))report(4,'步态首尾重复');
  else if(Math.abs(delta-normal)>.002)report(4,'步态接缝变速')
 }
 if(first.eyes.some((scale,i)=>Math.abs(scale-eyes[i].scale.y)>.12))report(4,'眼睑循环跳变');
 if(first.ears.some((q,i)=>q.angleTo(ears[i].quaternion)>(gait?.111:.04)))report(4,'耳朵循环跳变');
 if(first.head.angleTo(head.quaternion)>.09)report(4,'头部循环跳变');
 if(first.hands.some((p,j)=>p.distanceTo(state.hands[j])>.19))report(4,'手部循环跳变')
}
