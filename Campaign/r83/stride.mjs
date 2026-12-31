// A carrier is posed by the team. Only a free walk owns this spring.
const states=new WeakMap();
const {cos,sin,exp,min,max}=Math;
export function posture(a,low,info){
  if(!info.mode){
    if(info.load)states.delete(a);
    return low;
  }
  const current=states.get(a)??{low,run:0,arm:0};
  states.set(a,current);
  const dt=info.dt;
  const blend=t=>dt>0?1-exp(-dt/t):1;
  current.low+=(low-current.low)*blend(.092);
  current.run+=((info.mode==='run'?1:0)-current.run)*blend(.11);
  return current.low;
}
export function march({a,arms,arm,v,low,amount,info,t,torso,head}){
  const state=states.get(a),{run}=state,{weight,injury,right:unsteady}=a.userData.support;
  const pain=max(0,min(1,info.pain??0));
  const [left,right]=a.userData.legs.map(k=>k.foot.position.z);
  // Counter-swing from the actual heels. An injured arm stays nearer the ribs.
  const target=max(-1,min(1,(left-right)*1.52))*amount;
  state.arm+=(target-state.arm)*(info.dt>0?1-exp(-info.dt/.042):1);
  const twist=state.arm,breath=sin(2.7*t+.18*sin(t*1.91));
  // As the right heel leaves the ground the wounded left knee yields.
  // Keep the trunk over the sound side and recover with the next plant.
  const dip=injury*unsteady;
  torso.position.x=.033*weight+.035*injury;
  torso.rotation.set(.105*amount+.108*run+.262*low+.075*pain+.009*breath+.065*dip,
    -.125*twist+.034*pain,.046*weight-.049*injury+.038*dip);
  head.rotation.set(-.69*torso.rotation.x+.017*breath,
    -.61*torso.rotation.y+.018*cos(t*1.6),-.73*torso.rotation.z);
  for(const k of arms){
    const brace=k.side<0?pain:0;
    const swing=k.side*twist*(.28+.075*run-.085*low)*(1-.62*brace);
    const y=.076+.055*amount+.14*low+.155*run+.19*brace+.104*Math.abs(swing);
    arm(k,v(k.side*(.465+.034*run-.071*brace),y,.097+.127*low+.091*run+.143*brace+swing));
  }
}
